"""Self-hosted CAPTCHA (#91): challenges, single use, expiry, purposes, limits and the login order."""
import base64
import json
import os
import re
import stat
import struct
import subprocess
import sys
import zlib

import httpx
import pyotp
import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient

from attacks import client as attack_client
from common import config, events, internal, relay
from hub import app as hub
from node import captcha as cap
from node import captcha_png as cap_png
from node.app import create_local_app

PASSWORD = "synthetic-test-password"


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
def wrong_for(answer: str) -> str:
    """A well-formed selection that is not the right one: the right tiles plus one more."""
    extra = next(i for i in range(cap.TILES) if str(i) not in answer.split(","))
    return f"{answer},{extra}"


def test_correct_answer_passes_once_in_any_order_and_with_spaces(store):
    s, _ = store
    issued = s.issue("login", "imagen", "c")
    assert len(base64.urlsafe_b64decode(issued["challenge_id"] + "==")) >= 16  # >= 128 bits
    assert issued["kind"] == "imagen" and issued["expires_in"] == 120 and issued["prompt"]
    answer = answer_of(s, issued["challenge_id"])
    s.check(issued["challenge_id"], " , ".join(reversed(answer.split(","))), "login")
    assert code(s.check, issued["challenge_id"], answer, "login") == "CAPTCHA_USED"


def test_wrong_answer_is_invalid_and_still_consumes_the_challenge(store):
    s, _ = store
    issued = s.issue("login", "imagen", "c")
    answer = answer_of(s, issued["challenge_id"])
    assert code(s.check, issued["challenge_id"], wrong_for(answer), "login") == "CAPTCHA_INVALID"
    assert code(s.check, issued["challenge_id"], answer, "login") == "CAPTCHA_USED"


def test_only_the_exact_set_of_tiles_passes(store):
    """Zero tolerance: one tile missing, one extra, a repeated tile or junk are all INVALID."""
    s, _ = store
    for n in range(40):
        issued = s.issue("login", "imagen", f"c{n}")
        right = answer_of(s, issued["challenge_id"]).split(",")
        extra = next(str(i) for i in range(cap.TILES) if str(i) not in right)
        attempts = [right[1:], right + [extra], right[:-1] + [extra], right + right[:1],
                    [str(i) for i in range(cap.TILES)], ["9"], right + ["-1"], ["x"], right + [""],
                    ["٣"], [",".join(right) + ";"], ["0" + right[0]] + right[1:]]
        bad = ",".join(attempts[n % len(attempts)])
        assert code(s.check, issued["challenge_id"], bad, "login") == "CAPTCHA_INVALID", bad


def test_grid_answers_are_spread_so_a_blind_guess_stays_under_one_percent():
    assert cap.GUESSES == 246 and 1 / cap.GUESSES < 0.01
    sizes, positions, targets = {2: 0, 3: 0, 4: 0}, [0] * cap.TILES, set()
    for _ in range(3000):
        target, tiles, answer = cap.grid()
        chosen = [int(i) for i in answer.split(",")]
        assert chosen == sorted(set(chosen)) and len(tiles) == cap.TILES
        assert [i for i, t in enumerate(tiles) if t == target] == chosen  # no other tile shows it
        sizes[len(chosen)] += 1
        targets.add(target)
        for i in chosen:
            positions[i] += 1
    # sizes follow the number of subsets (36 : 84 : 126), so no single subset is more likely
    assert 0.10 < sizes[2] / 3000 < 0.20 and 0.29 < sizes[3] / 3000 < 0.40 and 0.45 < sizes[4] / 3000 < 0.58
    assert max(positions) / min(positions) < 1.25 and targets == set(cap.CATEGORIAS)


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
    assert code(s.check, "x" * 32, "0,1", "login") == "CAPTCHA_USED"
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


