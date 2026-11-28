# Referencia: lienzo de nodos y login del dashboard de Orchestrator

Fecha: 2026-11-27. Lectura de `orchestrator/apps/dashboard` (Vite + React 19) en la rama `cs/ui-foundation`. Solo
se leyó código; no se corrió nada. Las rutas son relativas a `apps/dashboard/` salvo que se diga otra cosa.

Este documento describe patrones y técnicas. No contiene código de Orchestrator más allá de fragmentos de una o dos
líneas, ni marca, textos o datos del producto.

---

## A. El lienzo de nodos (Flows)

### A.1 Qué es de verdad

- **Librería: JointJS, paquete `@joint/core`, versión exacta `4.3.4`** (licencia MPL 2.0, sin dependencias propias).
  Por eso no aparecía en una búsqueda de `reactflow`, `dagre`, `elkjs`, `d3` o `cytoscape`: no usa ninguna. No se usa
  JointJS+ (la versión de pago).
- JointJS dibuja en **SVG** (no canvas) y trae su propio modelo (`dia.Graph`), vista (`dia.Paper`), geometría (`g`) y
  conectores. Orchestrator lo monta dentro de un componente React a mano: crea el `Paper` en un `useEffect` y
  sincroniza el modelo de React con el grafo de JointJS en otro efecto.
- Tamaño del paquete instalado: `dist/joint.min.js` ≈ 474 KB sin comprimir (`joint.js` ≈ 1.4 MB).
- Solo `src/flows/` lo usa. Los otros lugares que mencionaste **no son un lienzo**:
  - `src/studio-v3/views/flow/Spine.tsx` (~334 líneas) es una lista vertical de pasos con un "riel" (borde izquierdo)
    y reordenamiento con `@dnd-kit`. No hay nodos ni aristas libres.
  - `src/components/run-detail/GraphRunStrip.tsx` (~88 líneas) es una franja de texto con chips (entrada, cierre,
    estado del llamador). No dibuja nada.
  - `src/components/run-detail/connectorLines.ts` (~29 líneas) es un idiom de líneas con bordes CSS (tronco vertical y
    codos) para listas anidadas.

### A.2 Archivos núcleo

| Archivo | Líneas aprox. | Qué hace |
|---|---|---|
| `src/flows/Canvas.tsx` | 590 | Componente React que crea `dia.Graph` + `dia.Paper`, maneja eventos, zoom, paneo, selección múltiple, menú contextual y sincroniza props → grafo. |
| `src/flows/shapes.ts` | 335 | Define la forma del nodo (`dia.Element.define`), los puertos, la arista (`shapes.standard.Link.define`), el conector curvo propio y las etiquetas de tráfico. |
| `src/flows/beta.css` | 414 | Todo el estilo visual del SVG (clases `jj-*`), estados por atributos `data-*` y las animaciones. |
| `src/flows/layout.ts` | 318 | Constantes de grilla y tamaño, y el auto-acomodo propio ("Ordenar"). |
| `src/flows/FlowMinimap.tsx` | 208 | Minimapa en un `<svg>` aparte, sincronizado con el `Paper`. |
| `src/flows/FlowsPage.tsx` | 1 160 | Página: datos, polling de ejecuciones y la animación "replay" de la última ejecución. |
| `src/flows/types.ts` | 160 | Tipos `Flow`, `FlowNode`, `FlowEdge`, `OutPort`, `NodeRunStatus`. |
| `docs/design/flows-layout.md` (raíz del repo) | — | Documento de diseño del acomodo, con comparación contra n8n, Make, Node-RED, React Flow, dagre y ELK. |

### A.3 Nodos y aristas

- **Modelo propio, independiente de JointJS.** `FlowNode` tiene `id`, `type`, `title`, `position {x, y}` (esquina
  superior izquierda), `config` y notas. `FlowEdge` tiene `id`, `source`, `sourcePort` (`out`, `true`, `false`,
  `error`, `case_*`…) y `target`. El tamaño del nodo **no se guarda**: se calcula del tipo y del número de salidas
  (`nodeHeight` en `layout.ts`).
