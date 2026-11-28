# Pitch: motor, lienzo y escenas

Base de la página de pitch animada. Nueve equipos construyen las escenas en paralelo encima de esto.
Diseño acordado: `doc/design/pitch/DISENO.md`; opciones de escena: `doc/design/pitch/ideas/escenas.json`.

## Cómo se presenta (`/pitch/`)

`/pitch/` es la presentación: las escenas de `presentacion/secuencia.ts` encadenadas de principio a fin, para el
proyector. `/pitch/presentador/` es la vista de quien habla (otra ventana del MISMO navegador, en la laptop).
`/pitch/laboratorio/` sigue siendo la galería de opciones, una escena a la vez.

1. Abre `/pitch/` y llévala al proyector; `F` la pone en pantalla completa. Queda en negro con la marca.
2. `P` (o el enlace que sale al mover el puntero) abre la vista de presentador. Déjala en la laptop.
3. Primer clic: entra el gancho, en cero. Segundo clic: arranca el contador y, con él, el reloj de los 3:00.
4. Cada clic avanza un beat; al terminar la última espera de una escena, el clic pasa a la siguiente (fundido de
   0.48 s; del gancho al problema es un corte: el contador sigue y sus dígitos se voltean en documentos). Al final se queda en el último cuadro del cierre, con el contador corriendo, para las preguntas;
   4 s después del sello, sin clic, la marca se corre a la izquierda y entra el QR de `https://arco-mexico.site`
   (matriz en `escenas/cierre/qr-matriz.ts`; se regenera con `node scripts/pitch-qr.mjs`).

| Tecla | Qué hace |
|---|---|
| → · espacio · AvPág · Enter · clic | siguiente beat (o la escena siguiente) |
| ← · RePág · Retroceso | beat anterior; en el primero, cruza a la escena previa ya terminada. Apaga el automático. Durante un fundido, regresa a la que salía tal como estaba |
| Inicio / Fin | al primer cuadro del gancho (reloj en cero) / al último cuadro del cierre |
| `R` | monta de nuevo la escena actual desde su primer beat (en el gancho, también pone el reloj en cero) |
| `F` · Esc | pantalla completa · salir de ella (Esc no hace nada más) |
| `B` · `.` | pantalla en negro. Con el negro puesto, la siguiente tecla, clic u orden SOLO lo quita (no avanza a ciegas) |
| `A` | automático desde donde va |
| `P` | abre la vista de presentador (en su propia ventana) |
| F5 | se ignora (hay clickers que lo mandan) |

- Una tecla sostenida cuenta una vez (se ignora la auto-repetición). Dos avances a menos de 90 ms (clic más tecla,
  rebote del clicker) cuentan como uno; el doble clic, como un clic. Una ráfaga deliberada pasa entera.
- Con el foco en un enlace o botón (tras usarlo con el ratón) las teclas siguen siendo del clicker; solo si se llegó
  con Tab, Enter y espacio son del enlace. Clic derecho, selección de texto, traducción del navegador, el gesto
  «atrás» del trackpad, Cmd/Alt+← y los botones laterales del ratón no hacen nada. Se pide Wake Lock.
- **Reloj de los 3:00**: arranca con el clic que echa a andar el contador y SOLO vuelve a cero con Inicio o con R en
  el gancho. Regresar con ← al primer cuadro del gancho no lo toca.

Un clicker manda AvPág/RePág o flechas: valen todas. No hay controles en pantalla: el cursor se esconde a los 2 s
sin moverse y el indicador (`consulta-g · beat 4/7 · escena 4/7`) solo sale al mover el puntero o con R, A, Inicio y Fin.

**Posición y URL.** El hash guarda el punto (`#consulta-g/3`): recargar vuelve ahí, y el reloj de la presentación
se recupera de `sessionStorage` (misma pestaña). Abrir `/pitch/` sin hash siempre empieza de cero.

