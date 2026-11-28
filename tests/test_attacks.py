"""Issue #22: every attack runs in-process and its report entry carries the audit evidence.

The `arco` fixture (tests/conftest.py) gives fresh signed configs, synthetic DBs and node
keys in a temp dir, with peers.post routed to the peer apps directly — so the attacks run
end to end without ports or mTLS (the mTLS handshake cases are already test_pki.py's).
"""
import json
import re

import pytest

from attacks import (
    client,
    enumerate,
    replay,
    report,
    rogue_node,
    tamper_log,
    unauthorized_purpose,
)
from common import config
from common.schemas import CURP_RE
from node.app import create_local_app


@pytest.fixture
def target(arco):
    """Asgi stand-in with the local apps the attacks read (officer API; audit reads the DB)."""
    apps = {name: arco["signed_in"](create_local_app(name, node))
            for name, node in arco["nodes"].items()}
    return client.Asgi(apps), arco


def test_unauthorized_purpose_denied_on_both_sides(target):
    asgi, arco = target
    rep = report.Report(config.DATA_DIR)
    unauthorized_purpose.run(rep, asgi)
    entry = rep.entries[0]
    assert entry["pass"] and entry["priority"] == "must"
    assert any(e["node"] == "finanzas" and e["decision"] == "deny" and e["alert"]
               for e in entry["log_entries"])
    assert any(e["node"] == "sejuve" and e["decision"] == "deny" for e in entry["log_entries"])


def test_tamper_detected_at_both_levels_without_touching_the_real_log(target):
    asgi, arco = target
    node = arco["nodes"]["registro_civil"]
    node.audit.append({"direction": "in", "decision": "deny", "reason": "REPLAY"})
    node.audit.append({"direction": "in", "decision": "allow"})
    db = config.node_dir("registro_civil") / "audit.db"
    before = tamper_log.read_rows(db)
    rep = report.Report(config.DATA_DIR)
    tamper_log.run(rep, db)
    entry = rep.entries[0]
    assert entry["pass"]
    assert entry["detail"]["naive"]["reason"] == "HASH_MISMATCH"
    assert entry["detail"]["careful"]["reason"] == "INVALID_SIGNATURE"
    assert tamper_log.read_rows(db) == before  # the demo log was never modified


def test_replayed_envelope_answered_allow_once_then_replay(target):
    asgi, arco = target
    rep = report.Report(config.DATA_DIR)
    replay.run(rep, asgi)
    entry = rep.entries[0]
    assert entry["pass"]
    allows = [e for e in entry["log_entries"] if e["decision"] == "allow"]
    replays = [e for e in entry["log_entries"] if e.get("reason") == "REPLAY"]
    assert len(allows) == 1 and len(replays) == 1 and replays[0]["decision"] == "deny"


def test_revoked_node_cannot_serve_or_ask(target):
    asgi, arco = target
    scenario = rogue_node.revocation_scenario()
    assert scenario["as_destination"]["pass"]
    assert scenario["as_sender"]["pass"]


def test_enumeration_is_uniform_and_rate_limited(target):
    asgi, arco = target
    rep = report.Report(config.DATA_DIR)
    enumerate.run(rep, asgi)  # 31 probes: 30 uniform false, the 31st hits the cap
    entry = rep.entries[0]
    assert entry["pass"] and entry["priority"] == "should"
    assert entry["detail"]["antes_del_limite"] == 30
    assert entry["detail"]["retry_after"] is not None


def test_report_is_complete_and_carries_no_pii(arco, pki):
    apps = {name: arco["signed_in"](create_local_app(name, node))
            for name, node in arco["nodes"].items()}
    asgi = client.Asgi(apps)
    node = arco["nodes"]["registro_civil"]
    node.audit.append({"direction": "in", "decision": "deny", "reason": "REPLAY"})
    node.audit.append({"direction": "in", "decision": "allow"})
    rep = report.Report(config.DATA_DIR)
    quiet = lambda *_args: None  # noqa: E731
    unauthorized_purpose.run(rep, asgi, log=quiet)
    tamper_log.run(rep, config.node_dir("registro_civil") / "audit.db", log=quiet)
    replay.run(rep, asgi, log=quiet)
    rogue_node.run(rep, asgi, port=1, log=quiet)  # probes fail fast: nothing listens on :1
    enumerate.run(rep, asgi, probes=3, log=quiet)
    paths = rep.save()
    doc = json.loads(paths["json"].read_text())
    assert {entry["id"] for entry in doc["attacks"]} == {
        unauthorized_purpose.ID, tamper_log.ID, replay.ID, rogue_node.ID, enumerate.ID}
    for entry in doc["attacks"]:
        for field in ("id", "name", "time", "expected", "observed", "pass", "priority",
                      "log_entries"):
            assert field in entry
    text = paths["json"].read_text() + paths["html"].read_text()
    assert not re.search(CURP_RE.strip("^$"), text)  # no CURP anywhere in the report
    assert paths["html"].read_text().count("<section>") == 5
