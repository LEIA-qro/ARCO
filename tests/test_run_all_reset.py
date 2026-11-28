"""run_all.py --reset wipes generated state but never the tracked code in data/."""
import run_all
from common import config


def test_reset_removes_generated_and_keeps_code(tmp_path):
    data, pki = tmp_path / "data", tmp_path / "pki_out"
    for name in ("seed.py", "keys.py", "__init__.py"):
        (data / name).parent.mkdir(parents=True, exist_ok=True)
        (data / name).write_text("# code")
    for path in ("sejuve/audit.db", "authority/global_config.yaml", "testigo/checkpoints.jsonl"):
        (data / path).parent.mkdir(parents=True, exist_ok=True)
        (data / path).write_text("x")
    (data / "evidencia_2026-11-28.zip").write_bytes(b"zip")
    pki.mkdir()
    (pki / "ca.key").write_text("k")

    removed = run_all.reset_generated(data, pki, {"seed.py", "keys.py", "__init__.py"})

    assert sorted(p.name for p in data.iterdir()) == ["__init__.py", "keys.py", "seed.py"]
    assert not pki.exists()
    assert {"sejuve", "authority", "testigo", "evidencia_2026-11-28.zip"} <= set(removed)


def test_reset_keeps_code_that_is_not_committed_yet(tmp_path):
    data, pki = tmp_path / "data", tmp_path / "pki_out"
    data.mkdir()
    (data / "nuevo_modulo.py").write_text("# a teammate's uncommitted code")
    (data / "sejuve").mkdir()
    removed = run_all.reset_generated(data, pki, {"seed.py"})
    assert (data / "nuevo_modulo.py").exists() and removed == ["sejuve"]


def test_tracked_names_protects_the_real_data_code():
    keep = run_all.tracked_names(config.ROOT / "data")
    assert {"seed.py", "keys.py", "__init__.py"} <= keep
