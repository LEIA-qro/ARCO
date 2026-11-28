// Genera los logos del stack de la ficha técnica del pitch (web/src/components/pitch/escenas/ficha/logos.ts).
// Uso (desde web/): node scripts/pitch-logos.mjs
// Fuente: el paquete npm `simple-icons` (CC0; las marcas son de sus dueños y aquí solo nombran el stack).
// Es dependencia de desarrollo: solo la lee este script. El archivo generado son los `path` (viewBox 0 0 24 24)
// y el título de cada icono; la escena los pinta monocromos con el color del texto. Nada se carga de la red.
// AWS no está en simple-icons: la ficha lo pone como palabra, no como logo.
import { readFileSync, writeFileSync } from "node:fs";
import * as si from "simple-icons";

/** clave en la ficha → export de simple-icons */
const ICONOS = {
  rust: "siRust",
  python: "siPython",
  fastapi: "siFastapi",
  nextjs: "siNextdotjs",
  react: "siReact",
  docker: "siDocker",
  caddy: "siCaddy",
};

const { version } = JSON.parse(readFileSync(new URL("../node_modules/simple-icons/package.json", import.meta.url), "utf8"));
const filas = Object.entries(ICONOS).map(([clave, nombre]) => {
  const icono = si[nombre];
  if (!icono) throw new Error(`pitch-logos: simple-icons no trae ${nombre}`);
  return `  ${clave}: { titulo: ${JSON.stringify(icono.title)}, d: ${JSON.stringify(icono.path)} },`;
});

const salida = `// Generado por web/scripts/pitch-logos.mjs desde simple-icons ${version} (CC0). No se edita a mano.
// Marcas de terceros, solo para nombrar el stack. viewBox 0 0 24 24; se pintan con currentColor.
export const LOGOS = {
${filas.join("\n")}
} as const;

export type ClaveLogo = keyof typeof LOGOS;
`;
writeFileSync(new URL("../src/components/pitch/escenas/ficha/logos.ts", import.meta.url), salida);
console.log(`logos.ts listo (simple-icons ${version}: ${Object.keys(ICONOS).join(", ")})`);
