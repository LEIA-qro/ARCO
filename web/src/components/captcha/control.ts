/**
 * Lógica del componente CAPTCHA, sin React (se prueba con relojes falsos): pide desafíos, cambia
 * entre imagen y pregunta de texto, y al vencer pide otro solo y lo anuncia. Lo que escribe la
 * persona no vive aquí sino en el `value` del componente (lo controla el formulario).
 */
import { CaptchaError, TC, falloCaptcha, type Desafio, type FalloCaptcha, type FuenteCaptcha, type PropositoCaptcha, type TipoCaptcha } from "@/lib/arco/captcha";

export type Fase = "cargando" | "listo" | "error";

export interface EstadoControl {
  fase: Fase;
  kind: TipoCaptcha;
  desafio: Desafio | null;
  /** epoch ms; null mientras no hay desafío */
  vence: number | null;
  /** fallo al pedir el desafío (red, límite) */
  fallo: FalloCaptcha | null;
  /** con `RATE_LIMIT`: segundos hasta que el control pide otro solo (`Retry-After`) */
  esperaS: number | null;
  /** texto para `aria-live="polite"`; vacío en la primera carga */
  anuncio: string;
  /** el último cambio fue por vencimiento (se dice también en pantalla, sin reloj) */
  vencio: boolean;
  /** número de carga: cambia con cada desafío nuevo */
  serie: number;
}

export interface ControlCaptcha {
  get(): EstadoControl;
  subscribe(fn: () => void): () => void;
  /** primera carga (sin anuncio) */
  iniciar(): void;
  /** desafío nuevo del mismo tipo; `motivo` decide el anuncio */
  recargar(motivo?: "persona" | "vencio" | "fallo"): void;
  /** imagen ⇄ pregunta de texto */
  alternar(): void;
  destruir(): void;
}

export interface OpcionesControl {
  fuente: FuenteCaptcha;
  purpose: PropositoCaptcha;
  /** se llama con cada desafío nuevo (null mientras carga o si falló) */
  onDesafio?: (d: { desafio: Desafio; vence: number } | null) => void;
  now?: () => number;
  /** margen antes del vencimiento real para pedir otro (ms) */
  margenMs?: number;
  /** quien eligió la pregunta de texto la conserva al volver a montar el formulario */
  tipoInicial?: TipoCaptcha;
}

/** si un 429 llega sin `Retry-After` */
const ESPERA_POR_OMISION_S = 30;

export function crearControlCaptcha({ fuente, purpose, onDesafio, now = Date.now, margenMs = 3000, tipoInicial = "imagen" }: OpcionesControl): ControlCaptcha {
  let estado: EstadoControl = { fase: "cargando", kind: tipoInicial, desafio: null, vence: null, fallo: null, esperaS: null, anuncio: "", vencio: false, serie: 0 };
  const subs = new Set<() => void>();
  let turno = 0;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let vivo = true;

  const fijar = (p: Partial<EstadoControl>) => {
    estado = { ...estado, ...p };
    subs.forEach((f) => f());
  };
  const limpiar = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };

  async function cargar(kind: TipoCaptcha, anuncio: string, vencio: boolean) {
    const t = ++turno;
    limpiar();
    fijar({ fase: "cargando", kind, desafio: null, vence: null, fallo: null, esperaS: null, vencio });
    onDesafio?.(null);
    try {
      const d = await fuente.pedir(purpose, kind);
      if (!vivo || t !== turno) return;
      const vence = now() + d.expires_in * 1000;
      fijar({ fase: "listo", kind: d.kind, desafio: d, vence, anuncio, vencio, serie: estado.serie + 1 });
      onDesafio?.({ desafio: d, vence });
      timer = setTimeout(() => recargar("vencio"), Math.max(1000, d.expires_in * 1000 - margenMs));
    } catch (e) {
      if (!vivo || t !== turno) return;
      const fallo = e instanceof CaptchaError ? e.codigo : falloCaptcha(e);
      // con el límite de emisión, se pide otro solo cuando el servidor lo permite (y se anuncia)
      const esperaS = fallo === "RATE_LIMIT" ? Math.min(600, Math.max(1, (e instanceof CaptchaError && e.esperaS) || ESPERA_POR_OMISION_S)) : null;
      fijar({ fase: "error", fallo, esperaS, anuncio: "" });
      if (esperaS !== null) timer = setTimeout(() => void cargar(kind, kind === "imagen" ? TC.nueva : TC.nuevaPregunta, false), esperaS * 1000);
    }
  }

  function recargar(motivo: "persona" | "vencio" | "fallo" = "persona") {
    const k = estado.kind;
    const anuncio = motivo === "vencio" ? TC.vencio : k === "imagen" ? TC.nueva : TC.nuevaPregunta;
    void cargar(k, anuncio, motivo === "vencio");
  }

  return {
    get: () => estado,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    iniciar: () => void cargar(estado.kind, "", false),
    recargar,
    alternar() {
      const k: TipoCaptcha = estado.kind === "imagen" ? "texto" : "imagen";
      void cargar(k, k === "imagen" ? TC.nueva : TC.nuevaPregunta, false);
    },
    destruir() {
      vivo = false;
      limpiar();
      subs.clear();
    },
  };
}
