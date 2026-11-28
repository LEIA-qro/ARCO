"""CAPTCHA (#91), ALTCHA run by the node: single use, expiry, purposes, limits and the login order."""
import base64
import json
import os
import stat

import altcha
import httpx
import pyotp
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from attacks import client as attack_client
from common import config, events, internal, relay
from hub import app as hub
from node import captcha as cap
from node.app import create_local_app

PASSWORD = "synthetic-test-password"
TEST_COST = 200  # PBKDF2 iterations per attempt: the real COST, but cheap enough for many tests


def solve(issued: dict) -> str:
    """What the browser's <altcha-widget> sends: the challenge plus its proof of work, in base64."""
    challenge = altcha.Challenge.from_dict(issued["challenge"])
    return altcha.Payload(challenge, altcha.solve_challenge(challenge)).to_base64()


def tamper(payload: str, edit) -> str:
    data = json.loads(base64.b64decode(payload))
    edit(data)
    return base64.b64encode(json.dumps(data).encode()).decode()


@pytest.fixture
def store():
    clock = [1800000000.0]
    return cap.Captcha(clock=lambda: clock[0], cost=TEST_COST), clock


def code(fn, *args) -> str:
    with pytest.raises(HTTPException) as exc:
        fn(*args)
    return exc.value.detail


# ---------------------------------------------------------------- the store
def test_solved_challenge_passes_once(store):
    s, _ = store
    issued = s.issue("login", "altcha", "c")
    assert len(base64.urlsafe_b64decode(issued["challenge_id"] + "==")) >= 16  # >= 128 bits
    assert issued["kind"] == "altcha" and issued["expires_in"] == 120
    params = issued["challenge"]["parameters"]
    assert params["algorithm"] == cap.ALGORITHM and params["cost"] == TEST_COST
    assert params["data"] == {"purpose": "login"} and issued["challenge"]["signature"]
    payload = solve(issued)
    s.check(issued["challenge_id"], payload, "login")
    assert code(s.check, issued["challenge_id"], payload, "login") == "CAPTCHA_USED"


def test_the_real_cost_is_the_default():
    assert cap.Captcha().cost == cap.COST == 20_000


def test_wrong_solution_is_invalid_and_still_consumes_the_challenge(store):
    s, _ = store
    issued = s.issue("login", "altcha", "c")
    payload = solve(issued)
    wrong = tamper(payload, lambda d: d["solution"].update(counter=d["solution"]["counter"] + 1))
    assert code(s.check, issued["challenge_id"], wrong, "login") == "CAPTCHA_INVALID"
    assert code(s.check, issued["challenge_id"], payload, "login") == "CAPTCHA_USED"


@pytest.mark.parametrize("bad", ["", "x", "bm8=", "%%%", "e30=", "A" * 4000])
def test_garbage_is_invalid(store, bad):
    s, _ = store
    issued = s.issue("login", "altcha", "c")
    expected = "CAPTCHA_REQUIRED" if not bad else "CAPTCHA_INVALID"
    assert code(s.check, issued["challenge_id"], bad, "login") == expected


def test_a_payload_only_serves_its_own_challenge(store):
    """A solved payload can't be replayed on another challenge, even one for the same purpose."""
    s, _ = store
    first, second = s.issue("login", "altcha", "c"), s.issue("login", "altcha", "c")
    assert code(s.check, second["challenge_id"], solve(first), "login") == "CAPTCHA_INVALID"


def test_altered_or_foreign_challenges_fail_the_signature(store):
    s, _ = store
    issued = s.issue("login", "altcha", "c")
    payload = solve(issued)
    # change what was signed (purpose, cost) but keep the signature: the HMAC no longer matches
    for edit in (lambda d: d["challenge"]["parameters"].update(data={"purpose": "tracker"}),
                 lambda d: d["challenge"]["parameters"].update(cost=1)):
        again = s.issue("login", "altcha", "c")
        forged = tamper(solve(again), edit)
        assert code(s.check, again["challenge_id"], forged, "login") == "CAPTCHA_INVALID"
    # a challenge signed by another node (another process, another key) is never accepted
    other = cap.Captcha(cost=TEST_COST).issue("login", "altcha", "c")
    foreign = tamper(solve(other), lambda d: d["challenge"].update(signature=issued["challenge"]["signature"]))
    assert code(s.check, issued["challenge_id"], foreign, "login") == "CAPTCHA_INVALID"
    assert code(s.check, issued["challenge_id"], payload, "login") == "CAPTCHA_USED"


