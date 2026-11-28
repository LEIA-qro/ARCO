"""Issue #113 trust/key/backdoor suite; no sockets or public network are used."""
import json
import os

import httpx
import pytest

from attacks import crypto_bypass, evidence_tamper, key_exposure, unsigned_channels
from attacks.trust import TrustContext
from common import config


@pytest.fixture
def context(arco, pki):
    ctx = TrustContext(data_dir=config.DATA_DIR, pki_dir=pki)
    yield ctx
    ctx.client.close()


def use_mock(context, handler):
    context.client.close()
    context.client = httpx.Client(transport=httpx.MockTransport(handler), timeout=10)


@pytest.mark.skipif(os.name != "posix", reason="Los modos 0600 solo existen en POSIX; en Windows chmod no protege (BLUEPRINT §1)")
def test_key_permissions_are_owner_only(context):
    # KEY-01 quedó arreglado en #123: el material privado se escribe con 0600.
    outcome = key_exposure.permissions(context)
    assert outcome.status == "protected"
    assert outcome.detail["weak"] == []
    files = {item["file"] for item in outcome.detail["checked"]}
    assert "sejuve/ed25519.key" in files and "pki/ca.key" in files


def test_key_http_access_rejects_routes_and_detects_secret_shape(context):
    use_mock(context, lambda request: httpx.Response(404))
    assert key_exposure.http_key_access(context).status == "protected"
    use_mock(context, lambda request: httpx.Response(200, json={"totp_secret": "canary"}))
    outcome = key_exposure.http_key_access(context)
    assert outcome.status == "vulnerable"
    assert "canary" not in json.dumps(outcome.detail)


def test_evidence_bundle_has_no_private_material(context):
    assert key_exposure.artifact_leaks(context).status == "protected"


def test_identity_separation(context):
    context.login = lambda account, node_id="sejuve": f"{node_id}-token"
    use_mock(context, lambda request: httpx.Response(401))
    assert key_exposure.identity_separation(context).status == "protected"


def test_unsigned_event_is_reported_without_changing_audit(context):
    def handler(request):
        if request.method == "POST":
            return httpx.Response(200, json={"ok": True})
        event = {"tx_id": context.marker}
        return httpx.Response(200, content=f"data: {json.dumps(event)}\n\n".encode())

    use_mock(context, handler)
    outcome = unsigned_channels.event_injection(context)
    assert outcome.status == "vulnerable" and outcome.detail["marker_seen"]
    assert outcome.detail["audit_unchanged"]


def test_receipt_contract_uses_signed_assertion_not_browser_time(context):
    # UNS-02 quedó arreglado en #123: la UI ya no usa Date.now como hora de firma.
    context.login = lambda account="pentest", node_id="sejuve": "token"
    response = {"folio": "SEJ-2026-aaaaaaaaaaaa", "results": {
        "registro_civil": {"status": "allow", "result": {"edad_en_rango_18_29": True}, "tx_id": "x",
                           "assertion": "a.b.c", "subject_salt": "00"}}}
    use_mock(context, lambda request: httpx.Response(200, json=response))
    outcome = unsigned_channels.receipt_contract(context)
    assert outcome.status == "protected"
    assert not outcome.detail["client_generated_signedAt"]
    assert outcome.detail["trusted_sejuve_label"]
    assert outcome.detail["allow_contracts"]["registro_civil"]["missing_fields"] == []


def test_demo_routes_do_not_grant_backend_access(context):
    context.login = lambda account, node_id="sejuve": account

    def handler(request):
        if request.url.path == "/api/officer/demo/unauthorized":
            token = request.headers.get("authorization")
            if not token:
                return httpx.Response(401)
            if token == "Bearer supervisor_area":
                return httpx.Response(403)
            return httpx.Response(200, json={"status": "deny", "code": "POLICY_NO_PURPOSE"})
        if request.url.path == "/api/officer/registry/refresh":
            return httpx.Response(401)
        return httpx.Response(200)

    use_mock(context, handler)
    assert unsigned_channels.demo_backdoors(context).status == "protected"


