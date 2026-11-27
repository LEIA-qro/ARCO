"""PKI generation and real mTLS handshakes against a live uvicorn peer (issue #20).

Hecho cuando (#20): un cliente sin certificado o autofirmado no completa el handshake.
"""
import ipaddress
import ssl
import threading
import time
from pathlib import Path

import httpx
import pytest
import uvicorn
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.x509.oid import ExtendedKeyUsageOID, NameOID

from common import config
from pki import make_ca, tls


@pytest.fixture
def pki(tmp_path, monkeypatch):
    """PKI material in a temp dir, with every PKI helper pointed at it."""
    monkeypatch.setenv("ARCO_PKI_DIR", str(tmp_path))
    make_ca.generate(tmp_path)
    return tmp_path


def test_ca_signs_one_cert_per_node(pki):
    ca = x509.load_pem_x509_certificate((pki / "ca.crt").read_bytes())
    assert ca.extensions.get_extension_for_class(x509.BasicConstraints).value.ca is True
    for node in config.NODE_IDS:
        leaf = x509.load_pem_x509_certificate((pki / f"{node}.crt").read_bytes())
        leaf.verify_directly_issued_by(ca)  # raises if not signed by our CA
        key = serialization.load_pem_private_key((pki / f"{node}.key").read_bytes(), password=None)
        assert leaf.public_key().public_numbers() == key.public_key().public_numbers()
        san = leaf.extensions.get_extension_for_class(x509.SubjectAlternativeName).value
        assert ipaddress.ip_address("127.0.0.1") in san.get_values_for_type(x509.IPAddress)
        assert node in san.get_values_for_type(x509.DNSName)
        eku = leaf.extensions.get_extension_for_class(x509.ExtendedKeyUsage).value
        assert ExtendedKeyUsageOID.SERVER_AUTH in eku and ExtendedKeyUsageOID.CLIENT_AUTH in eku


def test_generation_is_idempotent_unless_forced(pki):
    assert make_ca.generate(pki) == []
    forced = make_ca.generate(pki, force=True)
    assert len(forced) == 2 * (len(config.NODE_IDS) + 1)  # ca + one cert/key pair per node


async def _asgi(scope, receive, send):  # minimal peer: the TLS layer is what's under test
    await send({"type": "http.response.start", "status": 200, "headers": [(b"content-length", b"2")]})
    await send({"type": "http.response.body", "body": b"ok"})


class _Peer:
    """Live uvicorn peer listener with the exact TLS config of node/main.py."""

    def __init__(self, pki_dir: Path, node_id: str = "registro_civil"):
        self.server = uvicorn.Server(uvicorn.Config(
            _asgi, host="127.0.0.1", port=0, log_level="warning",
            ssl_certfile=str(pki_dir / f"{node_id}.crt"),
            ssl_keyfile=str(pki_dir / f"{node_id}.key"),
            ssl_ca_certs=str(pki_dir / "ca.crt"),
            ssl_cert_reqs=ssl.CERT_REQUIRED))
        threading.Thread(target=self.server.run, daemon=True).start()
        deadline = time.monotonic() + 10
        while not self.server.started and time.monotonic() < deadline:
            time.sleep(0.05)
        if not self.server.started:
            raise RuntimeError("uvicorn peer did not start")
        self.port = self.server.servers[0].sockets[0].getsockname()[1]

    def stop(self) -> None:
        self.server.should_exit = True


@pytest.fixture
def peer(pki):
    server = _Peer(pki)
    yield server
    server.stop()


def _post(port: int, verify) -> httpx.Response:
    with httpx.Client(verify=verify, timeout=5) as client:
        return client.post(f"https://127.0.0.1:{port}/v1/query", json={})


def test_ca_signed_client_completes_handshake(peer):
    resp = _post(peer.port, verify=tls.client_context("sejuve"))
    assert resp.status_code == 200


def test_client_without_cert_fails_handshake(peer, pki):
    no_cert = ssl.create_default_context(cafile=str(pki / "ca.crt"))
    with pytest.raises(httpx.TransportError):  # TLS alert; with TLS 1.3 it can surface as EOF
        _post(peer.port, verify=no_cert)


def test_self_signed_client_fails_handshake(peer, pki):
    # A cert that no CA in the demo signed: exactly what a rogue client would present.
    key = ec.generate_private_key(ec.SECP256R1())
    name = x509.Name([x509.NameAttribute(NameOID.COMMON_NAME, "rogue")])
    now = make_ca._not_before_now()
    rogue = (x509.CertificateBuilder()
             .subject_name(name).issuer_name(name)
             .public_key(key.public_key())
             .serial_number(x509.random_serial_number())
             .not_valid_before(now).not_valid_after(now)
             .add_extension(x509.BasicConstraints(ca=False, path_length=None), critical=True)
             .sign(key, hashes.SHA256()))
    cert, key_path = pki / "rogue.crt", pki / "rogue.key"
    cert.write_bytes(rogue.public_bytes(serialization.Encoding.PEM))
    key_path.write_bytes(key.private_bytes(serialization.Encoding.PEM,
                                           serialization.PrivateFormat.PKCS8,
                                           serialization.NoEncryption()))
    ctx = ssl.create_default_context(cafile=str(pki / "ca.crt"))
    ctx.load_cert_chain(str(cert), str(key_path))
    with pytest.raises(httpx.TransportError):  # TLS alert; with TLS 1.3 it can surface as EOF
        _post(peer.port, verify=ctx)