| URL | Para qué |
|---|---|
| `/pitch/#valor-h/1` | arrancar (o volver) en ese beat |
| `/pitch/?escena=valor-h` (`&beat=N`) | arrancar en vivo en esa escena |
| `/pitch/?escena=cierre-a&t=4` | esa escena congelada en el segundo 4 (capturas); sin teclas ni hash |
| `…&pitch=175` | con `?t=`: segundos de presentación que marca el contador. Sin él, el segundo del plan en que cae ese instante (cierre-a t=4 → 163.1 s → 1,675,689): la misma URL da siempre el mismo cuadro |
| `/pitch/?auto=1` | corre toda sola, sin pantalla inicial, con el `hold` de cada beat; se detiene en el cierre (no entra a la ficha) |
| `?tema=claro` · `?zonas=1` · `?movimiento=reducido` | como en el laboratorio |

**Vista de presentador** (`/pitch/presentador/`). Muestra la nota del beat actual (las `notas` de la escena; lo que
va entre paréntesis al principio es acotación y sale tenue) y la del siguiente, el reloj desde el clic del gancho
contra los 3:00 (a los 2:30 cambia de color y dice «Ve cerrando»; a los 3:00 se invierte y cuenta lo que va de más),
cuánto falta para el clic que marca el plan y el tiempo objetivo de cada escena. Se sincroniza con `/pitch/` por
`BroadcastChannel` (`arco-pitch`): mismo navegador y mismo origen, sin red. Las dos ventanas pueden avanzar (teclas
o los botones de la vista; B/. y A también desde la vista, que dice «En negro»). La dueña del estado es `/pitch/`: si
no está abierta, la vista lo dice y ofrece abrirla en una ventana aparte DONDE IBA (posición y reloj); `/pitch/`
funciona sola. No cruza a otro navegador ni a otro dispositivo. Con dos o más ventanas del público abiertas la vista
sigue a una sola (la que se está viendo; luego la que ya arrancó; luego la más nueva), solo esa obedece sus órdenes,
y avisa «Hay más de una pantalla del público abierta». Si la ventana del público queda oculta (otra pestaña encima),
sigue corriendo: un clic de la vista cruza de escena con un solo clic y los beats encadenados entran solos.

**Ficha técnica (anexo, fuera de los 3:00).** Tras el último beat del cierre (el QR), un clic más lleva a
`ficha-a` («Cómo está hecho»: arquitectura y stack, para las preguntas del jurado); ← vuelve al cierre con el QR.
No cuenta en el plan ni en el reloj, `?auto=1` y Fin se quedan en el cierre, y la vista de presentador la lista como
«anexo». Vive en `escenas/ficha/` (momento `ficha`, sin elegida) y la encadena `ANEXO` en `presentacion/secuencia.ts`.
Los logos salen de `simple-icons` (devDependency): `node scripts/pitch-logos.mjs` regenera `escenas/ficha/logos.ts`.

**Cambiar la secuencia** (`presentacion/secuencia.ts`). Por omisión son las `ELEGIDAS` de `archivo.ts` en el orden de
los momentos. Para probar otra escena en un momento, una línea en `CAMBIOS`: `{ piloto: "piloto-g" }` (`null` quita el
momento). `secuencia.test.ts` falla si un id no existe, si hay dos del mismo momento, si se rompe el orden, si una
escena no trae una nota por beat, si su último beat no tiene `hold` o si la corrida sola pasa de 3:00.

**Tiempos** (corrida sola, los de `plan.ts`): gancho 0:00–0:10.7 · problema –0:33.8 · qué es –0:58.3 ·
demo –1:53.1 · valor –2:17.7 · viabilidad –2:32.7 · cierre –2:49.1 (el sello queda a los 2:39.7; el QR entra a
los 2:43.7 y termina a los 2:45.1). Total **2:49** de 3:00.

**Grabar el respaldo.** `python run_all.py` (o el servidor de abajo), abre `/pitch/?auto=1` a 1920×1080 en pantalla
completa y graba la pantalla (QuickTime, OBS): arranca sola al cargar y dura 2:51 (1.4 s de gancho en cero + 2:49).
Graba también `?auto=1&tema=claro` por si el proyector lava los negros.

