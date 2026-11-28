# Stack de la web de ARCO

Estándar para todo lo que se ve: la UI del producto, la página de inicio y el pitch.
Sustituye la parte de frontend del blueprint (§3 decía "plain HTML/JS"); el backend sigue siendo el del blueprint (Python + FastAPI).

## Decisiones

| Qué | Elección | Por qué |
|---|---|---|
| Framework | **Next.js 16.4** (App Router) + **React 19.3** + TypeScript 5.9 | Actual, tipado, y exporta a sitio estático. |
| Salida | **Estática** (`output: "export"` → `web/out/`) | La demo corre sin internet. `out/` son archivos planos que sirve el hub, Caddy o un USB. No hay servidor Node en la demo. |
| Estilos | **Tailwind CSS 4.3** (config en CSS, sin `tailwind.config`) | Tokens como variables CSS; un solo archivo de tema. |
| Componentes | **shadcn 4.23** sobre **Base UI 1.9**, estilo `base-nova` | El código de cada componente vive en el repo (`src/components/ui`) y se puede editar. Base UI es el default actual de shadcn. |
| Animación | **motion 14.14** (`motion/react`) | Una sola librería para la UI, la página de inicio y el pitch. |
| Iconos | lucide-react | El que usa shadcn. |
| Gráficas | recharts (vía el componente `chart` de shadcn) | Ya integrado con los tokens de color. |
| Fuentes | **Geist Sans** y **Geist Mono**, del paquete `geist` | Se empaquetan en el build. No se usa `next/font/google` (descarga durante el build y el wifi falla). |
| QR | qrcode.react | Para el control remoto del pitch desde el celular. |

Versiones exactas en `package.json` y `package-lock.json`. El lockfile ya incluye los binarios de Tailwind para Linux ARM64.

## Comandos

```bash
cd web
npm ci            # instalar (necesita red una vez; después se copia node_modules o se usa la caché de npm)
npm run dev       # desarrollo en http://localhost:3000
npm run build     # genera web/out/
npm run preview   # sirve web/out/ para probar el resultado final
npm run typecheck
npm test          # pruebas unitarias con vitest run
```

Agregar un componente de shadcn:

```bash
npx shadcn@4.23.1 add <nombre>
```

Ya instalados: button, card, badge, table, input, select, dialog, sheet, tabs, sonner, chart, progress, separator, tooltip.

## Estructura

```
web/
  src/app/              rutas (layout.tsx, page.tsx, globals.css, icon.svg)
  src/components/ui/    componentes de shadcn (se editan aquí)
  src/components/brand/ logo.tsx: <ArcoLockup/> y <ArcoGlyph/>
  src/components/motion/ primitivas de animación
  src/lib/motion.ts     tokens de movimiento
  src/lib/utils.ts      cn()
  public/brand/         SVG finales de la marca
```

Rutas actuales: `/` inicio (mapa interactivo), `/acceso` login TOTP, `/panel` UI del producto (14 vistas), `/mis-datos` rastreador ciudadano (simulado), `/auditoria` verificador, `/pitch` la presentación encadenada (clicker o teclado), `/pitch/presentador` la vista de quien presenta, `/pitch/laboratorio` las opciones de escena (`/pitch/control`, desde el celular, sigue solo previsto).

## Reglas

**Color.** Todos los colores salen de `src/app/globals.css`. No escribir hex en los componentes.
- `bg-background`, `text-foreground`, `bg-card`, `text-muted-foreground`, `border-border`: neutros.
- `bg-primary` / `text-brand`: marino `#242B57`, el color que compartimos con las webs del estado.
- `text-brand-2`: azul medio, enlaces y apoyo.
- `bg-signal` / `text-signal-ink`: azul `#5B95C5`, el acento propio (antes ámbar; ya no se usa ámbar). Sobre fondo claro el texto usa `signal-ink` (`#266FB6`).
- `text-ok` / `text-blocked`: consulta permitida y consulta bloqueada. Solo para estado, no como decoración.
- Tema oscuro con la clase `.dark` en `<html>`. Sigue al sistema; `?tema=claro` o `?tema=oscuro` lo fuerza (para el proyector).
- Origen de la paleta y contrastes medidos: `doc/brand/PALETA.md`.

**Tipografía.** Geist Sans para todo; Geist Mono (`font-mono`) para folios, hashes, horas y cifras de bitácora. Números en columnas con la clase `tabular`.
- Excepción: las SIGLAS de las dependencias en el mapa (acceso, inicio y pitch) van en **Poppins SemiBold** (la de los encabezados de los sitios del gobierno estatal, OFL), empaquetada con `next/font/local` desde `src/components/mapa/fuentes/` (solo latin 600, 8 KB; licencia al lado). Nada más usa Poppins.

