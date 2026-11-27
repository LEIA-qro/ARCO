"""Start the whole demo: hub + 4 nodes. Ctrl+C stops everything.

    python run_all.py
    then open the URL it prints (http://127.0.0.1:8787 by default)

Ports live in config/nodes.json. If one is taken, change it there.

The web UI is compiled by CI into the web-build branch. If web/out/ is missing, it's
downloaded from there with git (no Node needed). To get the latest build:

    python run_all.py --web
"""
import io
import shutil
import socket
import subprocess
import sys
import time
import zipfile
from pathlib import Path
from urllib.parse import urlparse

from common import config, native
from data import keys as node_keys
from pki import make_ca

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

    if node_keys.ensure():  # node keys + local signed registry (#11); seed reads its policies
        print(f"Llaves de nodo y registro firmado nuevos en {config.DATA_DIR}")
    if not (config.DATA_DIR / "registro_civil" / "legacy.db").exists():
        subprocess.run([sys.executable, "data/seed.py"], cwd=ROOT, check=True)
    make_ca.ensure()  # mTLS material for the peer ports (issue #20); skip if already there
    commands = [[sys.executable, "-m", "uvicorn", "registry.app:app", "--host", "127.0.0.1",
                 "--port", str(ports["registry"]), "--log-level", "warning"],
                [sys.executable, "-m", "uvicorn", "hub.app:app", "--host", "127.0.0.1",
                 "--port", str(HUB_PORT), "--log-level", "warning"]]
    commands += [[sys.executable, "-m", "node.main", node_id] for node_id in config.NODE_IDS]
    procs = [subprocess.Popen(cmd, cwd=ROOT) for cmd in commands]
    print(f"ARCO corriendo en {config.HUB_URL}  (Ctrl+C para detener)")
    print(f"Núcleo criptográfico: {native.BACKEND}")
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
