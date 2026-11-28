"""Self-hosted CAPTCHA (#91): challenges, single use, expiry, purposes, limits and the login order."""
import base64
import os
import re
import stat
import xml.etree.ElementTree as ET

import httpx
import pyotp
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from attacks import client as attack_client
from common import config, events
from hub import app as hub
from node import captcha as cap
from node.app import create_local_app

PASSWORD = "synthetic-test-password"
SVG = "{http://www.w3.org/2000/svg}"


def answer_of(store: cap.Captcha, challenge_id: str) -> str:
    """Test-only peek at the server's answer (never exposed by the API)."""
    return store._challenges[cap._digest(challenge_id)].answer.decode()


@pytest.fixture
def store():
    clock = [1800000000.0]
    return cap.Captcha(clock=lambda: clock[0]), clock


def code(fn, *args) -> str:
    with pytest.raises(HTTPException) as exc:
        fn(*args)
    return exc.value.detail


# ---------------------------------------------------------------- the store
def test_correct_answer_passes_once_and_ignores_case_and_spaces(store):
    s, _ = store
    issued = s.issue("login", "imagen", "c")
    assert len(base64.urlsafe_b64decode(issued["challenge_id"] + "==")) >= 16  # >= 128 bits
    assert issued["kind"] == "imagen" and issued["expires_in"] == 120 and issued["prompt"]
    answer = answer_of(s, issued["challenge_id"])
    s.check(issued["challenge_id"], " ".join(answer.lower()), "login")
    assert code(s.check, issued["challenge_id"], answer, "login") == "CAPTCHA_USED"


def test_wrong_answer_is_invalid_and_still_consumes_the_challenge(store):
    s, _ = store
    issued = s.issue("login", "imagen", "c")
    answer = answer_of(s, issued["challenge_id"])
    assert code(s.check, issued["challenge_id"], "WRONG", "login") == "CAPTCHA_INVALID"
    assert code(s.check, issued["challenge_id"], answer, "login") == "CAPTCHA_USED"


def test_expired_challenge(store):
    s, clock = store
    issued = s.issue("login", "imagen", "c")
    answer = answer_of(s, issued["challenge_id"])
    clock[0] += 120
    assert code(s.check, issued["challenge_id"], answer, "login") == "CAPTCHA_EXPIRED"
    assert code(s.check, issued["challenge_id"], answer, "login") == "CAPTCHA_USED"


def test_missing_or_unknown_challenge(store):
    s, _ = store
    assert code(s.check, None, None, "login") == "CAPTCHA_REQUIRED"
    assert code(s.check, "x" * 32, "ABCDE", "login") == "CAPTCHA_USED"
    issued = s.issue("login", "imagen", "c")
    answer = answer_of(s, issued["challenge_id"])
    assert code(s.check, issued["challenge_id"], None, "login") == "CAPTCHA_REQUIRED"
    assert code(s.check, issued["challenge_id"], answer, "login") == "CAPTCHA_USED"  # presented = spent


@pytest.mark.parametrize("issued_for,used_for", [("tracker", "login"), ("login", "tracker")])
def test_a_challenge_only_serves_its_own_purpose(store, issued_for, used_for):
    s, _ = store
    issued = s.issue(issued_for, "imagen", "c")
    answer = answer_of(s, issued["challenge_id"])
    assert code(s.check, issued["challenge_id"], answer, used_for) == "CAPTCHA_USED"
    assert code(s.check, issued["challenge_id"], answer, issued_for) == "CAPTCHA_USED"


def test_text_alternative_accepts_digits_or_words(store):
    s, _ = store
    for _ in range(4):
        issued = s.issue("login", "texto", f"c{_}")
        assert issued["image"] is None
        m = re.fullmatch(r"¿Cuánto es (\w+) (más|menos) (\w+)\?", issued["prompt"])
        a, b = cap._WORDS.index(m[1]), cap._WORDS.index(m[3])
        result = a + b if m[2] == "más" else a - b
        assert result >= 0 and answer_of(s, issued["challenge_id"]) == str(result)
        given = cap._WORDS[result].upper() if _ % 2 else f" {result} "
        s.check(issued["challenge_id"], given, "login")


def test_issuance_limit_per_client_is_stricter_for_text(store):
    s, clock = store
    for _ in range(20):
        s.issue("login", "imagen", "bot")
    with pytest.raises(HTTPException) as exc:
        s.issue("login", "imagen", "bot")
    assert exc.value.status_code == 429 and exc.value.detail == "RATE_LIMIT"
    assert 1 <= int(exc.value.headers["Retry-After"]) <= 60
    s.issue("login", "imagen", "someone-else")  # one client doesn't block the rest
    for _ in range(5):
        s.issue("login", "texto", "bot")
    assert code(s.issue, "login", "texto", "bot") == "RATE_LIMIT"
    clock[0] += 60
    s.issue("login", "imagen", "bot")
    assert code(s.issue, "login", "texto", "bot") == "RATE_LIMIT"  # 5 per 300 s
    clock[0] += 240
    s.issue("login", "texto", "bot")


