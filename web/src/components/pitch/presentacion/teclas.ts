/** Teclas del pitch, las mismas en el laboratorio, la presentación y la vista de presentador. */

/** un clicker manda AvPág/RePág o flechas: valen todas */
export const AVANZA: ReadonlySet<string> = new Set(["ArrowRight", " ", "PageDown", "Enter"]);
export const RETROCEDE: ReadonlySet<string> = new Set(["ArrowLeft", "PageUp", "Backspace"]);

export function alternarPantallaCompleta() {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
  else void document.documentElement.requestFullscreen().catch(() => {});
}