def test_expired_challenges_stop_counting_but_still_answer_expired(store):
    s, clock = store
    s.max_live = 3
    old = [s.issue("login", "texto", f"c{i}") for i in range(3)]
    clock[0] += cap.TTL
    s.issue("login", "imagen", "c9")  # purges: the three expired ones no longer take a place
    assert len(s._challenges) == 1 and len(s._expired) == 3
    assert code(s.check, old[0]["challenge_id"], "1", "login") == "CAPTCHA_EXPIRED"
    assert code(s.check, old[0]["challenge_id"], "1", "login") == "CAPTCHA_USED"  # spent
    assert code(s.check, old[1]["challenge_id"], "1", "tracker") == "CAPTCHA_USED"  # other purpose
    clock[0] += cap.GRACE
    s.issue("login", "imagen", "c8")
    assert len(s._expired) == 1  # only c9 is remembered now; the old ones are forgotten
    assert code(s.check, old[2]["challenge_id"], "1", "login") == "CAPTCHA_USED"
    s.max_expired = 2
    many = [s.issue("login", "imagen", f"d{i}") for i in range(3)]
    clock[0] += cap.TTL
    s.issue("login", "imagen", "d9")
    assert len(s._expired) == 2  # the remembered ones are capped too
    assert code(s.check, many[0]["challenge_id"], "X", "login") in {"CAPTCHA_USED", "CAPTCHA_EXPIRED"}


def test_each_client_holds_a_bounded_number_of_pending_challenges(store):
    s, clock = store
    issued = []
    for _ in range(cap.MAX_PENDING + 3):
        issued.append(s.issue("login", "imagen", "tabs"))
    assert len(s._pending["tabs"]) == cap.MAX_PENDING == len(s._challenges)
    assert code(s.check, issued[0]["challenge_id"], "X", "login") == "CAPTCHA_USED"  # evicted
    last = issued[-1]["challenge_id"]
    s.check(last, answer_of(s, last), "login")  # the newest still works
    assert len(s._pending["tabs"]) == cap.MAX_PENDING - 1


def test_a_flood_never_denies_a_challenge_to_anyone_else(store):
    """H2: once full, the oldest challenge of the heaviest client goes; nobody gets 429 for it."""
    s, clock = store
    s.max_live = 50
    mine = s.issue("login", "imagen", "legit")
    for i in range(400):  # 40 flooding clients, each within its rate limit
        s.issue("login", "imagen", f"bot{i % 40}")
        clock[0] += 0.05
    assert len(s._challenges) == 50
    assert all(len(p) <= cap.MAX_PENDING for p in s._pending.values())
    s.check(mine["challenge_id"], answer_of(s, mine["challenge_id"]), "login")  # survived the flood
    later = s.issue("login", "imagen", "another")  # and a newcomer still gets one
    s.check(later["challenge_id"], answer_of(s, later["challenge_id"]), "login")


def test_too_many_distinct_clients_is_still_refused(store):
    s, _ = store
    s.max_clients = 4
    for i in range(4):
        s.issue("login", "imagen", f"c{i}")
    assert code(s.issue, "login", "imagen", "c7") == "RATE_LIMIT"


def test_challenge_repr_hides_the_answer():
    entry = cap._Challenge("login", "imagen", b"SECRETANSWER", 1.0, "client-x")
    assert "SECRETANSWER" not in repr(entry) and "client-x" not in repr(entry)
    request = cap.CaptchaVerifyRequest(challenge_id="Z" * 30, answer="HIDDEN", purpose="tracker")
    assert "Z" * 30 not in repr(request) and "HIDDEN" not in repr(request)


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
    assert code(s.verify, bad["challenge_id"], "0,1,2,3,4,5", "tracker") == "CAPTCHA_INVALID"
    assert s._passes == {}


# ---------------------------------------------------------------- the image
def _png_parts(uri: str) -> tuple[bytes, list[tuple[bytes, bytes]]]:
    assert uri.startswith("data:image/png;base64,")
    png = base64.b64decode(uri.split(",", 1)[1])
    assert png[:8] == b"\x89PNG\r\n\x1a\n"
    chunks, pos = [], 8
    while pos < len(png):
        (length,) = struct.unpack(">I", png[pos:pos + 4])
        kind, data = png[pos + 4:pos + 8], png[pos + 8:pos + 8 + length]
        assert struct.unpack(">I", png[pos + 8 + length:pos + 12 + length])[0] == zlib.crc32(kind + data)
        chunks.append((kind, data))
        pos += 12 + length
    return png, chunks


