# Compuerta Rust: PyO3 compila e importa en Windows

- **Persona:** Santiago Saldaña Subías (con Claude Code)
- **Fecha:** 2026-11-27 16:50
- **Issue / PR:** #29 / #30, #32
- **Archivos:** `WORKPLAN.md`, `BLUEPRINT.md` (C35, fila 21 de Q&A)

## Qué cambió
Se decidió mover a Rust solo el núcleo criptográfico (`arco_core`), con la implementación en Python como referencia y respaldo. La compuerta de las 18:00 pasó a las 16:50.

## Decisiones
- Solo el núcleo va en Rust: el código que toca llaves y texto en claro. Nodos, hub, UI y almacenamiento siguen en Python/JS; reescribirlos con ~15 h restantes era el riesgo más grande.
- Rust se compila en el escritorio de Santiago (acceso por Parsec) y la wheel `abi3` se distribuye por GitHub Release, así ninguna laptop necesita Rust ni Visual Studio.
- El pitch menciona Rust solo si llega a la demo (mismo criterio que lo post-cuántico, C6).

## Cómo se probó
```
maturin build --release        # crate PyO3 0.23 con abi3-py312
pip install target/wheels/arco_gate-0.1.0-cp312-abi3-win_amd64.whl
python -I -c "import arco_gate; print(arco_gate.hello())"
```
Compiló en 12 s e importó en un venv limpio. Toolchain: rustup 1.29.3, rustc 1.100.1 (stable MSVC), maturin 1.16.

## Evidencia ISO / ley
A.8.24 (uso de criptografía), A.8.28 (seguridad de memoria en el código que toca llaves).

## Para el pitch / Q&A
"El código que toca las llaves está en Rust; lo demás, en Python. Las dos implementaciones comparten el mismo formato y se prueban una contra la otra."

## Pendiente
Implementar `arco_core` (#29) después de la versión en Python (#11, #12). Compuerta de interoperabilidad a la 01:00.
