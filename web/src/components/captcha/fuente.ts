/**
 * Qué CAPTCHA usa la página: el del servidor con el hub (`?fuente=hub`, se recuerda en la pestaña,
 * o `NEXT_PUBLIC_ARCO_HUB=1`), igual que deciden el panel y el acceso (`readSource()`); si no, el
 * simulado de la demostración, que NO es un control de seguridad (`captcha-simulado.ts`).
 */
import { readSource } from "@/components/panel/lib/source";
import { crearFuenteServidor, type FuenteCaptcha } from "@/lib/arco/captcha";
import { simuladorCaptcha } from "@/lib/arco/captcha-simulado";

let servidor: FuenteCaptcha | null = null;

/** Una sola fuente del servidor por página: su identidad estable evita pedir otro desafío al re-renderizar. */
export function fuenteServidor(): FuenteCaptcha {
  return (servidor ??= crearFuenteServidor());
}

export function fuenteCaptcha(): FuenteCaptcha {
  if (readSource() === "hub") return fuenteServidor();
  return simuladorCaptcha();
}
