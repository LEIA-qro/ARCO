"""CURP built the way RENAPO does, from name, surnames, sex, birth date and state (documentation/datos-fuentes.md).

Rules: Instructivo Normativo para la Asignación de la CURP (DOF 18-06-2018, reformed 18-10-2021),
article TERCERO, and the "Reglas para la ejecución de los procedimientos para la asignación de la
CURP" (SEGOB), section 5, special cases 1.1-1.18. State code QT: DOF 23-10-1996.

One deliberate change: positions 1-2 are always "XX", so no synthetic CURP can be a real one.
The check digit (position 18) isn't published by SEGOB ("algoritmo que asigna la aplicación"); this is
the formula public validators use, and it reproduces published CURPs.
"""
import unicodedata

CHARS = "0123456789ABCDEFGHIJKLMNÑOPQRSTUVWXYZ"  # value of each character for the check digit
VOWELS = "AEIOU"
CONSONANTS = "BCDFGHJKLMNPQRSTVWXYZ"
# Reglas 1.7 / 1.15: words skipped at the start of a compound name or surname.
PARTICLES = {"DA", "DAS", "DE", "DEL", "DER", "DI", "DIE", "DD", "Y", "EL", "LA", "LOS", "LAS", "LE", "LES",
             "MAC", "MC", "VAN", "VON"}
# Reglas 1.3 / 1.16: if the first name is one of these and there is a second, the second one counts.
SKIPPED_FIRST_NAMES = {"MARIA", "MA.", "MA", "M.", "M", "JOSE", "J.", "J"}
STATE_QUERETARO = "QT"
# Regla 1.8: if positions 1-4 spell one of these, the second letter becomes X. The current Anexo 1 isn't
# published with the Reglas; this is the list public validators use.
BAD_WORDS = set(
    "BACA BAKA BUEI BUEY CACA CACO CAGA CAGO CAKA CAKO COGE COGI COJA COJE COJI COJO COLA CULO FALO FETO "
    "GETA GUEI GUEY JETA JOTO KACA KACO KAGA KAGO KAKA KAKO KOGE KOGI KOJA KOJE KOJI KOJO KOLA KULO LILO "
    "LOCA LOCO LOKA LOKO MAME MAMO MEAR MEAS MEON MIAR MION MOCO MOKO MULA MULO NACA NACO PEDA PEDO PENE "
    "PIPI PITO POPO PUTA PUTO QULO RATA ROBA ROBE ROBO RUIN SENO TETA VACA VAGA VAGO VAKA VUEI VUEY WUEI "
    "WUEY".split())


def normalize(text: str) -> str:
    """Upper case, accents off (Ü → U, regla 1.6), but Ñ stays Ñ."""
    out = []
    for ch in text.upper().strip():
        if ch == "Ñ":
            out.append(ch)
            continue
        out.append("".join(c for c in unicodedata.normalize("NFD", ch) if not unicodedata.combining(c)))
    return " ".join("".join(out).split())


def _first_word(words: list[str]) -> str:
    """Regla 1.5 / 1.7: first word of a compound name or surname that isn't a particle."""
    words = [w for part in words for w in part.replace("-", " ").split()]
    rest = [w for w in words if w not in PARTICLES]
    return (rest or words or [""])[0]


def _key_name(names: str) -> str:
    words = normalize(names).split()
    if len(words) > 1 and words[0] in SKIPPED_FIRST_NAMES:
        words = words[1:]
    return _first_word(words)


def _clean(letter: str) -> str:
    """Regla 1.1 / 1.4 / 1.12 / 1.18: Ñ or a special character in a key position becomes X."""
    return letter if letter.isalpha() and letter != "Ñ" else "X"


def _internal(word: str, pool: str) -> str:
    """First letter of `pool` after the first character; X if none (reglas 1.9, 1.13)."""
    for ch in word[1:]:
        if ch in pool or (pool != VOWELS and ch == "Ñ"):
            return _clean(ch)
        if not ch.isalpha():  # D/AMICO: the special character is the one that counts
            return "X"
    return "X"


def root_letters(names: str, surname1: str, surname2: str | None) -> tuple[str, str]:
    """Positions 1-4 and 14-16 as RENAPO would build them (before the XX marker)."""
    s1 = _first_word(normalize(surname1).split()) if surname1 else ""
    s2 = _first_word(normalize(surname2).split()) if surname2 else ""
    name = _key_name(names)
    if not s1:  # regla 1.11: no surnames
        head = "XXX" + _clean(name[:1])
    else:
        head = _clean(s1[0]) + _internal(s1, VOWELS) + (_clean(s2[0]) if s2 else "X") + _clean(name[:1])
    if head in BAD_WORDS:
        head = head[0] + "X" + head[2:]
    tail = ((_internal(s1, CONSONANTS) if s1 else "X") + (_internal(s2, CONSONANTS) if s2 else "X")
            + _internal(name, CONSONANTS))
    return head, tail


def check_digit(first17: str) -> str:
    """Position 18: weights 18..2 over the first 17 characters, then (10 - sum % 10) % 10."""
    total = sum(CHARS.index(ch) * (18 - i) for i, ch in enumerate(first17))
    return str((10 - total % 10) % 10)


def differentiator(year: int, homonym: int = 0) -> str:
    """Position 17: 0-9 up to 1999, A-J from 2000; anything above 0 / A marks a homonym."""
    if not 0 <= homonym <= 9:
        raise ValueError("At most 10 homonyms per root")
    return str(homonym) if year < 2000 else "ABCDEFGHIJ"[homonym]


def build(names: str, surname1: str, surname2: str | None, sex: str, born, state: str = STATE_QUERETARO,
          homonym: int = 0) -> str:
    """Synthetic CURP: RENAPO layout with positions 1-2 replaced by XX."""
    head, tail = root_letters(names, surname1, surname2)
    first17 = ("XX" + head[2:] + born.strftime("%y%m%d") + sex + state + tail
               + differentiator(born.year, homonym))
    return first17 + check_digit(first17)
