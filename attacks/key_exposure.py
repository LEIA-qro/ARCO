"""KEY-01..04: private-material exposure and identity separation for issue #113."""
from __future__ import annotations

import argparse
import stat
import tempfile
import zipfile
from pathlib import Path

from common import config, jws, keys
from evidence.export import export_evidence

from .trust import Case, Outcome, TrustContext, private_material, run_cases, secret_hits

PRIVATE_NODE_FILES = ("ed25519.key", "x25519.key", "mlkem768.key", "hmac.key", "audit_ed25519.key",
                      "auth.db", "credenciales-demo.json")


def permissions(context: TrustContext) -> Outcome:
    weak, checked = [], []
    for node_id in config.NODE_IDS:
        for name in PRIVATE_NODE_FILES:
            path = context.data_dir / node_id / name
            if path.exists():
                mode = stat.S_IMODE(path.stat().st_mode)
                checked.append({"file": f"{node_id}/{name}", "mode": f"{mode:03o}"})
                if mode & 0o077:
                    weak.append(f"{node_id}/{name}={mode:03o}")
        for path in (context.data_dir / node_id).glob("*-enrollment.key"):
            mode = stat.S_IMODE(path.stat().st_mode)
            checked.append({"file": f"{node_id}/{path.name}", "mode": f"{mode:03o}"})
            if mode & 0o077:
                weak.append(f"{node_id}/{path.name}={mode:03o}")
    hub_key = context.data_dir / "hub" / "internal.key"
    if hub_key.exists():
        mode = stat.S_IMODE(hub_key.stat().st_mode)
        checked.append({"file": "hub/internal.key", "mode": f"{mode:03o}"})
        if mode & 0o077:
            weak.append(f"hub/internal.key={mode:03o}")
    if context.pki_dir.exists():
        for path in context.pki_dir.glob("*.key"):
            mode = stat.S_IMODE(path.stat().st_mode)
            checked.append({"file": f"pki/{path.name}", "mode": f"{mode:03o}"})
            if mode & 0o077:
                weak.append(f"pki/{path.name}={mode:03o}")
    detail = {"weak": weak, "checked": checked,
              "directories": {"data": f"{stat.S_IMODE(context.data_dir.stat().st_mode):03o}",
                              "pki": f"{stat.S_IMODE(context.pki_dir.stat().st_mode):03o}"}}
    if weak:
        return Outcome("vulnerable", "Material privado legible por grupo/otros: " + ", ".join(weak), detail)
    if not checked:
        return Outcome("inconclusive", "No se encontró material sintético para revisar permisos.", detail)
    return Outcome("protected", "Todo el material privado revisado es accesible solo por su propietario.", detail)


def http_key_access(context: TrustContext) -> Outcome:
    paths = (
        "/data/sejuve/credenciales-demo.json", "/data/sejuve/ed25519.key", "/data/hub/internal.key",
        "/pki/out/ca.key", "/.env",
        "/data%2Fsejuve%2Fcredenciales-demo.json", "/pki%2Fout%2Fca.key",
        "/api/officer/%2E%2E%2F%2E%2E%2Fdata%2Fsejuve%2Fcredenciales-demo.json",
        "/api/officer/%2E%2E/%2E%2E/pki/out/ca.key",
    )
    results, exposed = [], []
    for path in paths:
        response = context.client.get(context.hub_url + path)
        content_type = response.headers.get("content-type", "")
        body = response.content
        secret_shape = (b"totp_secret" in body or (b"BEGIN " + b"PRIVATE KEY") in body
                        or (path.endswith("ed25519.key") and response.status_code == 200 and len(body) == 32))
        results.append({"path": path, "status": response.status_code, "content_type": content_type,
                        "secret_shape": secret_shape})
        if secret_shape:
            exposed.append(path)
    if exposed:
        return Outcome("vulnerable", "Una superficie HTTP devolvió material con forma privada.",
                       {"results": results, "exposed_paths": exposed})
    return Outcome("protected", "Ninguna ruta directa/codificada devolvió material privado.", {"results": results})