**Cómo está hecho** (`presentacion/`): `control.ts` es el mando, fuera de React (capas, posición, reloj compartido,
automático, canal); `presentacion.tsx` pinta las capas en un solo `Lienzo`; `plan.ts` son los tiempos y el hash.

- *Pre-carga:* cuando la escena actual ya está quieta en su penúltima o última espera, la siguiente se monta
  invisible y con el reloj en pausa (`EscenaViva pausada`), en tiempo ocioso y como transición de React (en trozos);
  su mapa se queda en un cuadro fijo (no pinta a 60 cps) y la demo monta su login en una segunda tarea
  (`useSegundoMontaje`). Si se regresa antes de esa zona, la pre-cargada se desmonta. El clic solo la enciende: el
  cruce no pierde cuadros. Si el clic llega antes, se monta en ese momento y entra dos cuadros después.
- *Fundido:* la que entra sube de 0 a 1 ENCIMA de la saliente, que sigue opaca: no se pasa por el fondo. A los 0.54 s
  la saliente se desmonta. Nunca hay más de dos escenas montadas; la demo (`consulta-g`, con el login y su mapa en
  WebGL) solo convive con sus vecinas, que son ligeras, y su mapa se va cuando el login se disuelve.
- *Corte:* una frontera listada en `CORTES` (`secuencia.ts`) se cruza hacia adelante sin fundido, porque la escena
  que entra arranca en el mismo cuadro en que termina la que sale. Hoy solo `gancho-a>problema-b`: `problema-b` pinta
  el contador del gancho con el reloj compartido (misma clase, misma caja) y lo detiene 0.7 s después. Hacia atrás
  esa frontera se cruza con el fundido de siempre.
- *Contador compartido:* el clic que arranca el contador del gancho fija el origen del reloj de la presentación
  (`RelojPresentacion`, `motor/presentacion.ts`). Dentro de `/pitch/`, `cuadro.pitch` son los segundos desde ese clic y
  `cuadro.presentacion` es `true`: el gancho (`desdeClic`) y el cierre (`segundosPitch`) leen ese mismo reloj, así que el
  cierre muestra lo transcurrido de verdad. Sueltas en el laboratorio se comportan como antes.
- *Errores:* si el render de una escena lanza, queda un cuadro sobrio («Esta escena no se pudo mostrar») y siguiente
  pasa a la que viene; `R` la reintenta.

## Qué edita cada equipo (y qué no)

- **Solo** `escenas/<tu-momento>/`: un archivo por escena (`consulta-c.tsx`) y el `index.ts` de esa carpeta.
  `escenas/panel-real/` no es un momento: es el arnés compartido para montar páginas completas del producto.
- **No toques** `registro.ts`, `tipos.ts`, `motor/`, `lienzo.tsx`, `piezas/`, `catalogo.*`, el laboratorio.
  Si una pieza compartida necesita algo, pídelo al dueño (Felipe) o haz una pieza local en tu carpeta.
- No cambies `components/mapa/` ni los componentes del panel para que "salgan bien" en el pitch: se usan como están.
- `registro.test.ts` falla si el `id` no existe en `escenas.json`, si su `momento` no es el de la carpeta, si se repite,
  si su `tipo` no coincide o si tiene `notas` sin una por beat.

## Contrato de escena (`tipos.ts`)

```ts
export const consultaC: Escena = {
  id: "consulta-c",          // igual que en escenas.json
  momento: "consulta",       // igual que la carpeta
  nombre: "Solo Verificar",
  tipo: "ui",                // datos | ui | hibrida | mundo
  beats: [{ dur: 1.2 }, { dur: 2, hold: 1 }],
  Componente: ConsultaC,     // sin props
  notas: ["…", "…"],         // opcional: lo que se dice en cada beat
};
```

- **Beat** `{ dur, delay?, hold? }`: su progreso `p` va de 0 a 1 en `dur` segundos (después de `delay`).
  Con `hold`, al terminar **espera al presentador** (clic); sin `hold`, encadena el siguiente solo.
  En `?auto=1`, `hold` es cuántos segundos se queda quieto antes de seguir.
