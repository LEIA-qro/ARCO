"""Hub: event intake, SSE replay, officer proxy and the page shown when web/ isn't built.

Everything runs in one process. The SEJUVE upstream is an httpx.MockTransport: no sockets.
"""
import asyncio
import json

import httpx
import pytest
from fastapi import FastAPI

from hub import app as hub

EVENT = {"ts": 1764259201, "node": "sejuve", "kind": "query_out", "peer": "registro_civil",
         "purpose_code": "SEJUVE-JUVENTUDES-2026", "tx_id": "tx-1", "iso": ["A.5.14"]}


@pytest.fixture(autouse=True)
def clean_hub():
    hub._history.clear()
    hub._subscribers.clear()
    yield
    hub._history.clear()
    hub._subscribers.clear()


def call(method, path, *, app=hub.app, **kwargs):
    async def go():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://hub") as client:
            return await client.request(method, path, **kwargs)
    return asyncio.run(go())


def publish(**overrides):
    return call("POST", "/internal/event", json={**EVENT, **overrides})


class FakeRequest:
    """What the SSE handler needs from a Request: a client that never hangs up."""
    async def is_disconnected(self) -> bool:
        return False


def sse_data(frame: str) -> dict:
    assert frame.startswith("data: ") and frame.endswith("\n\n")
    return json.loads(frame[len("data: "):])


# ---------------------------------------------------------------- POST /internal/event

def test_valid_event_is_accepted_and_stored_with_defaults():
    resp = publish()
    assert resp.status_code == 200 and resp.json() == {"ok": True}
    assert list(hub._history) == [{**EVENT, "decision": None, "reason": None}]


@pytest.mark.parametrize("bad", [
    {"curp": "XXAA050312HQTXXXA1"},   # extra field: the hub is metadata only
    {"kind": "leak"},                 # not in the frozen list of kinds
    {"decision": "maybe"},
    {"ts": "ayer"},
])
def test_invalid_event_is_rejected_and_not_stored(bad):
    assert publish(**bad).status_code == 422
    assert not hub._history


def test_event_without_required_field_is_rejected():
    body = {k: v for k, v in EVENT.items() if k != "node"}
    assert call("POST", "/internal/event", json=body).status_code == 422
    assert not hub._history


def test_history_keeps_only_the_latest_events():
    limit = hub._history.maxlen

    async def go():
        transport = httpx.ASGITransport(app=hub.app)
        async with httpx.AsyncClient(transport=transport, base_url="http://hub") as client:
            for i in range(limit + 5):
                await client.post("/internal/event", json={**EVENT, "tx_id": f"tx-{i}"})
    asyncio.run(go())
    assert len(hub._history) == limit
    assert hub._history[0]["tx_id"] == "tx-5" and hub._history[-1]["tx_id"] == f"tx-{limit + 4}"


# ---------------------------------------------------------------- GET /events

def test_sse_replays_history_then_streams_live_events_once():
    async def go():
        for i in (1, 2):
            await hub.internal_event(hub.HubEvent(**{**EVENT, "tx_id": f"tx-{i}"}))
        resp = await hub.events(FakeRequest())
        assert resp.media_type == "text/event-stream"
        assert resp.headers["cache-control"] == "no-store"
        frames = resp.body_iterator
        replay = [sse_data(await anext(frames)) for _ in range(2)]
        assert len(hub._subscribers) == 1
        await hub.internal_event(hub.HubEvent(**{**EVENT, "tx_id": "tx-3", "kind": "allow"}))
        live = sse_data(await asyncio.wait_for(anext(frames), timeout=1))
        (queue,) = hub._subscribers
        assert queue.empty()  # tx-3 arrived exactly once
        await frames.aclose()
        return replay, live
    replay, live = asyncio.run(go())
    assert [e["tx_id"] for e in replay] == ["tx-1", "tx-2"]
    assert live["tx_id"] == "tx-3" and live["kind"] == "allow"
    assert not hub._subscribers  # closing the stream unsubscribes


def test_sse_event_racing_the_subscription_arrives_exactly_once():
    """An event published while a client is connecting is neither lost nor sent twice:
    subscribing and copying the history happen with no await in between."""
    async def go():
        await hub.internal_event(hub.HubEvent(**{**EVENT, "tx_id": "old"}))
        resp = await hub.events(FakeRequest())
        frames = resp.body_iterator
        first = asyncio.ensure_future(anext(frames))
        await asyncio.sleep(0)  # the generator is running: subscribed, history copied
        await hub.internal_event(hub.HubEvent(**{**EVENT, "tx_id": "racer"}))
        seen = [sse_data(await asyncio.wait_for(first, timeout=1))["tx_id"]]
        seen.append(sse_data(await asyncio.wait_for(anext(frames), timeout=1))["tx_id"])
        (queue,) = hub._subscribers
        leftover = queue.qsize()
        await frames.aclose()
        return seen, leftover
    seen, leftover = asyncio.run(go())
    assert seen == ["old", "racer"] and leftover == 0