def test_audit_tamper_and_mock_config(context):
    context_data = config.node_dir("registro_civil")
    node = context_data
    assert node.exists()
    from common.audit import AuditLog
    log = AuditLog("registro_civil")
    log.append({"direction": "in", "decision": "deny", "reason": "REPLAY"})
    log.append({"direction": "in", "decision": "allow"})
    assert unsigned_channels.audit_copy_tamper(context).status == "protected"
    assert unsigned_channels.mock_and_static_config(context).status == "protected"


def test_jws_envelope_and_registry_bypasses_rejected(context):
    assert crypto_bypass.jws_algorithm_confusion(context).status == "protected"
    assert crypto_bypass.envelope_and_claim_rebinding(context).status == "protected"
    assert crypto_bypass.registry_substitution(context).status == "protected"


def test_live_replay_logic_against_inprocess_peers(context, monkeypatch):
    from attacks import client as attack_client
    # Use valid sealed replies; the second response simulates the custodian's replay denial.
    from common import crypto, jws, keys

    def peer_post(node_id, path, payload, **_kwargs):
        recipient = keys.load(node_id)
        claims = jws.verify(crypto.open_(payload, recipient.x25519, recipient.mlkem768, node_id).decode(),
                            keys.peer("sejuve")["ed25519_vk"])
        answer = {"iss": node_id, "aud": "sejuve", "jti": claims["jti"], "in_reply_to": claims["jti"],
                  "req_hash": crypto.envelope_hash(payload), "iat": claims["iat"], "exp": claims["iat"] + 600,
                  "status": "allow", "purpose_code": claims["purpose_code"],
                  "subject_commit": claims["subject_commit"], "result": {"edad_en_rango_18_29": False},
                  "source": "synthetic", "data_as_of": "2026-11-28"}
        if getattr(peer_post, "sent", False):
            answer = {"iss": node_id, "aud": "sejuve", "jti": claims["jti"], "in_reply_to": claims["jti"],
                      "req_hash": crypto.envelope_hash(payload), "iat": claims["iat"], "status": "deny",
                      "code": "REPLAY", "tx_id": claims["jti"]}
        peer_post.sent = True
        token = jws.sign(answer, recipient.ed25519).encode()
        pub = keys.peer("sejuve")
        return crypto.seal(token, pub["x_pub"], pub["kem_ek"], node_id, "sejuve")

    monkeypatch.setattr(attack_client, "peer_post", peer_post)
    outcome = crypto_bypass.live_replay(context)
    assert outcome.status == "protected"


def test_wrong_node_tls_identity_is_rejected(context, monkeypatch):
    from attacks import rogue_node
    from node import peers
    monkeypatch.setattr(rogue_node, "probe", lambda *_args: {"pass": True, "observed": "synthetic"})

    async def reject(*_args, **_kwargs):
        request = httpx.Request("POST", "https://127.0.0.1:9002/v1/query")
        response = httpx.Response(400, json={"detail": "BAD_SIGNATURE"}, request=request)
        raise httpx.HTTPStatusError("denied", request=request, response=response)

    monkeypatch.setattr(peers, "post", reject)
    assert crypto_bypass.mtls_and_wrong_identity(context).status == "protected"


def test_manifest_and_public_key_substitution(context):
    from common.audit import AuditLog
    log = AuditLog("registro_civil")
    log.append({"direction": "in", "decision": "allow"})
    assert evidence_tamper.manifest_tamper(context).status == "protected"
    recomputed = evidence_tamper.manifest_recompute(context)
    assert recomputed.status == "inconclusive" and not recomputed.detail["manifest_has_signature"]
    substituted = evidence_tamper.audit_public_key_substitution(context)
    assert substituted.status == "inconclusive"
    assert substituted.detail["trusted_original_key_result"]["status"] == "BREAK"
    assert substituted.detail["attacker_supplied_key_result"]["status"] == "OK"


def test_report_secret_scanner_detects_real_bytes_without_printing_them(context, tmp_path):
    report = context.data_dir / "nested" / "pentest_report.json"
    report.parent.mkdir()
    report.write_text('{"safe": true}')
    assert evidence_tamper.report_secret_leaks(context).status == "protected"
    secret = (context.data_dir / "sejuve" / "ed25519.key").read_bytes()
    report.write_bytes(b"redacted-test-only" + secret)
    outcome = evidence_tamper.report_secret_leaks(context)
    assert outcome.status == "vulnerable"
    rendered = json.dumps(outcome.detail)
    assert secret.decode("latin1") not in rendered
