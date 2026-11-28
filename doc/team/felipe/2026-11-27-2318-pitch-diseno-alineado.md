# Diseño del pitch alineado con el guion en tres frases

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 23:18
- **Issue / PR:** #102
- **Archivos:** `doc/design/pitch/DISENO.md`

## Qué cambió
Tres escenas de `DISENO.md` (el diseño de `/pitch`) coinciden ahora con el guion y con las reglas de lo que se dice en voz alta:
- **f1:** el piloto nombra las tres dependencias (SEJUVE, Registro Civil y CEA), en pantalla y en la frase.
- **f2:** la frase hablada dice "acceso y rectificación" en vez de "sus derechos ARCO" (el texto en pantalla ya lo decía).
- **e4:** la frase hablada ya no dice "post-cuántico"; el texto en pantalla (`ML-KEM + X25519`) no cambia.

## Decisiones
- Solo los tres cambios que Felipe aprobó. No se tocó "INE" (es el centro de la apertura; decisión de Felipe) ni la estructura de la apertura (se decide con Perea).
- No se recalcularon los tiempos: la frase de f1 crece dos palabras y la de e4 pierde una.

## Cómo se probó
```
git diff --stat origin/main
```
Solo cambia `doc/design/pitch/DISENO.md` (4 líneas) y esta nota. Sin código.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
En voz alta: "acceso y rectificación", nunca "garantiza los derechos ARCO"; el cifrado se nombra "híbrido".

## Pendiente
- Del #102 siguen abiertos: cifra de Perea para c1, apertura única (Fortinet o la copia), "INE" en el diseño, recorte de `doc/pitch.md` a 3:00 y construir `/pitch`.
- Revisar el tiempo de f1 en ensayo.