- Ir atrás (←) vuelve al punto de espera anterior y todo se "desanima" solo (los beats posteriores se revierten).
- Línea de tiempo: el beat i arranca en Σ(delay + dur + hold) de los anteriores. `?t=` congela en ese segundo.

## Hooks (`motor/contexto.tsx`)

| Hook | Para qué | Re-render |
|---|---|---|
| `useEscena()` | `beat`, `n`, `congelado`, `reducido`, `cuadro`, `reloj` | solo al cambiar de beat |
| `useCuadro(fn)` | `fn(cuadro)` cada cuadro: escribe el DOM por ref | nunca |
| `useValor(fn)` | `MotionValue` para `style={{ x, opacity }}` de un `motion.*` | nunca |
| `useDiscreto(fn)` | valor de React que cambia solo cuando `fn` cambia (estado de pantallas reales) | al cambiar el valor |

El `cuadro` (`Cuadro` en `tipos.ts`): `p(i)`, `en(i)` (segundos dentro del beat), `rampa(i, t0, t1, curva?)`
(0..1 con `out` / `inOut` / `in` / `lineal`, los de `lib/motion.ts`), `desde(i)` (segundos reales desde que se entró al
beat i), `pitch` (segundos desde el primer clic de la presentación), `presentacion` (`true` dentro de `/pitch/`: `pitch`
es el reloj compartido), `ahora` (hora de pared; fija al congelar), `t`, `beat`.

**Prohibido:** `setState` por cuadro, `setTimeout`/`setInterval` para animar, `Date.now()` en el render, animar
`width/height/top/left`. Anima `transform` y `opacity`. El mismo instante debe dibujar el mismo cuadro.

## Una escena en 30 líneas

```tsx
"use client";
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Cifra, Fuente } from "../../piezas";
import type { Escena } from "../../tipos";

function ProblemaZ() {
  const o = useValor((c) => c.rampa(0, 0, 0.8));
  const y = useValor((c) => mezcla(40, 0, c.rampa(0, 0, 0.8)));
  const frase = useValor((c) => c.rampa(1, 0, 0.6));
  return (
    <div className="absolute inset-0 grid place-items-center bg-background">
      <motion.p style={{ opacity: o, y }} className="text-[280px] leading-none font-semibold tracking-tight">
        <Cifra valor={12.6} progreso={(c) => c.rampa(0, 0, 1.2)} />
      </motion.p>
      <motion.p style={{ opacity: frase }} className="absolute top-[720px] text-[56px]">trámites por persona al año</motion.p>
      <Fuente>INEGI, ENCIG 2025</Fuente>
    </div>
  );
}

export const problemaZ: Escena = {
  id: "problema-z", momento: "problema", nombre: "…", tipo: "datos",
  beats: [{ dur: 1.2, hold: 1 }, { dur: 0.6, hold: 2 }],
  Componente: ProblemaZ,
};
```

Luego en `escenas/problema/index.ts`: `export const escenas: Escena[] = [problemaZ];`.
Ejemplos completos (la vara de calidad): `escenas/gancho/gancho-a.tsx` (datos), `escenas/consulta/consulta-a.tsx`
(ui con PuertoUI + mapa), `escenas/bloqueo/bloqueo-b.tsx` (mundo con MapaPitch).

## Lienzo (`lienzo.tsx`)

1920×1080 lógicos, escalado con barras negras. Todo se posiciona en px del lienzo.
- Margen seguro: **96 px** (`ZONA.margen`, `SEGURA`). `?zonas=1` lo dibuja.
- Texto mínimo **28 px** (a 1366×768 queda en ~20 px reales). Titulares 72–120 px; cifras gigantes 200+ px.
  Única excepción: las **referencias** (`Fuente`: fuentes de cifras y crédito del mapa), notas al pie de 18 px y
  contraste bajo, pegadas a una esquina de abajo en la franja del margen (96 px de los lados, 56 px de abajo: la
  línea del `Rotulo`). Ninguna escena les pone tamaño,
  color ni posición propios.