def test_expired_challenge(store):
    s, clock = store
    issued = s.issue("login", "altcha", "c")
    payload = solve(issued)
    clock[0] += 120
    assert code(s.check, issued["challenge_id"], payload, "login") == "CAPTCHA_EXPIRED"
    assert code(s.check, issued["challenge_id"], payload, "login") == "CAPTCHA_USED"


def test_altcha_expiry_is_checked_too(store, monkeypatch):
    """Even if our clock were wrong, ALTCHA's own signed `expiresAt` refuses a stale payload."""
    s, _ = store
    issued = s.issue("login", "altcha", "c")
    payload = solve(issued)
    real = cap.time.time
    monkeypatch.setattr(altcha.v2.time, "time", lambda: real() + cap.TTL + 5, raising=False)
    monkeypatch.setattr(cap.time, "time", lambda: real() + cap.TTL + 5)
    assert code(s.check, issued["challenge_id"], payload, "login") in {"CAPTCHA_EXPIRED", "CAPTCHA_INVALID"}


def test_missing_or_unknown_challenge(store):
    s, _ = store
    assert code(s.check, None, None, "login") == "CAPTCHA_REQUIRED"
    assert code(s.check, "x" * 32, "e30=", "login") == "CAPTCHA_USED"
    issued = s.issue("login", "altcha", "c")
    payload = solve(issued)
    assert code(s.check, issued["challenge_id"], None, "login") == "CAPTCHA_REQUIRED"
    assert code(s.check, issued["challenge_id"], payload, "login") == "CAPTCHA_USED"  # presented = spent


@pytest.mark.parametrize("issued_for,used_for", [("tracker", "login"), ("login", "tracker")])
def test_a_challenge_only_serves_its_own_purpose(store, issued_for, used_for):
    s, _ = store
    issued = s.issue(issued_for, "altcha", "c")
    payload = solve(issued)
    assert code(s.check, issued["challenge_id"], payload, used_for) == "CAPTCHA_USED"
    assert code(s.check, issued["challenge_id"], payload, issued_for) == "CAPTCHA_USED"


def test_issuance_limit_per_client(store):
    s, clock = store
    for _ in range(20):
        s.issue("login", "altcha", "bot")
    with pytest.raises(HTTPException) as exc:
        s.issue("login", "altcha", "bot")
    assert exc.value.status_code == 429 and exc.value.detail == "RATE_LIMIT"
    assert 1 <= int(exc.value.headers["Retry-After"]) <= 60
    s.issue("login", "altcha", "someone-else")  # one client doesn't block the rest
    clock[0] += 60
    s.issue("login", "altcha", "bot")
    with pytest.raises(ValueError):
        s.issue("login", "imagen", "bot")  # the old kinds are gone


def test_expired_challenges_stop_counting_but_still_answer_expired(store):
    s, clock = store
    s.max_live = 3
    old = [s.issue("login", "altcha", f"c{i}") for i in range(3)]
    clock[0] += cap.TTL
    s.issue("login", "altcha", "c9")  # purges: the three expired ones no longer take a place
    assert len(s._challenges) == 1 and len(s._expired) == 3
    assert code(s.check, old[0]["challenge_id"], "e30=", "login") == "CAPTCHA_EXPIRED"
    assert code(s.check, old[0]["challenge_id"], "e30=", "login") == "CAPTCHA_USED"  # spent
    assert code(s.check, old[1]["challenge_id"], "e30=", "tracker") == "CAPTCHA_USED"  # other purpose
    clock[0] += cap.GRACE
    s.issue("login", "altcha", "c8")
    assert len(s._expired) == 1  # only c9 is remembered now; the old ones are forgotten
    assert code(s.check, old[2]["challenge_id"], "e30=", "login") == "CAPTCHA_USED"
    s.max_expired = 2
    many = [s.issue("login", "altcha", f"d{i}") for i in range(3)]
    clock[0] += cap.TTL
    s.issue("login", "altcha", "d9")
    assert len(s._expired) == 2  # the remembered ones are capped too
    assert code(s.check, many[0]["challenge_id"], "e30=", "login") in {"CAPTCHA_USED", "CAPTCHA_EXPIRED"}


