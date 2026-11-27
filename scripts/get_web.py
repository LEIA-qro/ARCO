"""Install the compiled UI (web/out/) without Node.

    python scripts/get_web.py                     # download arco-web.zip from the web-latest release
    python scripts/get_web.py --from E:\\arco-web.zip   # install from a USB (no internet)

Download order: `gh release download` if gh is installed and logged in; otherwise the GitHub
API with a token from GH_TOKEN or GITHUB_TOKEN (the repo is private). Only the standard library.
The zip is checked (no paths outside web/out/, has index.html) and swapped in atomically.
Restart the hub afterwards (python run_all.py).
"""
import argparse
import json
import os
import shutil
import stat
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
import zipfile
from pathlib import Path, PurePosixPath

ROOT = Path(__file__).resolve().parent.parent
REPO = "LEIA-qro/hackaton-cripto-2026"
TAG = "web-latest"
ASSET = "arco-web.zip"
DEST = ROOT / "web" / "out"
MAX_TOTAL_BYTES = 300 * 1024 * 1024  # the real build is ~1 MB; this only stops zip bombs


class WebZipError(Exception):
    """The zip can't be installed. The message is meant for the user."""


def validate_zip(zip_path: Path) -> list[zipfile.ZipInfo]:
    """Return the members to extract, or raise WebZipError if any could escape the destination."""
    if not zipfile.is_zipfile(zip_path):
        raise WebZipError(f"{zip_path} no es un zip válido.")
    with zipfile.ZipFile(zip_path) as zf:
        members = zf.infolist()
        files = [m for m in members if not m.is_dir()]
        if not files:
            raise WebZipError(f"{zip_path} está vacío.")
        total = 0
        for m in members:
            name = m.filename
            parts = PurePosixPath(name).parts
            if ("\\" in name or name.startswith("/") or ":" in name or "\0" in name
                    or any(p == ".." for p in parts)):
                raise WebZipError(f"Ruta peligrosa en el zip: {name!r}")
            if stat.S_ISLNK(m.external_attr >> 16):
                raise WebZipError(f"El zip trae un enlace simbólico: {name!r}")
            total += m.file_size
        if total > MAX_TOTAL_BYTES:
            raise WebZipError(f"El zip descomprimido pesaría {total // 2**20} MB; no parece la web.")
        if "index.html" not in {m.filename for m in files}:
            raise WebZipError("El zip no tiene index.html en la raíz: no es una build de web/out.")
        bad = zf.testzip()
        if bad is not None:
            raise WebZipError(f"El zip está dañado (falla el CRC de {bad}).")
    return members


def install_zip(zip_path: Path, dest: Path = DEST) -> str:
    """Extract to a temp folder next to dest, then swap it in. Returns the VERSION.txt text."""
    members = validate_zip(zip_path)
    dest = Path(dest)
    dest.parent.mkdir(parents=True, exist_ok=True)
    staging = Path(tempfile.mkdtemp(prefix=".out-new-", dir=dest.parent))
    try:
        root = staging.resolve()
        with zipfile.ZipFile(zip_path) as zf:
            for m in members:
                target = (staging / m.filename).resolve()
                if target != root and root not in target.parents:
                    raise WebZipError(f"Ruta peligrosa en el zip: {m.filename!r}")
                zf.extract(m, staging)
        old = None
        if dest.exists():
            old = Path(tempfile.mkdtemp(prefix=".out-old-", dir=dest.parent))
            old.rmdir()
            os.replace(dest, old)
        try:
            os.replace(staging, dest)
        except OSError:
            if old is not None:
                os.replace(old, dest)  # put the previous build back
            raise
    finally:
        shutil.rmtree(staging, ignore_errors=True)
    if old is not None:
        shutil.rmtree(old, ignore_errors=True)
    version = dest / "VERSION.txt"
    return version.read_text(encoding="utf-8").strip() if version.exists() else "(sin VERSION.txt)"


