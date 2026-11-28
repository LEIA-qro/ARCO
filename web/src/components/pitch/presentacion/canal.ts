/**
 * Sincronía entre la ventana del público (`/pitch/`) y la vista de presentador (`/pitch/presentador/`):
 * un `BroadcastChannel` del mismo origen, sin red. La ventana del público es la dueña del estado: lo
 * publica en cada cambio y cuando alguien saluda. La vista de presentador solo manda órdenes.
 */
export const CANAL = "arco-pitch";

export interface EstadoPitch {
  tipo: "estado";
  /** identidad de la ventana del público que publica (puede haber más de una abierta) */
  id: string;
  /** ms epoch en que se abrió esa ventana */
  abierta: number;
  /** la ventana del público se está viendo (no es una pestaña de fondo); lo añade la ventana al enviar */
  visible?: boolean;
  /** índice en la secuencia; -1 = pantalla inicial (todavía no empieza) */
  i: number;
  beat: number;
  /** ms epoch del primer clic (el reloj del pitch); null si no ha arrancado */
  origen: number | null;
  auto: boolean;
  /** la pantalla del público está en negro (B) */
  negro: boolean;
  /** ids de la secuencia de quien publica: si no coincide con la de quien escucha, son builds distintos */
  secuencia: readonly string[];
}

export type Orden = "siguiente" | "anterior" | "inicio" | "fin" | "reiniciar" | "negro" | "auto";

/** `para`: la ventana del público que debe obedecer (las demás la ignoran); sin él, todas */
export type MensajePitch = EstadoPitch | { tipo: "orden"; orden: Orden; para?: string } | { tipo: "hola" };

/** lo que la vista de presentador sabe de cada ventana del público que ha oído */
export interface PublicoVisto {
  estado: EstadoPitch;
  /** ms epoch del último mensaje suyo */
  visto: number;
}

/**
 * A cuál ventana del público sigue la vista de presentador, entre las que siguen vivas (oídas hace menos
 * de `silencio` ms). Determinista: primero la que se está viendo (la del proyector; una pestaña olvidada
 * queda de fondo), luego la que ya arrancó el reloj, luego la más reciente. null si no hay ninguna.
 */
export function elegirPublico(vistos: ReadonlyMap<string, PublicoVisto>, ahora: number, silencio: number): { elegido: string | null; vivos: number } {
  const vivos = [...vistos.values()].filter((v) => ahora - v.visto <= silencio).map((v) => v.estado);
  vivos.sort((a, b) => Number(b.visible !== false) - Number(a.visible !== false) || Number(b.origen !== null) - Number(a.origen !== null) || b.abierta - a.abierta || (a.id < b.id ? -1 : 1));
  return { elegido: vivos[0]?.id ?? null, vivos: vivos.length };
}

/** abre el canal; null si el navegador no lo tiene o no deja abrirlo (la presentación funciona sola) */
export function abrirCanal(alRecibir: (m: MensajePitch) => void): { enviar: (m: MensajePitch) => void; cerrar: () => void } | null {
  if (typeof BroadcastChannel === "undefined") return null;
  let c: BroadcastChannel;
  try {
    c = new BroadcastChannel(CANAL);
  } catch {
    // contextos aislados u orígenes opacos: sin canal, cada ventana sola
    return null;
  }
  c.onmessage = (e: MessageEvent<MensajePitch>) => {
    if (e.data && typeof e.data === "object" && "tipo" in e.data) alRecibir(e.data);
  };
  return {
    enviar: (m) => {
      try {
        c.postMessage(m);
      } catch {
        /* canal cerrado: la otra ventana ya no está */
      }
    },
    cerrar: () => {
      try {
        c.close();
      } catch {
        /* ya cerrado */
      }
    },
  };
}
