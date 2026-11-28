"""Demo hub: serves the UI, relays node events as one SSE stream, proxies the officer API (C1, C2).

Run: python -m uvicorn hub.app:app --host 127.0.0.1 --port 8787 --no-proxy-headers
(run_all.py does; without the flag uvicorn would take the client address from X-Forwarded-For
sent by any local caller. Behind a proxy, see common/relay.py.)
Security headers middleware: common/headers.py (C31, issue #21).
The UI is the static build of web/ (see web/STACK.md): run `npm run build` in web/ first.
"""
import asyncio
import hmac
import json
import time
from collections import deque
from pathlib import Path
from urllib.parse import quote

import httpx
from fastapi import FastAPI, Header, HTTPException, Request, Response
from fastapi.responses import HTMLResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from common import config, headers, internal, relay
from common.schemas import HubEvent

app = FastAPI(title="ARCO hub")
headers.add_security_headers(app, csp=headers.hub_csp)
_history: deque = deque(maxlen=500)
_subscribers: set[asyncio.Queue] = set()
SUBSCRIBER_QUEUE_MAX = 500  # per SSE client; a client that stops reading can't grow memory past this
PING_SECONDS = 15
SESSION_RECHECK_SECONDS = 15  # how often an open /events stream re-validates its session with SEJUVE
UPSTREAM_TIMEOUT = 10
# Response headers of the SEJUVE local API that the officer UI needs (node/app.py · local_denial).
FORWARDED_RESPONSE_HEADERS = ("retry-after", "x-arco-tx-id", "www-authenticate")
# Backend roles that see the live network (archivo:doc/qa/matriz-permisos-roles.md, A6 `GET /events`:
# operador, supervisor, DPO, admin de nodo; ciudadano, firmante y auditor no). Any other role → 403.
LIVE_ROLES = frozenset({"operador_tramite", "supervisor_area", "dpo", "admin_nodo"})


def _authorized_publisher(x_arco_internal: str | None) -> None:
    """Only the nodes, which share data/hub/internal.key with the hub (common/internal.py)."""
    expected = internal.secret()
    if not (x_arco_internal and expected and hmac.compare_digest(x_arco_internal, expected)):
        raise HTTPException(403, "INTERNAL_ONLY")


@app.post("/internal/event")
async def internal_event(event: HubEvent, x_arco_internal: str | None = Header(default=None)) -> dict:
    _authorized_publisher(x_arco_internal)
    return publish(event)


def publish(event: HubEvent) -> dict:
    data = event.model_dump()
    _history.append(data)
    for queue in list(_subscribers):
        if queue.full():  # stalled client: drop its oldest event, never block or fail the publisher
            queue.get_nowait()
        queue.put_nowait(data)
    return {"ok": True}


async def _session(authorization: str | None) -> tuple[int, dict | None]:
    """Ask SEJUVE (which holds the sessions, node/auth.py) who this bearer is. (status, actor)."""
    if not (authorization or "").lower().startswith("bearer "):
        return 401, None
    try:
        async with _upstream_client() as client:
            resp = await client.get(f"{config.local_url('sejuve')}/api/auth/session",
                                    headers={"authorization": authorization})
    except httpx.TimeoutException:
        return 504, None
    except httpx.HTTPError:
        return 502, None
    if resp.status_code != 200:
        return (401 if resp.status_code == 401 else 502), None
    try:
        actor = resp.json()
    except ValueError:
        return 502, None
    if not isinstance(actor, dict):
        return 502, None
    return (200 if actor.get("role") in LIVE_ROLES else 403), actor


def _session_denied(status: int) -> JSONResponse:
    if status == 401:
        return JSONResponse({"detail": "AUTH_REQUIRED"}, status_code=401,
                            headers={"WWW-Authenticate": "Bearer"})
    if status == 403:
        return JSONResponse({"detail": "ROLE_NOT_ALLOWED"}, status_code=403)
    if status == 504:
        return _upstream_error(504, "upstream_timeout", "SEJUVE tardó demasiado en validar la sesión.")
    return _upstream_error(502, "upstream_unavailable", "No se pudo validar la sesión con SEJUVE.")