def test_memory_is_capped_and_purged(store):
    s, clock = store
    s.max_live, s.max_clients = 3, 4
    for i in range(3):
        s.issue("login", "imagen", f"c{i}")
    assert code(s.issue, "login", "imagen", "c9") == "RATE_LIMIT"  # cap across all clients
    assert len(s._challenges) == 3
    clock[0] += cap.TTL + cap.GRACE
    s.issue("login", "imagen", "c3")  # expired ones were purged
    assert len(s._challenges) == 1 and len(s._issued) == 1
    s.max_live = 10
    for i in range(4, 7):
        s.issue("login", "imagen", f"c{i}")
    assert code(s.issue, "login", "imagen", "c7") == "RATE_LIMIT"  # too many distinct clients


def test_verify_gives_a_single_use_pass_for_its_purpose(store):
    s, clock = store
    issued = s.issue("tracker", "imagen", "c")
    result = s.verify(issued["challenge_id"], answer_of(s, issued["challenge_id"]), "tracker")
    assert result["expires_in"] == 120 and len(result["pass"]) >= 32
    assert s.consume_pass(result["pass"], "login") is False  # wrong purpose, and now spent
    assert s.consume_pass(result["pass"], "tracker") is False
    for kept in (True, False):
        issued = s.issue("tracker", "imagen", "c")
        token = s.verify(issued["challenge_id"], answer_of(s, issued["challenge_id"]), "tracker")["pass"]
        if not kept:
            clock[0] += 120
        assert s.consume_pass(token, "tracker") is kept
        assert s.consume_pass(token, "tracker") is False
    assert s.consume_pass(None, "tracker") is False and s.consume_pass("forged", "tracker") is False
    bad = s.issue("tracker", "imagen", "c")
    assert code(s.verify, bad["challenge_id"], "WRONG", "tracker") == "CAPTCHA_INVALID"
    assert s._passes == {}


# ---------------------------------------------------------------- the image
def test_svg_never_carries_the_answer_in_its_markup():
    for _ in range(200):
        answer = "".join(cap.secrets.choice(cap.ALPHABET) for _ in range(5))
        uri = cap.render_svg(answer)
        assert uri.startswith("data:image/svg+xml;base64,")
        markup = base64.b64decode(uri.split(",", 1)[1]).decode()
        root = ET.fromstring(markup)
        tags = {el.tag.removeprefix(SVG) for el in root.iter()}
        assert tags <= {"svg", "rect", "path", "circle"}  # no <text>, <title>, <desc>, <use>, <style>
        assert "<!--" not in markup and "<text" not in markup
        attrs = set().union(*(el.attrib for el in root.iter()))
        assert not attrs & {"id", "class", "aria-label", "data-answer"}
        paths = [el for el in root.iter(SVG + "path")]
        assert len({tuple(sorted(p.attrib)) for p in paths}) == 1  # glyph and noise strokes look alike
        strokes = sum(len(cap.GLYPHS[c]) for c in answer)
        assert len(paths) >= strokes + 8  # noise strokes are mixed in
        runs = re.findall(r"[A-Za-z0-9]+", markup)
        assert not any(answer in run.upper() for run in runs)
    assert cap.render_svg("AAAAA") != cap.render_svg("AAAAA")


# ---------------------------------------------------------------- through the node API
@pytest.fixture
def node_api(arco, monkeypatch):
    app = create_local_app("sejuve", arco["nodes"]["sejuve"])
    clock = [1800000000]
    app.state.auth.clock = app.state.captcha.clock = lambda: clock[0]
    seed = app.state.auth.create("operator", PASSWORD, "operador_tramite", [])
    sent: list[dict] = []
    monkeypatch.setattr(events, "emit", lambda **fields: sent.append(fields))
    client = TestClient(app)

    def challenge(purpose="login", kind="imagen"):
        body = client.post("/api/captcha/challenge", json={"purpose": purpose, "kind": kind}).json()
        return body["challenge_id"], answer_of(app.state.captcha, body["challenge_id"])

    def login(captcha=None, **changes):
        body = {"username": "operator", "password": PASSWORD, "totp": pyotp.TOTP(seed).at(clock[0]),
                **changes}
        if captcha:
            body |= {"captcha_id": captcha[0], "captcha_answer": captcha[1]}
        return client.post("/api/auth/login", json=body)

    def failures():
        with app.state.auth.db() as db:
            row = db.execute("SELECT failures FROM attempts WHERE name='operator'").fetchone()
        return row[0] if row else 0

    return {"app": app, "client": client, "clock": clock, "challenge": challenge, "login": login,
            "failures": failures, "events": sent, "node": arco["nodes"]["sejuve"]}


