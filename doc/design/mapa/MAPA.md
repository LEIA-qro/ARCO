# Mapa de Querétaro para el display de acceso

> **Histórico (2026-11-28).** El mapa vigente ya no es el diorama 2D que se plantea aquí: inicio, Acceso y pitch dibujan la maqueta neon de `web/src/components/mapa/neon/` (ver `web/STACK.md`, sección "Mapa de Querétaro"). Los datos y el razonamiento de proyección siguen sirviendo de referencia.

Informe y plan para cambiar la partitura del equipo 2 por un **mapa del Estado de Querétaro** en diorama 2D con ilusión de 3D. Aquí se resuelve el mapa. Las sedes y sus coordenadas las investiga otro agente; las que aparecen en las vistas previas son **ilustrativas** y van marcadas con `*`.

Contenido de esta carpeta:

| Ruta | Qué es |
|---|---|
| `datos/queretaro.geo.json` | 18 municipios simplificados, WGS84, 68 KB |
| `datos/queretaro.paths.json` | paths SVG ya proyectados: vista estado y vista lupa (zona metropolitana), con nombres, centroides y constantes de proyección; 69 KB sin comprimir, 20 KB con gzip |
| `scripts/` | los scripts que generan los datos, solo con Python estándar (`topologia.py`, `construir.py`, `vista_previa.py`, `diorama_previa.py`) |
| `vistas/` | vistas previas renderizadas (planas y en diorama a 1920 y 1366) |

---

## 0. Cómo proyecta y anima hoy la partitura (resumen de lo leído)

Árbol leído (solo lectura): `arco-wt/e2-panel/web/src/components/acceso/partitura/{partitura.tsx,simulacion.ts}` y `pantalla.tsx`.

- **Escena en coordenadas de plano** `(x, y, z)`: x = tiempo a lo largo de las losas, y = profundidad (las losas una tras otra), z = altura.
- **Proyección** `proyector(rx, ry, rz, k, ox, oy)`: rotación Rz → Rx → Ry y proyección ortográfica, o sea dos filas de una matriz 3×3. El resultado es **afín**: `pantalla = o + k·(a1·x + a2·y + a3·z, b1·x + b2·y + b3·z)`. Pose de reposo `rx 35°, ry −8°, rz −4°`; el puntero mueve ±5° en rx y ±7° en ry.
- **Encuadre** `encuadre(w, h)`: proyecta las esquinas de la escena en la pose de reposo, calcula `k` y el origen para que quepa, y deja el aire sobrante abajo.
- **Volumen**: cada losa se dibuja como 4 polígonos calculados cada cuadro con `P.p` (sombra desplazada en z=0, frente, lado y cara superior).
- **Puntadas**: `arco()` es una parábola en z de 28 pasos (`H = 90 + 0.3·|Δy|`), con sombra plana (`tramosSombra`) que se corta en los huecos entre losas. La bloqueada levanta una `Barrera` en el canto de la losa de Finanzas.
- **Animación**: un solo `requestAnimationFrame` en `useEscena` avanza el reloj `t` (se publica a React a 45 Hz) y mueve dos `useSpring` de `motion` (puntero o deriva con dos senos). Todo el SVG se vuelve a renderizar con la `t` y la pose nuevas. `simulacion.ts` es determinista: misma `t`, mismo dibujo. Con movimiento reducido la pose queda fija.
- **Contenedor** (`pantalla.tsx`): grid `[1fr | 28rem]` y desde `xl` `[1fr | 30rem]`. El display lleva padding `clamp(2rem,3.6vw,4.5rem)`, arriba el lockup de ARCO (`10.5vh`) y abajo el "0 datos personales". El diorama ocupa lo que queda.

Medidas del área del diorama calculadas con esos `clamp` (no medidas en navegador):

| Pantalla | Display (columna) | Área útil del diorama |
|---|---|---|
| 1920×1080 | 1440 px (75 %) | **≈ 1302 × 745 px** |
| 1366×768 | 886 px (65 %; el formulario mide 30rem desde `xl`) | **≈ 788 × 530 px** |

---

## 1. Geometría: fuente elegida y comparación

### Fuente elegida: INEGI, Marco Geoestadístico (diciembre de 2025), por su servicio web