def test_each_client_holds_a_bounded_number_of_pending_challenges(store):
    s, clock = store
    issued = []
    for _ in range(cap.MAX_PENDING + 3):
        issued.append(s.issue("login", "altcha", "tabs"))
    assert len(s._pending["tabs"]) == cap.MAX_PENDING == len(s._challenges)
    assert code(s.check, issued[0]["challenge_id"], solve(issued[0]), "login") == "CAPTCHA_USED"  # evicted
    s.check(issued[-1]["challenge_id"], solve(issued[-1]), "login")  # the newest still works
    assert len(s._pending["tabs"]) == cap.MAX_PENDING - 1


def test_a_flood_never_denies_a_challenge_to_anyone_else(store):
    """H2: once full, the oldest challenge of the heaviest client goes; nobody gets 429 for it."""
    s, clock = store
    s.max_live = 50
    mine = s.issue("login", "altcha", "legit")
    for i in range(400):  # 40 flooding clients, each within its rate limit
        s.issue("login", "altcha", f"bot{i % 40}")
        clock[0] += 0.05
    assert len(s._challenges) == 50
    assert all(len(p) <= cap.MAX_PENDING for p in s._pending.values())
    s.check(mine["challenge_id"], solve(mine), "login")  # survived the flood
    later = s.issue("login", "altcha", "another")  # and a newcomer still gets one
    s.check(later["challenge_id"], solve(later), "login")


def test_too_many_distinct_clients_is_still_refused(store):
    s, _ = store
    s.max_clients = 4
    for i in range(4):
        s.issue("login", "altcha", f"c{i}")
    assert code(s.issue, "login", "altcha", "c7") == "RATE_LIMIT"


def test_challenge_repr_hides_the_answer():
    entry = cap._Challenge("login", "altcha", b"SECRETANSWER", 1.0, "client-x")
    assert "SECRETANSWER" not in repr(entry) and "client-x" not in repr(entry)
    request = cap.CaptchaVerifyRequest(challenge_id="Z" * 30, answer="HIDDEN", purpose="tracker")
    assert "Z" * 30 not in repr(request) and "HIDDEN" not in repr(request)


def test_the_hmac_key_never_leaves_the_process(store):
    s, _ = store
    issued = s.issue("login", "altcha", "c")
    assert s._hmac_key.hex() not in json.dumps(issued) and len(s._hmac_key) == 32
    assert cap.Captcha()._hmac_key != cap.Captcha()._hmac_key  # one per process, never on disk


def test_failure_reports_are_throttled_and_expiry_is_not_an_incident():
    clock = [1000.0]
    t = cap.FailureThrottle(lambda: clock[0], window=60, global_limit=3)
    assert t.should_report("CAPTCHA_EXPIRED", "a") is False
    assert t.should_report("CAPTCHA_INVALID", "a") is True
    assert t.should_report("CAPTCHA_INVALID", "a") is False  # same client, same minute
    assert t.should_report("CAPTCHA_USED", "b") is True and t.should_report("CAPTCHA_USED", "c") is True
    assert t.should_report("CAPTCHA_USED", "d") is False  # global cap for the minute
    clock[0] += 60
    assert t.should_report("CAPTCHA_INVALID", "a") is True


