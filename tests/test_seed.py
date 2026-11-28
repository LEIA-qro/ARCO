"""The synthetic seed follows the public sources it cites (documentation/datos-fuentes.md)."""
import random
import sqlite3
from datetime import date

import pytest

from common import config
from data import curp, seed

# Official examples from the "Reglas para la ejecución de los procedimientos para la asignación de la
# CURP" (SEGOB), section 5. LOBM, LOGA, SPJ and RGM are left out: they contradict the rules they illustrate.
HEAD = [("MARIA LUISA", "PEREZ", "HERNANDEZ", "PEHL"), ("MA. GUADALUPE", "ESTRADA", "LOPEZ", "EALG"),
        ("JOSE MARIA", "HERNANDEZ", "LUGO", "HELM"), ("LUCERO BEATRIZ ALONDRA", "PEREZ", "GARCIA", "PEGL"),
        ("JAVIER ENRIQUE", "ROMERO", "PALAZUELOS", "ROPJ"), ("GUADALUPE JOSE MARIA", "REYES", "GARDU", "REGG"),
        ("ALBERTO", "ÑANDO", "RODRIGUEZ", "XARA"), ("TOMAS", "CASTILLEJO", "ÑANDÚ", "CAXT"),
        ("JUAN JOSE", "D/AMICO", "ALVAREZ", "DXAJ"), ("´ESSIO", "TORRES", "BRAVO", "TOBX"),
        ("ROCIO", "RIVA PALACIO", "CRUZ", "RICR"), ("ROBERTO", "LOPEZ-CASTILLO", "HOGAZA", "LOHR"),
        ("ILIANA", "GUILLEN", "DEL CASTILLO-RODRIGUEZ", "GUCI"), ("DALIA", "ARGÜELLO", "PEREZ", "AUPD"),
        ("CARLOS", "MC GREGOR", "LOPEZ", "GELC"), ("VAN ROB", "PEREZ", "GALEAZI", "PEGR"),
        ("OFELIA", "PEDRERO", "DOMINGUEZ", "PXDO"), ("OSCAR", "JOHNSON", "TORRES", "JXTO"),
        ("ANDRES", "ICH", "RODRIGUEZ", "IXRA"), ("YAZBEK", "SMRZ", "JAROSVAL", "SXJY"),
        ("JULIO TOMAS", "GARDUÑO", None, "GAXJ"), ("MARGARITA", "ZARO", None, "ZAXM"), ("JUAN", "", None, "XXXJ")]
TAIL = [("ALBERTO", "OÑATE", "RODRIGUEZ", "XDL"), ("PAOLA", "EÑUMA", "ROSAS", "XSL"),
        ("ANDRES", "PO", "BARRIOS", "XRN"), ("MANUEL", "PEDROZA", "UEIA", "DXN"), ("LETICIA", "LUNA", None, "NXT"),
        ("CLAUDIO", "ZITLALPOPOCA", None, "TXL"), ("LUCERO BEATRIZ ALONDRA", "PEREZ", "GARCIA", "RRC"),
        ("JAVIER ENRIQUE", "ROMERO", "PALAZUELOS", "MLV"), ("GUADALUPE JOSE MARIA", "REYES", "GARDU", "YRD"),
        ("MA. DE LOS ANGELES", "MORENO", "SANCHEZ", "RNN"), ("FEDERICO", "", None, "XXD"),
        ("FABIOLA", "", None, "XXB"), ("JUAN JOSE", "O'HARA", "ALVAREZ", "XLN")]


@pytest.mark.parametrize("names,s1,s2,expected", HEAD)
def test_positions_1_to_4_follow_the_official_examples(names, s1, s2, expected):
    assert curp.root_letters(names, s1, s2)[0] == expected


@pytest.mark.parametrize("names,s1,s2,expected", TAIL)
def test_positions_14_to_16_follow_the_official_examples(names, s1, s2, expected):
    assert curp.root_letters(names, s1, s2)[1] == expected


