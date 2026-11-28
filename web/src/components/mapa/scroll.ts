"use client";
/**
 * Del scroll de la página al progreso del conductor. La sección i está "en su sitio" cuando su centro
 * coincide con el centro de la ventana (la primera, arriba del todo); entre dos secciones el progreso
 * es lineal. Escucha el scroll (pasivo) y mide al cambiar de tamaño: nada de estado de React.
 *
 * Rueda de mouse: cada muesca salta ~100 px de golpe (en Mac el navegador no la suaviza), así que el
 * texto brinca aunque el mapa vaya suave. `suavizarRueda` convierte SOLO las muescas de una rueda en
 * un deslizamiento corto: no hay snap ni secciones obligatorias, cada muesca mueve lo mismo que sin
 * suavizar y cualquier otra entrada (trackpad, táctil, teclado, barra, enlaces de ancla) es la del
 * navegador y además corta el deslizamiento. Con movimiento reducido no se toca nada.
 */
import { useEffect, type RefObject } from "react";
import type { ConductorScroll } from "./conductor";
import { imantar, type Tramo } from "./iman";

/**
 * Progreso continuo entre secciones para un scroll `y`. `anclas[i]` es donde la sección i queda en su
 * sitio; si una sección tiene tramo (`fines[i] > anclas[i]`), dentro de él el progreso se queda en i.
 */
export function progresoDe(anclas: readonly number[], y: number, fines: readonly number[] = anclas): number {
  let p = 0;
  for (let i = 0; i < anclas.length - 1; i++) {
    if (y >= anclas[i]) p = i + Math.min(1, Math.max(0, y - fines[i]) / Math.max(1, anclas[i + 1] - fines[i]));
  }
  return p;
}

/** qué tan pegado sigue el scroll a las muescas (1/s): ~90 % del recorrido en un cuarto de segundo */
export const RUEDA_K = 9;
/** ms tras un evento de trackpad en los que todo evento de rueda se deja al navegador */
const GESTO_MS = 400;
/** px por línea cuando la rueda viene en líneas (Firefox) */
const LINEA_PX = 40;

/** lo mínimo de `WheelEvent` que se mira (más `wheelDeltaY`, que no está en el estándar) */
export type Rueda = Pick<WheelEvent, "deltaX" | "deltaY" | "deltaMode"> & { wheelDeltaY?: number };

/**
 * ¿Es una muesca de rueda (pasos discretos) y no un trackpad (continuo)?
 * - En líneas o páginas (Firefox con rueda): muesca.
 * - En px (Chromium, WebKit): el trackpad da `wheelDeltaY = −3·deltaY` exacto; la rueda da múltiplos
 *   de 120 por muesca que no guardan esa relación. Si no hay `wheelDeltaY`, no se sabe: navegador.
 * Equivocarse hacia "trackpad" solo deja el comportamiento de siempre.
 */