- Color: tokens de `globals.css`. `--ok` = respuesta firmada, `--blocked` = SOLO bloqueo, `--signal` = acento.
  Sin ámbar, sin hex. Geist; Poppins solo en las siglas del mapa.
- Tema oscuro por omisión (`#0A0A0B`); `?tema=claro` para un proyector que lava los negros.

## Piezas (`piezas/`)

| Pieza | Props clave |
|---|---|
| `Contador` | `tasa` (por s), `desde(c)` (s transcurridos; por omisión `c.pitch`), `inicial`, `tope` |
| `ContadorEsquina` | lo mismo + `etiqueta`; arriba a la derecha dentro del margen |
| `Cifra` | `valor` (respeta decimales: 12.6, 2.76), `progreso(c)` 0..1, `decimales?`, `prefijo`, `sufijo` |
| `Fuente` | `children` o `lineas` (varias en la misma esquina; un renglón puede llevar su `opacidad`), `esquina` (`abajo-izquierda` por omisión, `abajo-derecha` si hay `Rotulo`), `sobre="marino"` en el sello del cierre |
| `CursorFantasma` | `ruta: Parada[]` (`{x,y,t,clic?}` o `{ancla:"#selector",dx,dy,t,clic?}`), `tiempo(c)` en s, `visible?(c)` |
| `Tecleo` | `texto`, `tiempo(c)`, `cps` (16), `caret`; para inputs reales usa `escrito()` + `useDiscreto` |
| `Camara` | `region(c) → {x,y,w,h}`; `entreRegiones(a, b, s)` para interpolar encuadres |
| `PuertoUI` | `x, y, ancho, alto, escala (≥1.75), nombre, className, claseContenido` |
| `MapaPitch` | `instante(c)` (segundo del guion del mapa), `zona(w,h)`, `x,y,ancho,alto`, `escala` (1.6 por omisión, `ESCALA_MAPA`), `fondo`, `atribucion` (esquina del crédito INEGI en el lienzo, `abajo-derecha` por omisión; `false` si la escena lo junta con su `Fuente` vía `CREDITO_MAPA`) |
| `Rotulo` | `texto` (por omisión "Simulación · datos de prueba") |
| `controladorVerificar` | estado fijo → `VerifyController` sin red (`siFirmado`, `DATOS_PRUEBA`, `PROGRAMA_SEJUVE`) |

### PuertoUI: el patrón y sus límites reales

1. Monta componentes de **presentación** que reciben estado por props o controlador, nunca la página entera
   (para la pantalla completa con su shell, usa `PaginaReal`: sección siguiente).
   Sí: `VerifyForm`, `VerifyResult`, `PurposeHeader` (controlador), `TxList` (`txs`), `KpiStrip` (`events`),
   `ChainRibbon` (`result`). No: `VerifyPage`, `BitacoraView`, `AtaquesView`, `PanelShell` (shell, sesión, red).
2. Calcula el estado con `useDiscreto(c => clave)` y arma el controlador con `useMemo` (ver consulta-a).
3. Límites que vimos en el código:
   - **Store de eventos del panel** (`getPanelStore()`, `usePanelEvents`): es un singleton; en modo mock, al
     suscribirse arranca tráfico de fondo aleatorio con la hora real (`useEvidence`, `BitacoraView`, `KpiStrip` con
     `usePanelState`). No es determinista: pásale `events` fijos por props cuando el componente lo acepte; si no, no lo uses.
   - **`usePanelState()`**: estado global de la pestaña (cuota, límite, alertas). Con valores por omisión no estorba
     (`VerifyForm compact` oculta la cuota). No lo escribas desde una escena: afecta al panel en la misma pestaña.
   - **Sesión** (`useSesion`): `nodo-vista.tsx`, `volver.tsx`, el shell y la guarda. Sin sesión redirigen o se vacían.
   - **Router / `Link`**: dentro del puerto no se pueden clicar (`inert`), pero un `useRouter().push` en un efecto sí
     navegaría: no montes componentes que naveguen solos.
   - **Portales** (`Sheet`, `Select`, `Dialog`, toasts de `sonner`): se pintan en `body`, fuera del lienzo y sin escala.
     No los abras en el guion; monta su contenido directo en el puerto.
   - **Animaciones propias** de motion en los componentes reales (p. ej. la entrada de `ResultRow`, 0.35 s) corren con
     el tiempo real, no con el reloj del pitch: al ir atrás no se revierten igual y en `?t=` aparecen ya asentadas.
   - **Horas**: usa `cuadro.ahora` (fija al congelar), no `Date.now()`.

