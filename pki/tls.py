"""TLS helpers for node-to-node mTLS (issue #20, BLUEPRINT §2.Q1).

The TLS layer only gates the channel: uvicorn never exposes the client certificate to
the app, so identity binding stays at the application layer (signed `iss` vs. the signed
registry, node/app.py).
"""
import ssl

from pki import paths

TLS_1_3 = ssl.TLSVersion.TLSv1_3


def missing_material(node_id: str) -> list[str]:
    """Paths of PKI files this node still needs (empty if all present)."""
    return [str(p) for p in (paths.cert(node_id), paths.key(node_id), paths.ca_cert())
            if not p.exists()]


def client_context(client_id: str) -> ssl.SSLContext:
    """SSLContext for the node-to-node client: trusts the ARCO CA, presents our cert."""
    missing = missing_material(client_id)
    if missing:
        raise RuntimeError(f"Falta material PKI: {', '.join(missing)}. Corre: python pki/make_ca.py")
    ctx = ssl.create_default_context(cafile=str(paths.ca_cert()))  # verifies the peer server
    ctx.minimum_version = TLS_1_3
    ctx.load_cert_chain(str(paths.cert(client_id)), str(paths.key(client_id)))
    return ctx
