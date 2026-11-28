"""Synthetic legacy databases for the custodian nodes (A.8.33: no real data).

The people are made up, but their shape comes from public sources, so the demo behaves like
Querétaro does (documentation/datos-fuentes.md):

- Ages and sex: INEGI, Censo de Población y Vivienda 2020, Querétaro, presentación de
  resultados (0-17: 29.6 %, 18-29: 21.3 %, 30-59: 38.7 %, 60+: 10.1 %; 48.8 % men).
- Where people live: population of the 18 municipalities, same census. Water accounts: one per
  household (668,771 inhabited homes for 2,368,467 people), only where the CEA serves: San Juan
  del Río has its own utility, the JAPAM.
- Finanzas: refrendo vehicular, a state charge (Padrón Vehicular Estatal); about 1 in 5 vehicles
  owe it (Finanzas, Oct 2025). Predial is municipal, so the state custodian doesn't hold it.
- CURP: built from name, surnames, sex, birth date and state with RENAPO's rules (data/curp.py).

Every CURP starts with "XX" so none can be a real one. Run: python data/seed.py
"""
import random
import sqlite3
import sys
from datetime import date, timedelta
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from common import config  # noqa: E402
from data import curp  # noqa: E402

REFERENCE = date(2026, 11, 28)  # fixed: every laptop gets the same people
PEOPLE = 2000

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
HOMES_PER_PERSON = 668_771 / 2_368_467  # Censo 2020: inhabited homes / people
ACTIVE_ACCOUNT = 0.9  # assumption: no public figure for inactive CEA accounts
HAS_VEHICLE = 0.5  # assumption: share of adults with a vehicle in the state registry
OWES_REFRENDO = 0.2  # "cerca del 20% del parque vehicular" owes refrendo (Finanzas, 29 Oct 2025)
REFRENDO_MXN = 1018  # refrendo for a private car, 2025 (9 UMA, as reported from the Ley de Hacienda)

# Order from the public rankings (they agree on the order, not on the counts; RENAPO publishes none).
# Weights fall as 1/rank. Includes Ñ and particles so the CURP rules get exercised.
SURNAMES = ("HERNÁNDEZ GARCÍA MARTÍNEZ LÓPEZ GONZÁLEZ PÉREZ RODRÍGUEZ SÁNCHEZ RAMÍREZ CRUZ FLORES GÓMEZ "
            "MORALES VÁZQUEZ REYES JIMÉNEZ TORRES DÍAZ GUTIÉRREZ RUIZ MENDOZA AGUILAR ORTIZ MORENO CASTILLO "
            "ROMERO ÁLVAREZ MÉNDEZ CHÁVEZ RIVERA JUÁREZ RAMOS DOMÍNGUEZ HERRERA MEDINA CASTRO VARGAS GUZMÁN "
            "VELÁZQUEZ MUÑOZ ROJAS SALAZAR CONTRERAS LUNA ORTEGA SANTIAGO GUERRERO ESTRADA BAUTISTA").split()
SURNAMES.insert(41, "DE LA CRUZ")
# Assumption: common given names, split by generation (no official frequency table by year).
NAMES = {
    ("M", "older"): ["MARÍA GUADALUPE", "MARÍA", "GUADALUPE", "JUANA", "MARÍA DE LOURDES", "ROSA MARÍA",
                     "VERÓNICA", "LETICIA", "PATRICIA", "ELIZABETH", "ALEJANDRA", "MARTHA", "SILVIA", "ANA MARÍA"],
    ("M", "younger"): ["XIMENA", "SOFÍA", "VALENTINA", "CAMILA", "REGINA", "MARÍA FERNANDA", "DANIELA",
                       "MARIANA", "ANDREA", "ITZEL", "MARÍA JOSÉ", "NATALIA", "RENATA", "VALERIA"],
    ("H", "older"): ["JOSÉ", "JUAN", "JOSÉ LUIS", "MIGUEL ÁNGEL", "FRANCISCO", "JESÚS", "ANTONIO",
                     "ALEJANDRO", "PEDRO", "JUAN CARLOS", "JOSÉ ANTONIO", "MANUEL", "RICARDO", "JORGE"],
    ("H", "younger"): ["SANTIAGO", "MATEO", "SEBASTIÁN", "LEONARDO", "EMILIANO", "DIEGO", "JOSÉ ÁNGEL",
                       "ÁNGEL", "LUIS ÁNGEL", "MIGUEL", "DAVID", "IKER", "ALEXANDER", "JUAN PABLO"],
}

