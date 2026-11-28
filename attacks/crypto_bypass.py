"""CRY-01..06: downgrade, rebinding, replay and trust substitution without cracking."""
from __future__ import annotations

import argparse
import asyncio
import copy
import hashlib
import hmac
import json
import subprocess
import sys
from pathlib import Path

import httpx

from common import config, crypto, jws, keys
from common.util import b64, canon, now
from node import peers
from registry.trust import ConfigError, parse_document, verify_document

from . import client as attack_client
from . import replay, rogue_node
from .trust import Case, Outcome, TrustContext, run_cases


def jws_algorithm_confusion(_context: TrustContext) -> Outcome:
    node_keys = keys.load("sejuve")
    public = keys.peer("sejuve")["ed25519_vk"]
    valid = jws.sign({"iss": "sejuve", "test": "trust113"}, node_keys.ed25519)
    jws.verify(valid, public)
    payload = b64(canon({"iss": "sejuve", "test": "trust113"}))
    hs_header = b64(canon({"alg": "HS256", "typ": "JWT"}))
    hs_sig = hmac.new(public, f"{hs_header}.{payload}".encode(), hashlib.sha256).digest()
    tokens = {
        "alg_none": b64(canon({"alg": "none", "typ": "JWT"})) + "." + payload + ".",
        "hs256_public_key": hs_header + "." + payload + "." + b64(hs_sig),
        "embedded_jwk": b64(canon({"alg": "EdDSA", "typ": "JWT", "jwk": {"kty": "OKP"}}))
                        + "." + payload + ".",
        "kid_substitution": b64(canon({"alg": "EdDSA", "typ": "JWT", "kid": "attacker"}))
                            + "." + payload + ".",
    }
    rejected = {}
    for name, token in tokens.items():
        try:
            jws.verify(token, public)
            rejected[name] = False
        except jws.ClaimError:
            rejected[name] = True
    if all(rejected.values()):
        return Outcome("protected", "alg=none, HS256, JWK y kid fueron rechazados; el token control fue válido.",
                       {"rejected": rejected, "valid_control": True})
    return Outcome("vulnerable", "Una confusión de algoritmo o clave fue aceptada.",
                   {"rejected": rejected, "valid_control": True})


def envelope_and_claim_rebinding(_context: TrustContext) -> Outcome:
    env, _ = replay._sealed_envelope()
    recipient = keys.load("registro_civil")
    claims = jws.verify(crypto.open_(env, recipient.x25519, recipient.mlkem768,
                                     "registro_civil").decode(), keys.peer("sejuve")["ed25519_vk"])
    mutations = {
        "algorithm_downgrade": {"alg": "X25519"},
        "version_downgrade": {"v": 0},
        "from_rebinding": {"from": "cea"},
        "to_rebinding": {"to": "cea"},
        "kem_truncated": {"kem_ct": "AA"},
        "ciphertext_truncated": {"ct": "AA"},
        "low_order_epk": {"epk": b64(bytes(32))},
    }
    envelope_rejected = {}
    for name, changes in mutations.items():
        candidate = {**env, **changes}
        try:
            crypto.open_(candidate, recipient.x25519, recipient.mlkem768, "registro_civil")
            envelope_rejected[name] = False
        except crypto.EnvelopeError:
            envelope_rejected[name] = True
    claim_cases = {
        "issuer": ({"iss": "cea"}, "BAD_CLAIMS"),
        "audience": ({"aud": "cea"}, "BAD_CLAIMS"),
        "ttl": ({"exp": claims["iat"] + 61}, "BAD_CLAIMS"),
        "expired": ({"iat": now() - 61, "exp": now() - 1}, "EXPIRED"),
        "subject_commit": ({"subject_commit": "hmac-sha256:" + "0" * 64}, "SUBJECT_COMMIT_MISMATCH"),
    }
    claims_rejected = {}
    for name, (changes, expected) in claim_cases.items():
        candidate = {**claims, **changes}
        try:
            jws.check_request(candidate, env, "registro_civil")
            claims_rejected[name] = "accepted"
        except jws.ClaimError as exc:
            claims_rejected[name] = exc.code
    protected = (all(envelope_rejected.values())
                 and all(claims_rejected[name] == expected for name, (_, expected) in claim_cases.items()))
    detail = {"valid_control": True, "envelope_rejected": envelope_rejected, "claim_results": claims_rejected}
    if protected:
        return Outcome("protected", "Downgrades, AAD, destinatario, claims y commitment alterados fueron rechazados.", detail)
    return Outcome("vulnerable", "Un sobre o claim alterado fue aceptado o devolvió un código incorrecto.", detail)


def assertion_response_regressions(context: TrustContext) -> Outcome:
    result = subprocess.run([sys.executable, "-m", "pytest", "-q", "tests/test_assertion_validation.py"],
                            cwd=context.repo_root, capture_output=True, text=True, timeout=90)
    detail = {"test_file": "tests/test_assertion_validation.py", "returncode": result.returncode}
    if result.returncode == 0:
        return Outcome("protected", "Las regresiones de assertion rebind/expiry/signature/UTF-8 pasan aisladas.", detail)
    return Outcome("vulnerable", "Falló una regresión de validación de respuestas firmadas.", detail)


