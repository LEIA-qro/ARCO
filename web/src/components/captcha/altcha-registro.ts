/**
 * Carga `<altcha-widget>` solo en el navegador (lo importa `captcha.tsx` dentro de un efecto).
 *
 * Se usa `altcha/external`, la versión sin workers incrustados: el de PBKDF2 se sirve desde este mismo
 * origen (`public/altcha-pbkdf2.js`, copiado del paquete por `scripts/altcha-worker.mjs` antes de cada
 * build), así que cumple `worker-src 'self'` sin `blob:` y nada sale de la máquina.
 */
import "altcha/external";
import "altcha/i18n/es-419";
import type {} from "altcha/types/global";

/** El worker que resuelve la prueba de trabajo; mismo origen que la página. */
export const RUTA_WORKER = "/altcha-pbkdf2.js";

globalThis.$altcha.algorithms.set("PBKDF2/SHA-256", () => new Worker(RUTA_WORKER));