**Componentes.** Primero shadcn; si no existe, se compone con los que hay. Base UI usa la prop `render` donde Radix usaba `asChild`: muchos ejemplos de internet son de Radix y hay que adaptarlos.

**Movimiento.** Los valores salen de `src/lib/motion.ts`:
- `ease.out` para entradas, `ease.inOut` para cambios de estado, `ease.in` para salidas.
- `dur.fast` 0.18 s (hover, foco), `dur.base` 0.35 s (paneles), `dur.slow` 0.7 s (entradas de sección), `dur.scene` 1.1 s (cambios de escena del pitch).
- `spring.soft` y `spring.snappy` para lo que se arrastra o rebota.
- `ACTION_GAP` 0.7 s entre acciones de una demo guiada.
- Primitivas listas: `<Reveal>`, `<RevealGroup>` + `<RevealItem>` (aparecer al entrar en pantalla), `<KineticText>` (texto palabra por palabra), `<CountUp>` (cifras que suben).
- Todo respeta `prefers-reduced-motion`. El contenido debe leerse completo aunque no corra ninguna animación.

**Sin red.** Nada se carga de un CDN en tiempo de ejecución: ni fuentes, ni scripts, ni imágenes. Si una librería trae assets remotos, se copian a `public/`.

**Datos.** La web es solo frontend. Los datos llegan del hub (FastAPI): peticiones `fetch` a `/api/...` y un stream SSE. Como el sitio es estático, no hay route handlers de Next.

## Cómo lo sirve el hub

`npm run build` deja el sitio en `web/out/` y `hub/app.py` lo monta como archivos estáticos en `/`. La UI y la API quedan en el mismo origen (`127.0.0.1:8787`), sin CORS.

```bash
cd web && npm ci && npm run build && cd ..
python run_all.py        # http://127.0.0.1:8787
```

- Si `web/out/` no existe, el hub arranca igual y en `/` muestra las instrucciones para compilar. La API y `/events` siguen funcionando.
- `web/out/` no se sube al repo. Quien no tenga Node puede recibir la carpeta `web/out/` ya compilada por USB.
- Después de cambiar algo en `web/` hay que volver a compilar y reiniciar el hub. Para desarrollar con recarga en vivo se usa `npm run dev` (ver abajo).

**Desarrollo con recarga en vivo.** `npm run dev` corre en el puerto 3000 y el hub en el 8787; `web/next.config.mjs` ya incluye el proxy de desarrollo (`rewrites` para `/events/` y `/api/:path*/` hacia `http://127.0.0.1:8787`, con `compress: false`).

## Pitch

El pitch es una sección de la misma web, no un PowerPoint. Detalle de la investigación en `doc/pitch-research.md`. Ya está construido: cómo se presenta, las teclas, la vista de presentador, cómo cambiar la secuencia y cómo grabar el respaldo están en `src/components/pitch/README.md` (lo de abajo es el diseño acordado; donde difiera, manda ese README).

**Quién hace qué.**
- **Diego Perea (DS3):** la analítica y la búsqueda de las cifras con las que abre el pitch (costos, incidentes, datos verificables y sus fuentes), y los ensayos y el Q&A.
- **Felipe (UI):** la presentación en sí: el motor, las escenas, lo visual y la animación, dentro de `web/`.

Cada cifra que aparezca en una escena lleva su fuente visible y sale de lo que entregue Perea; la web no inventa números.

- **Lienzo fijo de 1920×1080** escalado a la pantalla con `transform: scale()`.
- **Escenas y beats.** Cada escena declara `{ id, title, beats: [{ dur, delay?, hold? }], notes }` y dibuja a partir del progreso `p[i]` (0 a 1) de cada beat. La tecla solo cambia de beat; el progreso avanza solo y se revierte al ir hacia atrás.
- **Controles:** → / espacio / AvPág / clic avanza (clicker), ← / RePág retrocede, Inicio / Fin, `R` reinicia la escena, `F` pantalla completa, `B` o `.` pantalla negra, `A` reproducir solo, `P` vista de presentador. La posición vive en el hash (`#consulta-g/3`). `N` (notas) y `O` (vista general) no se hicieron.
- **Vista de presentador** en otra ventana, con notas y cuenta atrás de 3:00, sincronizada por `BroadcastChannel` (no usa red).
- **Control desde el celular:** opcional, por SSE del hub. Si falla el wifi, el pitch sigue funcionando con teclado.
- **Respaldo:** `/pitch/?auto=1` corre toda la presentación sola con los `hold` de cada beat (2:50); se graba la pantalla.

