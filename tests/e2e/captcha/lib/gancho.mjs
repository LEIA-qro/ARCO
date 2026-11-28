// Gancho de prueba para "resolver" el CAPTCHA sin OCR. Es el ÚNICO lugar del arnés que sabe cómo
// se obtiene la respuesta: si cambia el mecanismo, se cambia solo este archivo (y `gancho/`).
//
// El gancho no vive en el producto: node/ no tiene ninguno. Está en `tests/e2e/captcha/gancho/
// sitecustomize.py`, que Python carga al arrancar solo si su carpeta está en PYTHONPATH. El arnés
// pone esa carpeta en PYTHONPATH y la variable ARCO_CAPTCHA_TEST_ANSWERS (una ruta en su directorio
// temporal) únicamente en el `run_all.py` que lanza; los nodos lo heredan y agregan una línea JSON
// por cada desafío que emiten:
//     {"challenge_id": "...", "purpose": "login"|"tracker", "kind": "imagen"|"texto", "answer": "..."}
// En `imagen` la respuesta son las casillas correctas de la cuadrícula ("0,4,7"); en `texto`, la cifra.
// El archivo se crea con permisos 0600. Un `python run_all.py` normal no tiene esa carpeta en su
// ruta, así que no hay nada que encender.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { sleep } from "./cdp.mjs";

export const VARIABLE = "ARCO_CAPTCHA_TEST_ANSWERS";
/** Carpeta con el `sitecustomize.py` del gancho (va en PYTHONPATH del proceso que lanza el arnés). */
export const CARPETA = join(dirname(fileURLToPath(import.meta.url)), "..", "gancho");

/** Variables de entorno que encienden el gancho en el proceso hijo. */
export function entorno(archivo, previo = "") {
  const sep = process.platform === "win32" ? ";" : ":";
  return { [VARIABLE]: archivo, PYTHONPATH: previo ? `${CARPETA}${sep}${previo}` : CARPETA };
}

export function leer(ruta) {
  if (!existsSync(ruta)) return new Map();
  const m = new Map();
  for (const linea of readFileSync(ruta, "utf8").split("\n")) {
    if (!linea.trim()) continue;
    try {
      const d = JSON.parse(linea);
      if (d.challenge_id) m.set(d.challenge_id, d);
    } catch {
      /* línea a medio escribir */
    }
  }
  return m;
}

export class SinGancho extends Error {}

/** La respuesta correcta de un desafío. Espera hasta `ms` a que aparezca en el archivo. */
export async function respuesta(ruta, id, ms = 3000) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    const d = leer(ruta).get(id);
    if (d) return String(d.answer);
    await sleep(100);
  }
  throw new SinGancho(`El backend no publicó la respuesta del desafío en ${VARIABLE} (¿falta el gancho de prueba?)`);
}

/** Una respuesta que seguro es incorrecta para ese desafío. */
export function incorrecta(correcta, kind) {
  if (kind === "texto") return String(Number(correcta) + 7);
  if (/^\d(,\d)*$/.test(correcta)) {
    // cuadrícula: las casillas correctas más una que no lo es
    const elegidas = correcta.split(",");
    return [...elegidas, [..."012345678"].find((i) => !elegidas.includes(i))].sort().join(",");
  }
  const alfabeto = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return [...correcta.toUpperCase()].map((c) => alfabeto[(alfabeto.indexOf(c) + 5) % alfabeto.length] ?? "Z").join("");
}