- **Forma del nodo.** Un `dia.Element` con *markup* JSON: anillo de selección, sombra, cuerpo (`path`), cuadro del
  icono, icono, título, subtítulo, punto de estado (ok, error, girando) y contadores. El cuerpo es un `path` calculado:
  esquinas redondeadas, o "píldora" en el lado izquierdo si es disparador y en el derecho si no tiene salidas. La forma
  comunica el tipo además del color.
- **Iconos.** Los de `lucide-react` se renderizan una vez a SVG estático (`renderToStaticMarkup`), se parsean y se
  guardan en caché como markup de JointJS. Técnica útil si se quiere meter un icono React dentro de un SVG que no es
  React.
- **Estado visual por atributos, no por estilos inline.** El código solo escribe `data-status`, `data-selected`,
  `data-category`, `data-run`, `data-port` en el nodo raíz; el CSS hace el resto
  (`[data-status="running"] .jj-body { … }`). Es barato y fácil de tematizar.
- **Puertos.** Entrada: un círculo a la izquierda. Salidas: posición absoluta en el borde derecho, apiladas cada 28 px,
  con etiqueta y un botón "+" para agregar un paso. La conexión solo vale de `out` a `in` (`validateConnection`), con
  imán de 36 px.

### A.4 Layout

- Grilla de 20 px; nodos de 240 px de ancho; columnas cada 340 px (hueco de 100 px); carriles de 140 px.
- "Ordenar" (`applyLayout` en `layout.ts`) es un algoritmo propio por capas: orden topológico, columna = camino más
  largo, cada hijo va al carril de su padre más el índice de su salida, y los cierres de error se mandan a un carril
  inferior. Usa contornos por columna para apilar subárboles sin choques. No hay dagre ni ELK.
- El borrador muestra las posiciones guardadas tal cual; el auto-acomodo solo se aplica al pulsar "Ordenar" o a vistas
  de solo lectura con nodos encimados.

### A.5 Aristas

- Conector propio `flowCurve` registrado en `connectorNamespace`. Reglas:
  - misma altura: línea recta;
  - si la arista salta columnas y el carril de destino está libre, curva corta al inicio y recta hasta el destino (o al
    revés), comprobando que no atraviese otro nodo (`rowIsClear` intersecta un rectángulo de 20 px con los nodos);
  - en otro caso, una Bézier cúbica horizontal: `C (a.x + r) a.y, (b.x − r) b.y, b.x b.y`, con `r = max(48, |dx|/2)`.
- Dos `path` por arista: uno transparente de 16 px para que sea fácil de señalar y otro visible de 2 px. Punta de
  flecha como `targetMarker`. Las salidas "si falla" van punteadas (`stroke-dasharray: 6 5`).
- Herramientas al pasar el ratón (insertar paso, borrar arista) con `linkTools.Button` y `linkTools.Remove`.

### A.6 Animación

**No hay partículas ni pulsos que viajen por la arista.** Lo que hay:

- **Replay de la última ejecución** (`FlowsPage.tsx`): un `setTimeout` encadenado revela un nodo cada 280 ms
  (`STEP_MS`). El nodo actual pasa a `running`, los anteriores a su estado final, y las aristas alcanzadas se marcan
  `ran`. El CSS hace que una arista `ran` cambie a verde y a 2.5 px con `transition: stroke 160ms`.
- **Nodo en ejecución**: el borde "respira" (`stroke-opacity` a 0.45, 1 s, infinito) y un arco gira dentro del punto
  de estado (0.8 s, infinito).
- **Etiqueta de tráfico** a mitad de la arista con cuántas ejecuciones pasaron.
- En Prev y Prod se consulta la API cada 3 s.
- No encontré `prefers-reduced-motion` en `flows/` (las animaciones infinitas no se apagan).

Para ARCO lo importante es que **el "paquete que viaja" habría que construirlo de cero** en cualquier opción.

