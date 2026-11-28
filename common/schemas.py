"""Frozen wire contracts (BLUEPRINT §2.Q6). Change only after telling Alondra and the team.

Every model rejects unknown fields (C30). Patterns are checked before any crypto or DB call.
"""
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

CURP_RE = r"^[A-Z]{4}\d{6}[HM][A-Z]{2}[B-DF-HJ-NP-TV-Z]{3}[A-Z0-9]\d$"
CUENTA_CEA_RE = r"^\d{6,12}$"
FOLIO_RE = r"^[A-Z]{3}-\d{4}-[0-9a-f]{12}$"  # random suffix, never sequential (C29)
ID_RE = r"^[0-9a-f]{32}$"

NodeId = Literal["sejuve", "registro_civil", "cea", "finanzas"]
PredicateName = Literal["edad_en_rango", "cuenta_activa_en_municipio", "adeudo_refrendo_vehicular"]
DenyCode = Literal[
    "POLICY_NO_PURPOSE",
    "PREDICATE_NOT_ALLOWED",
    "SUBJECT_FIELDS_NOT_ALLOWED",
    "FOLIO_MISSING",
    "FOLIO_SUBJECT_MISMATCH",
    "SUBJECT_COMMIT_MISMATCH",
    "RATE_LIMIT",
    "REPLAY",
    "EXPIRED",
    "BAD_CLAIMS",
    "BAD_SIGNATURE",
    "UNKNOWN_NODE",
]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", frozen=True, populate_by_name=True)


class Subject(Strict):
    curp: str | None = Field(default=None, pattern=CURP_RE)
    cuenta_cea: str | None = Field(default=None, pattern=CUENTA_CEA_RE)


class Predicate(Strict):
    name: PredicateName
    params: dict[str, int | list[str]] = {}


class QueryRequest(Strict):
    """Claims of the request JWS, signed by the requester and sealed to the custodian."""
    iss: NodeId
    aud: NodeId
    jti: str = Field(pattern=ID_RE)
    iat: int
    exp: int
    purpose_code: str = Field(max_length=64)
    policy_id: str = Field(max_length=64)
    folio: str = Field(pattern=FOLIO_RE)
    officer_ref: str = Field(max_length=64)
    subject: Subject
    subject_salt: str = Field(min_length=43, max_length=43)  # 32 bytes, base64url
    subject_commit: str = Field(pattern=r"^hmac-sha256:[0-9a-f]{64}$")
    predicates: list[Predicate] = Field(min_length=1, max_length=4)


class Assertion(Strict):
    """Signed 'allow' answer from the custodian. No CURP, no sub (C9)."""
    iss: NodeId
    aud: NodeId
    jti: str
    in_reply_to: str
    req_hash: str
    subject_commit: str
    iat: int
    exp: int
    status: Literal["allow"] = "allow"
    purpose_code: str
    result: dict[str, bool]
    source: str
    data_as_of: str


class Deny(Strict):
    iss: NodeId
    aud: NodeId
    jti: str
    in_reply_to: str
    req_hash: str
    iat: int
    status: Literal["deny"] = "deny"
    code: DenyCode
    tx_id: str


class Envelope(Strict):
    v: int
    alg: str
    from_: NodeId = Field(alias="from")
    to: NodeId
    epk: str
    kem_ct: str
    nonce: str
    ct: str


class HubEvent(Strict):
    """Metadata only. Never values, never CURP (BLUEPRINT §1 row 13)."""
    ts: int
    node: str
    kind: Literal["query_out", "query_in", "allow", "deny", "incident", "attack", "verify"]
    peer: str | None = None
    purpose_code: str | None = None
    decision: Literal["allow", "deny"] | None = None
    reason: str | None = None
    tx_id: str | None = None
    iso: list[str] = []


class VerifyRequest(Strict):
    """Officer screen → SEJUVE local API."""
    folio: str = Field(pattern=FOLIO_RE)
    purpose_code: str = "SEJUVE-JUVENTUDES-2026"
    curp: str = Field(pattern=CURP_RE)
    cuenta_cea: str | None = Field(default=None, pattern=CUENTA_CEA_RE)
    officer_ref: str = Field(default="sejuve:op:demo", max_length=64)  # TODO: from the TOTP session