def test_challenge_endpoint_shape_and_no_answer_in_response(node_api):
    client, app = node_api["client"], node_api["app"]
    resp = client.post("/api/captcha/challenge", json={"purpose": "login"})
    body = resp.json()
    assert resp.status_code == 200 and set(body) == {"challenge_id", "kind", "image", "prompt", "expires_in"}
    assert body["kind"] == "imagen" and body["image"].startswith("data:image/svg+xml;base64,")
    assert answer_of(app.state.captcha, body["challenge_id"]) not in resp.text.split('"image"')[0]
    text = client.post("/api/captcha/challenge", json={"purpose": "tracker", "kind": "texto"}).json()
    assert text["image"] is None and text["prompt"].startswith("¿Cuánto es ")
    for bad in ({"purpose": "admin"}, {"purpose": "login", "kind": "audio"}, {"purpose": "login", "x": 1}):
        assert client.post("/api/captcha/challenge", json=bad).status_code == 422


def test_login_requires_the_captcha_by_default(node_api):
    assert node_api["app"].state.captcha.automation_key is None
    resp = node_api["login"]()
    assert resp.status_code == 400 and resp.json() == {"detail": "CAPTCHA_REQUIRED"}
    assert node_api["failures"]() == 0
    assert node_api["login"](node_api["challenge"]()).status_code == 200


def test_wrong_captcha_never_reaches_credentials_or_the_lockout(node_api):
    login, challenge, failures = node_api["login"], node_api["challenge"], node_api["failures"]
    for _ in range(8):  # more than the 5 that lock an account
        cid, _answer = challenge()
        resp = login((cid, "WRONG"), password="synthetic-wrong-password")
        assert resp.status_code == 400 and resp.json()["detail"] == "CAPTCHA_INVALID"
    assert failures() == 0
    assert login(challenge()).status_code == 200


def test_captcha_is_spent_even_when_credentials_fail(node_api):
    login, challenge, failures = node_api["login"], node_api["challenge"], node_api["failures"]
    solved = challenge()
    assert login(solved, password="synthetic-wrong-password").status_code == 401
    assert failures() == 1
    resp = login(solved)
    assert resp.status_code == 400 and resp.json()["detail"] == "CAPTCHA_USED"
    assert failures() == 1


def test_locked_account_answers_the_same_captcha_error_as_any_other(node_api):
    login, challenge = node_api["login"], node_api["challenge"]
    for attempt in range(5):
        assert login(challenge(), password="synthetic-wrong-password").status_code == (429 if attempt == 4 else 401)
    for user in ("operator", "unknownuser"):  # locked, or not even an account: same CAPTCHA answer
        resp = login((challenge()[0], "WRONG"), username=user)
        assert resp.status_code == 400 and resp.json()["detail"] == "CAPTCHA_INVALID"
    locked = login(challenge())
    assert locked.status_code == 429 and locked.json()["detail"] == "LOGIN_LOCKED"


def test_login_expired_and_cross_purpose_challenges(node_api):
    login, challenge, clock = node_api["login"], node_api["challenge"], node_api["clock"]
    assert login(challenge("tracker")).json()["detail"] == "CAPTCHA_USED"
    solved = challenge()
    clock[0] += 120
    assert login(solved).json()["detail"] == "CAPTCHA_EXPIRED"
    assert node_api["failures"]() == 0


def test_verify_endpoint_and_events_carry_no_secrets(node_api):
    client, challenge = node_api["client"], node_api["challenge"]
    cid, answer = challenge("tracker")
    resp = client.post("/api/captcha/verify", json={"challenge_id": cid, "answer": answer, "purpose": "tracker"})
    assert resp.status_code == 200 and set(resp.json()) == {"pass", "expires_in"}
    assert node_api["app"].state.captcha.consume_pass(resp.json()["pass"], "tracker") is True
    again = client.post("/api/captcha/verify", json={"challenge_id": cid, "answer": answer, "purpose": "tracker"})
    assert again.status_code == 400 and again.json()["detail"] == "CAPTCHA_USED"
    login_one = challenge("login")
    assert client.post("/api/captcha/verify", json={"challenge_id": login_one[0], "answer": login_one[1],
                                                    "purpose": "login"}).status_code == 422
    wrong_cid, wrong_answer = challenge()
    node_api["login"]((wrong_cid, "WRONG"))
    reasons = [e["reason"] for e in node_api["events"]]
    assert "CAPTCHA_USED" in reasons and "CAPTCHA_INVALID" in reasons
    dump = str(node_api["events"]) + str(node_api["node"].audit.entries())
    for secret in (cid, cid[:8], answer, wrong_cid, wrong_answer, "operator"):
        assert secret not in dump


