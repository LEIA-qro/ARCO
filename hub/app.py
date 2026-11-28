"""Demo hub: serves the UI, relays node events as one SSE stream, proxies the officer API (C1, C2).

Run: python -m uvicorn hub.app:app --host 127.0.0.1 --port 8787 --no-proxy-headers
(run_all.py does; without the flag uvicorn would take the client address from X-Forwarded-For
sent by any local caller. Behind a proxy, see common/relay.py.)
Security headers middleware: common/headers.py (C31, issue #21).
The UI is the static build of web/ (see web/STACK.md): run `npm run build` in web/ first.
"""
import asyncio
import json
from collections import deque
from pathlib import Path
from urllib.parse import quote

import httpx
from fastapi import FastAPI, Request, Response
from fastapi.responses import HTMLResponse, JSONResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from common import config, headers, relay
from common.schemas import HubEvent

app = FastAPI(title="ARCO hub")
headers.add_security_headers(app, csp=headers.hub_csp)
_history: deque = deque(maxlen=500)
_subscribers: set[asyncio.Queue] = set()
SUBSCRIBER_QUEUE_MAX = 500  # per SSE client; a client that stops reading can't grow memory past this
PING_SECONDS = 15
UPSTREAM_TIMEOUT = 10
# Response headers of the SEJUVE local API that the officer UI needs (node/app.py · local_denial).
FORWARDED_RESPONSE_HEADERS = ("retry-after", "x-arco-tx-id", "www-authenticate")


@app.post("/internal/event")
async def internal_event(event: HubEvent) -> dict:
    data = event.model_dump()
    _history.append(data)
    for queue in list(_subscribers):
        if queue.full():  # stalled client: drop its oldest event, never block or fail the publisher
            queue.get_nowait()
        queue.put_nowait(data)
    return {"ok": True}


@app.get("/events")
async def events(request: Request) -> StreamingResponse:
    async def stream():
        # Subscribe and snapshot the history with no await in between: an event is either in the
        # replay or in the queue, never both. Subscribing here (not in the handler) also means a
        # client that goes away before the body starts leaves no queue behind.
        queue: asyncio.Queue = asyncio.Queue(maxsize=SUBSCRIBER_QUEUE_MAX)
        _subscribers.add(queue)
        replay = list(_history)
        try:
            for data in replay:
                yield f"data: {json.dumps(data, ensure_ascii=False)}\n\n"
            while not await request.is_disconnected():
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
                # peer, or what a trusted proxy saw: common/relay.py), and x-arco-relay tells the
                # node it really comes from the hub. So the CAPTCHA limits count per browser.
                headers={"content-type": request.headers.get("content-type", "application/json"),
                         relay.CLIENT_HEADER: relay.client_address(
                             request.client.host if request.client else None,
                             request.headers.get("x-forwarded-for")),
                         relay.RELAY_HEADER: relay.relay_key(),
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