def registry_substitution(_context: TrustContext) -> Outcome:
    document = parse_document(config.GLOBAL_CONFIG.read_bytes())
    roots = json.loads(config.TRUST_ROOTS.read_text())
    verify_document(document, roots)
    variants = {
        "policy_tamper": lambda doc: doc["config"]["policies"][0].update(legal_basis="ATTACKER"),
        "one_signature": lambda doc: doc.update(signatures=doc["signatures"][:1]),
        "duplicate_signer": lambda doc: doc["signatures"].__setitem__(1, doc["signatures"][0]),
        "empty_signatures": lambda doc: doc.update(signatures=[]),
        "node_key_substitution": lambda doc: doc["config"]["nodes"]["sejuve"].update(
            ed25519_vk=doc["config"]["nodes"]["cea"]["ed25519_vk"]),
    }
    rejected = {}
    for name, mutate in variants.items():
        candidate = copy.deepcopy(document)
        mutate(candidate)
        try:
            verify_document(candidate, roots)
            rejected[name] = False
        except ConfigError:
            rejected[name] = True
    if all(rejected.values()):
        return Outcome("protected", "Política, quorum, firmantes y llaves sustituidas fueron rechazados.",
                       {"rejected": rejected, "valid_control": True})
    return Outcome("vulnerable", "Una configuración o llave sustituida fue aceptada.",
                   {"rejected": rejected, "valid_control": True})


def live_replay(_context: TrustContext) -> Outcome:
    env, tx = replay._sealed_envelope()
    first = replay._answer(attack_client.peer_post("registro_civil", "/v1/query", env))
    second = replay._answer(attack_client.peer_post("registro_civil", "/v1/query", env))
    detail = {"first": {k: first.get(k) for k in ("status", "code", "tx_id")},
              "second": {k: second.get(k) for k in ("status", "code", "tx_id")}, "tx_id": tx}
    if first.get("status") == "allow" and second.get("status") == "deny" and second.get("code") == "REPLAY":
        return Outcome("protected", "El primer sobre fue aceptado y el idéntico rechazado con REPLAY.", detail)
    return Outcome("vulnerable", "El reenvío idéntico no fue rechazado como REPLAY.", detail)


def mtls_and_wrong_identity(_context: TrustContext) -> Outcome:
    port = config.snapshot()["nodes"]["sejuve"]["peer_port"]
    no_cert = rogue_node.probe(port, rogue_node._context_without_cert())
    self_signed = rogue_node.probe(port, rogue_node._context_self_signed())
    env, _ = replay._sealed_envelope()
    recipient = keys.load("registro_civil")
    claims = jws.verify(crypto.open_(env, recipient.x25519, recipient.mlkem768,
                                     "registro_civil").decode(), keys.peer("sejuve")["ed25519_vk"])
    claims["iss"] = "cea"
    forged = crypto.seal(jws.sign(claims, keys.load("sejuve").ed25519).encode(),
                         keys.peer("registro_civil")["x_pub"], keys.peer("registro_civil")["kem_ek"],
                         "cea", "registro_civil")
    try:
        response = asyncio.run(peers.post("registro_civil", "/v1/query", forged, client_id="cea"))
        status, detail_code = 200, response.get("code")
    except httpx.HTTPStatusError as exc:
        status = exc.response.status_code
        detail_code = exc.response.json().get("detail")
    detail = {"without_cert": no_cert, "self_signed": self_signed,
              "cea_tls_with_sejuve_signature": {"status": status, "detail": detail_code}}
    if no_cert["pass"] and self_signed["pass"] and status == 400 and detail_code == "BAD_SIGNATURE":
        return Outcome("protected", "mTLS bloquea outsiders y un certificado válido no salva una firma de otra identidad.", detail)
    return Outcome("vulnerable", "Se aceptó un cliente o una identidad TLS/JWS indebida.", detail)


CASES = (
    Case("CRY-01", "Confusión de algoritmo JWS",
         "alg=none, HS256, JWK y kid no sustituyen la clave EdDSA del registro.",
         jws_algorithm_confusion, "critical", "CWE-347", "A02:2021",
         "Fijar header/algoritmo y seleccionar claves solo del registro verificado."),
    Case("CRY-02", "Downgrade y rebinding de sobre/claims",
         "Cualquier cambio de AAD, destinatario, issuer, TTL o commitment invalida el mensaje.",
         envelope_and_claim_rebinding, "critical", "CWE-345", "A02:2021",
         "Conservar AAD, longitudes, AEAD y binding issuer/audience/subject/TTL."),
    Case("CRY-03", "Rebinding y expiración de assertions",
         "Las regresiones aíslan y rechazan respuestas alteradas sin archivarlas ni filtrar secretos.",
         assertion_response_regressions, "critical", "CWE-345", "A08:2021",
         "Verificar firma, audiencia, req_hash, in_reply_to, sujeto, purpose y ventana antes de usar/archivar."),
    Case("CRY-04", "Sustitución del registro y quorum",
         "Config alterada, firmas insuficientes/duplicadas y llaves sustituidas se rechazan.",
         registry_substitution, "critical", "CWE-345", "A08:2021",
         "Conservar quorum 2-de-3, anclajes locales y verificación de payload exacto."),
    Case("CRY-05", "Replay de request por mTLS real",
         "El primer request entra y el mismo jti se rechaza con REPLAY.",
         live_replay, "high", "CWE-294", "A04:2021",
         "Conservar jti+exp y hacer la caché persistente/compartida en producción."),
    Case("CRY-06", "mTLS y certificado de otra identidad",
         "Sin certificado/self-signed no entra; certificado válido no compensa firma de otro nodo.",
         mtls_and_wrong_identity, "critical", "CWE-295", "A02:2021",
         "Conservar mTLS y binding JWS issuer↔registro; revocar también a nivel CA en producción."),
)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=config.DATA_DIR / "trust-113" / "crypto")
    args = parser.parse_args()
    code, _ = run_cases(CASES, TrustContext(), args.out)
    return code


if __name__ == "__main__":
    raise SystemExit(main())
