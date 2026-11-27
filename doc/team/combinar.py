"""Junta las notas de doc/team/<persona>/ en doc/COMPILADO.md.

    python doc/team/combinar.py

Salida: una línea de tiempo de todo el equipo y, después, las notas completas por persona.
"""
import re
from pathlib import Path

TEAM = Path(__file__).resolve().parent
OUT = TEAM.parent / "COMPILADO.md"
NAME = re.compile(r"^(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})-(.+)\.md$")


def notes():
    for person in sorted(p for p in TEAM.iterdir() if p.is_dir()):
        for path in sorted(person.glob("*.md")):
            match = NAME.match(path.name)
            if not match:
                continue  # README.md y archivos sin fecha
            y, mo, d, h, mi, _ = match.groups()
            text = path.read_text(encoding="utf-8").strip()
            title = next((line[2:].strip() for line in text.splitlines() if line.startswith("# ")), path.stem)
            yield {"person": person.name, "when": f"{y}-{mo}-{d} {h}:{mi}", "title": title,
                   "path": path, "text": text}


def main() -> None:
    items = list(notes())
    lines = ["# ARCO: notas compiladas del equipo", "",
             f"Generado con `python doc/team/combinar.py`. {len(items)} notas.", "",
             "## Línea de tiempo", "", "| Fecha | Persona | Nota |", "|---|---|---|"]
    for it in sorted(items, key=lambda i: i["when"]):
        rel = it["path"].relative_to(TEAM.parent).as_posix()
        lines.append(f"| {it['when']} | {it['person']} | [{it['title']}]({rel}) |")
    for person in sorted({i["person"] for i in items}):
        lines += ["", f"## {person}", ""]
        for it in sorted((i for i in items if i["person"] == person), key=lambda i: i["when"]):
            body = re.sub(r"^#(#*) ", r"###\1 ", it["text"], flags=re.M)  # baja los títulos dos niveles
            lines += [body, ""]
    OUT.write_text("\n".join(lines).rstrip() + "\n", encoding="utf-8")
    print(f"{len(items)} notas en {OUT}")


if __name__ == "__main__":
    main()