### A.7 Zoom, paneo y rendimiento

- Zoom de 0.25× a 2×, por pasos de 0.1, anclado al cursor (`scaleUniformAtPoint`). Rueda con Ctrl/⌘ o pellizco en
  trackpad, con umbral de 50 px y un paso cada 90 ms como máximo.
- Paneo: arrastrar el fondo, botón del medio o Espacio + arrastrar. Rueda sin modificador = paneo.
- `transformToFitContent` para encuadrar al abrir.
- La cuadrícula de puntos es un `background` CSS del contenedor que se reajusta en cada `translate`/`scale` (no son
  elementos SVG).
- Rendimiento: `async: false`, orden aproximado (`sorting.APPROX`), todo lo que se mueve con el puntero va por un
  `rafThrottle`, y la sincronización props → grafo solo escribe atributos que cambiaron.

### A.8 Accesibilidad

- El lienzo es esencialmente de ratón. Hay atajos de teclado (buscar nodo, renombrar, ordenar, deshacer, zoom 100 %),
  pero los nodos no son enfocables con Tab ni tienen rol o nombre accesible; solo el pin tiene `role="img"` con
  `aria-label`. El minimapa es `role="img"` con descripción.
- Las capas de selección son `aria-hidden`. Para un mapa decorativo esto basta; para algo navegable no.

### A.9 Qué conviene para el mapa de ARCO

Requisitos: 5 nodos fijos (SEJUVE, Registro Civil, CEA, Finanzas, directorio), aristas fijas, paquetes animados que
viajan según el stream `/events` (`HubEvent.kind`: `query_out`, `query_in`, `allow`, `deny`, `incident`, `attack`,
`verify`), verse muy bien en proyector al 150 % y funcionar sin red en `output: "export"`.

| Opción | A favor | En contra |
|---|---|---|
| **1. Portar JointJS** | Ya está probado en Orchestrator; aristas y estados por CSS muy limpios. | Es un editor: ~1 200 líneas de interacción (arrastre, imanes, selección, menú, minimapa) que ARCO no necesita. ~470 KB min. Toca el DOM fuera de React, así que en Next hay que cargarlo solo en cliente. No trae paquetes animados. Integración imperativa difícil de mantener en un hackatón. |
| **2. `@xyflow/react` 13** | Nodos como componentes React; `BaseEdge` y `getBezierPath`; muchos ejemplos de aristas animadas; zoom y paneo listos. | Resuelve justo lo que no hace falta (editar, arrastrar, zoom). Arrastra su runtime: en la v12 eran `@xyflow/system` (con `d3-zoom`, `d3-drag`, `d3-selection`, `d3-interpolate`), `zustand` y `classcat`. **No verifiqué el árbol de la 13.0.3**: confirmarlo con `npm ls` si se elige. Requiere importar su CSS y montarlo en cliente. Para 5 nodos fijos lo que haga falta se vuelve "pelear con la librería" (ocultar controles, fijar el viewport, quitar la marca de agua). |
| **3. SVG propio + `motion`** | **Cero dependencias nuevas**: `motion ^14.14.0` ya está en `web/package.json`. Control total del aspecto en proyector (grosor, tamaño de texto, contraste). Estático por naturaleza: funciona igual en `next build` + `out/`. Los paquetes son lo principal y no un añadido. Fácil de hacer accesible (lista de eventos en texto al lado, `aria-live`). | Hay que escribir las coordenadas y las curvas (son 5 nodos, así que es poco). Sin zoom ni paneo (no hacen falta). |

**Recomendación: opción 3, SVG propio con `motion`.** No hay que instalar nada.

Cómo armarlo, tomando lo bueno de Orchestrator:

1. **Escena en un `viewBox` fijo** (por ejemplo 1200 × 700) con `width: 100%`: escala nítida en cualquier proyector,
   sin zoom ni paneo. Coordenadas fijas de los 5 nodos (el directorio al centro o arriba, las dependencias alrededor).
