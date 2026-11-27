# Paleta — ARCO

Sale del CSS real de las webs del Gobierno del Estado de Querétaro (27-nov-2026). No se encontró un manual de identidad publicado, así que no hay hex ni Pantone "oficiales": esto es lo que usan en el código.

## Lo que usa el gobierno

| Color | Hex | Dónde |
|---|---|---|
| **Marino institucional** | `#242B57` | Portal queretaro.gob.mx y todas sus dependencias (Finanzas, SEDEQ, SEDESU, SEJUVE, Transparencia), tenencia, becas SEDEQ, Querétaro Digital, Salud. Es el color en común. |
| Azul medio | `#266FB6` | Botones, títulos y pies de página del portal; Finanzas y Educación. |
| Azul claro | `#5B95C5` | Portal, becas, Querétaro Digital, Salud. |
| Aqua | `#3A8C88` | Enlaces y menú del portal. |
| Rosa | `#B63B83` | Botón de búsqueda del portal, SEJUVE, tenencia. |
| Gris azulado | `#758496` | Texto secundario en varios. |

## Paleta de ARCO (contraste WCAG medido)

| Rol | Hex | Contraste |
|---|---|---|
| Institucional (el blend) | `#242B57` | 13.5 sobre blanco |
| Apoyo (enlaces, botones secundarios) | `#266FB6` | 5.2 sobre blanco. No usar como texto sobre el marino (2.6). |
| **Acento propio** | `#F2A93B` ámbar | 6.8 sobre el marino, 8.8 sobre `#14182F`. No usar como texto sobre blanco (2.0). |
| Acento sobre fondo claro | `#9A5B00` | 5.4 sobre blanco |
| Texto | `#232223` / `#242B57` | más de 12 |
| Texto secundario | `#4A5869` | 7.3 sobre blanco |
| Fondos claros | `#FFFFFF` · `#F3F4F5` · `#E4EEF6` | |
| Fondo oscuro | `#0A0A0B` (tarjetas `#131315`) | texto claro 18.0. Negro neutro a propósito: el marino oscuro de fondo se ve genérico. |
| Bordes | `#AAB3BE` · `#C4C6C6` | solo decorativos |

**Evitar:** el guinda `#9D2449` (se lee como gobierno federal) y el rosa `#B63B83` (parecería una página oficial del estado).

**Sin verificar:** trámites.queretaro.gob.mx (se arma con JavaScript), CEA (403), portal tributario y Recaudanet (503), el logo del portal y el encabezado de USEBEQ (son imágenes).
