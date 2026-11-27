# Marca ARCO — archivos finales

Elegidos por el equipo el 27-nov-2026: **J1** como lockup y **J2** como glifo.

| Archivo | Uso |
|---|---|
| `arco-lockup.svg` | Lockup (sello + nombre). Hereda el color del texto (`currentColor`). Para usar dentro de la web. |
| `arco-lockup-marino.svg` | Lockup en marino `#242B57`, para fondos claros y documentos. |
| `arco-lockup-blanco.svg` | Lockup en blanco, para fondos oscuros (`#14182F` o el marino). |
| `arco-glifo.svg` | Glifo. Hereda el color; el punto toma `--accent` si está definido. |
| `arco-glifo-color.svg` | Glifo marino con el punto ámbar `#F2A93B`. |
| `arco-glifo-blanco.svg` | Glifo blanco con el punto ámbar, para fondos oscuros. |
| `arco-glifo-marino.svg` | Glifo en un solo color, para sellos e impresión a una tinta. |
| `favicon.svg` | Glifo que cambia solo entre tema claro y oscuro. Ya está copiado en `app/src/app/icon.svg`. |

**Reglas mínimas**
- Lockup: no usarlo a menos de 24 px de alto; debajo de eso va el glifo.
- Glifo: a 16 px los tres arcos todavía se distinguen, pero el dintel se funde con ellos.
- El ámbar va solo en el punto. No pintar el nombre ni el marco de ámbar sobre blanco (contraste 2.0).
- Dejar alrededor un margen libre igual al grosor del marco.

**Pendiente de dibujo:** la pierna de la R baja un poco más que las otras letras.

Paleta completa en `../PALETA.md`. Las 60 propuestas de las que salió están en `../logos/`.