def test_sse_event_published_before_the_stream_starts_is_not_duplicated():
    """The response exists but its body hasn't started: the event must come from the replay only."""
    async def go():
        resp = await hub.events(FakeRequest())
        assert not hub._subscribers  # nothing is registered until the body is consumed
        await hub.internal_event(hub.HubEvent(**EVENT))
        frames = resp.body_iterator
        first = sse_data(await anext(frames))
        (queue,) = hub._subscribers
        pending = queue.qsize()
        await frames.aclose()
        return first, pending
    first, pending = asyncio.run(go())
    assert first["tx_id"] == "tx-1" and pending == 0


def test_sse_pings_when_idle(monkeypatch):
    monkeypatch.setattr(hub, "PING_SECONDS", 0.01)

    async def go():
        frames = (await hub.events(FakeRequest())).body_iterator
        frame = await asyncio.wait_for(anext(frames), timeout=1)
        await frames.aclose()
        return frame
    assert asyncio.run(go()) == ": ping\n\n"


def test_sse_stream_ends_and_unsubscribes_when_the_client_disconnects(monkeypatch):
    monkeypatch.setattr(hub, "PING_SECONDS", 0.01)

    class Leaving:
        calls = 0

        async def is_disconnected(self) -> bool:
            self.calls += 1
            return self.calls > 1

    async def go():
        return [frame async for frame in (await hub.events(Leaving())).body_iterator]
    assert asyncio.run(go()) == [": ping\n\n"]
    assert not hub._subscribers


def test_stalled_subscriber_is_bounded_and_keeps_the_newest_events(monkeypatch):
    monkeypatch.setattr(hub, "SUBSCRIBER_QUEUE_MAX", 3)

    async def go():
        frames = (await hub.events(FakeRequest())).body_iterator
        task = asyncio.ensure_future(anext(frames))  # subscribes, then waits on an empty queue
        await asyncio.sleep(0)
        await hub.internal_event(hub.HubEvent(**{**EVENT, "tx_id": "tx-0"}))
        await task  # the client reads tx-0 and then stops reading
        for i in range(1, 11):
            assert await hub.internal_event(hub.HubEvent(**{**EVENT, "tx_id": f"tx-{i}"})) == {"ok": True}
        (queue,) = hub._subscribers
        queued = [queue.get_nowait()["tx_id"] for _ in range(queue.qsize())]
        await frames.aclose()
        return queued
    assert asyncio.run(go()) == ["tx-8", "tx-9", "tx-10"]
    assert len(hub._history) == 11  # the history still has everything for a reconnect


# ---------------------------------------------------------------- /api/officer/{path}

@pytest.fixture
def upstream(monkeypatch):
    """Replace the SEJUVE local API. Set `reply` to a Response or to an exception to raise."""
    state = {"requests": [], "reply": httpx.Response(200, json={"ok": True})}

    def handler(request: httpx.Request) -> httpx.Response:
        state["requests"].append(request)
        if isinstance(state["reply"], Exception):
            raise state["reply"]
        return state["reply"]

    monkeypatch.setattr(hub, "_upstream_client",
                        lambda: httpx.AsyncClient(transport=httpx.MockTransport(handler)))
    return state


def test_proxy_forwards_the_callers_content_type_as_is(upstream):
    upstream["reply"] = httpx.Response(200, json={})
    call("POST", "/api/officer/verify", content=b"folio=x", headers={"content-type": "text/plain"})
    (sent,) = upstream["requests"]
    assert sent.headers["content-type"] == "text/plain" and sent.content == b"folio=x"


def test_proxy_forwards_post_method_body_and_content_type(upstream):
    upstream["reply"] = httpx.Response(200, json={"folio": "SEJ-2026-3f9a1c7e5b2d", "results": {}})
    body = {"folio": "SEJ-2026-3f9a1c7e5b2d", "curp": "XXAA050312HQTXXXA1"}
    resp = call("POST", "/api/officer/verify", json=body, headers={"Authorization": "Bearer synthetic-session"})
    (sent,) = upstream["requests"]
    assert sent.method == "POST"
    assert str(sent.url) == "http://127.0.0.1:8001/api/verify"
    assert json.loads(sent.content) == body
    assert sent.headers["content-type"] == "application/json"
    assert sent.headers["authorization"] == "Bearer synthetic-session"
    assert resp.status_code == 200
    assert resp.headers["content-type"] == "application/json"
    assert resp.json() == {"folio": "SEJ-2026-3f9a1c7e5b2d", "results": {}}


def test_proxy_forwards_get_and_query_string(upstream):
    upstream["reply"] = httpx.Response(200, json=[])
    resp = call("GET", "/api/officer/audit?limit=5&tx_id=abc")
    (sent,) = upstream["requests"]
    assert sent.method == "GET"
    assert str(sent.url) == "http://127.0.0.1:8001/api/audit?limit=5&tx_id=abc"
    assert resp.status_code == 200 and resp.json() == []