def test_422_does_not_echo_the_captcha_answer(node_api):
    resp = node_api["login"](("A" * 32, "SYNTHETICANSWER" * 3))
    assert resp.status_code == 422 and "SYNTHETICANSWER" not in resp.text
    assert {e["loc"][-1] for e in resp.json()["detail"]} == {"captcha_answer"}


def test_issuance_limit_through_the_api(node_api):
    client = node_api["client"]
    for _ in range(5):
        assert client.post("/api/captcha/challenge", json={"purpose": "login", "kind": "texto"}).status_code == 200
    resp = client.post("/api/captcha/challenge", json={"purpose": "login", "kind": "texto"})
    assert resp.status_code == 429 and resp.json() == {"detail": "RATE_LIMIT"} and "retry-after" in resp.headers
    other = client.post("/api/captcha/challenge", json={"purpose": "login", "kind": "texto"},
                        headers={"x-arco-client": "203.0.113.7"})  # what the hub sets per browser
    assert other.status_code == 200


# ---------------------------------------------------------------- the automation exemption
def test_exemption_is_off_unless_the_process_starts_with_it(arco, monkeypatch):
    monkeypatch.delenv(cap.AUTOMATION_ENV, raising=False)
    path = cap.automation_key_path("sejuve")
    path.write_text("stale-key-from-an-earlier-run")
    app = create_local_app("sejuve", arco["nodes"]["sejuve"])
    assert app.state.captcha.automation_key is None and not path.exists()
    assert app.state.captcha.automation_ok("stale-key-from-an-earlier-run") is False
    assert app.state.captcha.automation_ok("") is False and app.state.captcha.automation_ok(None) is False
    monkeypatch.setenv(cap.AUTOMATION_ENV, "true")  # only exactly "1" turns it on
    assert create_local_app("sejuve", arco["nodes"]["sejuve"]).state.captcha.automation_key is None


def test_exemption_key_is_private_and_only_works_with_the_header(arco, monkeypatch, capsys):
    monkeypatch.setenv(cap.AUTOMATION_ENV, "1")
    app = create_local_app("sejuve", arco["nodes"]["sejuve"])
    assert "exención de CAPTCHA" in capsys.readouterr().err  # announced at startup
    path = cap.automation_key_path("sejuve")
    key = path.read_text()
    assert key == app.state.captcha.automation_key and len(key) >= 32
    if os.name == "posix":
        assert stat.S_IMODE(path.stat().st_mode) == 0o600
    seed = app.state.auth.create("operator", PASSWORD, "operador_tramite", [])
    client = TestClient(app)
    body = {"username": "operator", "password": PASSWORD, "totp": pyotp.TOTP(seed).now()}
    assert client.post("/api/auth/login", json=body, headers={"x-arco-automation": key[:-1] + "x"}
                       ).json()["detail"] == "CAPTCHA_REQUIRED"
    assert client.post("/api/auth/login", json=body).json()["detail"] == "CAPTCHA_REQUIRED"
    assert client.post("/api/auth/login", json=body, headers={"x-arco-automation": key}).status_code == 200
    assert attack_client.automation_headers("sejuve") == {"x-arco-automation": key}
    monkeypatch.setattr(config, "DATA_DIR", config.DATA_DIR / "nowhere")
    assert attack_client.automation_headers("sejuve") == {}


def test_hub_never_forwards_the_exemption_header_and_sets_the_client(monkeypatch):
    seen: list[httpx.Request] = []

    def handler(request):
        seen.append(request)
        return httpx.Response(400, json={"detail": "CAPTCHA_REQUIRED"})

    monkeypatch.setattr(hub, "_upstream_client",
                        lambda: httpx.AsyncClient(transport=httpx.MockTransport(handler)))
    resp = TestClient(hub.app).post("/api/officer/auth/login", json={"username": "x"},
                                    headers={"X-ARCO-Automation": "guess", "X-ARCO-Client": "spoofed"})
    assert resp.status_code == 400 and resp.json()["detail"] == "CAPTCHA_REQUIRED"
    (sent,) = seen
    assert "x-arco-automation" not in sent.headers
    assert sent.headers["x-arco-client"] == "testclient"
    TestClient(hub.app).post("/api/officer/captcha/challenge", json={"purpose": "login"})
    assert str(seen[-1].url).endswith("/api/captcha/challenge") and seen[-1].method == "POST"
