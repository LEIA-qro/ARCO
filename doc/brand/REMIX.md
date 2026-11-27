# Ronda 2 — remix de los elegidos

El equipo eligió cinco propuestas de la ronda 1. Léelas todas (SVG y su NOTAS.md) antes de empezar:

| Código | Archivo | Qué es |
|---|---|---|
| B5 | `logos/b-puente/05-origen-intacto.svg` | Un bloque con el dato guardado adentro; un arco sale por encima y deja caer un solo punto. |
| C1 | `logos/c-tipografico/01-vano.svg` | Wordmark pesado; la A es un pilar con una puerta de medio punto. |
| D4 | `logos/d-sello/04-timbre.svg` | Sello de goma sobrio: doble marco, dintel y tres arcos del acueducto. |
| E3 | `logos/e-modulo/03-cuadrantes-arco.svg` | Cuatro cuadrantes (derechos A-R-C-O) cruzados por un arco calado. |
| E4 | `logos/e-modulo/04-capas-vano.svg` | Dos anillos de resguardo alrededor de un vano con una sola abertura. |

Lo que tienen en común y parece gustar: masa sólida, un vano o puerta calado, algo guardado adentro, aire de sello oficial, y la idea de que sale una sola cosa.

**Tu trabajo:** tomar UNA de ellas como ancla (te la asignan) y entregar 5 remixes distintos entre sí:
1. La ancla **depurada**: misma idea, mejor dibujada (proporciones, grosores, espaciado, lectura a 32 px).
2. a 5. Cuatro **cruces**: la ancla combinada con rasgos de cada una de las otras cuatro elegidas (uno por cruce). Di en NOTAS.md qué tomaste de cada una.

**Contrato técnico:** el mismo de `BRIEF.md` (léelo): SVG autocontenido, viewBox 480×240 y `-iso.svg` de 240×240, nombre ARCO con paths propios, trazo mínimo 6, sin `<text>`, sin script, sin imágenes, validar con xmllint. Dos cambios para esta ronda:
- Sigue todo en `currentColor`, pero puedes marcar **un solo elemento de acento** por logo (el punto que sale, la palomita, la clave) con `fill="var(--accent, currentColor)"` o `stroke="var(--accent, currentColor)"`. Debe funcionar igual si el acento no existe.
- Usa ids únicos con el prefijo de tu carpeta si necesitas máscaras o clips.

Paleta con la que se van a pintar (para que pienses en ella, no para escribirla en el SVG): marino institucional `#242B57`, azul medio `#266FB6`, acento ámbar `#F2A93B`.

Renderiza cada propuesta y mírala en grande y a ~32 px antes de darla por buena (`qlmanage -t -s 800 -o <tmp> archivo.svg` u otra herramienta que exista). Entrega `01-slug.svg` … `05-slug.svg`, sus `-iso.svg` y `NOTAS.md` con una línea por propuesta. No toques nada fuera de tu carpeta ni hagas commits.
