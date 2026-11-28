"""The synthetic seed follows the public sources it cites (doc/datos-fuentes.md)."""
import random
import sqlite3
from datetime import date

import pytest

from common import config
from data import seed


def test_check_digit_matches_the_published_example():
    assert seed.check_digit("RACW050729MMCSHNA") == "2"  # CURP example on Wikipedia (es)
    assert seed.check_digit("XXAA050312HQTXXXA") == "1"  # demo applicant


def test_generated_curps_follow_the_renapo_layout():
    rng = random.Random(1)
    for _ in range(300):
        born = seed.birth_date(rng)
        curp = seed.fake_curp(rng, born, rng.choice("HM"))
        assert len(curp) == 18 and curp.startswith("XX") and curp[11:13] == "QT"
        assert curp[4:10] == born.strftime("%y%m%d") and curp[10] in "HM"
        assert curp[16].isalpha() if born.year >= 2000 else curp[16].isdigit()
        assert curp[17] == seed.check_digit(curp[:17])


def test_ages_follow_the_2020_census():
    rng = random.Random(2)
    ages = [(seed.REFERENCE - seed.birth_date(rng)).days // 365 for _ in range(20_000)]
    young = sum(18 <= a <= 29 for a in ages) / len(ages)
    minors = sum(a < 18 for a in ages) / len(ages)
    assert young == pytest.approx(0.213, abs=0.015) and minors == pytest.approx(0.296, abs=0.015)


def test_population_table_adds_up_to_the_state_total():
    assert len(seed.POPULATION) == 18 and sum(seed.POPULATION.values()) == 2_368_467


def test_built_databases(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", config.DATA_DIR)  # build() repoints it; restore after
    seed.build(tmp_path, n=400)
    with sqlite3.connect(tmp_path / "cea" / "legacy.db") as db:
        municipios = {m for (m,) in db.execute("SELECT municipio FROM cuentas")}
    assert "San Juan del Río" not in municipios  # JAPAM serves it, not the CEA
    with sqlite3.connect(tmp_path / "finanzas" / "legacy.db") as db:
        tables = {t for (t,) in db.execute("SELECT name FROM sqlite_master WHERE type='table'")}
        owed = [a for (a,) in db.execute("SELECT adeudo FROM refrendo")]
    assert tables == {"refrendo"}  # predial is municipal: the state custodian doesn't hold it
    assert all(a % seed.REFRENDO_MXN == 0 for a in owed) and 0 < sum(a > 0 for a in owed) < len(owed)
    with sqlite3.connect(tmp_path / "registro_civil" / "legacy.db") as db:
        assert db.execute("SELECT fecha_nacimiento FROM actas WHERE curp = ?",
                          (seed.DEMO_ACTAS[0][0],)).fetchone() == ("2005-03-12",)
    assert date.fromisoformat(seed.DEMO_ACTAS[0][1]) < seed.REFERENCE
