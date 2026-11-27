"""Synthetic legacy databases for the custodian nodes (A.8.33: no real data).

All CURPs start with "XX" so they can't be mistaken for real ones. Run: python data/seed.py
"""
import random
import sqlite3
import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from common import config  # noqa: E402

CONSONANTS = "BCDFGHJKLMNPQRSTVWXYZ"
LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"

# Fixed applicants used by the demo buttons and the tests.
DEMO_ACTAS = [("XXAA050312HQTXXXA1", "2005-03-12"), ("XXAB900101MQTXXXA2", "1990-01-01")]
DEMO_CUENTAS = [("100200300", "Querétaro", 1), ("100200301", "Corregidora", 1)]
# XXAC060606HQTXXXA3 and cuenta 100200999 are deliberately absent ("no encontrado").


def fake_curp(rng: random.Random, born: date) -> str:
    return ("XX" + "".join(rng.choices(LETTERS, k=2)) + born.strftime("%y%m%d") + rng.choice("HM")
            + "QT" + "".join(rng.choices(CONSONANTS, k=3)) + rng.choice("0A") + str(rng.randrange(10)))


def build(data_dir: Path, n: int = 500) -> None:
    municipios = next(p for p in config.policies() if p["custodian"] == "cea")["predicates"][0]["params"]["municipios"]
    rng = random.Random(2026)
    config.DATA_DIR = data_dir

    rc = config.node_dir("registro_civil") / "legacy.db"
    rc.unlink(missing_ok=True)
    with sqlite3.connect(rc) as db:
        db.execute("CREATE TABLE actas (curp TEXT PRIMARY KEY, fecha_nacimiento TEXT NOT NULL)")
        rows = list(DEMO_ACTAS)
        for _ in range(n):
            born = date(1960, 1, 1) + timedelta(days=rng.randrange(365 * 50))
            rows.append((fake_curp(rng, born), born.isoformat()))
        db.executemany("INSERT OR IGNORE INTO actas VALUES (?, ?)", rows)

    cea = config.node_dir("cea") / "legacy.db"
    cea.unlink(missing_ok=True)
    with sqlite3.connect(cea) as db:
        db.execute("CREATE TABLE cuentas (cuenta TEXT PRIMARY KEY, municipio TEXT NOT NULL, activa INTEGER NOT NULL)")
        rows = list(DEMO_CUENTAS)
        rows += [(str(rng.randrange(10**8, 10**9)), rng.choice(municipios), int(rng.random() > 0.1))
                 for _ in range(n)]
        db.executemany("INSERT OR IGNORE INTO cuentas VALUES (?, ?, ?)", rows)

    fin = config.node_dir("finanzas") / "legacy.db"
    fin.unlink(missing_ok=True)
    with sqlite3.connect(fin) as db:
        db.execute("CREATE TABLE predial (curp TEXT PRIMARY KEY, adeudo INTEGER NOT NULL)")
        db.executemany("INSERT OR IGNORE INTO predial VALUES (?, ?)",
                       [(curp, rng.randrange(0, 20000)) for curp, _ in DEMO_ACTAS])


if __name__ == "__main__":
    build(config.DATA_DIR)
    print(f"Synthetic legacy DBs written under {config.DATA_DIR}")