- Municipios: `https://gaia.inegi.org.mx/wscatgeo/v2/geo/mgem/22` → GeoJSON, **752,316 bytes**, 18 municipios, un polígono sin huecos cada uno; SHA-256 `908a3670…51a4`.
- Contorno estatal, solo para validar: `https://gaia.inegi.org.mx/wscatgeo/v2/geo/mgee/22` → **297,649 bytes**; SHA-256 `b809129e…7cbe`.
- Mancha urbana para la lupa: polígonos de localidades de Querétaro (014), Corregidora (006) y El Marqués (011): `https://gaia.inegi.org.mx/wscatgeo/v2/geo/localidades/pol/22/{014,006,011}` → 408,559 + 179,539 + 281,363 bytes. Solo se usan las de `ambito = "URBANO"`.
- Metadatos que trae la respuesta: `"Fuente_informacion_vectorial": "INEGI. Marco Geoestadístico, diciembre de 2025"`. Las coordenadas vienen en geográficas EPSG:6365 (ITRF2008); frente a WGS84 la diferencia es menor a 1 m, despreciable aquí.
- Licencia: **Términos de Libre Uso de la Información del INEGI** (https://www.inegi.org.mx/inegi/terminos.html). Permiten copiar, adaptar, extraer y explotar comercialmente. A cambio piden: dar crédito al INEGI con el formato "Fuente: INEGI, <producto>, <fecha>"; avisar al usuario final de cualquier transformación; y no dar a entender una postura oficial del INEGI.
- Calidad: la topología es perfecta. Los 18 anillos comparten vértices idénticos en cada frontera: 7,958 aristas compartidas por exactamente 2 municipios y ninguna por 3 o más. El exterior de los municipios coincide vértice por vértice con el contorno estatal (10,821 de 10,821). El área total en la proyección elegida da **11,724 km²**, contra unos 11.7 mil km² oficiales (cifra exacta no reverificada).

Lo descargado se guardó en el scratchpad y no se ejecutó nada que viniera dentro. Se procesó con `python3 -I` y scripts propios en otra carpeta.

### Comparación

| Fuente | Licencia y atribución | Municipios | Detalle | Formato / peso para Querétaro | Veredicto |
|---|---|---|---|---|---|
| **INEGI MG dic-2025 (servicio wscatgeo)** | Libre uso INEGI. Atribución "Fuente: INEGI, …" y aviso de transformación | Sí, los 18 y oficiales | Alto (~19k vértices) | GeoJSON por estado, 0.75 MB, sin reproyectar | **Elegida**: oficial, la versión más reciente, el formato más directo |
| INEGI MG por descarga (zip shapefile por entidad) | Igual | Sí | Igual, más capas (manzanas, AGEB) | Zip de decenas de MB en Lambert (LCC, ITRF2008); hay que reproyectar (pyproj) | Mismo dato con más trabajo y más peso |
| geoBoundaries MEX ADM2 | CC BY 4.0, más la atribución de la fuente de origen (INEGI) | Sí | Depende de la versión; hay "simplified" | Archivo nacional, varios MB | Derivado de INEGI y de una vigencia menos clara: no aporta |
| Natural Earth admin-1 | Dominio público | **No** (solo estados) | Bajo (1:10m) | Archivo mundial | No sirve: no tiene municipios |
| OpenStreetMap (relaciones admin_level 6) | **ODbL**: "© OpenStreetMap contributors" y *share-alike* de la base derivada | Sí | Variable; en México muchos límites vienen importados de INEGI | Overpass o extractos `.pbf` | El share-alike complica sin necesidad |
| Datos abiertos del gobierno (datos.gob.mx / estatal) | Libre uso MX (equivalente a CC BY 4.0) | En general republican el MG de INEGI | Igual o peor | Varía | Sin ventaja sobre la original |

---

## 2. Simplificación y proyección

### Proyección: equirectangular con paralelo estándar en la latitud media

```
LAT0 = 20.8425   LON0 = -99.82          (centro de la caja del estado)
R = 6371.0088 km  KM_GRADO = R·π/180 = 111.195 km
COS0 = cos(LAT0) = 0.93456
kx = (lon − LON0) · COS0 · KM_GRADO      // km al este
ky = (lat − LAT0) · KM_GRADO             // km al norte
x  = ox + kx · esc                       // viewBox; y crece hacia abajo
y  = oy − ky · esc
```

Por qué basta: el estado mide 1.65° de latitud (20.02–21.67). El factor `cos(lat)` varía de 0.9397 a 0.9293, así que el error de escala este-oeste en los bordes es de **±0.55 %**, menos de 3 px en una placa de 500 px. Una Lambert o UTM 14N daría el mismo dibujo y metería una dependencia (pyproj) y constantes más opacas. La equirectangular además se invierte trivialmente; así se generó el GeoJSON simplificado.

Constantes de cada vista (también vienen en `queretaro.paths.json`):

| Vista | viewBox | `esc` (unidades/km) | `ox` | `oy` |
|---|---|---|---|---|
| `estado` | `0 0 1000 1079` | 5.6 | 499.8881 | 539.5074 |
| `zm` (lupa) | `0 0 1000 955` | 34.3675 | 2500.0 | −353.4887 |

La lupa cubre `lon −100.52…−100.24, lat 20.50…20.75`, unos 29 × 28 km. En la vista estado ese recuadro es `caja_zm = [[92.5, 752.8], [255.5, 597.1]]` (esquinas SO y NE).

Para TypeScript (archivo nuevo `mapa/geo.ts`):

```ts
const R = 6371.0088, LAT0 = 20.8425, LON0 = -99.82;
const KM_GRADO = (R * Math.PI) / 180;
const COS0 = Math.cos((LAT0 * Math.PI) / 180);
export interface Vista { esc: number; ox: number; oy: number }
/** (lat, lon) WGS84 → km este/norte desde el centro del estado */
export const aKm = (lat: number, lon: number) => ({ x: (lon - LON0) * COS0 * KM_GRADO, y: (lat - LAT0) * KM_GRADO });
/** (lat, lon) → coordenadas del viewBox de una vista (estado o zm) */
export function aVista(v: Vista, lat: number, lon: number) {
  const k = aKm(lat, lon);
  return { x: v.ox + k.x * v.esc, y: v.oy - k.y * v.esc };
}
```

Con esto cada sede se ubica con su lat/lon real: `aVista(paths.zm.vista, 20.5931, -100.392)`.

### Simplificación: Douglas-Peucker topológico (estilo TopoJSON), hecho a mano

1. Se parten los anillos en **arcos** donde cambia el conjunto de municipios vecinos: 51 arcos, de los cuales 18 son exteriores y 33 compartidos. Cada frontera se simplifica **una sola vez**, así que dos municipios vecinos nunca quedan con huecos ni traslapes.
2. Douglas-Peucker por arco, ya proyectado, con tolerancia de **0.6 unidades** en la vista estado (≈107 m). La placa del estado se ve a ~0.45 px por unidad en 1920, así que la tolerancia es menor a 0.3 px en pantalla: invisible.
3. Coordenadas cuantizadas a 0.1 y paths en comandos **relativos** (`l dx dy`) para que pesen poco.
4. Lupa: los mismos arcos con tolerancia 0.8 en su vista (≈23 m) y recortados al rectángulo (Liang-Barsky). Mancha urbana con tolerancia 1.6, recorte Sutherland-Hodgman y descarte de manchas menores a 40 u² (~0.03 km²).

Resultado: 2,045 vértices de 18,830.

| Pieza | Bytes |
|---|---|
| `estado.contorno` (1 path) | 7,883 |
| `estado.limites` (límites internos, cada frontera una vez) | 9,809 |
| **contorno + límites del estado** | **17.7 KB** ✅ (objetivo < 40 KB) |
| `zm.borde_estatal` + `zm.limites` | 2.1 KB |
| `zm.urbano` (mancha urbana) | 18.9 KB |
| **todo lo que se dibuja** | **≈ 39 KB** |
| `estado.municipios[].d` (18 paths rellenables; opcionales, solo para resaltar un municipio) | 26.9 KB |
| `queretaro.paths.json` completo | 68.6 KB (19.9 KB gzip) |
| `queretaro.geo.json` (WGS84, 5 decimales) | 68.2 KB |

Si el peso importa, `municipios[].d` se puede quitar: el dibujo usa `contorno` + `limites`.

Estructura de `queretaro.paths.json`:

```jsonc
{
  "fuente": "...", "atribucion": "...", "proyeccion": { lat0, lon0, cos_lat0, km_por_grado, formula },
  "estado": { viewBox, vista: {esc, ox, oy, W, H}, tolerancia_px, contorno, limites,
              municipios: [{ cvegeo, nombre, d, centroide: [x, y], area_km2 }], caja_zm },
  "zm":     { viewBox, vista, caja_grados, tolerancia_px, borde_estatal, limites, urbano, urbano_regla,
              municipios: [{ cvegeo, nombre, ancla: [x, y] }] }
}
```

Los centroides son de área y se comprobó que caen dentro de su municipio. Las `ancla` de la lupa son aproximadas: los rótulos de la lupa conviene ponerlos a mano.

Para regenerar los datos (Python 3 estándar, sin dependencias):

```sh
cd doc/design/mapa/scripts
python3 -I construir.py <mgem_22.json> ../datos 0.6 0.8 <loc_pol_22_014.json> <loc_pol_22_006.json> <loc_pol_22_011.json>
```

La caja de la lupa es `VISTAS["zm"]["caja"]` en `construir.py`. **Hay que reajustarla cuando estén las sedes reales** (ver §3).

Vistas planas para comprobar la forma: `vistas/estado-plano.png` (el estado se reconoce, con los 18 municipios y su rótulo) y `vistas/lupa-zm-plano.png` (la ciudad se lee gracias a la mancha urbana).

---

## 3. El problema de escala (el central)

En la vista del estado, con la placa al tamaño que cabe en el display, **1 km mide 2.6 px a 1920 y 1.6 px a 1366**. Cinco sedes repartidas por la ciudad (Centro Histórico, Centro Sur, Av. 5 de Febrero, Juriquilla, El Pueblito; posiciones ilustrativas) quedan dentro de **~45 px a 1920 y ~30 px a 1366** (18 km de Juriquilla a El Pueblito). Las más juntas, a 3.3 km, quedarían a **9 px** y **5 px**. Un salto de 8 px no se ve.

### Opciones

**(a) Estado de contexto + lupa: una segunda placa, ampliada y levantada, con la zona metropolitana.**
La placa del estado queda atrás, chica, con un recuadro marcado sobre la ZM. Una placa rectangular más grande flota más alta (z mayor) y muestra la ZM a ~6× (mancha urbana, límites municipales, borde con Guanajuato). Cuatro rayos punteados unen el recuadro con las esquinas de la lupa. Los saltos ocurren **sobre la lupa**.
- A favor: el estado se reconoce (es lo que dice "Querétaro"), la distancia real entre sedes se respeta y los saltos tienen 60–600 px de largo. La lupa a mayor z hace un paralaje distinto al del estado, y eso refuerza el 3D. Es un recurso clásico de cartografía, fácil de leer.
- En contra: dos placas y rayos, más elementos. El estado queda en ~35 % del ancho. Los rayos cruzan la placa del estado.

**(b) Zona metropolitana como escena principal + estado chico de referencia (minimapa plano en una esquina).**
- A favor: es lo más simple; la ZM usa todo el display (~30 px/km a 1920) y los saltos son los más largos.
- En contra: el estado se vuelve una calcomanía y la pieza deja de ser "el mapa del estado". La mancha urbana sola no se reconoce como Querétaro.

**(c) Estado completo con las sedes separadas por líneas guía (tallos en abanico).**
Cada sede marca su posición real en el mapa y de ahí sube un tallo que abre su "cabeza" (pin y etiqueta) en abanico, lejos del amontonamiento. Los saltos vuelan entre cabezas.
- A favor: una sola placa, el estado grande.
- En contra: el abanico parece un ramillete que sale de un solo punto. **Los saltos dejan de ser geográficos**: volarían entre posiciones inventadas, la sombra en el plano no tiene dónde caer y con muchos saltos se vuelve ruido. La geografía decora en vez de explicar.

**(d) Sumar oficinas regionales reales en otros municipios (San Juan del Río, Cadereyta, Jalpan…).**
- A favor: los saltos cruzarían el estado; sería el uso más espectacular de la placa grande.
- En contra: en ARCO el custodio es la **dependencia**, no una oficina. Mandar la consulta a la oficina de Jalpan sería **inventar** dónde vive el dato, a menos que el otro agente confirme que ese registro se custodia ahí. Además casi todas las dependencias estatales tienen su sede central en la capital.

### Recomendación: (a), con la lupa adelante a la derecha y el estado atrás a la izquierda

Se probaron dos disposiciones con la proyección real (`scripts/diorama_previa.py`):

- `vistas/diorama-1920-reposo.png`: **lupa a la derecha** (recomendada). Rinde más escala, k = 0.739 contra 0.652. El estado queda bajo el lockup de ARCO y la lupa junto al formulario, donde está la acción.
- `vistas/diorama-1920-variante-lupa-izq.png`: lupa a la izquierda. Tiene rayos más cortos porque la ZM está en el suroeste del estado, pero todo sale ~12 % más chico.

Escena en coordenadas de plano (unidades del viewBox):

| Capa | Origen `(X0, Y0)` | Escala `s` | z (base → cara) |
|---|---|---|---|
| Placa estado | (0, 0) | 0.62 (620 × 669) | 0 → 16 |
| Lupa ZM | (760, 120) | 1.0 (1000 × 955) | 70 → 86 (más gruesa: 24, ver §4) |
| Saltos | sobre la lupa | — | 86 → 86 + H |
| Rótulos | — | — | lo más alto (pantalla) |

**Composición a 1920×1080** (área ≈ 1302 × 745, pose de reposo):
- `k ≈ 0.74`. La lupa ocupa en pantalla ≈ 730 × 600 px a la derecha, la placa del estado ≈ 420 × 400 px a la izquierda, a media altura bajo el lockup.
- Escala de la lupa: **25 px/km**. Centro Histórico → Centro Sur (3.3 km) ≈ 85 px; Centro → Juriquilla (13 km) ≈ 330 px.
- Rótulos de sede de 20–24 px (como los de la partitura: `fs = clamp(20, w/40, 30)`), con halo `paint-order: stroke`.

**Composición a 1366×768** (área ≈ 788 × 530; `vistas/diorama-1366.png`):
- `k ≈ 0.45`. Lupa ≈ 445 × 360 px, estado ≈ 255 × 245 px. La lupa queda a **15 px/km**: 3.3 km son ≈ 51 px. Todavía se leen, pero justo.
- Dos ajustes para 1366: (1) ajustar la caja de la lupa al rectángulo de las sedes reales más un 15 % de margen; si las sedes caben en ~18 km de ancho, la lupa sube a ~24 px/km. (2) Bajar el estado a `s = 0.5` y ocultar sus límites internos por debajo de ~300 px de ancho de placa, para dejar solo contorno y recuadro.
- En `md` (<1280 px) la columna del display se encoge más. Por debajo de ~700 px de área conviene la **variante (b)**: solo la lupa, sin la placa del estado. Es el mismo código sin una capa.

---

## 4. La ilusión de 3D con la proyección afín actual

### La clave: como la proyección es afín, el mapa no se recalcula, se transforma

`P.p(x, y, z)` es lineal más una traslación. Toda una capa plana (el mapa a altura `z`, con origen de plano `(X0, Y0)` y escala `s`) se proyecta con **una sola matriz SVG**:

```ts
// a1..b3 son las mismas de proyector(); P.p devuelve el origen proyectado
const matriz = (P, X0, Y0, s, z) => {
  const o = P.p(X0, Y0, z);
  return `matrix(${k*a1*s} ${k*b1*s} ${k*a2*s} ${k*b2*s} ${o.x} ${o.y})`;
};
<g transform={matriz(P, 0, 0, 0.62, GROSOR)}><path d={paths.estado.contorno} … /></g>
```

Las cadenas `d` (≈ 40 KB) son **constantes de módulo** y nunca se recalculan. Por cuadro solo cambia el atributo `transform` de ~10 grupos. Para eso `proyector()` tiene que exponer también `a1..b3` y `k`; es un cambio de una línea, porque hoy solo devuelve `p`.

Hace falta `vector-effect="non-scaling-stroke"` en todos los trazos dentro de grupos transformados. Si no, la matriz (escala ~0.45 y aplastada por la inclinación) adelgaza y deforma las líneas.

### Placa del estado (contorno irregular con grosor)

- **Sombra**: un `<use href="#contorno">` a z = 0, desplazado (+14, +12) en el plano, con `fill-foreground/[0.06]` (igual que la sombra de `Losa`).
- **Canto**: en ortográfica, extruir es barrer el contorno a lo largo del vector proyectado de z. Se aproxima con **6–7 copias** `<use>` del contorno entre z = 0 y z = GROSOR, con relleno y trazo del color del canto (`fill-border` / `dark:fill-white/[0.07]`) y trazo `non-scaling-stroke` de ~2.5 px que tapa los escalones. Como todas las copias son del mismo color, el orden no importa. A rx 35° el canto mide ~9 px en pantalla. Se ve en `vistas/diorama-*.png`.
- **Cara**: `<use>` del contorno a z = GROSOR con `fill-background stroke-border`, más el path `limites` en `stroke-border` fino y el recuadro de la ZM en `brand` translúcido.
- **No se usa** `filter` (blur, drop-shadow) porque se re-rasteriza en cada cuadro.

### Lupa (rectángulo con grosor)

Es la geometría de `Losa` tal cual: sombra, frente, lado y cara, calculados con `P.p` en las 4 esquinas. El contenido (mancha urbana `fill-muted`, límites municipales, borde estatal más marcado) va dentro de un `<g transform=matriz(…)>` con `clipPath` al rectángulo. Conviene que la lupa sea más gruesa (GROSOR ≈ 24): en las vistas previas, con 16, el canto casi no se nota.

**Rayos**: 2 o 4 líneas punteadas desde las esquinas del recuadro (z = 16, sobre el estado) hasta las esquinas de la lupa (z = 70). Se calculan con `P.p` cada cuadro y van debajo de la lupa. Con dos (los de las esquinas exteriores) se ensucia menos la placa del estado.

### Sedes: pin con tallo y sello

Para que se lean de lejos:
- **Huella**: elipse en la cara de la lupa. Mejor un `<circle>` dentro del grupo transformado, que así sale escorzado solo.
- **Tallo**: línea vertical de `P.p(x, y, zt)` a `P.p(x, y, zt + 34)`. La altura constante hace que todas las cabezas floten al mismo nivel y den la sensación de "torres".
- **Cabeza**: círculo de 10–12 px en coordenadas de pantalla (siempre redondo, nunca escorzado), con borde blanco de 2 px. SEJUVE va en `brand-2` / `brand-3`; los custodios en `foreground`.
- **Sello**: el `pop()` actual de ok o bloqueada aparece en la cabeza del que pregunta cuando vuelve la respuesta.
- **Rótulo**: en la capa de rótulos, a la derecha de la cabeza, con halo.
- Si dos sedes quedan a menos de ~40 px, el tallo de una se inclina unos grados para separar las cabezas. Es un abanico local, mínimo, que no miente sobre la posición, porque la huella sigue en su lugar real.

### Saltos

`arco()` se generaliza a `salto(P, A, B, s1)` entre dos puntos del plano de la lupa:

- **Altura**: `H = 60 + 0.45·d`, con tope ~260 unidades (`d` = distancia en el plano).
- **Comba lateral obligatoria**: un desplazamiento en el plano, perpendicular al trayecto, de `0.2·d · 4s(1−s)`, siempre hacia el mismo lado (derecha del trayecto). Es el hallazgo importante de las vistas previas. Un salto norte-sur (hacia el fondo) **se aplana en una recta** porque su subida en z y su avance en y se proyectan en la misma dirección de pantalla (ver `diorama-1920-reposo.png`, el salto rojo). Con comba recupera la curva y su sombra queda separada del arco (`diorama-1920-comba.png`). La partitura no tenía este problema porque su `H` era grande y todos sus trazos tenían el mismo rumbo.
- **Sombra**: la misma curva a z = cara de la lupa (sin `tramosSombra`: la lupa es continua), `stroke` 5 px y opacidad 0.15. Se puede dibujar dentro del grupo transformado como path en el plano.
- **Bloqueada**: la `Barrera` se reorienta. Ya no está en el canto de una losa: es un muro perpendicular al trayecto al 85 % del camino. El sobre rebota y queda la etiqueta "Bloqueada".
- **Muchos saltos a la vez**: ya no hay eje de tiempo (en la partitura x era tiempo y las puntadas se corrían). Ahora un salto termina y su arco se desvanece en ~3 s, y deja la sombra unos segundos más como huella. Conviene un tope de 3–4 arcos en vuelo. Si dos saltos van al mismo destino, el segundo alterna el lado de la comba. `simulacion.ts` sirve casi igual con una `VENTANA` de ~8 s.

### Paralaje (de menos a más desplazamiento al inclinar)

plano y sombras (z 0) < placa estado (0–16) < rayos < **lupa (70–94)** < sombras de salto (sobre la lupa) < arcos y cabezas de pin (hasta ~350) < rótulos (en pantalla, anclados a la cabeza).

La diferencia de z entre el estado y la lupa es lo que más vende el 3D. En las vistas previas, con `rx 27 / ry −13`, la lupa se mueve claramente más que el estado.

### Rendimiento

- **Un solo `<svg>`**, como hoy. Sin `will-change` en hijos de SVG: no crea capas y no ayuda. Sin filtros.
- **Estático**: todos los `d` del mapa (contorno, límites, mancha urbana) como constantes importadas. El JSON entra en el bundle, ~20 KB gzip, sin red: cumple con funcionar sin internet.
- **Por cuadro**: ~10 atributos `transform`, unos 16 puntos de placa y rayos, ~6 pines y 3–4 saltos × 29 puntos. Es menos trabajo de JS que la partitura actual, que recalcula 4 polígonos por losa.
- **Lo caro es rasterizar**: ~2,000 vértices del estado más ~2,500 de la mancha, más las 6–7 copias del contorno para el canto (unos 14 mil segmentos en total), cada vez que cambia la pose. Si en un equipo modesto pesa, hay tres palancas: bajar el canto a 4 copias; subir la tolerancia del contorno usado en el canto a 2.0, porque ahí no se nota; o actualizar la pose a 30 Hz. Hay que medirlo en el Performance panel con CPU ×4.
- Los municipios **no se animan uno por uno**. Si se quiere resaltar el municipio de una sede, se usa `municipios[i].d` con un cambio de opacidad, sin morphing.
- Con movimiento reducido o `forzarQuieto`: pose fija y saltos en su estado final, igual que hoy.

### Qué se reutiliza del código actual

| Pieza actual (`partitura/`) | Destino | Cambio |
|---|---|---|
| `proyector()` | `mapa/geo.ts` o se comparte | **Adaptar mínimo**: exponer `a1..b3` y `k` además de `p` |
| `useTamano`, `useEscena` (reloj, resortes, deriva, puntero) | igual | **Tal cual**; conviene moverlos a `acceso/diorama/escena.ts` para compartirlos |
| `pts`, `clamp01`, `easeOut`, `pop`, `desvanecer` | igual | **Tal cual** |
| `REPOSO`, `RECORRIDO` | igual | Tal cual; probar `rx 30` |
| `encuadre()` | `mapa/diorama-mapa.tsx` | **Adaptar**: puntos de las dos placas más la altura máxima de salto |
| `Losa` | `mapa/placa-lupa.tsx` | **Adaptar**: el mismo prisma, con contenido de mapa y `clipPath` |
| `arco()` | `mapa/salto.ts` | **Adaptar**: entre dos puntos del plano, con comba lateral y `H(d)` |
| `PuntadaVuelo`, `PuntadaSombra`, `Barrera` | `mapa/salto.tsx` | **Adaptar**: sin deriva en x, sombra continua, barrera perpendicular |
| `simulacion.ts` | igual | **Adaptar poco**: `Carril` → id de sede, `VENTANA` ~8 s; `FASE`, escenas y `FRASES` igual |
| Shell de `Partitura` (lockup, "Simulación", "0 datos personales") | `mapa/mapa.tsx` | Tal cual |
| `pantalla.tsx` | — | Cambiar `<Partitura>` por `<MapaAcceso>` |

**Nuevo**: `mapa/geo.ts` (proyección, `aVista`, tipos), `mapa/queretaro.paths.json` (copiar de `datos/`), `mapa/sedes.ts` (con lat/lon del otro agente), `mapa/placa-estado.tsx` (sombra, canto con `<use>` y cara), `mapa/sede.tsx` (huella, tallo, cabeza y sello) y `mapa/diorama-mapa.tsx` (composición, rayos, capas y atribución). Todo bajo `web/src/components/acceso/mapa/`.

---

## 5. Relieve: no

- En la disposición recomendada **el estado es la placa de contexto** (2.6 px/km). La Sierra Gorda ocuparía ~150 × 120 px en una esquina que nadie mira: ruido.
- **La acción está en la lupa, y la ZM está en el Bajío**, que es plano: solo se notaría el Cimatario al sur. El relieve no cuenta nada de ARCO.
- Un DEM (INEGI CEM 3.0 o SRTM) son decenas de MB, más curvas de nivel, generalizarlas y sumar otra atribución. Mucho trabajo para algo que compite con los saltos.
- Si más adelante se quiere un guiño: 3–5 trazos de sombreado (hachures) dibujados por código sobre los municipios de la Sierra Gorda (Arroyo Seco, Jalpan, Landa, Pinal de Amoles, San Joaquín), en `stroke-border`, dentro del grupo transformado de la placa. Cuesta ~1 KB y nada de datos externos. Prismas por municipio con alturas distintas, **no**: se leen como datos (población, etc.) y confunden.

---

## 6. Atribución y legalidad

Texto exacto (cumple el formato "Fuente: INEGI, <producto>, <fecha>" y avisa de la transformación):

> **Fuente: INEGI, Marco Geoestadístico, diciembre de 2025. Límites simplificados.**

Dónde ponerlo:
- **En pantalla**: una sola línea al pie del display, a la derecha, en la misma fila del "0 datos personales" (alineada abajo), con `text-[11px] text-muted-foreground/80`. No compite con nada y se lee si alguien la busca. Va fuera del SVG para que no se mueva con el paralaje.
- **En el repo**: en `web/src/components/acceso/mapa/queretaro.paths.json` (campos `fuente` y `atribucion`, ya incluidos) y en la página o sección de créditos del proyecto, si existe.
- **No implicar respaldo**: no usar logos del INEGI ni frases como "datos oficiales del INEGI" en el pitch. Basta con "límites municipales de INEGI".
- Las coordenadas de las sedes vienen de otra fuente y llevarán su propia atribución si la exige.

---

## Recomendación en cinco líneas

1. Geometría: **INEGI Marco Geoestadístico, diciembre de 2025** (servicio `wscatgeo`, libre uso con atribución), simplificada sin romper topología a **17.7 KB** de estado y **39 KB** con la lupa.
2. Proyección **equirectangular con cos(20.84°)**: error ≤ 0.55 % y se invierte trivialmente; `aVista(vista, lat, lon)` ubica cada sede.
3. Escala: **opción (a)**: estado chico atrás a la izquierda como contexto, más una **lupa levantada de la zona metropolitana** a la derecha, donde ocurren los saltos (25 px/km a 1920, 15 px/km a 1366).
4. 3D: el mapa **no se recalcula**: cada capa es un `<g transform="matrix(…)">` derivado de `proyector()`; canto con copias `<use>`; saltos con **comba lateral** para que no se aplanen.
5. Sin relieve. Atribución en una línea al pie: "Fuente: INEGI, Marco Geoestadístico, diciembre de 2025. Límites simplificados."

## Plan de implementación

| # | Paso | Estimado |
|---|---|---|
| 1 | `mapa/geo.ts` + copiar `queretaro.paths.json`; exponer la matriz en `proyector()`; mover `useEscena` y `useTamano` a un módulo compartido | 1.5 h |
| 2 | `placa-estado.tsx` (sombra, canto con `<use>`, cara, límites, recuadro), primero estático | 2 h |
| 3 | `placa-lupa.tsx` (prisma de `Losa` + mancha + límites + `clipPath`) + rayos + `encuadre()` nuevo | 2 h |
| 4 | Sedes reales del otro agente → `sedes.ts`; **reajustar la caja de la lupa** con `construir.py` y regenerar; `sede.tsx` | 1.5 h |
| 5 | `salto.ts`/`salto.tsx`: arco con comba, sombra, sello, barrera perpendicular; `simulacion.ts` sin eje de tiempo y con desvanecido | 3 h |
| 6 | Composición responsiva (1920, 1366, `md` → solo lupa), modo oscuro con los tokens actuales, movimiento reducido | 2 h |
| 7 | Atribución, medición de rendimiento (CPU ×4), ajuste de copias del canto y tolerancias | 1 h |
| | **Total** | **≈ 13 h (2 días de una persona)** |

## Riesgos

- **Las sedes reales pueden no caber bien en la lupa actual**, o quedar muy juntas: por ejemplo varias dependencias en el mismo complejo de gobierno. Si dos sedes están a menos de 500 m, ni la lupa las separa. Habría que usar el abanico local de tallos de §4 o mostrar el complejo como una sola sede con varias cabezas.
- **Saltos que se aplanan** según el rumbo y la pose: mitigado con la comba lateral, pero hay que revisarlo con las sedes reales y en todo el recorrido del puntero.
- **Costo de rasterizar** el canto con copias y la mancha urbana en equipos modestos o proyectores: no se midió en navegador.
- **El servicio `wscatgeo` devuelve siempre la versión vigente del MG**: si se regeneran los datos más adelante, puede cambiar la fecha y con ella el texto de atribución. Los datos ya están congelados en `datos/` y no hay dependencia en tiempo de ejecución.
- En `md` (768–1279 px) la columna del display es angosta: la lupa sola (variante b) es casi obligatoria ahí.
- Los rayos cruzan la placa del estado en la disposición recomendada. Si estorban, se pasa a la variante con la lupa a la izquierda, que pierde ~12 % de escala.

## Lo que no pude verificar

- **Nada se probó en navegador** (por instrucción no se abrió). Las vistas previas son SVG generados en Python con la misma matemática de `proyector()`, convertidos a PNG con `qlmanage`, en la pose de reposo y en una pose inclinada. No vi animación, resortes, modo oscuro ni rendimiento real.
- **Las medidas del área del display** (1302 × 745 y 788 × 530) salen de los `clamp()` de `pantalla.tsx` y `partitura.tsx`, no de medir el DOM.
- **Las sedes de las vistas previas son ilustrativas** (Centro Histórico, Centro Sur, Av. 5 de Febrero, Juriquilla, El Pueblito, con coordenadas aproximadas) y no son las de las dependencias.
- La **superficie oficial del estado**: mi cálculo da 11,724 km² y lo comparé con un valor de memoria (~11.7 mil km²), no contra la cifra publicada.
- Que `localidades/pol` sea parte del mismo producto con los mismos términos: sus metadatos dicen "INEGI. Marco Geoestadístico, diciembre de 2025", igual que los municipios, pero no encontré la documentación del endpoint. El PDF de la guía no se pudo leer como texto.
- Si los Términos de Libre Uso exigen conservar los metadatos originales en derivados. La cláusula habla de "copiar y distribuir sin modificar sus metadatos"; nosotros distribuimos un derivado simplificado, con la fuente declarada en los datos y en pantalla.
