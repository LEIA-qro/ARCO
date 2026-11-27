"""Demo hub: serves the UI, relays node events as one SSE stream, proxies the officer API (C1, C2).

Run: python -m uvicorn hub.app:app --host 127.0.0.1 --port 8787
TODO(Diego Pasaye): security headers middleware (C31).
The UI is the static build of web/ (see web/STACK.md): run `npm run build` in web/ first,
or install a prebuilt one without Node: `python scripts/get_web.py`.
"""
import asyncio
import json
from collections import deque

import httpx
from fastapi import FastAPI, Request, Response
from fastapi.responses import HTMLResponse, StreamingResponse
from fastapi.staticfiles import StaticFiles

from common import config
from common.schemas import HubEvent

app = FastAPI(title="ARCO hub")
_history: deque = deque(maxlen=500)
_subscribers: set[asyncio.Queue] = set()


@app.post("/internal/event")
async def internal_event(event: HubEvent) -> dict:
    data = event.model_dump()
    _history.append(data)
    for queue in list(_subscribers):
        queue.put_nowait(data)
    return {"ok": True}


@app.get("/events")
async def events(request: Request) -> StreamingResponse:
    queue: asyncio.Queue = asyncio.Queue()
    _subscribers.add(queue)

    async def stream():
        try:
            for data in list(_history):
                yield f"data: {json.dumps(data, ensure_ascii=False)}\n\n"
            while not await request.is_disconnected():
                try:
                    data = await asyncio.wait_for(queue.get(), timeout=15)
                    yield f"data: {json.dumps(data, ensure_ascii=False)}\n\n"
                except asyncio.TimeoutError:
                    yield ": ping\n\n"
        finally:
            _subscribers.discard(queue)

    return StreamingResponse(stream(), media_type="text/event-stream",
                             headers={"Cache-Control": "no-store"})


@app.api_route("/api/officer/{path:path}", methods=["GET", "POST"])
async def officer_proxy(path: str, request: Request) -> Response:
    async with httpx.AsyncClient(timeout=10) as client:
        upstream = await client.request(request.method, f"{config.local_url('sejuve')}/api/{path}",
                                        content=await request.body(),
                                        headers={"content-type": request.headers.get("content-type", "application/json")})
    return Response(upstream.content, status_code=upstream.status_code,
                    media_type=upstream.headers.get("content-type"))


WEB_OUT = config.ROOT / "web" / "out"

if WEB_OUT.is_dir():
    app.mount("/", StaticFiles(directory=WEB_OUT, html=True), name="web")
else:
    @app.get("/", response_class=HTMLResponse)
    async def web_not_built() -> HTMLResponse:
        return HTMLResponse(
            "<!doctype html><meta charset=utf-8><title>ARCO</title>"
            "<body style='font:16px system-ui;margin:40px'><h1>La web no está compilada</h1>"
            "<p>El hub está corriendo, pero falta la interfaz. Sin Node:</p>"
            "<pre>python scripts/get_web.py\npython scripts/get_web.py --from E:\\arco-web.zip   (USB)</pre>"
            "<p>Con Node:</p><pre>cd web\nnpm ci\nnpm run build</pre>"
            "<p>Después reinicia el hub. La API y <code>/events</code> ya funcionan.</p>",
            status_code=503,
        )