def test_verify_gives_a_single_use_pass_for_its_purpose(store):
    s, clock = store
    issued = s.issue("tracker", "altcha", "c")
    result = s.verify(issued["challenge_id"], solve(issued), "tracker")
    assert result["expires_in"] == 120 and len(result["pass"]) >= 32
    assert s.consume_pass(result["pass"], "login") is False  # wrong purpose, and now spent
    assert s.consume_pass(result["pass"], "tracker") is False
    for kept in (True, False):
        issued = s.issue("tracker", "altcha", "c")
        token = s.verify(issued["challenge_id"], solve(issued), "tracker")["pass"]
        if not kept:
            clock[0] += 120
        assert s.consume_pass(token, "tracker") is kept
        assert s.consume_pass(token, "tracker") is False
    assert s.consume_pass(None, "tracker") is False and s.consume_pass("forged", "tracker") is False
    bad = s.issue("tracker", "altcha", "c")
    assert code(s.verify, bad["challenge_id"], "e30=", "tracker") == "CAPTCHA_INVALID"
    assert s._passes == {}


# ---------------------------------------------------------------- through the node API
@pytest.fixture
def node_api(arco, monkeypatch):
    app = create_local_app("sejuve", arco["nodes"]["sejuve"])
    clock = [1800000000]
    app.state.auth.clock = app.state.captcha.clock = app.state.captcha_reports.clock = lambda: clock[0]
    app.state.captcha.cost = TEST_COST
    seed = app.state.auth.create("operator", PASSWORD, "operador_tramite", [])
    sent: list[dict] = []
    monkeypatch.setattr(events, "emit", lambda **fields: sent.append(fields))
    client = TestClient(app)

    def challenge(purpose="login"):
        body = client.post("/api/captcha/challenge", json={"purpose": purpose}).json()
        return body["challenge_id"], solve(body)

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


def test_challenge_endpoint_shape(node_api):
    client = node_api["client"]
    resp = client.post("/api/captcha/challenge", json={"purpose": "login"})
    body = resp.json()
    assert resp.status_code == 200 and set(body) == {"challenge_id", "kind", "challenge", "expires_in"}
    assert body["kind"] == "altcha" and set(body["challenge"]) == {"parameters", "signature"}
    assert body["challenge"]["parameters"]["algorithm"] == "PBKDF2/SHA-256"
    assert resp.headers["cache-control"] == "no-store"
    assert client.post("/api/captcha/challenge", json={"purpose": "login", "kind": "altcha"}).status_code == 200
    for bad in ({"purpose": "admin"}, {"purpose": "login", "kind": "imagen"}, {"purpose": "login", "kind": "texto"},
                {"purpose": "login", "x": 1}):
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
        resp = login((cid, "e30="), password="synthetic-wrong-password")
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
        resp = login((challenge()[0], "e30="), username=user)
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
    node_api["clock"][0] += 61  # one CAPTCHA incident per client per minute (H7)
    wrong_cid, wrong_answer = challenge()
    node_api["login"]((wrong_cid, "e30="))
    reasons = [e["reason"] for e in node_api["events"]]
    assert "CAPTCHA_USED" in reasons and "CAPTCHA_INVALID" in reasons
    dump = str(node_api["events"]) + str(node_api["node"].audit.entries())
    for secret in (cid, cid[:8], wrong_cid, "operator", "captcha_answer", "data:image"):
        assert secret not in dump


def test_422_does_not_echo_the_captcha_answer(node_api):
    resp = node_api["login"](("A" * 32, "SYNTHETICANSWER" * 300))
    assert resp.status_code == 422 and "SYNTHETICANSWER" not in resp.text
    assert {e["loc"][-1] for e in resp.json()["detail"]} == {"captcha_answer"}


