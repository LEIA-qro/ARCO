"""Deny-by-default policy check. The custodian is authoritative (BLUEPRINT §2.Q3).

TODO(Alondra): load policies from the signed global_config and verify 2-of-3 signatures (C12);
folio binding via expedientes_activos (C15); per-officer rate limit (C29).
"""
from common import config
from common.schemas import QueryRequest
from common.util import canon


def find(requester: str, custodian: str, purpose_code: str) -> dict | None:
    for pol in config.POLICIES:
        if (pol["requester"], pol["custodian"], pol["purpose_code"]) == (requester, custodian, purpose_code):
            return pol
    return None


def authorize(req: QueryRequest, custodian: str) -> tuple[dict | None, str | None]:
    pol = find(req.iss, custodian, req.purpose_code)
    if pol is None or pol["policy_id"] != req.policy_id:
        return None, "POLICY_NO_PURPOSE"
    allowed = {(p["name"], canon(p["params"])) for p in pol["predicates"]}
    if any((p.name, canon(p.params)) not in allowed for p in req.predicates):
        return None, "PREDICATE_NOT_ALLOWED"
    sent = set(req.subject.model_dump(exclude_none=True))
    if sent != set(pol["subject_fields"]):
        return None, "SUBJECT_FIELDS_NOT_ALLOWED"  # minimization, art. 19
    return pol, None
