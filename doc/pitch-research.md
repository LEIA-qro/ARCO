# Research para el pitch (27-nov-2026)

Tres mapeos: el artifact de referencia, un video de motion design hecho con código y el stack de la web.

## 1. Artifact "The Last Boring Slide"

Visto escena por escena en el navegador (no se pudo leer el código fuente).

**Estructura narrativa**
1. Abre como un PowerPoint malo a propósito: barra "Opening presentation", título Arial "The Future of AI", agenda con bullets y una gráfica lineal genérica.
2. Un cursor "edita" la slide en vivo (cajas de selección, texto que se borra) y la slide se rompe.
3. La gráfica real sale de la slide y se vuelve un objeto dentro de un mundo 3D; la cámara la sigue.
4. Cada idea es UNA metáfora física con UNA frase grande: la torre (la curva que se sale de la hoja), el barco de papel con ancla ("Your gut expects tomorrow to look like today" → "That is an anchor" → "Let go"), engranes de papel recortado, la ciudad de agentes, las fichas de dominó.
5. Cada dato lleva su fuente y fecha en una línea chica debajo del titular.

**Mecánica**
- Es una línea de tiempo por beats: flecha derecha avanza un beat, cada beat anima solo unos segundos y se queda quieto. El hash de la URL guarda la posición (`#tower-2`, `#boat-3`, `#swarm-2`, `#dominoes-3`): capítulo + beat. Se puede recargar o saltar a cualquier punto.
- El "número de slide" de la esquina crece de forma exponencial (1, 2, 3, 21, 34… hasta miles de millones): el propio contador cuenta la tesis.
- Un contador vivo ("Since this slide opened they have thought for 8.2 years") usa el tiempo real que lleva abierta la página.
- Cada capítulo cambia de mundo visual (cielo 3D, océano, papel recortado plano, ciudad nocturna, estudio con madera), pero la tipografía del titular es siempre la misma y siempre arriba a la izquierda.

**Qué tomamos**
- Empezar con "la slide aburrida de gobierno" y romperla.
- Una metáfora física por idea, una frase por beat, fuente visible por dato.
- Beats con hash en la URL y avance por teclado.
- Un contador en vivo ligado al tiempo real del pitch.

**Qué no tomamos**
- Los mundos 3D con WebGL: es el 90 % del costo y no cabe en las horas que quedan. Lo hacemos en 2D con motion y SVG.

## 2. Video de motion design hecho con código (referencia de método)

- Stack: sin Remotion. Una página HTML 1920×1080 donde todo es función pura de `t` (`window.__seek(t)`), easing y springs a mano, captura cuadro a cuadro con playwright-core + ffmpeg, audio sintetizado con numpy. Resultado: 54 s, 1080p60.

**Prompt destilado (textual)**

```text
Haz un video de motion design de ~60–90 s sobre <PRODUCTO/TEMA>, con este stack y este método:

STACK (sin Remotion ni editores; todo reproducible desde el repo):
- Una sola página HTML 1920×1080 que es la línea de tiempo. Cada propiedad visual es función
  pura de t: expón window.__seek(t), window.__DUR y window.__ready. Nada de CSS animations,
  requestAnimationFrame ni timers en el render; easing y springs calculados a mano desde t.
  Abierta en el navegador corre en bucle y tiene una barra para recorrerla.
- Un build que deja la página autocontenida (fuentes en base64, CSS, SVGs y JS inline) para
  que la captura nunca toque la red.
- Captura determinista con playwright-core: por cada cuadro, __seek(frame/FPS) + screenshot,
  enviados por pipe a ffmpeg (libx264, 60 fps, CRF bajo). Varios workers en paralelo que se
  reparten la línea de tiempo y se unen con concat, sin costuras.
- Audio sintetizado desde cero con numpy (uv run --with numpy) y fijado a la imagen: la
  página exporta los instantes de cada evento a events.json y el sintetizador coloca cada
  sonido en su instante. Si una acción se mueve, su sonido se mueve con ella.
- Un mux con ffmpeg: normalizar a ~-16 LUFS con picos bajo -1 dBTP, AAC, +faststart.
- Cortes como datos: la película es una lista de tramos (segs) de la línea de tiempo maestra,
  así salen versiones (corta, completa, por idioma) sin duplicar escenas. Todo texto por
  lx(es, en).
- Un preview rápido (mitad de tamaño, 30 fps, JPEG) para iterar, y stills de instantes
  sueltos para revisar sin renderizar todo.
- README con qué hay, cómo renderizar y qué tocar en el mismo cambio si algo se mueve.

MÉTODO:
- Si hay UI real, úsala, no maquetas genéricas: toma su hoja de estilos y monta fragmentos en
  shadow roots. Muestra solo la pieza relevante de cada acción, simplificada y grande; nunca
  la app completa en un viewport con zooms. Los controles que una acción necesita (botón,
  menú, selector) entran flotando cuando hacen falta y se quedan anclados a su disparador.
- El texto que se debe leer es su propio beat en foco: grande, cinético, palabra por palabra.
  Nunca subtítulos pequeños encima de otra animación.
- El cursor resalta desde un borde, nunca tapa lo que señala. Las acciones van pausadas
  (~0.7 s entre clics, con espera antes de cada uno).
- Respeta zona segura, radios de las tarjetas y trazos gruesos. El logo y los assets
  oficiales se usan sin redibujar: se separan sus trazos y solo se mueven.
- Datos ficticios, nunca de clientes reales.
- Entrega una v1 completa rápido, con preview y stills, e itera sobre mi feedback.

Estilo: <describe aquí paleta, tono y referencias, o pide 2–3 direcciones distintas antes de empezar>.
```