2. **Nodos** como `<g>` con rectángulo redondeado, icono de `lucide-react` y nombre en `<text>`. La forma y el
   atributo `data-*` llevan el estado, como en `shapes.ts` + `beta.css`: el código escribe `data-state`, el CSS pinta.
3. **Aristas** como `<path>` con la misma Bézier horizontal de `flowCurve` (control a `max(48, |dx|/2)`), o curvas
   cuadráticas si el mapa es radial. Dos trazos por arista: uno base tenue y otro de "actividad" que se enciende un
   momento cuando pasa un paquete. Línea punteada para conexiones que la política no permite.
4. **Paquetes**: por cada evento del SSE, se agrega un objeto `{id, edge, kind, dir}` a un arreglo en estado (con tope,
   por ejemplo 12 en vuelo) y se pinta un `<motion.circle>` o un `<g>` pequeño que recorre el `path`. La forma más
   robusta en SVG es mover un valor `progress` de 0 a 1 con `animate()` de motion y calcular la posición con
   `path.getPointAtLength(progress * path.getTotalLength())`. También sirve `offset-path: path(...)` + animar
   `offset-distance`, pero en SVG funciona peor que en HTML. Cada tipo con su forma además del color (que se vea en
   blanco y negro):
   - `query_out` / `query_in`: punto que va del que pregunta al dueño del dato;
   - respuesta firmada (`allow`): punto de regreso con un pequeño sello o check al llegar;
   - `deny`: el paquete se detiene a la mitad o en la puerta del nodo, "rebota" y el nodo destella en el color de
     bloqueo;
   - `attack` / `incident`: destello o anillo en el nodo, más un aviso en la lista lateral.
   Al terminar la animación (`onComplete`) se quita del arreglo. Nada se acumula.
5. **Ritmo de demo**: si llegan muchos eventos juntos, ponerlos en una cola y soltar uno cada 250–300 ms (el
   equivalente del `STEP_MS = 280` de Orchestrator), para que el jurado alcance a seguir cada uno.
6. **Movimiento reducido**: con `useReducedMotion()` el paquete no viaja; la arista se enciende y el nodo cambia de
   estado. Lo de Orchestrator que falta (las animaciones infinitas sin apagar) no se copia.
7. **Accesibilidad**: el `<svg>` con `role="img"` y un `aria-label` que resuma el mapa, más una lista de los últimos
   eventos en texto (`aria-live="polite"`) al lado o debajo. Esa lista también le sirve al público del proyector.
8. **Next estático**: componente `"use client"`; el `EventSource` se abre en un `useEffect`. Nada se pide a internet:
   iconos y fuentes ya van en el bundle.

---

## B. La página de login

### B.1 Archivos

| Archivo | Líneas aprox. | Qué hace |
|---|---|---|
| `src/components/LoginPage.tsx` | 257 | Layout, formulario y estados. |
| `src/components/login/MissionControlDisplay.tsx` | 1 750 | El "display" animado. |
| `src/styles.css` (keyframes `aurora-a`, `aurora-b`, `card-in`) | — | Animaciones CSS del fondo y de la entrada de alertas. |
| `src/lib/use-force-light.ts` | ~15 | Fuerza tema claro en pantallas de acceso. |
| `src/components/ui/{alert,button,input,label,skeleton}` | — | Primitivas shadcn. |

### B.2 Layout

- Contenedor: `min-h-[100dvh]`; desde `lg` (1024 px), `grid grid-cols-[1fr_minmax(0,30rem)]`. **El display va a la
  izquierda y ocupa todo lo que sobra; el formulario va a la derecha en una columna de hasta 30 rem (480 px).**
- Por debajo de `lg` el display se oculta (`hidden lg:block`) y en su lugar va una banda superior del color de marca
  con el logotipo; el formulario queda debajo.
- Columna del formulario: `flex flex-col justify-center`, padding horizontal 24 → 32 → 56 → 80 px según breakpoint
  (`px-6 sm:px-8 lg:px-14 xl:px-20`); contenido en `max-w-sm` (384 px) con `space-y-6`.
