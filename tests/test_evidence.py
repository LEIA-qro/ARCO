"""Unit and integration tests for evidencia.zip exporter (Issue #18)."""
import asyncio
import hashlib
import json
import zipfile

import httpx
import pytest

from common import config
from data.seed import build
from evidence import export as evidence_export
from node import app as node_app
from node import peers

ELIGIBLE = {"curp": "XXAA050312HQTXXXA1", "cuenta_cea": "100200300"}
FOLIO = "SEJ-2026-3f9a1c7e5b2d"


@pytest.fixture
def arco_env(tmp_path, monkeypatch):
    monkeypatch.setenv("ARCO_NO_HUB", "1")
    build(tmp_path, n=20)
    monkeypatch.setattr(config, "DATA_DIR", tmp_path)
    nodes = {n: node_app.Node(n) for n in config.NODE_IDS}
    peer_apps = {n: node_app.create_peer_app(n, nodes[n]) for n in config.NODE_IDS}

    async def fake_post(node_id, path, payload):
        transport = httpx.ASGITransport(app=peer_apps[node_id])
        async with httpx.AsyncClient(transport=transport, base_url="http://peer") as client:
            resp = await client.post(path, json=payload)
            resp.raise_for_status()
            return resp.json()

    monkeypatch.setattr(peers, "post", fake_post)
    local = node_app.create_local_app("sejuve", nodes["sejuve"])
    return {"tmp_path": tmp_path, "nodes": nodes, "local": local}


def _post(app, path, body):
    async def go():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://local") as c:
            return await c.post(path, json=body)

    return asyncio.run(go())


def test_export_zip_structure_and_manifest_integrity(arco_env):
    resp = _post(arco_env["local"], "/api/verify", {"folio": FOLIO, **ELIGIBLE})
    assert resp.status_code == 200
    deny_resp = _post(
        arco_env["local"], "/api/demo/unauthorized", {"folio": FOLIO, "curp": ELIGIBLE["curp"]}
    )
    assert deny_resp.json()["code"] == "POLICY_NO_PURPOSE"

    out_zip = arco_env["tmp_path"] / "evidencia.zip"
    result_path = evidence_export.export_evidence(data_dir=arco_env["tmp_path"], output_path=out_zip)
    assert result_path == out_zip
    assert out_zip.exists()

    with zipfile.ZipFile(out_zip, "r") as zf:
        names = set(zf.namelist())
        assert "manifest.json" in names
        assert "verify_report.json" in names
        assert "soa_extract.html" in names
        assert "incidentes.json" in names
        assert "testigo/checkpoints.jsonl" in names

        for node_id in config.NODE_IDS:
            assert f"audit_logs/{node_id}.json" in names
            assert f"audit_logs/{node_id}.pub" in names

        # Zero private keys leaked
        assert not any(name.endswith(".key") for name in names)

        manifest = json.loads(zf.read("manifest.json").decode("utf-8"))
        assert manifest["verification_ok"] is True
        assert manifest["privacy_guarantee"]["zero_curp"] is True
        assert manifest["privacy_guarantee"]["zero_private_keys"] is True

        # Every non-manifest file must be hashed accurately in manifest.json
        expected_files = names - {"manifest.json"}
        assert set(manifest["files"].keys()) == expected_files
        for arcname, meta in manifest["files"].items():
            raw = zf.read(arcname)
            assert hashlib.sha256(raw).hexdigest() == meta["sha256"]
            assert len(raw) == meta["bytes"]

        # Verify report is valid JSON and passed
        report = json.loads(zf.read("verify_report.json").decode("utf-8"))
        assert report["ok"] is True
        assert report["reconciliation"]["status"] == "OK"

        # Incidentes.json follows Art. 33 LPDPPSO Qro and captured the Finanzas deny
        incidents_doc = json.loads(zf.read("incidentes.json").decode("utf-8"))
        assert incidents_doc["lpdppso_ref"] == "Art. 33 LPDPPSO Qro"
        assert incidents_doc["total_incidents"] >= 1
        assert any(i["nature"] == "POLICY_NO_PURPOSE" for i in incidents_doc["incidents"])
        for inc in incidents_doc["incidents"]:
            assert inc["affected_data"].startswith("Ninguno")
            assert "A.5.24" in inc["iso_controls"]

        # SoA HTML is self-contained, includes A.5.24, honest statuses, and zero federal agencies
        soa = zf.read("soa_extract.html").decode("utf-8")
        assert "<!DOCTYPE html>" in soa
        assert "A.5.24" in soa
        assert "A.5.28" in soa
        assert "A.8.15" in soa
        assert "Implementado" in soa
        assert "Parcial" in soa
        assert "Planificado" in soa
        assert "Art. 18" in soa
        assert "Art. 33" in soa
        for forbidden_agency in ("CFE", "INE", "RENAPO", "SAT", "IMSS"):
            assert forbidden_agency not in soa


def test_zero_curp_or_result_values_leaked_in_bundle(arco_env):
    _post(arco_env["local"], "/api/verify", {"folio": FOLIO, **ELIGIBLE})
    out_zip = arco_env["tmp_path"] / "evidencia_privacy.zip"
    evidence_export.export_evidence(data_dir=arco_env["tmp_path"], output_path=out_zip)

    with zipfile.ZipFile(out_zip, "r") as zf:
        for name in zf.namelist():
            if name.endswith(".pub"):
                continue
            text = zf.read(name).decode("utf-8")
            assert ELIGIBLE["curp"] not in text
            assert ELIGIBLE["cuenta_cea"] not in text
            assert "edad_en_rango_18_29" not in text
            assert "subject_salt" not in text


def test_empty_incidents_schema_when_no_denies(arco_env):
    _post(arco_env["local"], "/api/verify", {"folio": FOLIO, **ELIGIBLE})
    out_zip = arco_env["tmp_path"] / "evidencia_clean.zip"
    evidence_export.export_evidence(data_dir=arco_env["tmp_path"], output_path=out_zip)

    with zipfile.ZipFile(out_zip, "r") as zf:
        incidents_doc = json.loads(zf.read("incidentes.json").decode("utf-8"))
        assert incidents_doc["lpdppso_ref"] == "Art. 33 LPDPPSO Qro"
        assert incidents_doc["total_incidents"] == 0
        assert incidents_doc["incidents"] == []


def test_cli_export(arco_env, capsys):
    _post(arco_env["local"], "/api/verify", {"folio": FOLIO, **ELIGIBLE})
    out_zip = arco_env["tmp_path"] / "cli_out.zip"
    code = evidence_export.main(["--data-dir", str(arco_env["tmp_path"]), "--output", str(out_zip)])
    assert code == 0
    assert out_zip.exists()
    assert str(out_zip) in capsys.readouterr().out