# Fixed applicants used by the web, the attacks and the tests (older format: positions 14-16 and the
# check digit of the second one don't follow the rules; kept so nothing that uses them breaks).
DEMO_ACTAS = [("XXAA050312HQTXXXA1", "2005-03-12"), ("XXAB900101MQTXXXA2", "1990-01-01")]
DEMO_CUENTAS = [("100200300", "Querétaro", 1), ("100200301", "Corregidora", 1)]
# XXAC060606HQTXXXA3 and cuenta 100200999 are deliberately absent ("no encontrado").

# Demo people, one per outcome, with CURPs built by the rules (documentation/demo-personas.md).
PERSONAS = [
    {"clave": "elegible", "nombres": "MARIANA", "ap1": "LÓPEZ", "ap2": "RAMÍREZ", "sexo": "M",
     "nacimiento": date(2003, 8, 14), "municipio": "Querétaro", "cuenta": "100200310", "activa": 1,
     "resultado": "edad sí · residencia sí"},
    {"clave": "mayor_de_29", "nombres": "JOSÉ LUIS", "ap1": "HERNÁNDEZ", "ap2": "GARCÍA", "sexo": "H",
     "nacimiento": date(1995, 2, 20), "municipio": "El Marqués", "cuenta": "100200311", "activa": 1,
     "resultado": "edad no (31 años) · residencia sí"},
    {"clave": "menor_de_18", "nombres": "DANIELA", "ap1": "MARTÍNEZ", "ap2": "CRUZ", "sexo": "M",
     "nacimiento": date(2010, 5, 3), "municipio": "Corregidora", "cuenta": "100200312", "activa": 1,
     "resultado": "edad no (16 años) · residencia sí"},
    {"clave": "san_juan_del_rio", "nombres": "LUIS ÁNGEL", "ap1": "PÉREZ", "ap2": "SÁNCHEZ", "sexo": "H",
     "nacimiento": date(2004, 1, 9), "municipio": "San Juan del Río", "cuenta": None, "activa": None,
     "resultado": "edad sí · sin cuenta CEA: su agua es de la JAPAM, así que la CEA no puede confirmar residencia"},
    {"clave": "cuenta_inactiva", "nombres": "MARÍA FERNANDA", "ap1": "RUIZ", "ap2": "FLORES", "sexo": "M",
     "nacimiento": date(2001, 11, 30), "municipio": "Tequisquiapan", "cuenta": "100200313", "activa": 0,
     "resultado": "edad sí · residencia no (cuenta dada de baja)"},
    {"clave": "debe_refrendo", "nombres": "ÁNGEL", "ap1": "MUÑOZ", "ap2": "DE LA CRUZ", "sexo": "H",
     "nacimiento": date(1999, 12, 31), "municipio": "Querétaro", "cuenta": "100200314", "activa": 1,
     "refrendo": 2 * REFRENDO_MXN,
     "resultado": "edad sí · residencia sí · debe refrendo, pero Finanzas no responde: no hay política"},
]
for _p in PERSONAS:
    _p["curp"] = curp.build(_p["nombres"], _p["ap1"], _p["ap2"], _p["sexo"], _p["nacimiento"])


def random_name(rng: random.Random, sex: str, born: date) -> tuple[str, str, str]:
    generation = "younger" if born.year >= 1995 else "older"
    weights = [1 / (i + 1) for i in range(len(SURNAMES))]
    ap1, ap2 = rng.choices(SURNAMES, weights=weights, k=2)
    return rng.choice(NAMES[(sex, generation)]), ap1, ap2


def fake_curp(rng: random.Random, born: date, sex: str | None = None) -> str:
    """A random synthetic CURP for someone born that day (used by attacks/enumerate.py)."""
    sex = sex or ("H" if rng.random() < MEN else "M")
    return curp.build(*random_name(rng, sex, born), sex, born)


def birth_date(rng: random.Random) -> date:
    (low, high), = rng.choices([g for g, _ in AGE_GROUPS], weights=[w for _, w in AGE_GROUPS])
    return REFERENCE - timedelta(days=rng.randrange(low * 365, (high + 1) * 365))


def age(born: date) -> int:
    return REFERENCE.year - born.year - ((REFERENCE.month, REFERENCE.day) < (born.month, born.day))


