"""Demo hub: serves the UI, relays node events as one SSE stream, proxies the officer API (C1, C2).

Run: python -m uvicorn hub.app:app --host 127.0.0.1 --port 8787
TODO(Diego Pasaye): security headers middleware (C31).
TODO(Felipe): everything under ui/.
"""
import asyncio
import json
from collections import deque

import httpx
from fastapi import FastAPI, Request, Response
from fastapi.responses import StreamingResponse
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


app.mount("/", StaticFiles(directory=config.ROOT / "ui", html=True), name="ui")
