"""Requester side: build, sign, seal and send one query; verify the answer."""
import httpx
from fastapi import HTTPException
from pydantic import ValidationError

from common import crypto, events, jws, keys
from common.audit import AuditLog
from common.keys import NodeKeys
from common.pseudonym import pseudonym
from common.schemas import Assertion, Deny, Envelope, QueryRequest
from common.util import new_id, now

from . import peers
from .alerts import ALERT_CODES, emit_alert
from .expedientes import Expedientes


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

    try:
        resp_env = await peers.post(custodian, "/v1/query", env, client_id=me)
    except httpx.HTTPError as exc:
        # BLUEPRINT §1 row 16: a custodian that is down or answers with an HTTP error never takes the
        # other custodians' answers with it. The case goes to document review, as today. Nothing
        # came back, so there is nothing to verify; the requester logs that it got no answer and
        # verify.py doesn't count the missing custodian entry as tampering.
        reason = "CUSTODIAN_ERROR" if isinstance(exc, httpx.HTTPStatusError) else "CUSTODIAN_UNAVAILABLE"
        audit.append({**base, "direction": "in", "decision": "unavailable", "reason": reason})
        return {"status": "unavailable", "reason": reason, "tx_id": req.jti}
    try:
        response = Envelope.model_validate(resp_env, strict=True)
        if response.from_ != custodian or response.to != me:
            raise jws.ClaimError("BAD_CLAIMS")
        token = crypto.open_(response.model_dump(by_alias=True), my_keys.x25519, my_keys.mlkem768, me).decode()
        answer = jws.verify(token, pub["ed25519_vk"])  # custodian's key from the registry
        if (answer.get("iss"), answer.get("aud"), answer.get("in_reply_to"), answer.get("req_hash")) != \
                (custodian, me, req.jti, req_hash):
            raise jws.ClaimError("BAD_CLAIMS")
        model = Deny if answer.get("status") == "deny" else Assertion
        reply = model.model_validate(answer, strict=True)
        at = now()
        if reply.iat > at + jws.CLOCK_SKEW:
            raise jws.ClaimError("BAD_CLAIMS")
        if isinstance(reply, Assertion):
            # BLUEPRINT Q2/Q6: validity for use is at most ten minutes; archival proof is kept.
            if reply.purpose_code != purpose_code or not 0 < reply.exp - reply.iat <= 600:
                raise jws.ClaimError("BAD_CLAIMS")
            if reply.exp <= at:
                raise jws.ClaimError("EXPIRED")
            if reply.subject_commit != commit:
                raise jws.ClaimError("SUBJECT_COMMIT_MISMATCH")
        elif reply.tx_id != req.jti:
            raise jws.ClaimError("BAD_CLAIMS")
    except (crypto.EnvelopeError, UnicodeDecodeError, jws.ClaimError, ValidationError) as exc:
        reason = exc.code if isinstance(exc, jws.ClaimError) else (
            "BAD_SIGNATURE" if isinstance(exc, (crypto.EnvelopeError, UnicodeDecodeError)) else "BAD_CLAIMS")
        audit.append({**base, "direction": "in", "decision": "incident", "reason": reason})
        events.emit(node=me, kind="incident", peer=custodian, purpose_code=purpose_code,
                    decision="deny", reason=reason, tx_id=req.jti, iso=["A.8.15", "A.8.24"])
        raise HTTPException(502, "INVALID_RESPONSE") from None

    if isinstance(reply, Deny):
        deny = reply
        audit.append({**base, "direction": "in", "decision": "deny", "reason": deny.code,
                      "alert": deny.code in ALERT_CODES})
        events.emit(node=me, kind="deny", peer=custodian, purpose_code=purpose_code,
                    decision="deny", reason=deny.code, tx_id=req.jti, iso=["A.5.15", "A.8.15"])
        emit_alert(me, deny.code, tx_id=req.jti, peer=custodian, purpose_code=purpose_code)
        return {"status": "deny", "code": deny.code, "tx_id": req.jti}

    assertion = reply
    Expedientes(me).archive(folio, req.jti, custodian, token, salt)
    audit.append({**base, "direction": "in", "decision": "allow",
                  "assertion_hash": crypto.envelope_hash(answer)})
    events.emit(node=me, kind="allow", peer=custodian, purpose_code=purpose_code,
                decision="allow", tx_id=req.jti, iso=["A.5.14", "A.8.15", "A.8.24"])
    # UNS-02 (#113): the receipt in the web is the signed assertion itself, with its own iat/exp,
    # so anyone can re-verify it against the custodian's key in the registry. subject_salt stays
    # in expedientes.db only (#15, D6 in archivo:doc/qa/politica-legal-seudonimos.md): with it the
    # commitment could be tested against guessed CURPs.
    return {"status": "allow", "result": assertion.result, "tx_id": req.jti, "assertion": token,
            "iss": assertion.iss, "iat": assertion.iat, "exp": assertion.exp}
