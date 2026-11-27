"""Pack a local web/out/ into arco-web.zip (same zip the Web release workflow publishes).

    cd web && npm run build && cd ..
    python scripts/pack_web.py          # writes arco-web.zip in the repo root
    # copy it to a USB; on the other laptop: python scripts/get_web.py --from E:\\arco-web.zip

Adds VERSION.txt (commit SHA and UTC date) at the root of the zip. Only the standard library.
"""
import argparse
import os
import subprocess
import sys
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "web" / "out"


def _git(*args: str) -> str:
    try:
        return subprocess.run(["git", *args], cwd=ROOT, capture_output=True, text=True,
                              check=True).stdout.strip()
    except (OSError, subprocess.CalledProcessError):
        return ""


def version_text() -> str:
    sha = os.environ.get("GITHUB_SHA") or _git("rev-parse", "HEAD") or "desconocido"
    dirty = "" if os.environ.get("GITHUB_SHA") or not _git("status", "--porcelain", "--", "web") \
        else " (con cambios locales en web/ sin commit)"
    origin = "GitHub Actions" if os.environ.get("GITHUB_ACTIONS") else "build local"
    date = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC")
    return f"arco-web {sha}{dirty}\nfecha: {date}\norigen: {origin}\n"


def build_zip(src: Path, out: Path, version: str) -> int:
    """Zip the contents of src (not the folder itself) plus VERSION.txt. Returns the file count."""
    src = Path(src)
    if not (src / "index.html").is_file():
        raise SystemExit(f"No hay {src / 'index.html'}. Compila primero: cd web && npm ci && npm run build")
    files = sorted(p for p in src.rglob("*") if p.is_file() and p.name != "VERSION.txt")
    tmp = Path(out).with_suffix(".zip.tmp")
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as zf:
        for path in files:
            zf.write(path, path.relative_to(src).as_posix())
        zf.writestr("VERSION.txt", version)
    os.replace(tmp, out)
    return len(files)


def main() -> None:
    parser = argparse.ArgumentParser(description="Arma arco-web.zip desde web/out/.")
    parser.add_argument("--src", type=Path, default=SRC)
    parser.add_argument("--out", type=Path, default=ROOT / "arco-web.zip")
    args = parser.parse_args()
    version = version_text()
    count = build_zip(args.src, args.out, version)
    size = args.out.stat().st_size / 1024
    print(f"{args.out} listo: {count} archivos, {size:.0f} KB")
    print(version.strip())


if __name__ == "__main__":
    sys.exit(main())