def _pixels(chunks) -> bytes:
    w, h, depth, color, *_ = struct.unpack(">IIBBBBB", chunks[0][1])
    assert (w, h, depth, color) == (cap_png.SIZE, cap_png.SIZE, 8, 2)  # 8-bit RGB
    raw = zlib.decompress(b"".join(data for kind, data in chunks if kind == b"IDAT"))
    assert len(raw) == h * (1 + 3 * w) and all(raw[y * (1 + 3 * w)] == 0 for y in range(h))
    return raw


def test_tiles_are_plain_pixels_with_nothing_to_read_and_never_repeat():
    seen = set()
    for category in cap.CATEGORIAS:
        for _ in range(3):
            png = cap_png.render_tile(category)
            _, chunks = _png_parts(cap_png.data_uri(png))
            assert [k for k, _ in chunks] == [b"IHDR", b"IDAT", b"IEND"]  # no text chunks, no metadata
            raw = _pixels(chunks)
            assert len(set(raw)) > 40 and len(png) < 20_000  # a picture, and a small one
            for word in (category, cap.FIGURAS[category]["nombre"].split()[-1]):
                assert word.encode() not in png
            seen.add(png)
    assert len(seen) == 3 * len(cap.CATEGORIAS)  # the same object never gives the same bytes


def test_every_tile_of_a_challenge_has_the_same_size_whatever_it_shows(store):
    """Neither the length of a tile nor its order tells which ones are right."""
    s, _ = store
    for n in range(6):
        issued = s.issue("login", "imagen", f"c{n}")
        assert len(issued["images"]) == cap.TILES == len(set(issued["images"]))
        assert len({len(uri) for uri in issued["images"]}) == 1
        for uri in issued["images"]:
            png, chunks = _png_parts(uri)
            assert [k for k, _ in chunks] == [b"IHDR", b"IDAT", b"paDd", b"IEND"]
            assert len(png) % cap_png.PAD_STEP == 0
            _pixels(chunks)
    tiles = [cap_png.render_tile("llave") for _ in range(2)]
    assert cap_png.pad_to(tiles[0], len(tiles[0])) == tiles[0]
    with pytest.raises(ValueError):
        cap_png.pad_to(tiles[0], len(tiles[0]) + 5)


def test_no_picture_is_used_twice_and_the_payload_never_carries_the_answer(store):
    s, _ = store
    seen: set[str] = set()
    for n in range(8):
        issued = s.issue("login", "imagen", f"c{n}")
        assert set(issued) == {"challenge_id", "kind", "image", "images", "prompt", "target", "expires_in"}
        answer = answer_of(s, issued["challenge_id"])
        assert issued["image"] is None and issued["prompt"] == cap.PROMPT + issued["target"]
        assert issued["target"] in {f["nombre"] for f in cap.FIGURAS.values()}
        # the only strings outside the pictures are the id, the kind and the prompt
        outside = json.dumps({k: v for k, v in issued.items() if k != "images"})
        assert answer not in outside
        assert not seen & set(issued["images"])
        seen |= set(issued["images"])
    assert len(seen) == 8 * cap.TILES


def test_web_copy_of_the_figures_matches_the_server():
    """The demonstration mode draws the same objects from a JSON dump of node/captcha_figuras.py."""
    copy = config.ROOT / "web" / "src" / "lib" / "arco" / "captcha-figuras.json"
    assert json.loads(copy.read_text(encoding="utf-8")) == json.loads(json.dumps(cap.FIGURAS)), \
        "run: python -m node.captcha_figuras > web/src/lib/arco/captcha-figuras.json"


def test_drawing_cost_is_bounded():
    import time
    start = time.perf_counter()
    for _ in range(3):
        cap_png.render_tiles(["puente", "reloj", "candado"] * 3)  # the objects with most strokes
    assert (time.perf_counter() - start) / 3 < 0.6  # ~50 ms per challenge on a laptop; generous for slow CI


