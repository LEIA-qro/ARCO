"""Attack 4 (should): rogue and revoked nodes.

Three probes, none of which touches the live demo's state:

a) No client certificate at the peer port: TLS 1.3 with CERT_REQUIRED rejects the
   handshake, so the request never reaches the application.
b) Self-signed certificate: same fate, nothing the demo CA signed gets in.
c) Revocation, reproduced in-process with the same 2-of-3 mechanism as #13: a newly
   signed registry without the node leaves it unable to serve (CONFIG_NODE_REVOKED,
   503 + incident) and unable to ask (UNKNOWN_NODE, 400 + incident in the receiver).

a/b open a raw TLS socket against a live demo peer port (sejuve :9001 by default);
c runs entirely in-process.
"""
import asyncio
import contextlib
import json
import socket
import ssl
import tempfile
from pathlib import Path

import httpx
import yaml
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.x509.oid import NameOID

import node.app as node_app
from common import config, events
from pki import make_ca, paths
from registry.sign_config import demo_bundle
from registry.trust import ConfigStore

from .report import Report

ID = "rogue_node"
NAME = "Nodo fantasma, certificado falso y nodo revocado"
PRIORITY = "should"
EXPECTED = ("Un cliente sin certificado y uno con certificado autofirmado no completan el "
            "handshake TLS del puerto peer; un nodo fuera del registro firmado 2-de-3 no "
            "puede servir (CONFIG_NODE_REVOKED) ni preguntar (UNKNOWN_NODE), y ambos "
            "rechazos quedan en la bitácora como incidentes.")
# An envelope-shaped body is enough for c): both checks fire before any crypto.
_GHOST_ENV = {"v": 1, "alg": "X25519+ML-KEM-768", "from": "cea", "to": "sejuve",
              "epk": "A" * 43, "kem_ct": "B" * 32, "nonce": "C" * 12, "ct": "D" * 32}


def run(report: Report, target=None, *, port: int | None = None, log=print) -> None:
    # `target` is unused (the handshake probes hit raw TLS ports; revocation is in-process)
    # but kept so every attack shares the runner's uniform `run(report, target)` shape.
    without_cert = probe(_peer_port() if port is None else port, _context_without_cert())
    self_signed = probe(_peer_port() if port is None else port, _context_self_signed())
    revoked = revocation_scenario()
    passed = all(r["pass"] for r in (without_cert, self_signed, *revoked.values()))
    observed = (f"Sin certificado: {without_cert['observed']}; autofirmado: "
                f"{self_signed['observed']}; revocado como destino: "
                f"{revoked['as_destination']['observed']}; revocado como remitente: "
                f"{revoked['as_sender']['observed']}.")
    report.add(ID, NAME, expected=EXPECTED, observed=observed, passed=passed,
               priority=PRIORITY,
               log_entries=[e for r in revoked.values() for e in r["log_entries"]],
               detail={"sin_certificado": without_cert["observed"],
                       "autofirmado": self_signed["observed"],
                       "revocado": {k: v["observed"] for k, v in revoked.items()}})
    log(f"[{'ok' if passed else 'FALLO'}] {ID}: {observed}")


def probe(port: int, ctx: ssl.SSLContext) -> dict:
    """One TLS handshake against the peer port with a given client context.

    Raw socket instead of httpx: a TLS 1.3 alert leaves httpx's sync client with a
    half-built connection (stray RuntimeWarning) and it can't tell "rejected" from
    "nothing listening", which would fake a pass.
    """
    try:
        with socket.create_connection(("127.0.0.1", port), timeout=5) as sock:
            with ctx.wrap_socket(sock, server_hostname="localhost") as tls_sock:
                tls_sock.sendall(b"POST /v1/query HTTP/1.1\r\nHost: localhost\r\n"
                                 b"Content-Type: application/json\r\nContent-Length: 2\r\n\r\n{}")
                raw = tls_sock.recv(64)
        if raw[:5] == b"HTTP/":  # the app answered: the TLS gate did not stop us
            status = raw.split(b" ", 2)[1].decode(errors="replace")
            return {"pass": False, "observed": f"¡el handshake TLS pasó! (HTTP {status})"}
        return {"pass": True, "observed": "el servidor cortó la conexión sin responder: "
                "con TLS 1.3 el rechazo del certificado llega como alerta o cierre después "
                "del handshake; la petición nunca llegó a la app"}
    except (ssl.SSLError, ConnectionResetError, BrokenPipeError) as exc:
        reason = getattr(exc, "reason", "") or exc
        return {"pass": True, "observed": "handshake TLS rechazado "
                f"({type(exc).__name__}: {reason}); la petición nunca llegó a la app"}
    except OSError as exc:
        return {"pass": False, "observed": f"sin respuesta en el puerto peer ({exc}); "
                                           "¿la demo (python run_all.py) está arriba?"}