def test_proxy_relays_upstream_status_content_type_and_denial_headers(upstream):
    upstream["reply"] = httpx.Response(
        429, json={"detail": "RATE_LIMIT"},
        headers={"Retry-After": "42", "X-ARCO-Tx-Id": "tx-9", "X-Internal": "no"})
    resp = call("POST", "/api/officer/verify", json={})
    assert resp.status_code == 429
    assert resp.json() == {"detail": "RATE_LIMIT"}
    assert resp.headers["retry-after"] == "42"
    assert resp.headers["x-arco-tx-id"] == "tx-9"
    assert "x-internal" not in resp.headers


def test_proxy_relays_non_json_content_type_and_bytes(upstream):
    upstream["reply"] = httpx.Response(503, content=b"\x00\x01zip", headers={"content-type": "application/zip"})
    resp = call("GET", "/api/officer/evidence")
    assert resp.status_code == 503
    assert resp.headers["content-type"] == "application/zip"
    assert resp.content == b"\x00\x01zip"


@pytest.mark.parametrize("error, status, code", [
    (httpx.ConnectError("All connection attempts failed"), 502, "upstream_unavailable"),
    (httpx.RemoteProtocolError("Server disconnected"), 502, "upstream_unavailable"),
    (httpx.ConnectTimeout("timed out"), 504, "upstream_timeout"),
    (httpx.ReadTimeout("timed out"), 504, "upstream_timeout"),
])
def test_proxy_upstream_failure_gives_a_stable_json_error(upstream, error, status, code):
    upstream["reply"] = error
    resp = call("POST", "/api/officer/verify", json={"curp": "XXAA050312HQTXXXA1"})
    assert resp.status_code == status
    assert resp.headers["content-type"] == "application/json"
    body = resp.json()
    assert set(body) == {"error", "detail", "message"}
    assert body["error"] == code and body["detail"] == code.upper()
    for leak in ("127.0.0.1", "8001", "http", "Traceback", "httpx", str(error), "XXAA"):
        assert leak not in resp.text


@pytest.mark.parametrize("raw, decoded", [
    ("/api/officer/../../docs", "/api/officer/../../docs"),
    ("/api/officer/%2E%2E/%2E%2E/docs", "/api/officer/../../docs"),
    ("/api/officer/..%2F..%2Fdocs", "/api/officer/../../docs"),
    ("/api/officer/./verify", "/api/officer/./verify"),
])
def test_proxy_never_leaves_the_upstream_api_prefix(upstream, raw, decoded):
    """Sent as a bare ASGI scope, the way uvicorn delivers it: an httpx client would resolve the dots itself."""
    async def go():
        sent: list[dict] = []

        async def receive():
            return {"type": "http.request", "body": b"", "more_body": False}

        async def send(message):
            sent.append(message)

        scope = {"type": "http", "asgi": {"version": "3.0"}, "http_version": "1.1", "method": "GET",
                 "scheme": "http", "path": decoded, "raw_path": raw.encode(), "query_string": b"",
                 "headers": [], "server": ("hub", 80), "client": ("127.0.0.1", 1234), "root_path": ""}
        await hub.app(scope, receive, send)
        return sent[0]["status"]
    assert asyncio.run(go()) == 404
    assert upstream["requests"] == []


def test_proxy_keeps_decoded_reserved_characters_inside_the_path(upstream):
    call("GET", "/api/officer/audit%3Fadmin=1%23x")
    (sent,) = upstream["requests"]
    assert sent.url.raw_path == b"/api/audit%3Fadmin%3D1%23x"
    assert sent.url.query == b""


# ---------------------------------------------------------------- / (UI or "not built" page)

def test_root_explains_how_to_build_the_web_when_out_is_missing(tmp_path):
    app = FastAPI()
    hub.mount_web(app, tmp_path / "out")
    resp = call("GET", "/", app=app)
    assert resp.status_code == 503
    assert resp.headers["content-type"].startswith("text/html")
    assert "La web no está compilada" in resp.text and "npm run build" in resp.text


def test_root_serves_the_compiled_web_when_out_exists(tmp_path):
    out = tmp_path / "out"
    out.mkdir()
    (out / "index.html").write_text("<!doctype html><title>ARCO</title>", encoding="utf-8")
    app = FastAPI()
    hub.mount_web(app, out)
    resp = call("GET", "/", app=app)
    assert resp.status_code == 200 and "<title>ARCO</title>" in resp.text


def test_api_routes_win_over_the_static_mount():
    paths = [getattr(route, "path", None) for route in hub.app.routes]
    for api in ("/internal/event", "/events", "/api/officer/{path:path}"):
        assert api in paths
        assert paths.index(api) < len(paths) - 1  # the web mount or fallback is registered last
