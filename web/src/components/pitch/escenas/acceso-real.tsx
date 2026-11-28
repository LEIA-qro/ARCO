"use client";
/**
 * La pantalla de acceso REAL de ARCO dentro del lienzo, compartida por las escenas que la muestran
 * (gancho-c: apagada detrás del contador; solucion-a: la escena entera, actuada por el guion).
 *
 * Piezas reales: el mapa es el `Diorama` compartido vía `MapaPitch` (no `MapaAcceso`, que corre con su
 * propio reloj y no se puede congelar con `?t=`); el formulario es `FormularioAcceso` montado en un
 * `PuertoUI` con un servicio que nunca contesta (nadie hace `fetch`).
 *
 * Por qué no se monta `PantallaAcceso` entera: su layout depende de la VENTANA y no de la caja (`dvh`,
 * `vw`/`vh` en los `clamp`, cortes `md:`/`xl:`), lee la URL de la página (`?t`, `?movimiento` son del
 * pitch), usa el servicio simulado (que trae CAPTCHA) y su mapa corre con reloj propio. Aquí se
 * replican sus clases de layout con los `clamp` ya resueltos para una ventana de
 * `1920/escala × 1080/escala` px (modo `fiel`): la rejilla `1fr / 30rem`, `px-14 py-6`, el centrado
 * con pie de 20 px, las pestañas «Acceso / Demo», y sobre el mapa el lockup, «Simulación» y el
 * crédito donde los pone `acceso/mapa/mapa.tsx`.
 *
 * Sin CAPTCHA: el formulario solo lo pinta si el servicio trae `captcha` (`conCaptcha` en
 * `acceso/formulario.tsx`); `SERVICIO_QUIETO` no lo trae. No se toca el login del producto.
 *
 * Guion: el formulario guarda su estado adentro (`useReducer`) y no acepta valores por props.
 * - Lo escrito (`usuario`, `contrasena`, `codigo`) se le teclea como lo haría una persona: se fija el
 *   valor del `<input>` real y se despacha su evento `input`; el `onChange` del producto hace el resto.
 * - El paso (`fase`) se cambia montándolo de nuevo en uno de sus estados de revisión (`forzado`:
 *   `codigo`, `validando`), los mismos que abre `/acceso/?estado=…`. Así ir atrás (←) lo regresa, y con
 *   `?t=` aparece ya asentado (sus transiciones propias corren con el tiempo real, no con el del pitch).
 * - El puerto es `inert` (no puede tener foco de verdad): el anillo de foco del campo activo se pinta
 *   con las mismas clases que usa el producto en `focus-visible`.
 */
import { motion, type MotionValue } from "motion/react";
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "cn";
import { ArcoLockup } from "@/components/brand/logo";
import { FormularioAcceso } from "@/components/acceso/formulario";
import type { AccesoServicio } from "@/components/acceso/servicio";
import { T } from "@/components/acceso/textos";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ATRIBUCION, MOMENTOS } from "@/components/mapa";
import { ZONA } from "../lienzo";
import { MapaPitch, PuertoUI } from "../piezas";
import type { Cuadro } from "../tipos";

/** un servicio que nunca contesta y no ofrece CAPTCHA: el formulario no se envía en el pitch */
const nunca = <T,>() => new Promise<T>(() => {});
export const SERVICIO_QUIETO: AccesoServicio = { config: nunca, health: nunca, login: nunca, demo: nunca };
const nada = () => {};

/** la cuenta y el código de prueba de los estados de revisión de `acceso/formulario.tsx` (`estadoForzado`) */
export const USUARIO_PRUEBA = "sejuve_op01";
export const CODIGO_PRUEBA = "135790";

export type FocoAcceso = "usuario" | "contrasena" | null;
/** paso del formulario: el 1 (usuario y contraseña), el 2 (código) y el 2 ya enviado («Verificando…») */
export type FaseAcceso = "credenciales" | "codigo" | "validando";

/** centro, en px del lienzo, de lo que el cursor toca en el paso 1 */
export interface PuntosAcceso {
  usuario: { x: number; y: number };
  contrasena: { x: number; y: number };
  continuar: { x: number; y: number };
}

const SEL = {
  usuario: "#acceso-usuario",
  contrasena: "#acceso-contrasena",
  continuar: 'button[type="submit"]',
  codigo: "#acceso-codigo, [data-input-otp]",
} as const;

/** medidas del login en el lienzo para una escala y un ancho de columna (rem del panel) */
export function medidasAcceso(escala = 1.75, columnaRem = 30) {
  const columna = columnaRem * 16 * escala;
  return { columna, mapa: ZONA.ancho - columna };
}

// el anillo de `focus-visible` del producto (ui/input.tsx y ui/input-group.tsx), puesto desde afuera
const ANILLO_USUARIO =
  "[&_#acceso-usuario]:border-ring [&_#acceso-usuario]:ring-2 [&_#acceso-usuario]:ring-ring [&_#acceso-usuario]:ring-offset-2 [&_#acceso-usuario]:ring-offset-background";