- Título `text-3xl` semibold con la fuente display; descripción de 13 px; inputs de 44 px de alto (`h-11`); botón
  `size="lg"` a todo el ancho.
- Las tarjetas secundarias del display solo aparecen desde `xl` (1280 px).

### B.3 Qué muestra el display y cómo está hecho

Es una **escena decorativa**: una "consola" inclinada con capturas vivas del producto hechas con componentes reales,
sobre un fondo de color de marca.

1. **Fondo "aurora"**: tres círculos enormes (24–42 rem) con `blur-[110–130px]` y opacidad 6–40 %. Dos se desplazan con
   keyframes CSS de 36 s y 44 s (`ease-in-out infinite alternate`, `translate3d` + `scale`); el tercero es fijo. Los
   que se mueven llevan `will-change: transform` para que el blur se rasterice una sola vez.
2. **Encabezado**: logotipo y nombre del producto, arriba a la izquierda (específico, no copiar).
3. **Escenario inclinado**: una tarjeta principal (una tabla de ejecuciones con pestañas y chips de filtro) y dos
   tarjetas detrás, asomándose y giradas ±3–4°.
   - **El truco técnico más valioso**: la inclinación no usa 3D real. Una rotación X/Y bajo proyección ortográfica es
     exactamente una transformación afín 2D, así que el escenario recibe `matrix(cos b, sin a·sin b, 0, cos a, 0, 0)` y
     cada plano un `translate(tan b·z, −tan a·z / cos b) rotate(r)`. Así se evitan las líneas finas ("seams") que deja
     el `preserve-3d` de Chromium al repintar superficies giradas. La profundidad se vuelve `z-index` explícito.
   - La inclinación sigue al cursor (real o simulado): `useMotionValue` → `useTransform` a un rango de ángulos
     (Y de −11° a −5°, X de 7° a 2°) → `useSpring` con `stiffness 120, damping 18` y umbrales de reposo
     (`restDelta 0.02`, `restSpeed 0.05`) → el ángulo se redondea a 0.05°. Sin eso el resorte nunca termina y la escena
     se redibuja todo el tiempo.
   - Al pasar el ratón sobre una tarjeta trasera (con 180 ms de espera para no dispararse al cruzar), esta sube al
     frente con un resorte (`stiffness 420, damping 34`); al salir regresa de inmediato. Mientras tanto la inclinación
     se congela.
4. **Simulación de datos**: una máquina de estados acotada. Cada 2.6 s (`setInterval`) un `tick` termina 1–2
   ejecuciones, arranca 1–2 y admite 1–2 nuevas, con topes (8 en cola, 6 corriendo, 7 terminadas por grupo). Los
   contadores de los chips y las filas son lecturas del mismo estado, así que nunca se contradicen. Se siembra
   corriendo 26 ticks al montar. Las filas se reordenan con `layout` de motion (0.4 s, `ease [0.16, 1, 0.3, 1]`), sin
   `AnimatePresence`.
5. **Cursor de demostración**: un puntero falso con posición en `useSpring` (`stiffness 90, damping 16`) que recorre
   un guion: ir a un chip o pestaña, "clic" (escala 0.82 y un anillo que se expande 0.5 s y se suelta a los 260 ms),
   mantener y pasar al siguiente. Pasos de 300–3 500 ms, con el primero a los 1.6 s. La simulación se pausa mientras el
   cursor apunta a una fila para que no se mueva debajo de él. Solo hay dos timers vivos a la vez.
6. **Accesibilidad**: la raíz es `aria-hidden` y el contenido es `inert` (así los botones reales de la escena no
   entran en el orden de Tab). Con `useReducedMotion()` no corre nada: pose fija, sin simulación ni cursor; los
   keyframes del fondo van con `motion-safe:`.

Dependencias del display: `motion/react` (`motion`, `useMotionValue`, `useSpring`, `useTransform`,
`useReducedMotion`), `lucide-react`, `react-i18next` y componentes internos del producto.

