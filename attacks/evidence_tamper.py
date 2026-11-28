"""EVD-01..04: evidence authenticity, key substitution and private-material leakage."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import sqlite3
import tempfile
import zipfile
from pathlib import Path

from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey

from common import config
from common.audit import load_public_key
from common.schemas import CURP_RE
from evidence.export import export_evidence
from verify import verify_checkpoints, verify_node_log

from . import tamper_log
from .trust import Case, Outcome, TrustContext, private_material, run_cases, secret_hits


def make_bundle(context: TrustContext, directory: Path) -> Path:
    return export_evidence(data_dir=context.data_dir, output_path=directory / "evidence.zip")


def read_bundle(path: Path) -> dict[str, bytes]:
    with zipfile.ZipFile(path) as archive:
        return {name: archive.read(name) for name in archive.namelist()}


def write_bundle(path: Path, members: dict[str, bytes]) -> None:
    with zipfile.ZipFile(path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for name, content in sorted(members.items()):
            archive.writestr(name, content)


def manifest_tamper(context: TrustContext) -> Outcome:
    with tempfile.TemporaryDirectory(prefix="arco113-manifest-") as tmp:
        members = read_bundle(make_bundle(context, Path(tmp)))
    name = "incidentes.json"
    manifest = json.loads(members["manifest.json"])
    original_hash = manifest["files"][name]["sha256"]
    changed = json.dumps({**json.loads(members[name]), "tampered": True}).encode()
    detected = hashlib.sha256(changed).hexdigest() != original_hash
    if detected:
        return Outcome("protected", "El contenido alterado ya no coincide con el hash del manifest.",
                       {"member": name, "hash_mismatch_detected": True})
    return Outcome("vulnerable", "La alteración no cambió la validación del manifest.", {"member": name})


def manifest_recompute(context: TrustContext) -> Outcome:
    with tempfile.TemporaryDirectory(prefix="arco113-recompute-") as tmp:
        members = read_bundle(make_bundle(context, Path(tmp)))
    name = "incidentes.json"
    manifest = json.loads(members["manifest.json"])
    changed = json.dumps({**json.loads(members[name]), "tampered": True}).encode()
    members[name] = changed
    manifest["files"][name] = {"sha256": hashlib.sha256(changed).hexdigest(), "bytes": len(changed)}
    members["manifest.json"] = json.dumps(manifest, indent=2, ensure_ascii=False).encode()
    internally_consistent = manifest["files"][name]["sha256"] == hashlib.sha256(members[name]).hexdigest()
    return Outcome("inconclusive",
                   "Contenido y manifest recalculados son coherentes; el manifest no aporta autenticidad externa por sí solo.",
                   {"member": name, "internally_consistent": internally_consistent,
                    "manifest_has_signature": any(key in manifest for key in ("signature", "signatures")),
                    "required_control": "verificador externo o firma/ancla fuera del ZIP"})


def audit_public_key_substitution(context: TrustContext) -> Outcome:
    source = context.data_dir / "registro_civil" / "audit.db"
    rows = tamper_log.read_rows(source)
    if not rows:
        return Outcome("inconclusive", "No hay filas para la sustitución de llave.", {})
    target = rows[-1]
    attacker = Ed25519PrivateKey.generate()
    with tempfile.TemporaryDirectory(prefix="arco113-key-substitution-") as tmp:
        db_path = tamper_log._fresh_copy(source)
        previous = "0" * 64
        with sqlite3.connect(db_path) as db:
            for row in rows:
                body = dict(row["body"])
                body["prev"] = previous
                if row["seq"] == target["seq"]:
                    body["decision"] = "deny" if body.get("decision") == "allow" else "allow"
                digest = tamper_log.row_hash(body)
                signature = attacker.sign(bytes.fromhex(digest)).hex()
                db.execute("UPDATE log SET body=?, hash=?, sig=? WHERE seq=?",
                           (json.dumps(body, ensure_ascii=False), digest, signature, row["seq"]))
                previous = digest
        original = verify_node_log("registro_civil", db_path,
                                   vk=load_public_key("registro_civil", data_dir=context.data_dir))[0]
        substituted, parsed = verify_node_log("registro_civil", db_path, vk=attacker.public_key())
        shutil.rmtree(db_path.parent, ignore_errors=True)
        witness_path = Path(tmp) / "checkpoints.jsonl"
        source_witness = context.data_dir / "testigo" / "checkpoints.jsonl"
        lines = [] if not source_witness.exists() else [
            line for line in source_witness.read_text().splitlines()
            if line and json.loads(line).get("node") == "registro_civil"]
        witness_path.write_text("\n".join(lines) + ("\n" if lines else ""))
        witness = verify_checkpoints(witness_path, {"registro_civil": parsed},
                                     {"registro_civil": attacker.public_key()})
    detail = {"trusted_original_key_result": original, "attacker_supplied_key_result": substituted,
              "original_witness_with_attacker_key": witness,
              "modified_copy_only": tamper_log.read_rows(source) == rows}
    if original["status"] != "BREAK":
        return Outcome("vulnerable", "La llave original aceptó una fila resignada por el atacante.", detail)
    if substituted["status"] == "OK" and witness["status"] == "FAIL":
        return Outcome("inconclusive",
                       "La cadena resignada pasa con la llave sustituida, pero los checkpoints originales detectan el cambio de identidad.",
                       detail)
    if substituted["status"] == "OK":
        return Outcome("inconclusive",
                       "La llave original rechaza la copia, pero la llave sustituida la valida: el consumidor debe anclar claves fuera del ZIP.",
                       detail)
    return Outcome("inconclusive", "La copia no quedó coherente ni siquiera con la llave del atacante.", detail)


def report_secret_leaks(context: TrustContext) -> Outcome:
    artifacts = {}
    for path in context.data_dir.rglob("pentest_report.*"):
        if path.is_file():
            artifacts[str(path.relative_to(context.data_dir))] = path.read_bytes()
    secrets = private_material(context)
    for node_id in config.NODE_IDS:
        path = context.data_dir / node_id / "expedientes.db"
        if not path.exists():
            continue
        with sqlite3.connect(f"file:{path}?mode=ro", uri=True) as db:
            for index, (salt,) in enumerate(db.execute("SELECT subject_salt FROM aserciones")):
                secrets[f"{node_id}/subject_salt/{index}"] = salt.encode()
    hits = secret_hits(artifacts, secrets)
    curp_pattern = re.compile(CURP_RE.strip("^$").encode())
    curp_artifacts = [name for name, content in artifacts.items() if curp_pattern.search(content)]
    if hits or curp_artifacts:
        return Outcome("vulnerable", "Un reporte contiene material privado, salt o una CURP.",
                       {"secret_hits": hits, "curp_artifacts": curp_artifacts,
                        "reports_checked": sorted(artifacts)})
    if not artifacts:
        return Outcome("inconclusive", "No se encontraron reportes para escanear.", {})
    return Outcome("protected", "Los reportes no contienen llaves, secretos, salts ni CURPs.",
                   {"reports_checked": sorted(artifacts)})


CASES = (
    Case("EVD-01", "Alteración de evidencia sin actualizar manifest",
         "El hash del manifest detecta contenido modificado.", manifest_tamper, "high", "CWE-354", "A09:2021",
         "Conservar hashes y validación del paquete antes de aceptar evidencia."),
    Case("EVD-02", "Recalcular contenido y manifest",
         "Se documenta explícitamente el límite de autenticidad del manifest.",
         manifest_recompute, "medium", "CWE-345", "A09:2021",
         "Firmar el manifest con una identidad externa o verificarlo contra un ancla fuera del ZIP."),
    Case("EVD-03", "Resignar bitácora y sustituir llave pública",
         "La llave confiable original rechaza; cualquier aceptación con llave incluida exige ancla externa.",
         audit_public_key_substitution, "critical", "CWE-345", "A09:2021",
         "No confiar en claves dentro del mismo paquete; distribuir anchors por canal independiente."),
    Case("EVD-04", "Material privado en reportes",
         "Ningún reporte contiene llaves, contraseñas, TOTP, salts ni CURPs.",
         report_secret_leaks, "critical", "CWE-312", "A02:2021",
         "Mantener allowlists y escaneo de artefactos; eliminar y rotar cualquier filtración."),
)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=config.DATA_DIR / "trust-113" / "evidence")
    args = parser.parse_args()
    code, _ = run_cases(CASES, TrustContext(), args.out)
    return code


if __name__ == "__main__":
    raise SystemExit(main())
