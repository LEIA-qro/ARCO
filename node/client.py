"""Requester side: build, sign, seal and send one query; verify the answer."""
from common import crypto, events, jws, keys
from common.audit import AuditLog
from common.keys import NodeKeys
from common.pseudonym import pseudonym
from common.schemas import Assertion, Deny, QueryRequest
from common.util import new_id, now

from . import peers
from .alerts import ALERT_CODES, emit_alert


async def query_custodian(*, me: str, custodian: str, purpose_code: str, policy_id: str,
                          predicates: list[dict], subject: dict, folio: str, officer_ref: str,
                          audit: AuditLog, hmac_key: bytes, my_keys: NodeKeys) -> dict:
    t = now()
    salt = jws.new_salt()
    commit = jws.subject_commit(salt, subject)
    req = QueryRequest(iss=me, aud=custodian, jti=new_id(), iat=t, exp=t + 60,
                       purpose_code=purpose_code, policy_id=policy_id, folio=folio,
                       officer_ref=officer_ref, subject=subject, subject_salt=salt,
                       subject_commit=commit, predicates=predicates)
    claims = req.model_dump(exclude_none=True)
    pub = keys.peer(custodian)  # from the verified registry snapshot
    env = crypto.seal(jws.sign(claims, my_keys.ed25519).encode(), pub["x_pub"], pub["kem_ek"], me, custodian)
    req_hash = crypto.envelope_hash(env)
    who = pseudonym(hmac_key, next(iter(subject.values())))
    base = {"tx_id": req.jti, "peer": custodian, "purpose_code": purpose_code, "policy_id": policy_id,
            "officer_ref": officer_ref, "subject_pseudonym": who,
            "predicates": [p["name"] for p in predicates], "req_hash": req_hash}

    audit.append({**base, "direction": "out", "decision": "sent"})
    events.emit(node=me, kind="query_out", peer=custodian, purpose_code=purpose_code,
                tx_id=req.jti, iso=["A.5.14"])

    resp_env = await peers.post(custodian, "/v1/query", env, client_id=me)
    token = crypto.open_(resp_env, my_keys.x25519, my_keys.mlkem768, me).decode()  # the custodian's signed answer
    answer = jws.verify(token, pub["ed25519_vk"])  # custodian's key from the registry
    if (answer.get("iss"), answer.get("aud"), answer.get("in_reply_to"), answer.get("req_hash")) != \
            (custodian, me, req.jti, req_hash):
        raise ValueError("answer does not match the request")

    if answer["status"] == "deny":
        deny = Deny.model_validate(answer)
        audit.append({**base, "direction": "in", "decision": "deny", "reason": deny.code,
                      "alert": deny.code in ALERT_CODES})
        events.emit(node=me, kind="deny", peer=custodian, purpose_code=purpose_code,
                    decision="deny", reason=deny.code, tx_id=req.jti, iso=["A.5.15", "A.8.15"])
        emit_alert(me, deny.code, tx_id=req.jti, peer=custodian, purpose_code=purpose_code)
        return {"status": "deny", "code": deny.code, "tx_id": req.jti}

    assertion = Assertion.model_validate(answer)
    if assertion.subject_commit != commit:
        raise ValueError("SUBJECT_COMMIT_MISMATCH")
    audit.append({**base, "direction": "in", "decision": "allow",
                  "assertion_hash": crypto.envelope_hash(answer)})
    events.emit(node=me, kind="allow", peer=custodian, purpose_code=purpose_code,
                decision="allow", tx_id=req.jti, iso=["A.5.14", "A.8.15", "A.8.24"])
    # TODO(Alondra): file assertion + subject_salt in expedientes_activos instead of returning them
    return {"status": "allow", "result": assertion.result, "tx_id": req.jti,
            "assertion": token, "subject_salt": salt}
