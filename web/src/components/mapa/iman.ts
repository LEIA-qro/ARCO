/**
 * Imán de checkpoints: el scroll de la página se queda en los checkpoints de las secciones.
 *
 * Cada checkpoint es un tramo de scroll `[a, b]` donde su sección está "en su sitio" (casi siempre un
 * solo punto, `a === b`; si el contenido no cabe en la ventana, del principio al final del contenido y
 * dentro de ese tramo el scroll es libre). Cuando el scroll se detiene:
 * - si se alejó poco del checkpoint actual (menos que el umbral), la página regresa a él;
 * - si se alejó claramente, la página baja (o sube) suave hasta el siguiente checkpoint en ese sentido;
 * - después del último checkpoint (el pie) el scroll es libre.
 * No bloquea la entrada: cualquier rueda, tecla, toque o clic corta el deslizamiento y la persona manda.
 *
 * Con movimiento reducido no se instala. Sin estado de React: listeners y un `requestAnimationFrame`
 * mientras desliza.
 */

export interface Tramo {
  a: number;
  b: number;
}

/** ms sin eventos de scroll para darlo por detenido */
export const QUIETO_MS = 150;
/** umbral para pasar al siguiente checkpoint: fracción del hueco entre dos, con tope en fracción de ventana */
export const UMBRAL = { hueco: 0.22, ventana: 0.24 } as const;
/** deslizamiento al checkpoint: duración (ms) = `base` + `px` × distancia, con tope */
export const DESLIZAR = { base: 380, px: 0.42, max: 950 } as const;

const umbral = (hueco: number, vh: number) => Math.max(24, Math.min(hueco * UMBRAL.hueco, vh * UMBRAL.ventana));

/**
 * A dónde debe ir el scroll al detenerse en `y`, viniendo del checkpoint `actual`.
 * Devuelve el checkpoint de destino y la posición (o `null` si no hay que moverse: dentro de un tramo
 * o en la zona libre tras el último).
 */
export function destino(tramos: readonly Tramo[], actual: number, y: number, vh: number): { checkpoint: number; y: number | null } {
  const n = tramos.length;
  if (n === 0) return { checkpoint: 0, y: null };
  let c = Math.min(n - 1, Math.max(0, actual));
  const pasa = (i: number) => i < n - 1 && y > tramos[i].b + umbral(tramos[i + 1].a - tramos[i].b, vh);
  const regresa = (i: number) => i > 0 && y < tramos[i].a - umbral(tramos[i].a - tramos[i - 1].b, vh);
  // se alejó claramente del actual: al siguiente en ese sentido, y más allá si también lo pasó
  if (pasa(c)) {
    do c++;
    while (pasa(c));
  } else if (regresa(c)) {
    do c--;
    while (regresa(c));
  }
  const t = tramos[c];
  // tras el último checkpoint: zona libre (el pie)
  if (c === n - 1 && y > t.b + umbral(vh, vh)) return { checkpoint: c, y: null };
  const meta = Math.min(t.b, Math.max(t.a, y));
  return { checkpoint: c, y: Math.abs(meta - y) < 1 ? null : meta };
}

const suave = (u: number) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2);

/** Instala el imán sobre el scroll de la ventana. `tramos()` da los checkpoints vigentes. Devuelve cómo quitarlo. */
export function imantar(tramos: () => readonly Tramo[]): () => void {
  let actual = -1;
  let espera: ReturnType<typeof setTimeout> | null = null;
  let raf = 0;
  /** último valor que escribió el deslizamiento (para distinguir su scroll del de la persona) */
  let escrito = NaN;
  let tocando = false;

  const soltar = () => {
    if (espera) clearTimeout(espera);
    espera = null;
  };
  const parar = () => {
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    escrito = NaN;
  };
  const deslizar = (desde: number, hasta: number) => {
    const dur = Math.min(DESLIZAR.max, DESLIZAR.base + DESLIZAR.px * Math.abs(hasta - desde));
    let t0 = -1;
    const cuadro = (t: number) => {
      raf = 0;
      // otro movió la página: se le deja
      if (!Number.isNaN(escrito) && Math.abs(window.scrollY - escrito) > 2) return parar();
      if (t0 < 0) t0 = t;
      const u = Math.min(1, (t - t0) / dur);
      window.scrollTo({ top: desde + (hasta - desde) * suave(u), behavior: "instant" });
      escrito = window.scrollY;
      if (u < 1) raf = requestAnimationFrame(cuadro);
      else escrito = NaN;
    };
    raf = requestAnimationFrame(cuadro);
  };
  const resolver = () => {
    espera = null;
    if (tocando || raf) return;
    const ts = tramos();
    if (!ts.length) return;
    const y = window.scrollY;
    if (actual < 0) actual = masCercano(ts, y);
    const d = destino(ts, actual, y, window.innerHeight);
    actual = d.checkpoint;
    if (d.y !== null) deslizar(y, d.y);
  };
  const alScroll = () => {
    // el scroll del propio deslizamiento no cuenta
    if (raf && !Number.isNaN(escrito) && Math.abs(window.scrollY - escrito) <= 2) return;
    soltar();
    espera = setTimeout(resolver, QUIETO_MS);
  };
  const entrada = () => {
    parar();
    soltar();
  };
  const toque = () => {
    tocando = true;
    entrada();
  };
  const finToque = () => {
    tocando = false;
    alScroll();
  };

  window.addEventListener("scroll", alScroll, { passive: true });
  for (const ev of ["wheel", "keydown", "pointerdown"] as const) window.addEventListener(ev, entrada, { passive: true });
  window.addEventListener("touchstart", toque, { passive: true });
  for (const ev of ["touchend", "touchcancel"] as const) window.addEventListener(ev, finToque, { passive: true });
  return () => {
    parar();
    soltar();
    window.removeEventListener("scroll", alScroll);
    for (const ev of ["wheel", "keydown", "pointerdown"] as const) window.removeEventListener(ev, entrada);
    window.removeEventListener("touchstart", toque);
    for (const ev of ["touchend", "touchcancel"] as const) window.removeEventListener(ev, finToque);
  };
}

function masCercano(ts: readonly Tramo[], y: number): number {
  let mejor = 0;
  let dist = Infinity;
  ts.forEach((t, i) => {
    const d = y < t.a ? t.a - y : y > t.b ? y - t.b : 0;
    if (d < dist) {
      dist = d;
      mejor = i;
    }
  });
  return mejor;
}
