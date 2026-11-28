"""Synthetic legacy databases for the custodian nodes (A.8.33: no real data).

The people are made up, but their shape comes from public sources, so the demo behaves like
Querétaro does (doc/datos-fuentes.md):

- Ages and sex: INEGI, Censo de Población y Vivienda 2020, Querétaro, presentación de
  resultados (0-17: 29.6 %, 18-29: 21.3 %, 30-59: 38.7 %, 60+: 10.1 %; 48.8 % men).
- Where people live: population of the 18 municipalities, same census.
- CEA accounts: the 17 municipalities the CEA serves (San Juan del Río has its own utility, JAPAM).
- Finanzas: refrendo vehicular, a state charge (Padrón Vehicular Estatal); about 1 in 5 vehicles
  owe it (Finanzas, Oct 2025). Predial is municipal, so the state custodian doesn't hold it.
- CURP: real layout (RENAPO), with the check digit and the position-17 rule.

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
CURP_CHARS = "0123456789ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"  # value of each character for the check digit
REFERENCE = date(2026, 11, 28)  # fixed: every laptop gets the same people

# INEGI, Censo 2020, Querétaro: share of the population by age group (%), and men 48.8 %.
AGE_GROUPS = [((0, 17), 29.6), ((18, 29), 21.3), ((30, 59), 38.7), ((60, 95), 10.1)]
MEN = 0.488
# INEGI, Censo 2020: population by municipality (they add up to 2,368,467).
POPULATION = {
    "Querétaro": 1_049_777, "San Juan del Río": 297_804, "El Marqués": 231_668, "Corregidora": 212_567,
    "Pedro Escobedo": 77_404, "Tequisquiapan": 72_201, "Cadereyta de Montes": 69_075, "Colón": 67_121,
    "Amealco de Bonfil": 66_841, "Ezequiel Montes": 45_141, "Huimilpan": 36_808, "Tolimán": 27_916,
    "Pinal de Amoles": 27_365, "Jalpan de Serra": 27_343, "Peñamiller": 19_141,
    "Landa de Matamoros": 18_794, "Arroyo Seco": 13_142, "San Joaquín": 8_359,
}
ACTIVE_ACCOUNT = 0.9  # assumption: no public figure for inactive CEA accounts
HAS_VEHICLE = 0.5  # assumption: share of adults with a vehicle in the state registry
OWES_REFRENDO = 0.2  # "cerca del 20% del parque vehicular" owes refrendo (Finanzas, 29 Oct 2025)
REFRENDO_MXN = 1018  # refrendo for a private car, 2025 (9 UMA, as reported from the Ley de Hacienda)

# Fixed applicants used by the demo buttons and the tests.
DEMO_ACTAS = [("XXAA050312HQTXXXA1", "2005-03-12"), ("XXAB900101MQTXXXA2", "1990-01-01")]
DEMO_CUENTAS = [("100200300", "Querétaro", 1), ("100200301", "Corregidora", 1)]
# XXAC060606HQTXXXA3 and cuenta 100200999 are deliberately absent ("no encontrado").


def check_digit(first17: str) -> str:
    """CURP position 18: weights 18..2 over the first 17 characters, then (10 - sum % 10) % 10."""
    total = sum(CURP_CHARS.index(ch) * (18 - i) for i, ch in enumerate(first17))
    return str((10 - total % 10) % 10)


def fake_curp(rng: random.Random, born: date, sex: str | None = None) -> str:
    """XX + 2 letters, YYMMDD, sex, QT (Querétaro), 3 consonants, differentiator, check digit."""
    sex = sex or ("H" if rng.random() < MEN else "M")
    differentiator = rng.choice(LETTERS) if born.year >= 2000 else str(rng.randrange(10))
    first17 = ("XX" + "".join(rng.choices(LETTERS, k=2)) + born.strftime("%y%m%d") + sex + "QT"
               + "".join(rng.choices(CONSONANTS, k=3)) + differentiator)
    return first17 + check_digit(first17)


def birth_date(rng: random.Random) -> date:
    (low, high), = rng.choices([g for g, _ in AGE_GROUPS], weights=[w for _, w in AGE_GROUPS])
    age_days = rng.randrange(low * 365, (high + 1) * 365)
    return REFERENCE - timedelta(days=age_days)


def build(data_dir: Path, n: int = 500) -> None:
    cea_municipios = next(p for p in config.policies()
                          if p["custodian"] == "cea")["predicates"][0]["params"]["municipios"]
    rng = random.Random(2026)
    config.DATA_DIR = data_dir

    people = []
    for _ in range(n):
        born = birth_date(rng)
        people.append((fake_curp(rng, born), born))

    rc = config.node_dir("registro_civil") / "legacy.db"
    rc.unlink(missing_ok=True)
    with sqlite3.connect(rc) as db:
        db.execute("CREATE TABLE actas (curp TEXT PRIMARY KEY, fecha_nacimiento TEXT NOT NULL)")
        rows = list(DEMO_ACTAS) + [(curp, born.isoformat()) for curp, born in people]
        db.executemany("INSERT OR IGNORE INTO actas VALUES (?, ?)", rows)

    cea = config.node_dir("cea") / "legacy.db"
    cea.unlink(missing_ok=True)
    with sqlite3.connect(cea) as db:
        db.execute("CREATE TABLE cuentas (cuenta TEXT PRIMARY KEY, municipio TEXT NOT NULL, activa INTEGER NOT NULL)")
        rows = list(DEMO_CUENTAS)
        rows += [(str(rng.randrange(10**8, 10**9)),
                  rng.choices(cea_municipios, weights=[POPULATION[m] for m in cea_municipios])[0],
                  int(rng.random() < ACTIVE_ACCOUNT))
                 for _ in range(n)]
        db.executemany("INSERT OR IGNORE INTO cuentas VALUES (?, ?, ?)", rows)

    fin = config.node_dir("finanzas") / "legacy.db"
    fin.unlink(missing_ok=True)
    with sqlite3.connect(fin) as db:
        db.execute("CREATE TABLE refrendo (curp TEXT PRIMARY KEY, adeudo INTEGER NOT NULL)")
        adults = [curp for curp, born in people if (REFERENCE - born).days >= 18 * 365]
        owners = [curp for curp, _ in DEMO_ACTAS] + [c for c in adults if rng.random() < HAS_VEHICLE]
        db.executemany("INSERT OR IGNORE INTO refrendo VALUES (?, ?)",
                       [(curp, REFRENDO_MXN * rng.randint(1, 3) if rng.random() < OWES_REFRENDO else 0)
                        for curp in owners])


if __name__ == "__main__":
    build(config.DATA_DIR)
    print(f"Synthetic legacy DBs written under {config.DATA_DIR}")