def test_issuance_limit_through_the_api(node_api):
    client = node_api["client"]
    for _ in range(20):
        assert client.post("/api/captcha/challenge", json={"purpose": "login"}).status_code == 200
    resp = client.post("/api/captcha/challenge", json={"purpose": "login"})
    assert resp.status_code == 429 and resp.json() == {"detail": "RATE_LIMIT"} and "retry-after" in resp.headers
    forged = client.post("/api/captcha/challenge", json={"purpose": "login"},
                         headers={"x-arco-client": "203.0.113.7"})  # not from the hub: ignored (H3)
    assert forged.status_code == 429
    wrong_key = client.post("/api/captcha/challenge", json={"purpose": "login"},
                            headers={"x-arco-client": "203.0.113.7", relay.RELAY_HEADER: "guess"})
    assert wrong_key.status_code == 429
    via_hub = client.post("/api/captcha/challenge", json={"purpose": "login"},
                          headers={"x-arco-client": "203.0.113.7", relay.RELAY_HEADER: internal.secret()})
    assert via_hub.status_code == 200  # the hub vouches for the browser's address


def test_after_a_flood_another_client_still_gets_a_challenge_and_logs_in(node_api):
    """H2 through the API: one client floods (through the hub, rotating nothing it controls)."""
    client, app = node_api["client"], node_api["app"]
    app.state.captcha.max_live = 30
    hub_says = lambda ip: {"x-arco-client": ip, relay.RELAY_HEADER: internal.secret()}  # noqa: E731
    codes = [client.post("/api/captcha/challenge", json={"purpose": "login"}, headers=hub_says(f"198.51.100.{i % 6}")
                         ).status_code for i in range(200)]
    assert set(codes) == {200, 429} and codes.count(200) == 6 * 20  # each flooding client hit its rate
    assert len(app.state.captcha._challenges) <= 30
    body = client.post("/api/captcha/challenge", json={"purpose": "login"}, headers=hub_says("192.0.2.77")).json()
    assert node_api["login"]((body["challenge_id"], solve(body))).status_code == 200


def test_hub_counts_the_peer_and_trusts_forwarded_for_only_from_a_named_proxy(monkeypatch):
    monkeypatch.delenv(relay.TRUSTED_PROXIES_ENV, raising=False)
    assert relay.client_address("127.0.0.1", "10.0.0.1") == "127.0.0.1"
    monkeypatch.setenv(relay.TRUSTED_PROXIES_ENV, "127.0.0.1")
    assert relay.client_address("127.0.0.1", "6.6.6.6, 203.0.113.9") == "203.0.113.9"  # what Caddy saw
    assert relay.client_address("127.0.0.1", "not-an-ip") == "127.0.0.1"
    assert relay.client_address("192.0.2.1", "10.0.0.1") == "192.0.2.1"  # not the proxy


def test_run_all_starts_the_hub_without_uvicorn_proxy_headers():
    source = (config.ROOT / "run_all.py").read_text(encoding="utf-8")
    assert '"hub.app:app"' in source and "--no-proxy-headers" in source


def test_only_the_hub_secret_vouches_for_the_client(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    key = internal.secret()  # the same hub-node secret that guards /internal/event
    assert relay.RELAY_HEADER == internal.HEADER.lower()
    assert relay.from_hub(key) and not relay.from_hub(key[:-1] + "x") and not relay.from_hub(None)
    assert not relay.from_hub("")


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


def test_hub_never_forwards_the_exemption_header_and_sets_the_client(monkeypatch, tmp_path):
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    monkeypatch.delenv(relay.TRUSTED_PROXIES_ENV, raising=False)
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
    assert sent.headers["x-arco-client"] == "testclient"  # the peer, not what the browser claimed
    assert sent.headers[relay.RELAY_HEADER] == internal.secret()
    TestClient(hub.app).post("/api/officer/captcha/challenge", json={"purpose": "login"},
                             headers={"X-Forwarded-For": "10.9.9.9", relay.RELAY_HEADER: "x"})
    assert seen[-1].headers["x-arco-client"] == "testclient"  # no trusted proxy: XFF ignored
    assert seen[-1].headers[relay.RELAY_HEADER] == internal.secret()
    TestClient(hub.app).post("/api/officer/captcha/challenge", json={"purpose": "login"})
    assert str(seen[-1].url).endswith("/api/captcha/challenge") and seen[-1].method == "POST"
