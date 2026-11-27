"""scripts/get_web.py: zip validation and atomic install into web/out (no network)."""
import importlib.util
import stat
import zipfile
from pathlib import Path

import pytest

SCRIPTS = Path(__file__).resolve().parent.parent / "scripts"


def _load(name: str):
    spec = importlib.util.spec_from_file_location(f"_arco_{name}", SCRIPTS / f"{name}.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


get_web = _load("get_web")
pack_web = _load("pack_web")


def make_zip(path: Path, entries: dict[str, str]) -> Path:
    with zipfile.ZipFile(path, "w") as zf:
        for name, data in entries.items():
            zf.writestr(name, data)
    return path


GOOD = {"index.html": "<h1>v2</h1>", "_next/static/app.js": "x", "VERSION.txt": "arco-web abc123\n"}


@pytest.mark.parametrize("bad_name", [
    "../evil.txt",
    "_next/../../evil.txt",
    "/etc/evil",
    "C:/Windows/evil.dll",
    "..\\evil.txt",
    "_next\\..\\..\\evil.txt",
])
def test_rejects_paths_that_escape(tmp_path, bad_name):
    zf = make_zip(tmp_path / "bad.zip", {"index.html": "ok", bad_name: "pwned"})
    dest = tmp_path / "site" / "out"
    with pytest.raises(get_web.WebZipError, match="peligrosa"):
        get_web.install_zip(zf, dest)
    assert not dest.exists()
    assert not (tmp_path / "evil.txt").exists()
    assert not (tmp_path / "site" / "evil.txt").exists()


def test_rejects_symlink(tmp_path):
    path = tmp_path / "link.zip"
    with zipfile.ZipFile(path, "w") as zf:
        zf.writestr("index.html", "ok")
        info = zipfile.ZipInfo("link")
        info.external_attr = (stat.S_IFLNK | 0o777) << 16
        zf.writestr(info, "/etc/passwd")
    with pytest.raises(get_web.WebZipError, match="enlace"):
        get_web.validate_zip(path)


def test_rejects_empty_zip(tmp_path):
    path = tmp_path / "empty.zip"
    zipfile.ZipFile(path, "w").close()
    with pytest.raises(get_web.WebZipError, match="vacío"):
        get_web.validate_zip(path)


def test_rejects_zip_with_only_folders(tmp_path):
    path = tmp_path / "dirs.zip"
    with zipfile.ZipFile(path, "w") as zf:
        zf.writestr("_next/", "")
    with pytest.raises(get_web.WebZipError, match="vacío"):
        get_web.validate_zip(path)


def test_rejects_not_a_zip_and_missing_index(tmp_path):
    junk = tmp_path / "junk.zip"
    junk.write_text("not a zip")
    with pytest.raises(get_web.WebZipError, match="no es un zip"):
        get_web.validate_zip(junk)
    no_index = make_zip(tmp_path / "noindex.zip", {"out/index.html": "nested"})
    with pytest.raises(get_web.WebZipError, match="index.html"):
        get_web.validate_zip(no_index)


def test_install_replaces_previous_build(tmp_path):
    dest = tmp_path / "web" / "out"
    (dest / "_next").mkdir(parents=True)
    (dest / "index.html").write_text("<h1>v1</h1>")
    (dest / "stale.js").write_text("old")
    version = get_web.install_zip(make_zip(tmp_path / "v2.zip", GOOD), dest)
    assert version == "arco-web abc123"
    assert (dest / "index.html").read_text() == "<h1>v2</h1>"
    assert (dest / "_next/static/app.js").exists()
    assert not (dest / "stale.js").exists()
    assert sorted(p.name for p in dest.parent.iterdir()) == ["out"]  # no temp folders left


def test_failed_install_keeps_previous_build(tmp_path):
    dest = tmp_path / "web" / "out"
    dest.mkdir(parents=True)
    (dest / "index.html").write_text("<h1>v1</h1>")
    bad = make_zip(tmp_path / "bad.zip", {"index.html": "v2", "../evil": "x"})
    with pytest.raises(get_web.WebZipError):
        get_web.install_zip(bad, dest)
    assert (dest / "index.html").read_text() == "<h1>v1</h1>"
    assert sorted(p.name for p in dest.parent.iterdir()) == ["out"]


def test_swap_failure_restores_previous_build(tmp_path, monkeypatch):
    dest = tmp_path / "web" / "out"
    dest.mkdir(parents=True)
    (dest / "index.html").write_text("<h1>v1</h1>")
    real_replace = get_web.os.replace

    def flaky_replace(src, dst):
        if Path(src).name.startswith(".out-new-"):
            raise OSError("archivo en uso")
        return real_replace(src, dst)

    monkeypatch.setattr(get_web.os, "replace", flaky_replace)
    with pytest.raises(OSError):
        get_web.install_zip(make_zip(tmp_path / "v2.zip", GOOD), dest)
    assert (dest / "index.html").read_text() == "<h1>v1</h1>"
    assert sorted(p.name for p in dest.parent.iterdir()) == ["out"]


def test_pack_then_install_roundtrip(tmp_path):
    src = tmp_path / "build"
    (src / "_next").mkdir(parents=True)
    (src / "index.html").write_text("<h1>local</h1>")
    (src / "_next" / "a.js").write_text("a")
    out = tmp_path / "arco-web.zip"
    assert pack_web.build_zip(src, out, "arco-web deadbeef\n") == 2
    dest = tmp_path / "web" / "out"
    assert get_web.install_zip(out, dest) == "arco-web deadbeef"
    assert (dest / "_next" / "a.js").read_text() == "a"