@app.get("/events")
async def events(request: Request) -> Response:
    """Live metadata stream. Needs `Authorization: Bearer` of a SEJUVE session with a live role
    (issue #97, ARCO-LIVE-01). The session is re-checked every SESSION_RECHECK_SECONDS: when it
    expires or is closed the stream sends `event: session_end` and ends."""
    authorization = request.headers.get("authorization")
    status, _ = await _session(authorization)
    if status != 200:
        return _session_denied(status)

    async def stream():
        # Subscribe and snapshot the history with no await in between: an event is either in the
        # replay or in the queue, never both. Subscribing here (not in the handler) also means a
        # client that goes away before the body starts leaves no queue behind.
        queue: asyncio.Queue = asyncio.Queue(maxsize=SUBSCRIBER_QUEUE_MAX)
        _subscribers.add(queue)
        replay = list(_history)
        checked = time.monotonic()
        try:
            for data in replay:
                yield f"data: {json.dumps(data, ensure_ascii=False)}\n\n"
            while not await request.is_disconnected():
                if time.monotonic() - checked >= SESSION_RECHECK_SECONDS:
                    status, _ = await _session(authorization)
                    if status != 200:  # expired, closed, role changed or SEJUVE gone: fail closed
                        reason = {401: "AUTH_REQUIRED", 403: "ROLE_NOT_ALLOWED"}.get(status, "SESSION_UNVERIFIED")
                        yield f"event: session_end\ndata: {reason}\n\n"
                        return
                    checked = time.monotonic()
                try:
                    data = await asyncio.wait_for(queue.get(), timeout=PING_SECONDS)
                    yield f"data: {json.dumps(data, ensure_ascii=False)}\n\n"
                except asyncio.TimeoutError:
                    yield ": ping\n\n"
        finally:
            _subscribers.discard(queue)

    return StreamingResponse(stream(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-store"})


def _upstream_client() -> httpx.AsyncClient:
    return httpx.AsyncClient(timeout=UPSTREAM_TIMEOUT)


def _upstream_error(status: int, code: str, message: str) -> JSONResponse:
    """Stable body for the UI. `detail` mirrors the code the way FastAPI errors do. No URLs, no traces."""
    return JSONResponse({"error": code, "detail": code.upper(), "message": message}, status_code=status)


@app.api_route("/api/officer/{path:path}", methods=["GET", "POST"])
async def officer_proxy(path: str, request: Request) -> Response:
    # `path` arrives percent-decoded: refuse dot segments (httpx would resolve them and leave
    # /api/ on the upstream) and re-encode the rest so a decoded `?` or `#` stays in the path.
    if any(segment in (".", "..") for segment in path.split("/")):
        return JSONResponse({"detail": "Not Found"}, status_code=404)
    url = f"{config.local_url('sejuve')}/api/{quote(path, safe='/')}"
    if request.url.query:
        url += f"?{request.url.query}"
    try:
        async with _upstream_client() as client:
            upstream = await client.request(
                request.method, url, content=await request.body(),
                # Only these headers go upstream: an X-ARCO-Automation from a browser never does.
                # x-arco-client is always overwritten here with the browser's address (the TCP
                # peer, or what a trusted proxy saw: common/relay.py), and X-ARCO-Internal (the
                # hub-node secret, common/internal.py) tells the node it really comes from the hub. So the CAPTCHA limits count per browser.
                headers={"content-type": request.headers.get("content-type", "application/json"),
                         relay.CLIENT_HEADER: relay.client_address(
                             request.client.host if request.client else None,
                             request.headers.get("x-forwarded-for")),
                         relay.RELAY_HEADER: internal.secret(),
                         **({"authorization": request.headers["authorization"]}
                            if "authorization" in request.headers else {})})
    except httpx.TimeoutException:
        return _upstream_error(504, "upstream_timeout",
                               "SEJUVE tardó demasiado en responder. Intenta de nuevo.")
    except httpx.HTTPError:
        return _upstream_error(502, "upstream_unavailable",
                               "No se pudo contactar al servicio de SEJUVE. Intenta de nuevo.")
    headers = {name: upstream.headers[name] for name in FORWARDED_RESPONSE_HEADERS
               if name in upstream.headers}
    return Response(upstream.content, status_code=upstream.status_code, headers=headers,
                    media_type=upstream.headers.get("content-type"))


WEB_OUT = config.ROOT / "web" / "out"


def mount_web(target: FastAPI, web_out: Path) -> None:
    """Serve the compiled UI, or a page that says how to build it. Call after the API routes."""
    if web_out.is_dir():
        target.mount("/", StaticFiles(directory=web_out, html=True), name="web")
        return

    @target.get("/", response_class=HTMLResponse)
    async def web_not_built() -> HTMLResponse:
        return HTMLResponse(
            "<!doctype html><meta charset=utf-8><title>ARCO</title>"
            "<body style='font:16px system-ui;margin:40px'><h1>La web no está compilada</h1>"
            "<p>El hub está corriendo, pero falta generar la interfaz:</p>"
            "<pre>cd web\nnpm ci\nnpm run build</pre>"
            "<p>Después reinicia el hub. La API y <code>/events</code> ya funcionan.</p>",
            status_code=503,
        )


mount_web(app, WEB_OUT)