### Página real completa (`escenas/panel-real/`)

`PuertoUI` monta piezas sueltas. Para ver LA PANTALLA del producto entera (shell del panel, sesión, encabezado y la
vista) está el arnés `PaginaReal`. No es un momento: lo importan las escenas de cualquier carpeta desde
`../panel-real`. Ejemplo completo: `escenas/consulta/consulta-g.tsx`, la demo del pitch en una sola escena: el login
real (`LoginReal`, breve), que se disuelve en `/panel/verificar/`, y al final `/mis-datos/`.

```tsx
<Camara region={encuadre}>
  <PaginaReal nombre="verificar" ruta="/panel/verificar" sesion={SESION_FUNCIONARIA} barra={e.barra}
    quieto={congelado || reducido} className={e.foco ? ANILLO[e.foco] : undefined}
    flotante={(contenedor) => <Comprobante custodio="registro_civil" abierto={e.comprobante} contenedor={contenedor} />}>
    <CuerpoVerificar c={c} codigos={SESION_FUNCIONARIA.purpose_codes} />
  </PaginaReal>
  <CursorFantasma ruta={paradas} tiempo={tCursor} />   {/* dentro de la cámara, con puntos de usePuntos */}
</Camara>
```

Qué inyecta (nada global de la pestaña cambia):

| Lo que el producto lee | Qué recibe en el arnés |
|---|---|
| `useSesion()` / `useSesionCargada()` | `sesion` (contexto `SesionInyectada` de `lib/sesion`); `null` = sin sesión. `SESION_FUNCIONARIA` = operadora de SEJUVE como sale del login real: el menú y la guarda salen de la matriz de permisos |
| `usePathname()` | `ruta` (título del encabezado, activo del menú, guarda) |
| `useRouter()` / `Link` / `useSearchParams()` | un router que no navega y una búsqueda vacía |
| barra lateral | `barra` (el guion la expande o colapsa; `PanelShell barra` no toca `localStorage`) |
| `svh` / `dvh` (alto de ventana) | el alto de la caja (clases sobre `data-slot`; para otro layout, ver `ALTO_MIS_DATOS`) |
| almacén de eventos del panel | se apaga su tráfico de fondo mientras el arnés está montado |
| `Sheet` / diálogos | `flotante(contenedor)`: se pintan dentro de la página escalada (`ReceiptSheet contenedor`) |

- **Tamaño**: `escala` 1.5 = la app en una ventana de 1280×720. A plano completo los títulos de fila quedan en 27 px y el
  cuerpo en 22–24 px: acerca la `Camara` a la zona donde pasa algo y corta los encuadres en bordes de la app (bajo el
  encabezado, junto a la barra), no a media palabra. La barra colapsada da 208 px más de ancho a la vista.
- **Sin texto del pitch encima** de las páginas reales: si falta decir algo, lo dice la página (o la voz). Lo que solo
  sirve para operar (enlaces de datos de ejemplo, cuotas) se apaga con una prop del producto (`VerifyWorkbench sinAyudas`).
- **Cursor**: `usePuntos(nombre, selectores, deps)` da el centro y el tamaño de cada control real en px del lienzo sin
  cámara. Pon el `CursorFantasma` DENTRO de la misma `Camara` y usa paradas `{x, y}`; las anclas `{ancla}` se resuelven
  con la cámara puesta y quedan viejas al moverse.
