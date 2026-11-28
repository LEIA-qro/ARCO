/**
 * Pintor del guion de consultas con la maqueta neon (lo usa `Diorama`: inicio y pitch). Misma maqueta,
 * arcos, pines y rótulos que el recorrido de Acceso (escena.ts); cambia quién manda: el instante `tc` del
 * guion viejo (guion-neon.ts, camara-guion.ts) en lugar del recorrido aleatorio.
 *
 * Sin React y sin estado por cuadro: `pintar(tc, rx, ry)` dibuja ese instante y no hace nada si nada
 * cambió desde el último cuadro (el reloj quieto en un ancla no vuelve a pintar).
 */
import { type Area } from "../../camara";
import { choca, type Caja } from "../../rotulos";
import { MUNICIPIOS } from "../../municipios";
import { pintarCanto, pintarCiudad2D } from "./maqueta";
import { ajustarCapas, arco, curvaDe, prepararMaqueta, rotular, type Capas, type Marca } from "./escena";
import { prepararCamaraGuion } from "./camara-guion";
import { alturasGuion, arcosGuion, cercania, esProtagonista, lucesGuion, marcasGuion, relieveGuion } from "./guion-neon";
import { mezclarHex } from "./escena-acceso";
import { VUELO } from "./partitura";
import { ids } from "./sedes-vuelo";

export interface OpcionesGuion {
  /** nombres de los municipios en el plano general (se desvanecen al acercarse) */
  nombres?: boolean;
  /**
   * plano general limpio: en el estado completo solo se ve el mapa, sin pines, rótulos ni nombres de
   * municipio; pines y rótulos aparecen al acercarse la cámara (gana sobre `nombres`)
   */
  planoLimpio?: boolean;
  /** acercamiento del plano general (1 = el de siempre); ver `tomasGuion` */
  acercar?: number;
}

export function crearGuionNeon(capas: Capas, font: string, op: OpcionesGuion = {}) {
  const maqueta = prepararMaqueta(capas);
  if (!maqueta) return null;
  const { c, lateral, ciudad, sedes } = maqueta;
  let area: Area | null = null;
  let camara: ReturnType<typeof prepararCamaraGuion>;
  let dpr = 1;
  let acercado = 1;
  let ultimo = "";
  /** cuántas veces se pintó (diagnóstico de rendimiento: `__arcoRenders` del mapa) */
  let pintados = 0;

  return {
    liberar() {
      maqueta.liberar();
    },
    /** se leen en cada cuadro: cambiarlas no rehace la maqueta (llamar a `medir` para repintar) */
    opciones: op,
    medir(a: Area) {
      const acercar = op.acercar ?? 1;
      const igual = area && area.w === a.w && area.h === a.h && acercar === acercado && (["x0", "y0", "x1", "y1"] as const).every((k) => area!.seguro[k] === a.seguro[k]);
      area = a;
      acercado = acercar;
      if (!igual) camara = prepararCamaraGuion(a, acercar);
      dpr = ajustarCapas(capas, a);
      ultimo = "";
    },
    get pintados() {
      return pintados;
    },
    get webgl() {
      return !!maqueta.gpu;
    },
    pintar(tc: number, rx?: number, ry?: number) {
      if (!area) return;
      const clave = `${tc.toFixed(4)}|${(rx ?? 0).toFixed(3)}|${(ry ?? 0).toFixed(3)}`;
      if (clave === ultimo) return;
      ultimo = clave;
      pintados++;
      const p = camara(tc, rx, ry);
      const espesor = relieveGuion(tc);
      const alturas = alturasGuion(tc);
      capas.suelo.style.transform = "matrix3d(" + p.matriz.join(",") + ")";
      lateral.setTransform(dpr, 0, 0, dpr, 0, 0);
      pintarCanto(lateral, p, espesor, area.w, area.h);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, area.w, area.h);
      // sin subtítulos: Finanzas se tiñe de rojo (edificio y pin) cuando rechaza
      const luces = lucesGuion(tc).map((l, i) => (l.signo === "bloqueo" && ids[i] !== "sejuve" ? { ...l, color: mezclarHex(l.color, VUELO.color.bloqueo, 0.85) } : l));
      if (!maqueta.gpu?.pintar(p, alturas, espesor, luces)) {
        pintarCiudad2D(c, p, ciudad, alturas, espesor, new Map(ids.map((id, i) => [id, luces[i]])), area.w, area.h);
      }
      const arcos = arcosGuion(tc);
      for (const a of arcos) arco(c, p, a.vuelo, a.edad, false, a.sostener);
      const marcas: Marca[] = [];
      const ver = marcasGuion(tc, !!op.planoLimpio);
      for (const b of sedes) {
        const id = b.id!;
        const luz = luces[ids.indexOf(id)];
        const z = b.alto * alturas[b.grupo];
        const techo = p.p(b.x, b.y, z), pin = p.p(b.x, b.y, z + 6);
        const protagonista = esProtagonista(id);
        marcas.push({
          color: luz.color, fuerza: luz.fuerza, signo: luz.signo, id, pin, techo,
          tenue: luz.tenue * ver,
          prioridad: (protagonista ? 10 : 0) + luz.fuerza + (luz.signo ? 1 : 0),
        });
      }
      const cajas = rotular(c, marcas, area, font, arcos.flatMap((a) => curvaDe(p, a.vuelo)));
      // los pines también ocupan lugar (los nombres de municipio no los tapan)
      for (const m of marcas) cajas.push({ x0: m.pin.x - 9, x1: m.pin.x + 9, y0: m.pin.y - 9, y1: m.pin.y + 9 });
      if (op.nombres && !op.planoLimpio) nombrar(c, p, area, cajas, 1 - cercania(tc));
    },
  };
}

/** nombres de municipio en su centroide, discretos, sin pisar rótulos de sedes */
function nombrar(c: CanvasRenderingContext2D, p: ReturnType<ReturnType<typeof prepararCamaraGuion>>, area: Area, cajas: Caja[], lejos: number) {
  if (lejos < 0.05) return;
  c.save();
  c.font = "500 10px system-ui, sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.lineJoin = "round";
  c.lineWidth = 3;
  const ocupadas = [...cajas];
  for (const m of MUNICIPIOS) {
    const q = p.p(m.c.x, m.c.y, 0);
    const texto = m.nombre.toUpperCase();
    const w = c.measureText(texto).width;
    const caja = { x0: q.x - w / 2 - 3, x1: q.x + w / 2 + 3, y0: q.y - 8, y1: q.y + 8 };
    if (caja.x0 < area.seguro.x0 || caja.x1 > area.seguro.x1 || caja.y0 < area.seguro.y0 || caja.y1 > area.seguro.y1) continue;
    if (ocupadas.some((b) => choca(b, caja))) continue;
    ocupadas.push(caja);
    c.globalAlpha = 0.62 * lejos;
    c.strokeStyle = "#0b151dcc";
    c.strokeText(texto, q.x, q.y);
    c.fillStyle = "#93a3ae";
    c.fillText(texto, q.x, q.y);
  }
  c.restore();
}