def _gh_ready() -> bool:
    if shutil.which("gh") is None:
        return False
    return subprocess.run(["gh", "auth", "status"], capture_output=True).returncode == 0


def download_with_gh(repo: str, tag: str, folder: Path) -> Path:
    result = subprocess.run(["gh", "release", "download", tag, "-R", repo, "-p", ASSET,
                             "-D", str(folder), "--clobber"], capture_output=True, text=True)
    if result.returncode != 0:
        raise WebZipError(f"gh no pudo bajar {ASSET} del release {tag}:\n{result.stderr.strip()}")
    return folder / ASSET


def download_with_token(repo: str, tag: str, folder: Path, token: str) -> Path:
    def request(url: str, accept: str) -> urllib.request.Request:
        req = urllib.request.Request(url, headers={"Accept": accept,
                                                   "X-GitHub-Api-Version": "2022-11-28",
                                                   "User-Agent": "arco-get-web"})
        # Unredirected: the asset redirects to a signed storage URL that rejects a second auth.
        req.add_unredirected_header("Authorization", f"Bearer {token}")
        return req

    try:
        with urllib.request.urlopen(request(f"https://api.github.com/repos/{repo}/releases/tags/{tag}",
                                            "application/vnd.github+json"), timeout=30) as resp:
            release = json.load(resp)
        asset = next((a for a in release.get("assets", []) if a["name"] == ASSET), None)
        if asset is None:
            raise WebZipError(f"El release {tag} no tiene {ASSET}. ¿Ya corrió el workflow Web release?")
        out = folder / ASSET
        with urllib.request.urlopen(request(asset["url"], "application/octet-stream"),
                                    timeout=120) as resp, open(out, "wb") as fh:
            shutil.copyfileobj(resp, fh)
        return out
    except urllib.error.HTTPError as e:
        if e.code in (401, 403, 404):
            raise WebZipError(f"GitHub respondió {e.code}: no existe el release {tag} o el token no "
                              f"tiene acceso a {repo} (repo privado: el token necesita leer contenido).")
        raise WebZipError(f"GitHub respondió {e.code} al bajar {ASSET}.")
    except urllib.error.URLError as e:
        raise WebZipError(f"Sin conexión con GitHub ({e.reason}). Sin internet usa --from <usb>/{ASSET}.")


def download(repo: str, tag: str, folder: Path) -> Path:
    if _gh_ready():
        print(f"Bajando {ASSET} del release {tag} con gh...")
        return download_with_gh(repo, tag, folder)
    token = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
    if token:
        print(f"Bajando {ASSET} del release {tag} con la API de GitHub...")
        return download_with_token(repo, tag, folder, token)
    raise WebZipError(
        "No hay cómo bajar la web: gh no está instalado o no tiene sesión, y no hay GH_TOKEN ni GITHUB_TOKEN.\n"
        "  - gh auth login            (y vuelve a correr este script)\n"
        "  - o define GH_TOKEN con un token que lea el repo\n"
        f"  - o sin internet: python scripts/get_web.py --from <ruta>/{ASSET}  (lo arma pack_web.py)")


def main() -> None:
    parser = argparse.ArgumentParser(description="Instala la interfaz compilada en web/out/ sin Node.")
    parser.add_argument("--from", dest="source", type=Path, help=f"instalar desde un {ASSET} local (USB)")
    parser.add_argument("--repo", default=REPO)
    parser.add_argument("--tag", default=TAG)
    args = parser.parse_args()
    try:
        if args.source:
            if not args.source.is_file():
                raise WebZipError(f"No existe {args.source}.")
            version = install_zip(args.source, DEST)
        else:
            with tempfile.TemporaryDirectory() as tmp:
                version = install_zip(download(args.repo, args.tag, Path(tmp)), DEST)
    except WebZipError as e:
        sys.exit(f"Error: {e}")
    print(f"Web instalada en {DEST}")
    print(version)
    print("Reinicia el hub (python run_all.py) si ya estaba corriendo.")


if __name__ == "__main__":
    main()
