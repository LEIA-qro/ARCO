/**
 * Rótulos de las dependencias al estilo del mapa anterior (pintor.ts + etiquetas.tsx + rotulos.ts), sobre
 * la maqueta neon. PRUEBA para comparar: es el estilo por omisión y `?rotulos=neon` vuelve al de la maqueta.
 *
 * Lo que se copia tal cual del mapa anterior:
 * - Sigla en Poppins SemiBold, mayúsculas, interletra 0.01em, SIN placa ni línea guía: solo un halo de 6 px
 *   del color del fondo (`--muted` oscuro) pintado bajo el texto.
 * - Tamaño por ancho del mapa: fs = redondeo(entre 17 y 26, ancho / 50). Quien pregunta (SEJUVE) va a
 *   fs × 1.1; los custodios de la demo, a fs; las demás, a máx(14, fs × 0.72) y en gris.
 * - Posición: al lado de la cabeza del pin, centrada en vertical con ella (o arriba / abajo), probando los
 *   lados preferidos de cada sede, luego diagonales, luego más lejos (`colocar` de rotulos.ts). Si no cabe
 *   sin encimarse, no se dibuja.
 * - Sin línea de estado: el mapa no escribe "firmado", "rechazó" ni nada parecido; el resultado se lee por
 *   el color y la marca del pin (escena.ts). La única segunda línea es la del nombre largo de la Secretaría
 *   de Finanzas ("SECRETARÍA DE" / "FINANZAS"), en la misma letra, tamaño y color que la primera.
 */
import type { Area } from "../../camara";
import { cajaDe, colocar, type Caja, type Colocado, type Rotulo } from "../../rotulos";
import { SEDES, type Lado } from "../../sedes";
import type { Marca } from "./escena";
import { escribir, fondoRotulo } from "./halo";
import { SEDES_VUELO, type SedeVuelo } from "./sedes-vuelo";

/**
 * ÚNICO lugar del texto de los rótulos legacy, en renglones. Lo que no está aquí usa el `rotulo` de
 * sedes-vuelo.ts (ya son siglas) en un renglón. La Secretaría de Finanzas se nombra completa, como en el
 * resto de la web, partida en dos renglones para que no choque ni se salga con el tamaño de protagonista.
 */
const SIGLAS: Partial<Record<SedeVuelo, readonly string[]>> = {
  finanzas: ["SECRETARÍA DE", "FINANZAS"],
  "sti-gobierno-digital": ["STI"],
};
export const renglonesLegacy = (id: SedeVuelo): readonly string[] => SIGLAS[id] ?? [SEDES_VUELO[id].rotulo];
/** el nombre en una línea (pruebas, accesibilidad) */
export const siglaLegacy = (id: SedeVuelo): string => renglonesLegacy(id).join(" ");

type Papel = "consulta" | "custodio" | "presencia";
/** los papeles del mapa anterior: SEJUVE pregunta, tres custodios, el resto solo está */
const PAPEL: Partial<Record<SedeVuelo, Papel>> = { sejuve: "consulta", registro_civil: "custodio", cea: "custodio", finanzas: "custodio" };
const papelDe = (id: SedeVuelo): Papel => PAPEL[id] ?? "presencia";

/** colores del tema oscuro del mapa anterior (la maqueta neon siempre es oscura) */
const TINTA = { fuerte: "#F3F4F5", presencia: "#AAB3BE", halo: "#17181A" } as const;
/** ancho del contorno original (solo con `?halo=trazo`) */
const HALO_LEGACY = 6;
const INTERLETRA = 0.01;

const LADOS_DEFECTO: readonly Lado[] = ["der", "arriba", "abajo", "izq"];
const ladosDe = (id: SedeVuelo): readonly Lado[] => SEDES.find((s) => s.id === id)?.lados ?? LADOS_DEFECTO;

/** tamaño base del rótulo según el ancho del mapa (la regla del mapa anterior) */
export const cuerpoLegacy = (ancho: number) => Math.round(Math.max(17, Math.min(26, ancho / 50)));

let estilo: "legacy" | "neon" | null = null;
/** `?rotulos=neon` muestra los rótulos de la maqueta; sin parámetro, los del mapa anterior */
export function rotulosLegacy(): boolean {
  if (typeof location === "undefined") return true;
  estilo ??= new URLSearchParams(location.search).get("rotulos") === "neon" ? "neon" : "legacy";
  return estilo === "legacy";
}

export interface PinRotulado {
  marca: Marca;
  /** radio del pin ya dibujado, px */
  radio: number;
}

interface Memoria {
  /** lado que ganó en el cuadro anterior: se prueba primero para que el rótulo no salte de lado */
  lado: Map<SedeVuelo, Lado>;
}
const memorias = new WeakMap<CanvasRenderingContext2D, Memoria>();

function ladoDe(c: Colocado, r: Rotulo): Lado | null {
  if (c.anchor === "middle") return c.y < r.ancla.y ? "arriba" : "abajo";
  // de lado y sin desplazamiento vertical; las diagonales no se recuerdan
  if (Math.abs(c.y - (r.ancla.y + r.f * 0.36)) > 0.5) return null;
  return c.anchor === "start" ? "der" : "izq";
}

/**
 * Pinta los rótulos de los pines ya dibujados (en orden de prioridad) y devuelve las cajas que ocupan.
 * `arcos`: puntos en pantalla de las curvas visibles; el rótulo las evita si hay otro lugar.
 */