export function esMuesca(e: Rueda): boolean {
  if (e.deltaY === 0 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return false;
  if (e.deltaMode === 1 || e.deltaMode === 2) return true;
  const w = e.wheelDeltaY;
  if (!w) return false;
  return w % 120 === 0 && Math.abs(w + 3 * e.deltaY) > 1;
}

/** px que mueve una muesca */
export function pxDe(e: Rueda, alto: number): number {
  if (e.deltaMode === 1) return e.deltaY * LINEA_PX;
  if (e.deltaMode === 2) return e.deltaY * alto * 0.875;
  return e.deltaY;
}

/** ¿la rueda le toca a otro elemento con scroll propio (un panel, un menú) antes que a la página? */
function otroScroll(desde: EventTarget | null, dy: number): boolean {
  for (let el = desde instanceof Element ? desde : null; el && el !== document.body && el !== document.documentElement; el = el.parentElement) {
    if (el.scrollHeight <= el.clientHeight + 1) continue;
    const oy = getComputedStyle(el).overflowY;
    if (oy !== "auto" && oy !== "scroll" && oy !== "overlay") continue;
    if (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0) return true;
  }
  return false;
}

const movimientoReducido = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches || new URLSearchParams(window.location.search).get("movimiento") === "reducido";

/**
 * Suaviza las muescas de la rueda del scroll de la ventana. Devuelve la función que lo quita.
 * El listener de `wheel` NO es pasivo (para poder cancelar la muesca y deslizarla); su trabajo es una
 * resta y un `requestAnimationFrame`, y con trackpad sale antes de tocar nada.
 */
export function suavizarRueda(): () => void {
  let objetivo = 0;
  let y = 0;
  let escrito = 0;
  let raf = 0;
  let prev = 0;
  let trackpad = -Infinity;

  const parar = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  };
  const cuadro = (t: number) => {
    raf = 0;
    // otro movió la página (teclado, barra, ancla, el navegador al cambiar de tamaño): se le deja
    if (Math.abs(window.scrollY - escrito) > 2) return;
    // el primer cuadro puede traer una hora anterior a la muesca: cuenta como un cuadro
    const dt = t > prev ? Math.min(0.05, (t - prev) / 1000) : 1 / 60;
    prev = t;
    y += (objetivo - y) * (1 - Math.exp(-dt * RUEDA_K));
    if (Math.abs(objetivo - y) < 0.5) y = objetivo;
    window.scrollTo({ top: y, behavior: "instant" });
    escrito = window.scrollY;
    if (y !== objetivo) raf = requestAnimationFrame(cuadro);
  };

  const rueda = (e: WheelEvent) => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const muesca = esMuesca(e);
    if (!muesca) trackpad = e.timeStamp;
    if (!muesca || e.timeStamp - trackpad < GESTO_MS || movimientoReducido()) return parar();
    const raiz = document.documentElement;
    const tope = raiz.scrollHeight - window.innerHeight;
    if (tope <= 0 || getComputedStyle(raiz).overflowY === "hidden" || getComputedStyle(document.body).overflowY === "hidden") return;
    if (otroScroll(e.target, e.deltaY)) return parar();
    const dy = pxDe(e, window.innerHeight);
    if (!raf) {
      y = objetivo = escrito = window.scrollY;
      prev = performance.now();
    }
    // al cambiar de sentido se parte de donde va, no de lo que faltaba recorrer
    const base = Math.sign(dy) !== Math.sign(objetivo - y) ? y : objetivo;
    const sig = Math.min(tope, Math.max(0, base + dy));
    // en el borde: nada que hacer (el navegador no se mueve; tampoco se cancela un rebote ajeno)
    if (sig === objetivo && !raf && sig === window.scrollY) return;
    e.preventDefault();
    // no acumular más de una pantalla por delante: una rueda libre no deja la página deslizando segundos
    objetivo = Math.max(y - window.innerHeight, Math.min(y + window.innerHeight, sig));
    if (!raf) raf = requestAnimationFrame(cuadro);
  };

  window.addEventListener("wheel", rueda, { passive: false });
  // cualquier otra entrada corta el deslizamiento
  for (const ev of ["keydown", "pointerdown", "touchstart"] as const) window.addEventListener(ev, parar, { passive: true });
  return () => {
    parar();
    window.removeEventListener("wheel", rueda);
    for (const ev of ["keydown", "pointerdown", "touchstart"] as const) window.removeEventListener(ev, parar);
  };
}

/** aire (px) que el contenido de una sección deja arriba (cabecera) y abajo al quedar en su sitio */
const AIRE = { arriba: 96, abajo: 48 } as const;
/** ancho mínimo (px) para el imán de checkpoints: en celular el texto va abajo del mapa y el scroll es libre */
const ANCHO_IMAN = 1024;

export interface OpcionesScroll {
  /**
   * Imán de checkpoints (iman.ts), en ventanas anchas: al detenerse, el scroll de la página regresa al
   * checkpoint actual o baja suave al siguiente si ya se desplazó claramente. Cada sección queda en su
   * sitio con su contenido (el primer hijo) centrado en la ventana.
   */
  checkpoints?: boolean;
}

export function usarScroll(conductor: ConductorScroll, secciones: RefObject<(HTMLElement | null)[]>, { checkpoints = false }: OpcionesScroll = {}) {
  useEffect(() => {
    let tramos: Tramo[] = [];
    let iman = false;
    const leer = () =>
      conductor.progreso(
        progresoDe(
          tramos.map((t) => t.a),
          window.scrollY,
          tramos.map((t) => t.b),
        ),
        performance.now(),
      );
    const medir = () => {
      const vh = window.innerHeight;
      const tope = Math.max(0, document.documentElement.scrollHeight - vh);
      const dentro = (y: number) => Math.min(tope, Math.max(0, y));
      iman = checkpoints && window.innerWidth >= ANCHO_IMAN && !movimientoReducido();
      tramos = (secciones.current ?? []).map((el, i) => {
        if (!el || i === 0) return { a: 0, b: 0 };
        const r = el.getBoundingClientRect();
        const centro = dentro(r.top + window.scrollY + r.height / 2 - vh / 2);
        const contenido = iman ? el.firstElementChild?.getBoundingClientRect() : null;
        if (!contenido) return { a: centro, b: centro };
        const arriba = contenido.top + window.scrollY;
        // cabe: el contenido centrado; no cabe: del principio al final del contenido, libre en medio
        if (contenido.height <= vh - AIRE.arriba - AIRE.abajo) {
          const y = dentro(arriba + contenido.height / 2 - vh / 2);
          return { a: y, b: y };
        }
        const a = dentro(arriba - AIRE.arriba);
        return { a, b: Math.max(a, dentro(arriba + contenido.height - vh + AIRE.abajo)) };
      });
      leer();
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(document.body);
    window.addEventListener("scroll", leer, { passive: true });
    const quitarRueda = suavizarRueda();
    const quitarIman = checkpoints ? imantar(() => (iman ? tramos : [])) : undefined;
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", leer);
      quitarRueda();
      quitarIman?.();
    };
  }, [conductor, secciones, checkpoints]);
}