- **Estado de la vista**: como en `PuertoUI`, con `useDiscreto` → props o controlador. La página (`VerifyPage`) no se
  monta: se monta su vista (`VerifyWorkbench`) dentro del shell real, con el controlador del guion
  (`controladorGuion`). El titular lo calcula el `summarize` del producto.

Límites que siguen ahí:

- **Cortes responsivos**: dentro del lienzo (`data-escritorio`, `globals.css`) `sm:`…`2xl:` valen siempre, como en la
  ventana de 1920 px del diseño: a 1366×768, 1280×720, 1024×768 y con zoom 90–110 % la demo se ve igual. Lo único que
  sigue mirando la ventana es `useIsMobile` (JS): con menos de **768 px CSS** de ancho la barra se vuelve cajón. Ese es
  el mínimo soportado.
- **Fuente**: en `/pitch/` el panel va siempre en simulación (`enPresentacion()` en `panel/lib/source.ts`), aunque la
  pestaña recuerde `?fuente=hub`; y las horas se escriben en hora de Querétaro, sea cual sea la zona del equipo.
- **Shell incrustado** (`PanelShell incrustado`): sin ⌘K ni paleta, sin avisos y sin pre-carga de rutas (cero peticiones).
- **`usePanelState`**: la cuota («Consultas esta hora») sale del estado de la pestaña; si alguien verificó en el panel en
  esa misma pestaña, el número no es 0.
- **Animaciones propias** del producto (entrada de filas, la hoja, el colapso de la barra) corren con el reloj real.

**Montar otra página** (p. ej. `/panel/evidencia/`):

1. Sesión: `sesionDemo("dpo", "sejuve")` (o la del rol que la ve en `lib/permisos/vistas.ts`), con `origen: "backend"`
   si no debe salir la insignia «Demo». `ruta="/panel/evidencia"`.
2. Cuerpo: el componente de la vista, no el `page.tsx`. Si la vista lee el almacén de eventos (`usePanelEvents`,
   `useEvidence`, `useLedgerVersion`) o `usePanelState`, hay que darle los datos del guion por props: el almacén es un
   singleton con horas reales. Si no acepta props, se le agrega una opcional con el comportamiento de hoy por omisión
   (commit aparte), como se hizo con `PanelShell barra`, `ReceiptSheet contenedor` y `SesionInyectada`.
3. Lo que abra en portal (`Sheet`, `Dialog`, `Select`) va por `flotante`, con `container` al contenedor y sin modal.
4. Lo que descargue o use `blob:` no se dispara desde el guion (CSP).
5. Selectores de lo que toca el cursor → `usePuntos`; estado → `useDiscreto`; encuadres → `Camara`.

### MapaPitch

Usa el `Diorama` de `@/components/mapa` (no se copia el mapa). Desde el 28-nov se pinta con la maqueta neon de
`/acceso/` (edificios en WebGL, pines de color, rótulos en Poppins, arcos), gobernada por el mismo guion de siempre
(`components/mapa/guion.ts`), así que los segundos de las escenas siguen valiendo: zoom del estado a la zona 1.4→3.8 s;
Registro Civil sale 5.40 s, el sí sale a 7.02 y llega a SEJUVE a 8.01 (verde, el color verde bajo el rótulo); CEA sale
10.61 s y vuelve ~13.2 s; Finanzas sale 15.82 s, la consulta llega a 16.81 y ahí se pone roja (el color rojo); el arco se
sostiene hasta 19.1 s; resumen 21.63 s (`MOMENTOS.resumen`, `T_QUIETO`); vuelta al estado ~24.8 s.

- **`escala`**: los rótulos de la maqueta miden 12–20 px, pensados para pantalla. `MapaPitch` pinta el mapa en una caja
  `escala` veces más chica y la agranda con `transform` (por omisión 1.6: rótulos de ~19–32 px del lienzo). La `zona` se
  sigue dando en px del lienzo; `fondo` va dentro de la caja agrandada (usa medidas en %); `children` van encima, en
  px del lienzo, sin agrandar. `escala={1}` = tamaño de pantalla (gancho-c usa 1.75, la del formulario de al lado).
