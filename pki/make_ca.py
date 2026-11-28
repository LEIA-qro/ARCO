"""Local CA + one certificate per node, for mTLS between peers (issue #20, BLUEPRINT §2.Q1).

    python pki/make_ca.py [--force]

Writes to pki/out/ (gitignored): ca.crt/ca.key and <node_id>.crt/.key for every node in
config/nodes.json. Demo-grade: ECDSA P-256, plain PEM keys on disk; production would use a
state internal CA with HSM-held keys (§2.Q1, Keys row).
"""
import argparse
import datetime
import ipaddress
import sys
from pathlib import Path

if __package__ in (None, ""):  # run as a script: python pki/make_ca.py
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.x509.oid import ExtendedKeyUsageOID, NameOID

from common import config
from common.util import private_dir, write_private
from pki import paths

CA_CN = "ARCO Root CA"
ORG = "ARCO Demo"
CA_DAYS = 3650
LEAF_DAYS = 30
SKEW = datetime.timedelta(minutes=5)  # tolerate clock drift between laptops


def _not_before_now() -> datetime.datetime:
    return datetime.datetime.now(datetime.UTC) - SKEW


def _ec_key() -> ec.EllipticCurvePrivateKey:
    return ec.generate_private_key(ec.SECP256R1())


def _pem_key(key: ec.EllipticCurvePrivateKey) -> bytes:
    return key.private_bytes(serialization.Encoding.PEM,
                             serialization.PrivateFormat.PKCS8,
                             serialization.NoEncryption())


def _write(path, data: bytes) -> None:
    private_dir(path.parent)  # pki/out/ is 0700, the keys 0600 (KEY-01, #113)
    path.write_bytes(data)


def _write_key(path, data: bytes) -> None:
    private_dir(path.parent)
    write_private(path, data)


def _make_ca() -> tuple[x509.Certificate, ec.EllipticCurvePrivateKey]:
    key = _ec_key()
    name = x509.Name([x509.NameAttribute(NameOID.ORGANIZATION_NAME, ORG),
                      x509.NameAttribute(NameOID.COMMON_NAME, CA_CN)])
    now = _not_before_now()
    cert = (x509.CertificateBuilder()
            .subject_name(name).issuer_name(name)
            .public_key(key.public_key())
            .serial_number(x509.random_serial_number())
            .not_valid_before(now)
            .not_valid_after(now + datetime.timedelta(days=CA_DAYS))
            .add_extension(x509.BasicConstraints(ca=True, path_length=None), critical=True)
            .add_extension(x509.KeyUsage(digital_signature=False, content_commitment=False,
                                         key_encipherment=False, data_encipherment=False,
                                         key_agreement=False, key_cert_sign=True,
                                         crl_sign=True, encipher_only=False,
                                         decipher_only=False), critical=True)
            .add_extension(x509.SubjectKeyIdentifier.from_public_key(key.public_key()),
                           critical=False)
            .sign(key, hashes.SHA256()))
    return cert, key


def _make_leaf(node_id: str, ca: x509.Certificate,
               ca_key: ec.EllipticCurvePrivateKey) -> tuple[x509.Certificate, ec.EllipticCurvePrivateKey]:
    key = _ec_key()
    name = x509.Name([x509.NameAttribute(NameOID.ORGANIZATION_NAME, ORG),
                      x509.NameAttribute(NameOID.COMMON_NAME, node_id)])
    now = _not_before_now()
    # Each node is both server (peer port) and client (peers.post), hence both EKUs.
    cert = (x509.CertificateBuilder()
            .subject_name(name).issuer_name(ca.subject)
            .public_key(key.public_key())
            .serial_number(x509.random_serial_number())
            .not_valid_before(now)
            .not_valid_after(now + datetime.timedelta(days=LEAF_DAYS))
            .add_extension(x509.BasicConstraints(ca=False, path_length=None), critical=True)
            .add_extension(x509.KeyUsage(digital_signature=True, content_commitment=False,
                                         key_encipherment=False, data_encipherment=False,
                                         key_agreement=False, key_cert_sign=False,
                                         crl_sign=False, encipher_only=False,
                                         decipher_only=False), critical=True)
            .add_extension(x509.ExtendedKeyUsage([ExtendedKeyUsageOID.SERVER_AUTH,
                                                  ExtendedKeyUsageOID.CLIENT_AUTH]),
                           critical=False)
            .add_extension(x509.SubjectAlternativeName([
                x509.IPAddress(ipaddress.IPv4Address("127.0.0.1")),
                x509.DNSName("localhost"),
                x509.DNSName(node_id),
            ]), critical=False)
            .add_extension(x509.AuthorityKeyIdentifier.from_issuer_public_key(ca_key.public_key()),
                           critical=False)
            .sign(ca_key, hashes.SHA256()))
    return cert, key


def generate(out_dir, force: bool = False) -> list[str]:
    """Create CA + leaf certs; returns the files written. Skips existing unless force."""
    out_dir = Path(out_dir)
    existing = [out_dir / "ca.crt", *[out_dir / f"{n}.crt" for n in config.NODE_IDS]]
    if not force and all(p.exists() for p in existing):
        return []

    written: list[str] = []
    ca, ca_key = _make_ca()
    _write(out_dir / "ca.crt", ca.public_bytes(serialization.Encoding.PEM))
    _write_key(out_dir / "ca.key", _pem_key(ca_key))
    written += [str(out_dir / "ca.crt"), str(out_dir / "ca.key")]
    for node_id in config.NODE_IDS:
        leaf, key = _make_leaf(node_id, ca, ca_key)
        _write(out_dir / f"{node_id}.crt", leaf.public_bytes(serialization.Encoding.PEM))
        _write_key(out_dir / f"{node_id}.key", _pem_key(key))
        written += [str(out_dir / f"{node_id}.crt"), str(out_dir / f"{node_id}.key")]
    return written


def ensure() -> None:
    """run_all.py calls this: generate the PKI once, keep the demo a single command."""
    made = generate(paths.pki_dir(), force=False)
    if made:
        print("PKI generada en " + str(paths.pki_dir()))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--force", action="store_true", help="regenerar todo, aunque exista")
    parser.add_argument("--out", default=None, help="directorio de salida (default: pki/out)")
    args = parser.parse_args()
    target = Path(args.out) if args.out else paths.pki_dir()
    files = generate(target, force=args.force)
    if files:
        print(f"PKI generada en {target}: {len(files)} archivos")
    else:
        print(f"PKI ya existe en {target} (usa --force para regenerar)")