**Qué portamos al showcase en vivo**
- Todo depende de `(beat, p)`: se puede avanzar, retroceder y ensayar igual cada vez.
- El "kinetic prompter": una frase por beat, palabra por palabra con spring.
- Los "dioramas": pedazos de nuestra UI real, simplificados y grandes, no capturas de la app.
- Cursor que entra desde un borde, ~0.7 s entre acciones, colores sólidos, trazos gruesos.
- No portamos: captura Playwright/ffmpeg (salvo para un video de respaldo), audio numpy, nada de marca ni datos de otros proyectos.

## 3. Stack de la web (versiones verificadas con npm el 27-nov-2026)

| Paquete | Versión |
|---|---|
| next / react | 16.4.6 / 19.3.1 (ya en el scaffold) |
| shadcn CLI | 4.23.1 (Base UI es el default; preset `base-nova`) |
| tailwindcss + @tailwindcss/postcss | 4.3.5 |
| @base-ui/react | 1.9.0 |
| motion | 14.14.0 (`motion/react`) |
| lucide-react | 1.82.0 |
| tw-animate-css | 1.4.0 |
| recharts | 3.11.2 |
| qrcode.react | 4.2.0 |
| geist | 1.9.2 |

```bash
cd app
npm i -D tailwindcss@4.3.5 @tailwindcss/postcss@4.3.5 postcss@8.5.34 @types/react-dom@19.3.0
npx shadcn@4.23.1 init -b base -p base-nova
npx shadcn@4.23.1 add button card badge table input select dialog sheet tabs sonner chart progress separator tooltip
npm i motion@14.14.0 lucide-react@1.82.0 qrcode.react@4.2.0 geist@1.9.2
```

**Showcase**: deck propio en React + motion en `/showcase` (no Reveal ni Slidev).
- Beats como arreglo de componentes; teclado (flechas, espacio, PageUp/PageDown para clicker); hash en la URL.
- Control remoto: estado `{beat}` en memoria del servidor, `GET /api/live` por SSE, `POST /api/live` protegido con una llave. El celular entra por QR a `/showcase/remote`.
- Vista de presentador con notas, siguiente beat y cuenta atrás de 3:00, sincronizada por BroadcastChannel (sin red).
- Plan B sin wifi: laptop sola con teclado; video de respaldo grabado.

**Impeccable 4.5.0** (flujo corto para proyecto nuevo): `init` (PRODUCT.md, pedir `buildPath: "code"`) → pedir la superficie nueva y elegir dirección una sola vez → construir → `critique` / `polish` sobre el showcase.

**Riesgos a revisar antes del primer deploy**
- Tailwind 4 trae binario por plataforma: confirmar que `package-lock.json` incluye `oxide-linux-arm64-gnu`.
- No usar `next/font/google` (descarga en el build; el wifi falla): usar el paquete `geist`.
- SSE detrás de Caddy con `encode gzip`: probar con `curl -N`; si se atora, excluir `/api/live` del gzip.
- Base UI usa `render` en vez de `asChild`: cuidado al pegar ejemplos de Radix.

## 4. Código de "The Last Boring Slide" (leído completo)

Se leyó el HTML completo de una copia propia del artifact.

**Empaque**
- Un solo archivo HTML de 5.0 MB, sin red: 3.5 MB de assets en base64, three.js r187 inline (~670 KB) y ~760 KB de código propio minificado con un bundler (IIFE único).
- Assets: 9 fuentes (Unbounded 300/800, Geist, Geist Mono, Newsreader, Anton, JetBrains Mono, una pixel) en `window.__FONTS`, cargadas con `FontFace`; 13 miniaturas JPG (una por escena) y una foto de la Tierra en `window.__ASSETS`.
- **Cero modelos 3D y casi cero texturas**: no hay GLTF. Todo (océano, ciudad, barco, dominós, cielo) es geometría procedural + shaders GLSL escritos a mano (GLSL 300 es, ~77 pases de pantalla completa, `InstancedMesh` para multitudes, render targets para todo).
- Solo WebGL 2 (si no hay, muestra un aviso). No usa WebGPU, ni postprocesado de three (`EffectComposer`), ni GSAP, ni físicas.

