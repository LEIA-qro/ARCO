/**
 * La secuencia de la presentación (`/pitch/`): qué escena va en cada momento, en orden.
 *
 * Por omisión son las `ELEGIDAS` de `../archivo.ts` (las decisiones de Felipe), en el orden de
 * `MOMENTOS_PITCH`; un momento sin elegida no sale (hoy `solucion` y `bloqueo` van dentro de la demo,
 * `consulta-g`). Para probar otra opción en un momento SIN tocar `archivo.ts`, ponla en `CAMBIOS`:
 *
 *   const CAMBIOS = { piloto: "piloto-g" };
 *
 * `secuencia.test.ts` revisa que cada id exista en el registro, uno por momento y en orden.
 */
import { ELEGIDAS } from "../archivo";
import { ESCENAS, escenaPorId } from "../registro";
import { MOMENTOS_PITCH, type Escena, type MomentoPitch } from "../tipos";

/** cambiar una escena = una línea aquí (`momento: "id"`); `null` quita el momento */
const CAMBIOS: Partial<Record<MomentoPitch, string | null>> = {};

export const SECUENCIA: readonly string[] = MOMENTOS_PITCH.flatMap((m) => {
  if (m in CAMBIOS) return CAMBIOS[m] ? [CAMBIOS[m] as string] : [];
  return ESCENAS.filter((e) => e.momento === m && ELEGIDAS.has(e.id)).map((e) => e.id);
});

/** las escenas de la secuencia, ya resueltas contra el registro (un id que no exista se omite: lo caza la prueba) */
export const ESCENAS_PITCH: readonly Escena[] = SECUENCIA.flatMap((id) => escenaPorId(id) ?? []);

/**
 * Fronteras que se cruzan con CORTE en vez de fundido, hacia adelante: la escena que entra arranca en el
 * mismo cuadro en que termina la que sale (el contador de `gancho-a` sigue en `problema-b`), y un
 * fundido delataría el empalme. Las demás fronteras, y el regreso por esta, siguen con su fundido.
 */
export const CORTES: ReadonlySet<string> = new Set(["gancho-a>problema-b"]);

/** ¿el paso de la escena i a la siguiente es un corte? */
export const corteTras = (i: number) => CORTES.has(`${SECUENCIA[i]}>${SECUENCIA[i + 1]}`);
