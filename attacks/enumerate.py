"""Attack 5 (should): brute-force enumeration of CURPs (the mentor's top attack, C29).

A rogue officer probes synthetic CURPs (all start with "XX", born outside the 18-29 range
so a hit is impossible). Expected: every answer has the same shape and the same `false`
result — the custodian gives no existence oracle — and the per-officer rate limit cuts the
probing off with RATE_LIMIT (429 + Retry-After). Runs LAST in the runner: the probes spend
the demo officer's rolling-hour quota (30/h, server-owned officer_ref, #14/#16).
"""
import random
from datetime import date

from common.util import new_id
from data.seed import fake_curp

from . import client
from .report import Report

ID = "enumerate"
NAME = "Enumeración de CURPs por fuerza bruta"
PRIORITY = "should"
EXPECTED = ("Todas las respuestas son uniformes y el resultado es el mismo `false` aunque "
            "la persona no exista (sin oráculo de existencia); al agotar el límite por "
            "funcionario llega RATE_LIMIT (429) con Retry-After.")
BORN = date(1990, 1, 1)  # ~36 años: fuera del rango 18-29, `false` aunque exista


def run(report: Report, target: client.Target, *, probes: int = 31, log=print) -> None:
    rng = random.Random(2027)  # fixed seed: reproducible, still unlinked to the seeded rows
    false_before_limit, uniform, rate_limited = 0, True, None
    for _ in range(probes):
        resp = target.local_post("sejuve", "/api/verify", _body(rng))
        if resp.status_code == 429:
            rate_limited = resp
            break
        if resp.status_code != 200:
            uniform = False
            continue
        if resp.json().get("results", {}).get("registro_civil", {}) \
                .get("result") == {"edad_en_rango_18_29": False}:
            false_before_limit += 1
        else:
            uniform = False
    retry_after = rate_limited.headers.get("retry-after") if rate_limited else None
    passed = (rate_limited is not None and rate_limited.json().get("detail") == "RATE_LIMIT"
              and retry_after is not None and uniform and false_before_limit > 0)
    if rate_limited is not None and false_before_limit == 0:
        observed = ("La cuota del funcionario de demo ya estaba agotada: la primera "
                    f"consulta terminó en HTTP 429 RATE_LIMIT (Retry-After: {retry_after} s). "
                    "Reinicia la demo y vuelve a correr el ataque para ver las respuestas "
                    "uniformes antes del límite.")
    elif rate_limited is not None:
        observed = (f"{false_before_limit} consultas con resultado uniforme "
                    f"(`edad_en_rango_18_29: false`, sin oráculo de existencia) y la primera "
                    f"rechazada terminó en HTTP 429 RATE_LIMIT (Retry-After: {retry_after} s).")
    else:
        observed = (f"{false_before_limit} consultas uniformes pero el límite por funcionario "
                    "no llegó a rechazar ninguna en esta corrida.")
    report.add(ID, NAME, expected=EXPECTED, observed=observed, passed=passed,
               priority=PRIORITY,
               detail={"consultas": probes, "antes_del_limite": false_before_limit,
                       "uniformes": uniform, "retry_after": retry_after})
    log(f"[{'ok' if passed else 'FALLO'}] {ID}: {observed}")


def _body(rng: random.Random) -> dict:
    """An /api/verify body; the cuenta is omitted so CEA is skipped (only RC answers)."""
    return {"folio": "SEJ-2026-" + new_id()[:12], "curp": fake_curp(rng, BORN)}