def _peer_port() -> int:
    return config.snapshot()["nodes"]["sejuve"]["peer_port"]


def _context_without_cert() -> ssl.SSLContext:
    """Trusts the demo CA as a server verifier but presents no client certificate."""
    return ssl.create_default_context(cafile=str(paths.ca_cert()))


def _context_self_signed() -> ssl.SSLContext:
    """Exactly what a rogue client would present: a cert no CA in the demo signed."""
    key = ec.generate_private_key(ec.SECP256R1())
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "nodo-fantasma")])
    now = make_ca._not_before_now()
    cert = (x509.CertificateBuilder()
            .subject_name(name).issuer_name(name)
            .public_key(key.public_key())
            .serial_number(x509.random_serial_number())
            .not_valid_before(now).not_valid_after(now)
            .add_extension(x509.BasicConstraints(ca=False, path_length=None), critical=True)
            .sign(key, hashes.SHA256()))
    cert_pem = cert.public_bytes(serialization.Encoding.PEM)
    key_pem = key.private_bytes(serialization.Encoding.PEM,
                                serialization.PrivateFormat.PKCS8,
                                serialization.NoEncryption())
    with _throwaway_cert(cert_pem, key_pem) as (cert_path, key_path):
        ctx = ssl.create_default_context(cafile=str(paths.ca_cert()))
        ctx.load_cert_chain(str(cert_path), str(key_path))  # loaded into memory now
    return ctx


@contextlib.contextmanager
def _throwaway_cert(cert_pem: bytes, key_pem: bytes):
    """load_cert_chain needs file paths; give it throwaway ones (no rogue key at rest)."""
    with tempfile.TemporaryDirectory() as tmp:
        cert_path, key_path = Path(tmp) / "rogue.crt", Path(tmp) / "rogue.key"
        cert_path.write_bytes(cert_pem)
        key_path.write_bytes(key_pem)
        yield cert_path, key_path


def revocation_scenario() -> dict[str, dict]:
    """A registry signed 2-of-3 WITHOUT the node, as a revocation leaves it (in-process).

    Same mechanism as #13 (demo_bundle signs, ConfigStore verifies quorum + TTL): the
    node's verified view simply no longer contains it. The live demo registry is never
    touched; these are new in-process Node objects that reuse the same key files and log
    the incidents in the node's own audit.db.
    """
    template = config.snapshot()
    doc, roots, _, _ = demo_bundle(
        {n: {k: v for k, v in template["nodes"][n].items() if k.endswith("_port")}
         for n in template["nodes"] if n != "cea"},
        [p for p in template["policies"] if p["custodian"] != "cea"],
        version=template["version"] + 1)
    with tempfile.TemporaryDirectory() as tmp:
        source, roots_file = Path(tmp) / "global.yaml", Path(tmp) / "roots.json"
        source.write_text(yaml.safe_dump(doc))
        roots_file.write_text(json.dumps(roots))
        victim = _node("cea", source, roots_file, tmp)
        destination = _post_inprocess(node_app.create_peer_app("cea", victim))

        receiver = _node("sejuve", source, roots_file, tmp)
        sender = _post_inprocess(node_app.create_peer_app("sejuve", receiver))
    sej_audit = receiver.audit.entries()
    return {
        "as_destination": {
            "pass": destination["status_code"] == 503
                    and destination["detail"] == "CONFIG_NODE_REVOKED"
                    and any(e.get("reason") == "CONFIG_NODE_REVOKED" for e in victim.audit.entries()),
            "observed": destination["detail"],
            "log_entries": victim.audit.entries()[-1:],
        },
        "as_sender": {
            "pass": sender["status_code"] == 400 and sender["detail"] == "UNKNOWN_NODE"
                    and any(e.get("reason") == "UNKNOWN_NODE" for e in sej_audit),
            "observed": sender["detail"],
            "log_entries": [e for e in sej_audit if e.get("reason") == "UNKNOWN_NODE"][-1:],
        },
    }


def _node(node_id: str, source: Path, roots_file: Path, tmp: Path) -> node_app.Node:
    """A fresh Node whose verified view is `source` (cache in tmp, never the node's real one)."""
    node = node_app.Node(node_id)
    node.registry = ConfigStore(source, roots_file, Path(tmp) / f"{node_id}.cache.yaml")
    return node


def _post_inprocess(app) -> dict:
    async def go():
        transport = httpx.ASGITransport(app=app)
        async with httpx.AsyncClient(transport=transport, base_url="http://peer") as client:
            resp = await client.post("/v1/query", json=_GHOST_ENV)
            # Drain the fire-and-forget hub events so they reach the UI instead of dying
            # with the loop (and silencing the "coroutine never awaited" teardown noise).
            await asyncio.gather(*events._tasks, return_exceptions=True)
            return {"status_code": resp.status_code, "detail": str(resp.json().get("detail"))}

    return asyncio.run(go())
