"""Start the whole demo: hub + 4 nodes. Ctrl+C stops everything.

    python run_all.py
    then open the URL it prints (http://127.0.0.1:8787 by default)

Ports live in config/nodes.json. If one is taken, change it there.

The web UI is compiled by CI into the web-build branch. If web/out/ is missing, it's
downloaded from there with git (no Node needed). To get the latest build:

    python run_all.py --web

Before a demo, start from clean state (new keys, empty audit logs, new CA, fresh seed):

    python run_all.py --reset

Test accounts, one per role on every node, with random passwords and TOTP secrets written to
data/<node>/credenciales-demo.json (data/cuentas.py):

    python run_all.py --reset --cuentas

Old audit logs written by earlier versions don't verify (e.g. MISSING_SIGNATURE), so the
verifier would show BREAK in front of the judges.
"""
import sys

if sys.version_info < (3, 12):  # before any project import: they need 3.12 (datetime.UTC, arco_core wheel)
    sys.exit("\n".join([
        f"ARCO necesita Python 3.12 y esto es Python {sys.version.split()[0]}.",
        "Instala 3.12 (winget install Python.Python.3.12) y crea el entorno con:",
        r"  py -3.12 -m venv .venv",
        r"  .venv\Scripts\python -m pip install -r requirements.txt",
        r"  .venv\Scripts\python run_all.py",
    ]))

import io  # noqa: E402
import os  # noqa: E402
import shutil  # noqa: E402
import socket  # noqa: E402
import subprocess  # noqa: E402
import time  # noqa: E402
import zipfile  # noqa: E402
from pathlib import Path  # noqa: E402
from urllib.parse import urlparse  # noqa: E402

from common import config, internal, native  # noqa: E402
from data import keys as node_keys  # noqa: E402
from pki import make_ca, paths  # noqa: E402

ROOT = Path(__file__).resolve().parent
HUB_PORT = urlparse(config.HUB_URL).port
WEB_OUT = ROOT / "web" / "out"


def port_taken(port: int) -> bool:
    """True if anything already accepts connections on the port (also catches 0.0.0.0 listeners)."""
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as sock:
        sock.settimeout(0.3)
        return sock.connect_ex(("127.0.0.1", port)) == 0


def fetch_web_build(force: bool) -> None:
    """Download the compiled web from the web-build branch into web/out/ (CI builds it on main)."""
    if (WEB_OUT / "index.html").exists() and not force:
        return
    print("Bajando la web compilada (rama web-build)...")
    if subprocess.run(["git", "fetch", "-q", "origin", "web-build"], cwd=ROOT).returncode != 0:
        print("No se pudo bajar la web (¿sin red?). El hub arranca igual, sin interfaz.")
        return
    archive = subprocess.run(["git", "archive", "--format=zip", "FETCH_HEAD"],
                             cwd=ROOT, capture_output=True, check=True).stdout
    shutil.rmtree(WEB_OUT, ignore_errors=True)
    zipfile.ZipFile(io.BytesIO(archive)).extractall(WEB_OUT)
    print(f"Web lista en {WEB_OUT}")


def tracked_names(folder: Path) -> set[str]:
    """Top-level names under folder that git tracks (code such as data/seed.py): never deleted."""
    out = subprocess.run(["git", "ls-files", "--", folder.relative_to(ROOT).as_posix()],
                         cwd=ROOT, capture_output=True, text=True).stdout
    names = {Path(line).relative_to(folder.relative_to(ROOT)).parts[0] for line in out.splitlines() if line}
    return names or {"__init__.py", "keys.py", "seed.py"}


def reset_generated(data_dir: Path, pki_dir: Path, keep: set[str]) -> list[str]:
    """Delete everything generated: node keys, audit logs, witness, authority, seed DBs, CA."""
    removed = []
    if data_dir.exists():
        for item in sorted(data_dir.iterdir()):
            if item.name in keep or item.name == "__pycache__" or item.suffix == ".py":
                continue  # code, even if not committed yet, is never generated state
            shutil.rmtree(item) if item.is_dir() else item.unlink()
            removed.append(item.name)
    if pki_dir.exists():
        shutil.rmtree(pki_dir)
        removed.append(str(pki_dir.name))
    return removed


def main() -> None:
    fetch_web_build(force="--web" in sys.argv)
    ports = {"hub": HUB_PORT, "registry": urlparse(config.REGISTRY_URL).port}
    for node_id, cfg in config.CONFIG["nodes"].items():
        ports[f"{node_id} peer"] = cfg["peer_port"]
        ports[f"{node_id} local"] = cfg["local_port"]
    taken = [f"{name} :{port}" for name, port in ports.items() if port_taken(port)]
    if taken:
        sys.exit("Puertos ocupados por otro programa: " + ", ".join(taken)
                 + "\nCierra ese programa o cambia el puerto en config/nodes.json.")

    if "--reset" in sys.argv:  # after the port check: nothing of ARCO is running and holding files
        removed = reset_generated(config.DATA_DIR, paths.pki_dir(), tracked_names(config.DATA_DIR))
        print("Reset: borrado " + (", ".join(removed) if removed else "nada (ya estaba limpio)"))

    if node_keys.ensure():  # node keys + local signed registry (#11); seed reads its policies
        print(f"Llaves de nodo y registro firmado nuevos en {config.DATA_DIR}")
    if not (config.DATA_DIR / "registro_civil" / "legacy.db").exists():
        subprocess.run([sys.executable, "data/seed.py"], cwd=ROOT, check=True)
    if "--cuentas" in sys.argv:  # one test account per role on every node (data/cuentas.py)
        subprocess.run([sys.executable, "-m", "data.cuentas"], cwd=ROOT, check=True)
    internal.ensure()  # data/hub/internal.key: only the nodes may publish to /internal/event (#97)
    make_ca.ensure()  # mTLS material for the peer ports (issue #20); skip if already there
    commands = [[sys.executable, "-m", "uvicorn", "registry.app:app", "--host", "127.0.0.1",
                 "--port", str(ports["registry"]), "--log-level", "warning"],
                # --no-proxy-headers: the hub decides itself whom to believe (common/relay.py)
                [sys.executable, "-m", "uvicorn", "hub.app:app", "--host", "127.0.0.1",
                 "--port", str(HUB_PORT), "--log-level", "warning", "--no-proxy-headers"]]
    commands += [[sys.executable, "-m", "node.main", node_id] for node_id in config.NODE_IDS]
    procs = [subprocess.Popen(cmd, cwd=ROOT) for cmd in commands]
    print(f"ARCO corriendo en {config.HUB_URL}  (Ctrl+C para detener)")
    print(f"Núcleo criptográfico: {native.BACKEND}")
    if os.environ.get("ARCO_CAPTCHA_AUTOMATION") == "1":  # node/captcha.py · setup_automation
        print("AVISO: exención de CAPTCHA para scripts ACTIVA (ARCO_CAPTCHA_AUTOMATION=1 en esta "
              "terminal). Para una demo normal, ciérrala o quita la variable y vuelve a arrancar.")
    try:
        while True:
            time.sleep(1)
            for cmd, proc in zip(commands, procs):
                if proc.poll() is not None:
                    raise SystemExit(f"Se cayó: {' '.join(cmd[1:])} (código {proc.returncode})")
    except KeyboardInterrupt:
        pass
    finally:
        for proc in procs:
            proc.terminate()
        for proc in procs:
            proc.wait(timeout=10)


if __name__ == "__main__":
    main()