### B.4 Estados del formulario

- **Vacío**: si falta correo o contraseña, mensaje propio sin llamar al servidor.
- **Cargando**: botón deshabilitado, `aria-busy`, spinner `Loader2` y texto "entrando…".
- **Error**: `Alert` destructivo con `role="alert"` dentro de un contenedor `aria-live="assertive"`, que entra con
  `card-in` (0.25 s: de `translateY(16px) scale(0.985)` a reposo). Los inputs llevan `aria-invalid`.
- **Lista permitida de errores**: solo ciertos códigos del backend tienen texto propio; todo lo demás muestra un error
  genérico. Así la pantalla previa a la autenticación no revela si un correo existe. Buen patrón para ARCO.
- **Sesión expirada / expulsada**: aviso ámbar con `role="status"` (no es un error del usuario), con su propia lista
  permitida de motivos.
- **Mostrar u ocultar contraseña**: botón de 40 px dentro del input con `aria-pressed` y `aria-label`.
- **"¿Olvidaste tu contraseña?"**: enlace junto a la etiqueta.
- **Entrada rápida** solo en desarrollo (`import.meta.env.DEV`).
- **No hay SSO, OTP ni selector de rol** en esta pantalla. Si ARCO necesita TOTP y roles, hay que diseñarlo; un
  segundo paso con un campo OTP de 6 dígitos sería lo natural.
- Fuerza tema claro (`useForceLight`) y fija `document.documentElement.lang`.

### B.5 Qué se puede portar y qué no

**Portable (genérico):**

- La rejilla `lg:grid-cols-[1fr_minmax(0,30rem)]`, la banda superior para móvil y la columna `max-w-sm` centrada.
- La anatomía del formulario: etiqueta + input `h-11`, alerta en región `aria-live`, botón a todo el ancho con estado
  de carga, ojo de contraseña accesible, lista permitida de mensajes de error.
- El fondo aurora (2 o 3 blobs con blur, keyframes de 36–44 s, `will-change` solo en los que se mueven).
- La técnica de inclinación 2D afín (las dos fórmulas), con springs con umbral de reposo y ángulo redondeado.
- La simulación acotada con un solo estado del que leen contadores y filas, y el `tick` periódico.
- El cursor de demostración con guion de pasos y como mucho dos timers.
- `aria-hidden` + `inert` en el display y el apagado total con `useReducedMotion`.
- El keyframe `card-in` para que entren las alertas.

Para ARCO, el display podría ser el **mismo mapa de red de la sección A** en modo demo (paquetes simulados con una
máquina acotada como esta), inclinado con la técnica afín. Así se reutiliza un solo componente.

**No copiar (específico de Orchestrator / Focaltec):**

- Logotipo, archivo de marca, nombre de la empresa y del producto, colores de marca y la fuente display.
- Todos los textos y claves i18n (`login_*`, `login_demo_*`, `monitor_tabs_*`) y la configuración `react-i18next`
  (ARCO no la usa).
- El contenido de la escena: monitor de ejecuciones, Advisor, tarjeta de pasos del flujo, tipos de documento,
  integraciones, mensajes de fallo y números sembrados.
- Componentes internos (`MonitorStatusFilterChips`, `productName`, `useAuth`, `useDashboardConfig`, `forceLight`).
- Los endpoints y la lógica de autenticación: `tokenUrl`, `grant_type`, refresh tokens, la entrada rápida de
  desarrollo, la ruta de recuperación y los códigos de error del backend.
- `react-router-dom` (`Link`): en Next es `next/link`.

### B.6 Dependencias para replicarlo en ARCO

Todo lo necesario ya está en `web/package.json`: `motion`, `lucide-react`, Tailwind 4, `tw-animate-css` y shadcn
(Alert, Button, Input, Label sobre Base UI). No hay que instalar nada. Los keyframes `aurora-*` y `card-in` se
definen en el CSS global de ARCO, con sus propios colores.