## Superficies

Tres superficies, un solo sistema (mismos tokens de color, tipografía, movimiento y marca):

| Superficie | Trabajo | Con qué se hace |
|---|---|---|
| **Inicio** (`/`) | Mostrar qué es ARCO y llevar al pitch y al panel | Visual y estética propia: tipografía grande, SVG, motion. shadcn casi no se usa aquí. |
| **Pitch** (`/pitch`) | Contar la historia en 3 minutos, controlado en vivo | El motor de beats sobre un lienzo de 1920×1080. |
| **Panel** (`/panel`) | Operar y demostrar que funciona | shadcn completo. La excepción es la partitura de la red (carriles por dependencia, SVG con motion hecho a mano): es un diagrama, no el mapa de Querétaro. |

El nivel de ambición es alto en las tres: no se elige la ruta fácil por ahorrar trabajo.

## Mapa de Querétaro (un solo motor)

Inicio (`/`), Acceso (`/acceso/`) y el laboratorio del pitch dibujan el mismo mapa: la maqueta neon (atlas del estado, edificios, 17 instituciones con pin, rótulo y color, arcos entre sedes). Vive en `src/components/mapa/` y fuera de ahí solo se importa de `@/components/mapa` (lo revisa `frontera.test.ts`; el comentario de `index.ts` es la API).

- `Diorama` (inicio y pitch) sigue el guion de consultas de `guion.ts` (`MOMENTOS`, `T_QUIETO`): SEJUVE pregunta a Registro Civil y a CEA (respuesta firmada, verde) y a la Secretaría de Finanzas, que recibe la consulta y la rechaza por política (rojo, solo ahí). `EscenarioNeon` (Acceso) es un recorrido aleatorio por las 17 instituciones con su propio reloj.
- Colores y nombres de sede: `mapa/neon/vuelo/sedes-vuelo.ts`. Son la excepción a "no escribir hex": el mapa trae su paleta y su fondo oscuro en cualquier tema. Nadie más copia esos colores.
- Edificios en WebGL2 con tope de 6 contextos por página (`neon/vuelo/contextos.ts`); sin WebGL o pasado el tope, la ciudad se dibuja en 2D (mismo encuadre, más costo por cuadro). Al desmontar se suelta el contexto.
- Sin estado de React por cuadro: el motor pinta fuera de React y solo cambia `data-fase` en la raíz. Se pausa fuera de pantalla, con la pestaña oculta o sin tamaño.
- Revisión: `?t=<s>` congela un instante (mismo instante, mismo cuadro). `prefers-reduced-motion` deja un cuadro fijo legible; en Acceso, `?movimiento=reducido` lo fuerza y `?movimiento=completo` lo anula.
- CSP del hub: nada de `blob:`, `eval` ni `new Function`, ni recursos remotos (`csp.test.ts`).

## Landing: Magic UI

Para la página de inicio (y solo ahí y en el pitch) usamos componentes de [Magic UI](https://magicui.design) (MIT). No es una dependencia: el código se copia al repo por el registry de shadcn y vive en `src/components/magic/`, separado de `components/ui` (shadcn). El panel no los usa.

- Registry ya configurado en `components.json` (`@magicui`). Para agregar uno: `npx shadcn@4.23.1 add @magicui/<nombre>` y mover el archivo de `components/ui/` a `components/magic/`.
- Instalados: `marquee`, `text-animate`, `hyper-text`, `number-ticker`, `border-beam`, `flickering-grid`, `animated-beam`, `terminal`, `scroll-progress`.
- Usan `motion/react`; compilan con `motion` 14. Después de cada `add`, revisar que `package.json` no cambie la versión de `motion`.
- `bento-grid` no se instaló: trae `@radix-ui/react-icons` y pisa `button`. Si se quiere, adaptarlo a lucide a mano.
- Las demos de Magic UI usan imágenes remotas; aquí todo asset es local.
- El acento del proyecto es azul (`--signal: #5B95C5`); no hay ámbar.

## Diseño

Se usa Impeccable (plugin de Claude Code) para las superficies nuevas. Flujo corto: `init` (escribe `PRODUCT.md`, con `buildPath: "code"`), elegir dirección una sola vez, construir, y después `critique` y `polish`.

## Pendiente

- La infraestructura de AWS que se probó al inicio (`infra/`, sin subir al repo) desplegaba un prototipo anterior con base de datos y blockchain. No corresponde a este stack ni al blueprint; descartada.
- Ensayar `/pitch` con el clicker y el proyector reales y ajustar los `hold` de cada beat a la voz (`doc/pitch.md`).