**Motor del deck (`createDeck`)**
- Un `<canvas id="stage">` a pantalla completa y un `<div id="ui">` para lo poco que es DOM (notas, vista general, ayuda, toast).
- Lienzo lógico fijo de **1920×1080** con cámara ortográfica; se escala para caber y se limita a 2560×1600 px reales (`?px=` fuerza el pixel ratio).
- Cada escena es un objeto:
  ```js
  { id: "boat", title: "Anchor", enterWith: "fold",
    hud: { color, font },                       // el número de página
    beats: [{ dur: 4, delay: 2.2, hold: 2.5, page: "233" }, ...],
    notes: ["nota del beat 0", ...],
    create(ctx) { return { init, enter, update(s), render(target, s), resize, exit } } }
  ```
- Estado por escena `s`: `t`, `beat`, y **`p[i]` = progreso 0..1 de cada beat**. `advance()` solo sube `beat`; cada cuadro, `p[beat]` avanza `dt/dur` (tras `delay`), los beats anteriores se completan 3× más rápido y los posteriores se revierten 2.4× más rápido. Por eso se puede ir atrás y todo se "desanima" solo.
- Helpers de tiempo: `s.at(i)` = segundos dentro del beat i; `s.k(i, t0, t1, ease)` = rampa suavizada entre dos instantes del beat. Toda la animación sale de ahí (misma idea que el `t` puro del video de la sección 2).
- `hold` es lo que espera el modo automático (tecla A) antes de avanzar solo.
- Transiciones entre escenas como plugins con el mismo contrato: `{ dur, create(ctx) { return { render({A, B, p, out}) } } }` — reciben la escena saliente y la entrante como texturas y mezclan con un shader. Hay 10: fade, portal-in, portal-out, fold, wash, flaps, slam, daybreak, line, tear. Cada escena declara la suya con `enterWith`.
- Rendimiento: precalienta todas las escenas detrás de la barra "Opening presentation" (compila shaders renderizando cada beat una vez), luego "estaciona" las que están a más de 1 de distancia encogiendo sus render targets a 2×2.

**Texto**
- Cada bloque de texto se dibuja con **Canvas 2D** (`fillText`, `measureText`) a una textura y se pinta como un quad; así usa las fuentes reales con kerning y se puede animar por glifo (`block.animate((glyph, out) => ...)`).
- Las cajas de selección azules tipo PowerPoint son una clase propia (`SelectBox`) dibujada con un shader SDF.

**Controles de presentador (todo en ~60 líneas)**
- → / espacio / Enter / PageDown / clic: siguiente. ← / PageUp / Backspace: atrás. Home / End.
- F pantalla completa · A reproducir solo · M sonido · N notas abajo · **P notas en otra ventana** (`window.open`, con reloj y "escena x/y · beat x/y") · O vista general con miniaturas · `.` o B pantalla negra · ? ayuda.
- El hash se escribe con `history.replaceState` (`#boat-3`) y se escucha `hashchange` para saltar.
- El cursor se oculta tras 2.2 s sin mover el mouse.
- `?quick` salta la precarga; `?headless` activa `preserveDrawingBuffer` y expone `window.__deck.test.seek(escena, beat, t)` y `window.ready`: así generaron las miniaturas y probaron cada beat con un navegador automatizado.

**Audio**
- Sintetizado en vivo con Web Audio, sin archivos: ruido rosa/marrón filtrado para viento y agua, zumbidos, reverb por convolución y compresor. El deck emite eventos (`beat`, `transition`) y el motor de audio reacciona.

**Qué nos llevamos al deck en React**
1. El contrato de escena: `{ id, title, beats: [{dur, delay, hold}], notes, render(s) }` con `p[i]` por beat, incluida la reversa automática.
2. Lienzo lógico 1920×1080 escalado (un `transform: scale()` en un div).
3. Los controles tal cual: teclas, hash con `replaceState`, notas en segunda ventana, vista general, pantalla negra, modo automático con `hold`.
4. `?headless` + `seek` para grabar el video de respaldo y sacar miniaturas.
5. Precalentar todo antes de empezar y no depender de la red (fuentes locales).

**Qué no**: el render WebGL con shaders a mano. Son ~760 KB de código gráfico; nosotros hacemos las escenas con DOM, SVG y motion.