def test_check_digit_matches_the_published_example():
    assert curp.check_digit("RACW050729MMCSHNA") == "2"  # CURP example on Wikipedia (es)
    assert curp.check_digit("XXAA050312HQTXXXA") == "1"  # demo applicant


def test_position_17_is_digit_until_1999_and_a_to_j_after():
    assert curp.differentiator(1999) == "0" and curp.differentiator(2000) == "A"
    assert curp.differentiator(1980, 3) == "3" and curp.differentiator(2005, 9) == "J"
    with pytest.raises(ValueError):
        curp.differentiator(2005, 10)


def test_built_curp_layout():
    value = curp.build("MARÍA FERNANDA", "RUIZ", "FLORES", "M", date(2001, 11, 30))
    assert value.startswith("XXFF011130MQT") and value[13:16] == "ZLR" and value[16] == "A"
    assert value[17] == curp.check_digit(value[:17])


def test_generated_curps_follow_the_renapo_layout():
    rng = random.Random(1)
    for _ in range(300):
        born = seed.birth_date(rng)
        value = seed.fake_curp(rng, born)
        assert len(value) == 18 and value.startswith("XX") and value[11:13] == "QT"
        assert value[4:10] == born.strftime("%y%m%d") and value[10] in "HM"
        assert value[16] in ("ABCDEFGHIJ" if born.year >= 2000 else "0123456789")
        assert value[17] == curp.check_digit(value[:17])


def test_ages_follow_the_2020_census():
    rng = random.Random(2)
    ages = [seed.age(seed.birth_date(rng)) for _ in range(20_000)]
    young = sum(18 <= a <= 29 for a in ages) / len(ages)
    minors = sum(a < 18 for a in ages) / len(ages)
    assert young == pytest.approx(0.213, abs=0.015) and minors == pytest.approx(0.296, abs=0.015)


def test_population_table_adds_up_to_the_state_total():
    assert len(seed.POPULATION) == 18 and sum(seed.POPULATION.values()) == 2_368_467


def test_population_has_unique_curps():
    people = seed.population(random.Random(3), 3000)
    values = [p["curp"] for p in people] + [p["curp"] for p in seed.PERSONAS]
    assert len(values) == len(set(values))


def test_homonyms_get_the_next_differentiator(monkeypatch):
    monkeypatch.setattr(seed, "birth_date", lambda rng: date(1988, 4, 2))
    monkeypatch.setattr(seed, "random_name", lambda rng, sex, born: ("JUAN", "PÉREZ", "LÓPEZ"))
    monkeypatch.setattr(seed, "MEN", 1.0)
    values = [p["curp"] for p in seed.population(random.Random(4), 3)]
    assert [v[16] for v in values] == ["0", "1", "2"] and len({v[:16] for v in values}) == 1


def test_demo_personas_match_their_story():
    by_key = {p["clave"]: p for p in seed.PERSONAS}
    assert 18 <= seed.age(by_key["elegible"]["nacimiento"]) <= 29
    assert seed.age(by_key["mayor_de_29"]["nacimiento"]) > 29
    assert seed.age(by_key["menor_de_18"]["nacimiento"]) < 18
    assert by_key["san_juan_del_rio"]["cuenta"] is None
    assert by_key["cuenta_inactiva"]["activa"] == 0
    for p in seed.PERSONAS:
        assert p["curp"].startswith("XX") and p["curp"][17] == curp.check_digit(p["curp"][:17])


def test_built_databases(tmp_path, monkeypatch):
    monkeypatch.setattr(config, "DATA_DIR", config.DATA_DIR)  # build() repoints it; restore after
    seed.build(tmp_path, n=600)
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
        names = db.execute("SELECT nombres, primer_apellido FROM actas WHERE curp = ?",
                           (seed.PERSONAS[0]["curp"],)).fetchone()
    assert names == ("MARIANA", "LÓPEZ")
