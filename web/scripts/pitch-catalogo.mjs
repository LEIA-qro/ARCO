// Regenera web/src/components/pitch/catalogo.json desde doc/design/pitch/ideas/escenas.json.
// Uso (desde web/): node scripts/pitch-catalogo.mjs
// El catálogo es la parte de escenas.json que necesita la galería; catalogo.test.ts falla si se desfasa.
import { readFileSync, writeFileSync } from "node:fs";

const fuente = JSON.parse(readFileSync(new URL("../../doc/design/pitch/ideas/escenas.json", import.meta.url), "utf8"));
export const recortar = (d) => ({
  momentos: d.momentos.map((m) => ({
    id: m.id,
    titulo: m.titulo,
    ventana: m.ventana_guion,
    opciones: m.opciones.map((o) => ({ id: o.id, nombre: o.nombre, tipo: o.tipo, se_ve: o.se_ve, recomendada: Boolean(o.recomendada) })),
  })),
});
writeFileSync(new URL("../src/components/pitch/catalogo.json", import.meta.url), JSON.stringify(recortar(fuente), null, 2) + "\n");
console.log("catalogo.json listo");