const ANILLO_CONTRASENA =
  "[&_[data-slot=input-group]]:border-ring [&_[data-slot=input-group]]:ring-2 [&_[data-slot=input-group]]:ring-ring [&_[data-slot=input-group]]:ring-offset-2 [&_[data-slot=input-group]]:ring-offset-background";
/** con la escena congelada el indicador de «Verificando…» no gira: mismo `?t=`, mismo cuadro */
const SPINNER_QUIETO = "[&_[data-slot=spinner]]:[animation-play-state:paused]";
/** sobre el mapa los edificios pasan por detrás del texto: un halo oscuro lo mantiene legible (como en `MapaAcceso`) */
export const HALO_MAPA = "[text-shadow:0_0_2px_rgb(0_0_0/0.9),0_0_10px_rgb(0_0_0/0.9),0_0_18px_rgb(0_0_0/0.9)]";

const clamp = (min: number, v: number, max: number) => Math.max(min, Math.min(max, v));

/** escribe en un `<input>` controlado por React como lo haría el teclado */
function escribir(el: HTMLInputElement | null, valor: string) {
  if (!el || el.value === valor) return;
  const fijar = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  fijar?.call(el, valor);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

/** centro de `el` dentro de `raiz` en px CSS de layout (sin transformaciones: no le afecta la cámara) */
function centroEn(el: HTMLElement, raiz: HTMLElement) {
  let x = el.offsetWidth / 2;
  let y = el.offsetHeight / 2;
  let n: HTMLElement | null = el;
  while (n && n !== raiz) {
    x += n.offsetLeft;
    y += n.offsetTop;
    n = n.offsetParent as HTMLElement | null;
  }
  return n === raiz ? { x, y } : null;
}

export interface PropsLoginReal {
  /** cuánto se agranda la página real (formulario y mapa van a la misma escala) */
  escala?: number;
  /** ancho de la columna del formulario en rem del panel (30 = el de `xl:`) */
  columnaRem?: number;
  /**
   * `true`: la página tal cual se ve en una ventana de `1920/escala × 1080/escala` (pestañas, pie,
   * lockup, «Simulación» y crédito en su sitio, mapa sin bruma). `false` (gancho-c): la composición
   * previa, sin pestañas y con el lockup y la bruma del pitch.
   */
  fiel?: boolean;
  /** segundo del guion del mapa; por omisión, el estado completo y quieto */
  instante?: (c: Cuadro) => number;
  fase?: FaseAcceso;
  /** texto ya escrito en cada campo (guion); sin ellos el formulario queda vacío */
  usuario?: string;
  contrasena?: string;
  codigo?: string;
  foco?: FocoAcceso;
  /** opacidad del formulario (para tapar el cambio de paso, que aquí es un remontaje) */
  opacidadFormulario?: MotionValue<number>;
  /** la escena está congelada o con movimiento reducido: nada gira por su cuenta */
  quieto?: boolean;
  /** dónde quedaron los campos y el botón del paso 1, en px del lienzo (para el `CursorFantasma`) */
  alMedir?: (p: PuntosAcceso) => void;
}

export function LoginReal({
  escala = 1.75,
  columnaRem = 30,
  fiel = false,
  instante,
  fase = "credenciales",
  usuario = "",
  contrasena = "",
  codigo = "",
  foco = null,
  opacidadFormulario,
  quieto = false,
  alMedir,
}: PropsLoginReal) {
  const { columna, mapa } = medidasAcceso(escala, columnaRem);
  const caja = useRef<HTMLDivElement>(null);
  const medir = useRef(alMedir);
  medir.current = alMedir;

  // la ventana que se imita, en px CSS, y los `clamp` de `acceso/mapa/mapa.tsx` resueltos para ella
  const vw = ZONA.ancho / escala;
  const vh = ZONA.alto / escala;
  const lado = clamp(24, vw * 0.036, 72);
  const arriba = clamp(28, vh * 0.04, 56);
  const lockup = clamp(72, vh * 0.105, 128);
  const abajo = clamp(16, vh * 0.025, 32);

  useLayoutEffect(() => {
    const c = caja.current;
    if (!c) return;
    if (fase === "credenciales") {
      escribir(c.querySelector<HTMLInputElement>(SEL.usuario), usuario);
      escribir(c.querySelector<HTMLInputElement>(SEL.contrasena), contrasena);
    } else if (fase === "codigo") {
      escribir(c.querySelector<HTMLInputElement>(SEL.codigo), codigo);
    }
  }, [fase, usuario, contrasena, codigo]);

  // los puntos del cursor: al montar, al volver al paso 1 y cuando cargan las fuentes
  useLayoutEffect(() => {
    if (fase !== "credenciales") return;
    const tomar = () => {
      const c = caja.current;
      if (!c || !medir.current) return;
      const p = (sel: string) => {
        const el = c.querySelector<HTMLElement>(sel);
        const m = el ? centroEn(el, c) : null;
        return m ? { x: mapa + m.x * escala, y: m.y * escala } : null;
      };
      const u = p(SEL.usuario);
      const k = p(SEL.contrasena);
      const b = p(SEL.continuar);
      if (u && k && b) medir.current({ usuario: u, contrasena: k, continuar: b });
    };
    tomar();
    let vivo = true;
    document.fonts?.ready.then(() => vivo && tomar());
    return () => {
      vivo = false;
    };
  }, [fase, mapa, escala]);

  const formulario = (
    <motion.div style={opacidadFormulario ? { opacity: opacidadFormulario } : undefined}>
      <FormularioAcceso key={fase} servicio={SERVICIO_QUIETO} forzado={fase === "credenciales" ? null : fase} onSesion={nada} />
    </motion.div>
  );
  const clasesGuion = cn(foco === "usuario" && ANILLO_USUARIO, foco === "contrasena" && ANILLO_CONTRASENA, quieto && SPINNER_QUIETO);

  return (
    <div className="absolute inset-0">
      <div className="absolute inset-y-0 left-0 bg-card" style={{ width: mapa }}>
        <MapaPitch
          instante={instante ?? (() => MOMENTOS.estado)}
          ancho={mapa}
          escala={escala}
          atribucion={false}
          zona={
            fiel
              ? // la de `MapaAcceso`: bajo el lockup, sobre el crédito, con su margen lateral
                (w, h) => {
                  const m = clamp(24, (w / escala) * 0.036, 72) * escala;
                  return { x0: m, x1: w - m, y0: (arriba + lockup + 20) * escala, y1: h - (abajo + 33 + 16) * escala };
                }
              : (w, h) => ({ x0: 80, x1: w - 80, y0: 300, y1: h - 90 })
          }
          fondo={fiel ? undefined : <div className="pointer-events-none absolute inset-x-0 top-0 h-[42%] bg-gradient-to-b from-card via-card/60 to-transparent" />}
        >
          {fiel ? (
            // lo que `MapaAcceso` pone sobre el mapa, a tamaño de pantalla y agrandado como el resto
            <div className="pointer-events-none absolute top-0 left-0 origin-top-left" style={{ width: mapa / escala, height: vh, transform: `scale(${escala})` }}>
              <div className="absolute inset-x-0 top-0 flex items-start justify-between" style={{ paddingInline: lado, paddingTop: arriba }}>
                <ArcoLockup className="w-auto shrink-0 text-white" style={{ height: lockup }} />
                <span className={cn("mt-1 inline-flex shrink-0 items-center gap-1.5 text-sm text-white/65", HALO_MAPA)}>
                  <span className="size-1.5 rounded-full border border-current" aria-hidden="true" />
                  Simulación
                </span>
              </div>
              <p className={cn("absolute max-w-[26rem] text-right text-xs leading-snug text-white/65", HALO_MAPA)} style={{ right: lado, bottom: abajo }}>
                {ATRIBUCION}
              </p>
            </div>
          ) : (
            <ArcoLockup className="absolute top-[72px] left-[80px] h-[128px] w-auto text-foreground" />
          )}
        </MapaPitch>
      </div>
      <PuertoUI x={mapa} y={0} ancho={columna} alto={ZONA.alto} escala={escala} nombre="acceso" className={cn("bg-background", fiel ? "border-l border-border" : "border-l-2 border-border")}>
        {fiel ? (
          // `acceso/pantalla.tsx` en `xl:`: columna, centrado, pestañas y pie (vacío cuando el servicio responde)
          <div ref={caja} className={cn("relative flex h-full flex-col px-14 py-6", clasesGuion)}>
            <div className="flex flex-1 flex-col justify-center py-6">
              <div className="w-full max-w-sm">
                <Tabs value="acceso" className="gap-0">
                  <div className="relative">
                    <TabsList variant="line" className="mb-7 h-10 w-full justify-start gap-6 border-b border-border p-0">
                      <TabsTrigger value="acceso" className="h-10 flex-none px-0 text-sm">
                        {T.accesoTab}
                      </TabsTrigger>
                      <TabsTrigger value="demo" className="h-10 flex-none gap-2 px-0 text-sm">
                        {T.demoTab}
                        <span className="size-2 rounded-full bg-signal" aria-hidden="true" />
                      </TabsTrigger>
                    </TabsList>
                  </div>
                  <div>{formulario}</div>
                </Tabs>
              </div>
            </div>
            <footer className="min-h-5" />
          </div>
        ) : (
          <div ref={caja} className={cn("relative flex h-full flex-col justify-center px-14", clasesGuion)}>
            <div className="w-full max-w-sm">{formulario}</div>
          </div>
        )}
      </PuertoUI>
    </div>
  );
}
