"""Closed predicate catalog (BLUEPRINT §2.Q3, C33). Each custodian reads its legacy DB read-only.

"Not found" and "false" return the same False: no existence oracle (C29).
"""
import sqlite3
from datetime import date

from common import config


def open_readonly(node_id: str) -> sqlite3.Connection:
    path = (config.node_dir(node_id) / "legacy.db").as_posix()
    return sqlite3.connect(f"file:{path}?mode=ro", uri=True)  # read-only (A.8.3)


def edad_en_rango(db: sqlite3.Connection, subject: dict, params: dict, today: date) -> bool:
    row = db.execute("SELECT fecha_nacimiento FROM actas WHERE curp = ?", (subject["curp"],)).fetchone()
    if row is None:
        return False
    born = date.fromisoformat(row[0])
    age = today.year - born.year - ((today.month, today.day) < (born.month, born.day))
    return params["min"] <= age <= params["max"]


def cuenta_activa_en_municipio(db: sqlite3.Connection, subject: dict, params: dict, today: date) -> bool:
    row = db.execute("SELECT municipio, activa FROM cuentas WHERE cuenta = ?",
                     (subject["cuenta_cea"],)).fetchone()
    return row is not None and bool(row[1]) and row[0] in params["municipios"]


CATALOG = {
    "registro_civil": {"edad_en_rango": edad_en_rango},
    "cea": {"cuenta_activa_en_municipio": cuenta_activa_en_municipio},
    "finanzas": {},  # adeudo_refrendo_vehicular has no policy: always denied (insider-attack demo)
}


def result_key(name: str, params: dict) -> str:
    if name == "edad_en_rango":
        return f"edad_en_rango_{params['min']}_{params['max']}"
    return name