export function rotularLegacy(c: CanvasRenderingContext2D, pines: PinRotulado[], area: Area, font: string, arcos: readonly { x: number; y: number }[] = []): Caja[] {
  let memoria = memorias.get(c);
  if (!memoria) memorias.set(c, (memoria = { lado: new Map() }));
  const fs = cuerpoLegacy(area.w);
  const fpresencia = Math.max(14, Math.round(fs * 0.72));
  const y0 = area.seguro.y0;
  const local = (q: { x: number; y: number }) => ({ x: q.x, y: q.y - y0 });
  c.save();
  c.textBaseline = "alphabetic";

  const fuente = (f: number) => {
    c.font = "600 " + f + "px " + font;
    c.letterSpacing = (f * INTERLETRA).toFixed(2) + "px";
  };
  const rotulos: Rotulo[] = [];
  const cabezas: Caja[] = [];
  for (const { marca: n, radio } of pines) {
    const papel = papelDe(n.id);
    const f = papel === "presencia" ? fpresencia : papel === "consulta" ? Math.round(fs * 1.1) : fs;
    const [texto, segundo] = renglonesLegacy(n.id);
    fuente(f);
    // `colocar` estima el ancho con caracteres × cuerpo × em: se le da el em medido para que la caja sea exacta
    const em = c.measureText(texto).width / (texto.length * f);
    // el segundo renglón del nombre (solo la Secretaría de Finanzas) va en el hueco `sub` de `colocar`
    const sub: Rotulo["sub"] = segundo ? { texto: segundo, f, em: c.measureText(segundo).width / (segundo.length * f) } : undefined;
    const previo = memoria.lado.get(n.id);
    const lados = ladosDe(n.id);
    rotulos.push({
      id: n.id, texto, f, em, sub,
      ancla: local(n.pin),
      r: radio + (n.fuerza > 0.5 ? 4 : 2),
      lados: previo ? [previo, ...lados.filter((l) => l !== previo)] : lados,
    });
    cabezas.push(cajaDe(local(n.pin), radio + 3));
  }
  const curvas = arcos.map((q) => cajaDe(local(q), 3));
  const ancho = (r: Rotulo) => Math.max(r.texto.length * r.f * r.em, r.sub ? r.sub.texto.length * r.sub.f * r.sub.em : 0);
  const cajaDe2 = (r: Rotulo, p: Colocado): Caja => {
    const w = ancho(r), x0 = p.anchor === "end" ? p.x - w : p.anchor === "middle" ? p.x - w / 2 : p.x;
    return { x0: x0 - 6, x1: x0 + w + 6, y0: p.y - r.f - 4, y1: p.y + (r.sub ? r.sub.f * 1.4 : 0) + 6 };
  };
  // como en el mapa anterior, las protagonistas se colocan primero y solo ceden ante las cabezas de las
  // otras protagonistas (las de presencia y las curvas se evitan si hay otro lugar). Las de presencia van
  // después y no pisan ninguna cabeza ni rótulo ya puesto: si no caben, no se dibujan.
  const esFuerte = (r: Rotulo) => papelDe(r.id as SedeVuelo) !== "presencia";
  const alto = area.seguro.y1 - y0;
  const colocados = colocar(
    rotulos.filter(esFuerte),
    cabezas.filter((_, i) => esFuerte(rotulos[i])),
    [...cabezas.filter((_, i) => !esFuerte(rotulos[i])), ...curvas],
    area.w, alto,
  );
  const puestos = rotulos.flatMap((r) => { const p = colocados.get(r.id); return p ? [cajaDe2(r, p)] : []; });
  for (const [id, p] of colocar(rotulos.filter((r) => !esFuerte(r)), [...cabezas, ...puestos], curvas, area.w, alto)) colocados.set(id, p);

  const cajas: Caja[] = [];
  memoria.lado.clear();
  const trazo = { ancho: HALO_LEGACY, color: TINTA.halo };
  // primero todos los fondos (placa o velo) y después todos los textos: ningún fondo tapa una sigla vecina
  for (const texto of [false, true]) {
    rotulos.forEach((r, i) => {
      const p = colocados.get(r.id);
      if (!p) return;
      const { marca: n } = pines[i];
      const x = p.x, y = p.y + y0;
      c.globalAlpha = n.tenue ?? 1;
      if (!texto) {
        const w = ancho(r), x0 = p.anchor === "end" ? x - w : p.anchor === "middle" ? x - w / 2 : x;
        fondoRotulo(c, { x0, x1: x0 + w, y0: y - r.f * 0.78, y1: y + (r.sub ? r.sub.f * 1.1 : 0) + r.f * 0.12 });
        return;
      }
      const lado = ladoDe(p, r);
      if (lado) memoria.lado.set(n.id, lado);
      c.textAlign = p.anchor === "start" ? "left" : p.anchor === "end" ? "right" : "center";
      fuente(r.f);
      const tinta = papelDe(n.id) === "presencia" ? TINTA.presencia : TINTA.fuerte;
      escribir(c, r.texto, x, y, r.f, tinta, trazo);
      if (r.sub) escribir(c, r.sub.texto, x, y + r.sub.f * 1.1, r.sub.f, tinta, trazo);
      const caja = cajaDe2(r, p);
      cajas.push({ ...caja, y0: caja.y0 + y0, y1: caja.y1 + y0 });
    });
  }
  c.restore();
  return cajas;
}