# ---------------------------------------------------------------- through the node API
@pytest.fixture
def node_api(arco, monkeypatch):
    app = create_local_app("sejuve", arco["nodes"]["sejuve"])
    clock = [1800000000]
    app.state.auth.clock = app.state.captcha.clock = app.state.captcha_reports.clock = lambda: clock[0]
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
    assert resp.status_code == 200
    assert set(body) == {"challenge_id", "kind", "image", "images", "prompt", "target", "expires_in"}
    assert body["kind"] == "imagen" and body["image"] is None and len(body["images"]) == cap.TILES
    assert all(uri.startswith("data:image/png;base64,") for uri in body["images"])
    assert body["prompt"].startswith("Selecciona todas las imágenes con ")
    assert resp.headers["cache-control"] == "no-store"  # the pictures are never cached
    assert answer_of(app.state.captcha, body["challenge_id"]) not in resp.text.split('"images"')[0]
    text = client.post("/api/captcha/challenge", json={"purpose": "tracker", "kind": "texto"}).json()
    assert text["image"] is None and text["images"] is None and text["target"] is None
    assert text["prompt"].startswith("¿Cuánto es ")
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
        resp = login((cid, "0,1,2,3,4,5"), password="synthetic-wrong-password")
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
        resp = login((challenge()[0], "0,1,2,3,4,5"), username=user)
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
    node_api["login"]((wrong_cid, wrong_for(wrong_answer)))
    reasons = [e["reason"] for e in node_api["events"]]
    assert "CAPTCHA_USED" in reasons and "CAPTCHA_INVALID" in reasons
    dump = str(node_api["events"]) + str(node_api["node"].audit.entries())
    for secret in (cid, cid[:8], wrong_cid, "operator", "captcha_answer", "data:image"):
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
    forged = client.post("/api/captcha/challenge", json={"purpose": "login", "kind": "texto"},
                         headers={"x-arco-client": "203.0.113.7"})  # not from the hub: ignored (H3)
    assert forged.status_code == 429
    wrong_key = client.post("/api/captcha/challenge", json={"purpose": "login", "kind": "texto"},
                            headers={"x-arco-client": "203.0.113.7", relay.RELAY_HEADER: "guess"})
    assert wrong_key.status_code == 429
    via_hub = client.post("/api/captcha/challenge", json={"purpose": "login", "kind": "texto"},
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
    answer = answer_of(app.state.captcha, body["challenge_id"])
    assert node_api["login"]((body["challenge_id"], answer)).status_code == 200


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


# ---------------------------------------------------------------- the e2e test hook (H6)
def test_no_test_hook_in_the_product():
    for path in (config.ROOT / "node").glob("*.py"):
        assert "ARCO_CAPTCHA_TEST_ANSWERS" not in path.read_text(encoding="utf-8"), path


def _issue_in_subprocess(tmp_path, with_hook: bool) -> str:
    answers = tmp_path / "answers.jsonl"
    env = {k: v for k, v in os.environ.items() if not k.startswith("ARCO_") and k != "PYTHONPATH"}
    env["ARCO_CAPTCHA_TEST_ANSWERS"] = str(answers)
    if with_hook:
        env["PYTHONPATH"] = str(config.ROOT / "tests" / "e2e" / "captcha" / "gancho")
    code_ = ("from node.captcha import Captcha; c = Captcha(); "
             "print(c.issue('login', 'texto', 'x')['challenge_id'])")
    out = subprocess.run([sys.executable, "-c", code_], cwd=config.ROOT, env=env,
                         capture_output=True, text=True, check=True)
    return out.stdout.strip(), answers


def test_e2e_hook_only_works_with_the_harness_folder_on_the_path(tmp_path):
    cid, answers = _issue_in_subprocess(tmp_path, with_hook=False)
    assert cid and not answers.exists()  # the variable alone does nothing
    cid, answers = _issue_in_subprocess(tmp_path, with_hook=True)
    line = json.loads(answers.read_text())
    assert line["challenge_id"] == cid and line["kind"] == "texto" and line["answer"].isdigit()
    if os.name == "posix":
        assert stat.S_IMODE(answers.stat().st_mode) == 0o600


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