- **El mapa tiene fondo propio** (casi negro con un halo azul, igual en los dos temas). Un `fondo` con
  `from-background` funciona en oscuro; en `?tema=claro` el mapa sigue oscuro.
- **Dónde quedan las sedes en pantalla**: el mapa es canvas y no lo expone. Las escenas que ponen cosas sobre una sede
  (gancho-b, problema-c, valor-c, cierre-c, consulta-b, consulta-d) usan puntos medidos en captura con su `zona` y la
  `escala` por omisión: si cambia la cámara del motor, la escala o la zona, hay que medir otra vez.
- **Una consulta a la vez**: el guion es secuencial. `MapasParalelos` (consulta-a/b/d) monta dos mapas, uno por
  custodio; en el de CEA, Registro Civil ya aparece el color verde desde que sale la consulta (el guion ya lo resolvió).
  Pendiente del motor: una opción para que un mapa muestre solo una consulta.
- **WebGL**: hasta 6 mapas con edificios en WebGL por página; del 7.º en adelante, ciudad en 2D (más cara por cuadro).
  Ninguna escena monta más de dos a la vez.

## Ver, congelar y capturar

```bash
cd web && npm run build
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3361     # CSP exacta del hub
# pitch:     http://127.0.0.1:3361/pitch/            (vista de presentador: /pitch/presentador/)
# galería:   http://127.0.0.1:3361/pitch/laboratorio/
# escena:    http://127.0.0.1:3361/pitch/laboratorio/?escena=gancho-a
# congelada: http://127.0.0.1:3361/pitch/laboratorio/?escena=gancho-a&t=8
```

Parámetros del laboratorio: `?t=<s>` congela · `?beat=N` arranca en N · `?auto=1` corre sola · `?pitch=<s>` segundos de presentación
para los contadores globales con `?t=` · `?tema=claro|oscuro` · `?zonas=1` · `?movimiento=reducido`.
Teclas: → espacio AvPág Enter clic = siguiente · ← RePág Retroceso = anterior · ↑/↓ otra opción del momento ·
A automático · F pantalla completa · Inicio/Fin · Esc galería. El hash (`#gancho-a-3`) guarda el beat.

Captura de un instante (Brave sin ventana, puerto CDP propio > 29000 por equipo):

```bash
node <scratchpad>/pitch/foto-escena.mjs 3361 gancho-a 8 /tmp/gancho-8.png 29101             # 1920×1080
node <scratchpad>/pitch/foto-escena.mjs 3361 gancho-a 8 /tmp/gancho-8-1366.png 29102 1366 768
bash <scratchpad>/pitch/lote.sh 3361 29110 1920 1080 fotos gancho-a:3 gancho-a:8             # varias en paralelo
```

La presentación encadenada se prueba con `<scratchpad>/pitch/presentacion/manual.mjs` (teclas, hash, recarga, vista de
presentador, capturas de cada cruce), `auto.mjs` (corrida `?auto=1`: tiempos y cuadros largos) y `extras.mjs`.

`foto-escena.mjs` imprime errores de consola, excepciones y violaciones de CSP y sale con 2 si hubo alguno.
`<scratchpad>` = `/private/tmp/claude-502/-Volumes-Nuevo-vol-Trabajo-Proyectos-hackaton-cripto-2026/e3b2f566-f31f-4fab-9cf1-76a3354da615/scratchpad`.

## Qué está vigente (`archivo.ts`)

`ELEGIDAS` y `ARCHIVADAS` guardan las decisiones de Felipe. Archivar no borra: la escena sigue en el registro y se abre
con `?escena=<id>` o desde «Archivo» en la galería. Un momento con todas sus opciones archivadas no se pinta en la
galería (hoy `solucion` y `bloqueo`: el login y el bloqueo de Finanzas van dentro de `consulta-g`, momento «Demo»).

## Catálogo

`catalogo.json` es la copia recortada de `escenas.json` que usa la galería. Si cambia `escenas.json`:
`cd web && node scripts/pitch-catalogo.mjs`.
