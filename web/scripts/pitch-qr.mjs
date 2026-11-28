// Genera la matriz del QR del cierre del pitch (web/src/components/pitch/escenas/cierre/qr-matriz.ts).
// Uso (desde web/): node scripts/pitch-qr.mjs
// Sin red y sin dependencias nuevas: el codificador es el de `qrcode.react` (ya está en el proyecto, lo usa
// el alta de TOTP). Se le pide nivel Q y él lo sube a H cuando cabe en la misma versión. La escena dibuja la
// matriz con su propio SVG (módulos redondeados); `qr-matriz.test.ts` falla si el archivo se desfasa.
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QRCodeSVG } from "qrcode.react";

export const URL_QR = "https://arco-mexico.site";

/** filas de "1" (módulo encendido) y "0", sin zona de silencio */
export function matrizDe(texto) {
  const svg = renderToStaticMarkup(createElement(QRCodeSVG, { value: texto, level: "Q", marginSize: 0 }));
  const lado = Number(svg.match(/viewBox="0 0 (\d+) \d+"/)?.[1]);
  const trazos = [...svg.matchAll(/<path[^>]* d="([^"]*)"/g)].map((m) => m[1]);
  const modulos = trazos.at(-1); // el primero es el fondo
  if (!lado || !modulos) throw new Error("pitch-qr: no se pudo leer el SVG de qrcode.react");
  const celdas = Array.from({ length: lado }, () => new Array(lado).fill("0"));
  for (const [, x, y, ancho] of modulos.matchAll(/M(\d+)[ ,](\d+) ?h(\d+)v1H\d+z/g)) {
    for (let k = 0; k < Number(ancho); k++) celdas[Number(y)][Number(x) + k] = "1";
  }
  return celdas.map((f) => f.join(""));
}

/** nivel de corrección que quedó, leído de los bits de formato (fila 8, columnas 0 y 1) */
export const nivelDe = (filas) => ({ 11: "L", 10: "M", "01": "Q", "00": "H" })[filas[8].slice(0, 2)];

export function archivoDe(texto) {
  const filas = matrizDe(texto);
  const version = (filas.length - 17) / 4;
  return `// GENERADO por web/scripts/pitch-qr.mjs: no se edita a mano. \`node scripts/pitch-qr.mjs\` lo regenera.
/** lo que codifica el QR del cierre */
export const URL_QR = ${JSON.stringify(texto)};
/** QR versión ${version} (${filas.length}×${filas.length} módulos), corrección de errores ${nivelDe(filas)}; "1" = módulo encendido */
export const MATRIZ_QR = [
${filas.map((f) => `  "${f}",`).join("\n")}
] as const;
`;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const destino = new URL("../src/components/pitch/escenas/cierre/qr-matriz.ts", import.meta.url);
  writeFileSync(destino, archivoDe(URL_QR));
  const filas = matrizDe(URL_QR);
  console.log(`qr-matriz.ts listo: ${URL_QR} · versión ${(filas.length - 17) / 4} · nivel ${nivelDe(filas)} · ${filas.length}×${filas.length}`);
}
