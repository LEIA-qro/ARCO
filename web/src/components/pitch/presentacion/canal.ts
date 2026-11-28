/**
 * Sincronía entre la ventana del público (`/pitch/`) y la vista de presentador (`/pitch/presentador/`):
 * un `BroadcastChannel` del mismo origen, sin red. La ventana del público es la dueña del estado: lo
 * publica en cada cambio y cuando alguien saluda. La vista de presentador solo manda órdenes.
 */
export const CANAL = "arco-pitch";

export interface EstadoPitch {
  tipo: "estado";
  /** índice en la secuencia; -1 = pantalla inicial (todavía no empieza) */
  i: number;
  beat: number;
  /** ms epoch del primer clic (el reloj del pitch); null si no ha arrancado */
  origen: number | null;
  auto: boolean;
  /** ids de la secuencia de quien publica: si no coincide con la de quien escucha, son builds distintos */
  secuencia: readonly string[];
}

export type Orden = "siguiente" | "anterior" | "inicio" | "fin" | "reiniciar";

export type MensajePitch = EstadoPitch | { tipo: "orden"; orden: Orden } | { tipo: "hola" };

/** abre el canal; null si el navegador no lo tiene (la presentación funciona sola) */
export function abrirCanal(alRecibir: (m: MensajePitch) => void): { enviar: (m: MensajePitch) => void; cerrar: () => void } | null {
  if (typeof BroadcastChannel === "undefined") return null;
  const c = new BroadcastChannel(CANAL);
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
    cerrar: () => c.close(),
  };
}
