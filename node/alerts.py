"""Deterministic alerts, with the same reason codes in the log and hub metadata."""
from common import events

ALERT_CODES = frozenset({"RATE_LIMIT", "POLICY_NO_PURPOSE", "FOLIO_SUBJECT_MISMATCH"})


def emit_alert(node_id: str, code: str, *, tx_id: str, peer: str | None = None,
               purpose_code: str | None = None) -> None:
    if code in ALERT_CODES:
        events.emit(node=node_id, kind="incident", decision="deny", reason=code, tx_id=tx_id,
                    peer=peer, purpose_code=purpose_code, iso=["A.5.15", "A.8.16", "A.8.15"])
