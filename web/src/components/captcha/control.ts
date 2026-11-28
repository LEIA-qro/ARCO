/**
 * Lógica del componente CAPTCHA, sin React (se prueba con relojes falsos): pide desafíos de ALTCHA y,
 * al vencer, pide otro solo y lo anuncia. La prueba de trabajo la hace `<altcha-widget>`; su
 * resultado no vive aquí sino en el `value` del componente (lo controla el formulario).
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
  /** desafío nuevo; `motivo` decide el anuncio */
  recargar(motivo?: "persona" | "vencio" | "fallo"): void;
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
}

/** si un 429 llega sin `Retry-After` */
const ESPERA_POR_OMISION_S = 30;

export function crearControlCaptcha({ fuente, purpose, onDesafio, now = Date.now, margenMs = 3000 }: OpcionesControl): ControlCaptcha {
  let estado: EstadoControl = { fase: "cargando", kind: "altcha", desafio: null, vence: null, fallo: null, esperaS: null, anuncio: "", vencio: false, serie: 0 };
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

  async function cargar(anuncio: string, vencio: boolean) {
    const t = ++turno;
    limpiar();
    fijar({ fase: "cargando", desafio: null, vence: null, fallo: null, esperaS: null, vencio });
    onDesafio?.(null);
    try {
      const d = await fuente.pedir(purpose);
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
      if (esperaS !== null) timer = setTimeout(() => void cargar(TC.nueva, false), esperaS * 1000);
    }
  }

  function recargar(motivo: "persona" | "vencio" | "fallo" = "persona") {
    void cargar(motivo === "vencio" ? TC.vencio : TC.nueva, motivo === "vencio");
  }

  return {
    get: () => estado,
    subscribe(fn) {
      subs.add(fn);
      return () => subs.delete(fn);
    },
    iniciar: () => void cargar("", false),
    recargar,
    destruir() {
      vivo = false;
      limpiar();
      subs.clear();
    },
  };
}