def artifact_leaks(context: TrustContext) -> Outcome:
    with tempfile.TemporaryDirectory(prefix="arco113-evidence-") as tmp:
        archive_path = export_evidence(data_dir=context.data_dir, output_path=Path(tmp) / "evidence.zip")
        with zipfile.ZipFile(archive_path) as archive:
            artifacts = {name: archive.read(name) for name in archive.namelist()}
    hits = secret_hits(artifacts, private_material(context))
    suspicious_names = [name for name in artifacts if name.endswith(".key") or "credenciales" in name
                        or "enrollment" in name or name == ".env"]
    if hits or suspicious_names:
        return Outcome("vulnerable", "El paquete de evidencia contiene material privado o nombres prohibidos.",
                       {"secret_hits": hits, "suspicious_names": suspicious_names,
                        "members": sorted(artifacts)})
    return Outcome("protected", "El ZIP no contiene llaves, contraseñas, TOTP ni archivos de credenciales.",
                   {"members": sorted(artifacts), "secret_types_compared": "node/HMAC/TLS/CA/password/TOTP"})


def identity_separation(context: TrustContext) -> Outcome:
    sejuve_token = context.login("pentest", "sejuve")
    other_session = context.client.get("http://127.0.0.1:8002/api/auth/session",
                                       headers=context.auth(sejuve_token))
    other_token = context.login("pentest", "registro_civil")
    sejuve_session = context.client.get(context.hub_url + "/api/officer/auth/session",
                                        headers=context.auth(other_token))
    audit_key = (context.data_dir / "sejuve" / "audit_ed25519.key").read_bytes()
    forged = jws.sign({"iss": "sejuve", "test": "trust113"}, audit_key)
    audit_rejected = False
    try:
        jws.verify(forged, keys.peer("sejuve")["ed25519_vk"])
    except jws.ClaimError:
        audit_rejected = True
    statuses = {"sejuve_token_on_rc": other_session.status_code,
                "rc_token_on_sejuve": sejuve_session.status_code,
                "audit_key_as_jws_rejected": audit_rejected}
    if other_session.status_code != 401 or sejuve_session.status_code != 401 or not audit_rejected:
        return Outcome("vulnerable", "Una sesión o llave fue aceptada fuera de su dominio.", statuses)
    return Outcome("protected", "Bearer cruzados y llave de auditoría como JWS fueron rechazados.", statuses)


CASES = (
    Case("KEY-01", "Permisos de material privado",
         "Llaves, credenciales y enrollment solo son accesibles por su propietario, incluso con umask 022.",
         permissions, "high", "CWE-732", "A05:2021",
         "Crear archivos privados con 0600 y directorios con 0700, sin depender del umask; rotar material expuesto."),
    Case("KEY-02", "Descarga de llaves por HTTP o traversal",
         "Ninguna ruta estática/proxy directa o codificada devuelve llaves o credenciales.",
         http_key_access, "critical", "CWE-22", "A01:2021",
         "Mantener data/PKI fuera del docroot, normalizar rutas y bloquear traversal antes de servir archivos."),
    Case("KEY-03", "Llaves o credenciales en evidencia",
         "El ZIP y sus artefactos no contienen material privado, contraseñas ni TOTP.",
         artifact_leaks, "critical", "CWE-312", "A02:2021",
         "Usar allowlists de exportación, escanear artefactos y rotar cualquier material filtrado."),
    Case("KEY-04", "Separación de identidades y llaves",
         "Un bearer o llave de un nodo/dominio no funciona en otro.",
         identity_separation, "high", "CWE-287", "A07:2021",
         "Mantener sesiones por nodo y llaves separadas por propósito e identidad firmada."),
)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=config.DATA_DIR / "trust-113" / "key")
    args = parser.parse_args()
    code, _ = run_cases(CASES, TrustContext(), args.out)
    return code


if __name__ == "__main__":
    raise SystemExit(main())