def population(rng: random.Random, n: int) -> list[dict]:
    """n synthetic residents; homonyms get the next position-17 character, as RENAPO does."""
    roots: dict[str, int] = {}  # first 16 positions -> how many people already have them
    for value in [p["curp"] for p in PERSONAS] + [c for c, _ in DEMO_ACTAS]:
        roots[value[:16]] = roots.get(value[:16], 0) + 1
    municipios, weights = list(POPULATION), list(POPULATION.values())
    people = []
    for _ in range(n):
        born, sex = birth_date(rng), "H" if rng.random() < MEN else "M"
        nombres, ap1, ap2 = random_name(rng, sex, born)
        root = curp.build(nombres, ap1, ap2, sex, born)[:16]
        homonym = roots.get(root, 0)
        if homonym > 9:  # RENAPO has room for 10 per root; skip the rare 11th
            continue
        roots[root] = homonym + 1
        people.append({"curp": curp.build(nombres, ap1, ap2, sex, born, homonym=homonym), "nombres": nombres,
                       "ap1": ap1, "ap2": ap2, "sexo": sex, "nacimiento": born,
                       "municipio": rng.choices(municipios, weights=weights)[0]})
    return people


def build(data_dir: Path, n: int = PEOPLE) -> None:
    cea_municipios = next(p for p in config.policies()
                          if p["custodian"] == "cea")["predicates"][0]["params"]["municipios"]
    rng = random.Random(2026)
    config.DATA_DIR = data_dir
    people = population(rng, n)

    rc = config.node_dir("registro_civil") / "legacy.db"
    rc.unlink(missing_ok=True)
    with sqlite3.connect(rc) as db:
        db.execute("CREATE TABLE actas (curp TEXT PRIMARY KEY, nombres TEXT NOT NULL, primer_apellido TEXT NOT NULL,"
                   "segundo_apellido TEXT, sexo TEXT NOT NULL, fecha_nacimiento TEXT NOT NULL,"
                   "entidad_nacimiento TEXT NOT NULL, municipio_registro TEXT NOT NULL,"
                   "anio_registro INTEGER NOT NULL, numero_acta INTEGER NOT NULL)")
        rows = [(c, "SOLICITANTE DE PRUEBA", "DEMO", None, c[10], born, "QT", "Querétaro", int(born[:4]), i + 1)
                for i, (c, born) in enumerate(DEMO_ACTAS)]
        for i, p in enumerate(PERSONAS + people):
            registered = p["nacimiento"] + timedelta(days=rng.randrange(5, 120))
            rows.append((p["curp"], p["nombres"], p["ap1"], p["ap2"], p["sexo"], p["nacimiento"].isoformat(),
                         "QT", p["municipio"], registered.year, 1000 + i))
        db.executemany("INSERT INTO actas VALUES (?,?,?,?,?,?,?,?,?,?)", rows)

    cea = config.node_dir("cea") / "legacy.db"
    cea.unlink(missing_ok=True)
    with sqlite3.connect(cea) as db:
        db.execute("CREATE TABLE cuentas (cuenta TEXT PRIMARY KEY, municipio TEXT NOT NULL, activa INTEGER NOT NULL,"
                   "titular TEXT NOT NULL)")
        rows = [(c, m, a, "TITULAR DE PRUEBA") for c, m, a in DEMO_CUENTAS]
        rows += [(p["cuenta"], p["municipio"], p["activa"], f"{p['nombres']} {p['ap1']} {p['ap2']}")
                 for p in PERSONAS if p["cuenta"]]
        # One account per household, held by an adult; none in San Juan del Río (JAPAM, not CEA).
        holders = [p for p in people if age(p["nacimiento"]) >= 18 and p["municipio"] in cea_municipios]
        share = HOMES_PER_PERSON * len(people) / max(len(holders), 1)
        used = {r[0] for r in rows}
        for p in holders:
            if rng.random() >= share:
                continue
            while (number := str(rng.randrange(10**8, 10**9))) in used:
                pass
            used.add(number)
            rows.append((number, p["municipio"], int(rng.random() < ACTIVE_ACCOUNT),
                         f"{p['nombres']} {p['ap1']} {p['ap2']}"))
        db.executemany("INSERT INTO cuentas VALUES (?, ?, ?, ?)", rows)

    fin = config.node_dir("finanzas") / "legacy.db"
    fin.unlink(missing_ok=True)
    with sqlite3.connect(fin) as db:
        db.execute("CREATE TABLE refrendo (curp TEXT PRIMARY KEY, adeudo INTEGER NOT NULL)")
        rows = [(c, 0) for c, _ in DEMO_ACTAS]
        rows += [(p["curp"], p.get("refrendo", 0)) for p in PERSONAS if age(p["nacimiento"]) >= 18]
        rows += [(p["curp"], REFRENDO_MXN * rng.randint(1, 3) if rng.random() < OWES_REFRENDO else 0)
                 for p in people if age(p["nacimiento"]) >= 18 and rng.random() < HAS_VEHICLE]
        db.executemany("INSERT INTO refrendo VALUES (?, ?)", rows)


if __name__ == "__main__":
    build(config.DATA_DIR)
    print(f"Synthetic legacy DBs written under {config.DATA_DIR}")
