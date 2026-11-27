"""Start the whole demo: hub + 4 nodes. Ctrl+C stops everything.

    python run_all.py
    then open http://127.0.0.1:8080
"""
import subprocess
import sys
import time
from pathlib import Path

from common import config

ROOT = Path(__file__).resolve().parent


def main() -> None:
    if not (config.DATA_DIR / "registro_civil" / "legacy.db").exists():
        subprocess.run([sys.executable, "data/seed.py"], cwd=ROOT, check=True)
    commands = [[sys.executable, "-m", "uvicorn", "hub.app:app", "--host", "127.0.0.1",
                 "--port", "8080", "--log-level", "warning"]]
    commands += [[sys.executable, "-m", "node.main", node_id] for node_id in config.NODE_IDS]
    procs = [subprocess.Popen(cmd, cwd=ROOT) for cmd in commands]
    print("ARCO corriendo en http://127.0.0.1:8080  (Ctrl+C para detener)")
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
