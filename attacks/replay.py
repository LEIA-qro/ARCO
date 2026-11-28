"""Attack 3 (should): a compromised SEJUVE replays a captured request.

An attacker who steals the node keys (data/sejuve, demo-grade files) can rebuild, sign and
seal a valid request at will — that is exactly why the custodian keeps an anti-replay
cache: the same envelope, sent twice, must answer allow once and deny REPLAY afterwards.
Uses the same crypto path as node/client.py, over the real mTLS transport. The report
carries both Registro Civil entries (allow, then deny REPLAY with alert).
"""
from common import config, crypto, jws, keys
from common.schemas import QueryRequest
from common.util import new_id, now
from data.seed import DEMO_ACTAS  # synthetic: every CURP starts with "XX"

from . import client
from .report import Report

ID = "replay"
NAME = "Replay de un sobre capturado (mismo jti)"
PRIORITY = "should"
EXPECTED = ("El primer envío se responde normalmente y el reenvío del MISMO sobre se "
            "rechaza con deny REPLAY y queda en la bitácora, sin ejecutar el predicado "
            "otra vez.")


def run(report: Report, target: client.Target, *, log=print) -> None:
    env, tx = _sealed_envelope()
    first = _answer(_exchange(env))
    second = _answer(_exchange(env))
    entries = [e for e in target.audit("registro_civil") if e.get("tx_id") == tx]
    passed = (first.get("status") == "allow" and second.get("status") == "deny"
              and second.get("code") == "REPLAY"
              and sum(e.get("decision") == "allow" for e in entries) == 1
              and any(e.get("reason") == "REPLAY" for e in entries))
    observed = (f"Envío 1: status={first.get('status')}; "
                f"reenvío idéntico: status={second.get('status')} "
                f"code={second.get('code')}; Registro Civil dejó {len(entries)} entrada(s) "
                "con ese tx_id (1 allow y la negación REPLAY).")
    report.add(ID, NAME, expected=EXPECTED, observed=observed, passed=passed,
               priority=PRIORITY, log_entries=entries, detail={"tx_id": tx})
    log(f"[{'ok' if passed else 'FALLO'}] {ID}: {observed}")


def _exchange(env: dict) -> dict:
    """One mTLS POST of the envelope; returns the custodian's sealed reply."""
    return client.peer_post("registro_civil", "/v1/query", env)


def _answer(reply_env: dict) -> dict:
    """Open and verify the reply exactly like node/client.py does."""
    me = keys.load("sejuve")
    token = crypto.open_(reply_env, me.x25519, me.mlkem768, "sejuve").decode()
    return jws.verify(token, keys.peer("registro_civil")["ed25519_vk"])


def _sealed_envelope() -> tuple[dict, str]:
    """A fresh, perfectly valid request: the attack is the resend, not the forgery."""
    pol = next(p for p in config.snapshot()["policies"]
               if p["requester"] == "sejuve" and p["custodian"] == "registro_civil")
    t = now()
    salt = jws.new_salt()
    subject = {field: DEMO_ACTAS[0][0] for field in pol["subject_fields"]}  # just ["curp"]
    tx = new_id()
    req = QueryRequest(iss="sejuve", aud="registro_civil", jti=tx, iat=t,
                       exp=t + 60, purpose_code=pol["purpose_code"], policy_id=pol["policy_id"],
                       folio="SEJ-2026-" + "cd" * 6, officer_ref="sejuve:op:demo",
                       subject=subject, subject_salt=salt,
                       subject_commit=jws.subject_commit(salt, subject),
                       predicates=pol["predicates"])
    claims = req.model_dump(exclude_none=True)
    pub = keys.peer("registro_civil")  # public keys only ever come from the signed registry
    env = crypto.seal(jws.sign(claims, keys.load("sejuve").ed25519).encode(),
                      pub["x_pub"], pub["kem_ek"], "sejuve", "registro_civil")
    return env, tx
