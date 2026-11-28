// Gancho de prueba para "resolver" el CAPTCHA sin OCR. Es el ÚNICO lugar del arnés que sabe cómo
// se obtiene la respuesta: si el backend ofrece otro mecanismo, se cambia solo este archivo.
//
// Contrato propuesto al backend (node/captcha.py):
//   Si la variable de entorno ARCO_CAPTCHA_TEST_ANSWERS tiene una ruta absoluta, el nodo agrega una
//   línea JSON por cada desafío que emite:
//     {"challenge_id": "...", "purpose": "login"|"tracker", "kind": "imagen"|"texto", "answer": "..."}
//   El archivo se crea con permisos 0600. Sin la variable, no se escribe nada. run_all.py nunca la
//   pone; el arnés la pone solo en el proceso que lanza, con una ruta en un directorio temporal.
import { existsSync, readFileSync } from "node:fs";
import { sleep } from "./cdp.mjs";

export const VARIABLE = "ARCO_CAPTCHA_TEST_ANSWERS";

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
  const alfabeto = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return [...correcta.toUpperCase()].map((c) => alfabeto[(alfabeto.indexOf(c) + 5) % alfabeto.length] ?? "Z").join("");
}
