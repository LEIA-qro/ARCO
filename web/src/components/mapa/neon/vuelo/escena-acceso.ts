/**
 * Pintor del mapa de Acceso con el flujo real de ARCO (guion-acceso.ts): la misma maqueta, arcos, pines y
 * rótulos que el recorrido de Alondra (escena.ts), gobernados por el reloj del guion en bucle.
 *
 * Los colores de estado salen de los tokens del tema oscuro (`--ok`, `--blocked`; el "no" firmado usa el
 * neutro `--muted-foreground`, nunca rojo). Si un token no se puede leer, se usan los del motor neon.
 * Sin React y sin estado por cuadro: `pintar(t)` dibuja ese instante y devuelve su fase.
 */
import { type Area } from "../../camara";
import { pintarCanto, pintarCiudad2D } from "./maqueta";
import { ajustarCapas, arco, prepararMaqueta, rotular, type Capas, type Marca } from "./escena";
import {
  alturasAcceso, arcosAcceso, faseAcceso, lucesAcceso, prepararCamaraAcceso, PULSO, pulsosAcceso, relieveAcceso, retrocesoAcceso,
  type Tono,
} from "./guion-acceso";
import type { Lente } from "./camara";
import { esProtagonista } from "./guion-neon";
import { suave, VUELO, type Vuelo } from "./partitura";
import { ids } from "./sedes-vuelo";

export interface Tintas {
  ok: string;
  no: string;
  blocked: string;
}
/** respaldo si no hay tokens legibles (pruebas, SSR) */
export const TINTAS_NEON: Tintas = { ok: VUELO.color.firma, no: "#aab3be", blocked: VUELO.color.bloqueo };
/** trazo punteado del "no" firmado */
export const GUIONES_NO = [5, 5] as const;

const hex = /^#[0-9a-f]{6}$/i;
/** lee los tokens de color de un elemento (el escenario lleva la clase `dark`: el mapa siempre es oscuro) */
export function leerTintas(el: Element): Tintas {
  const css = getComputedStyle(el);
  const token = (nombre: string, respaldo: string) => {
    const v = css.getPropertyValue(nombre).trim();
    return hex.test(v) ? v.toLowerCase() : respaldo;
  };
  return { ok: token("--ok", TINTAS_NEON.ok), no: token("--muted-foreground", TINTAS_NEON.no), blocked: token("--blocked", TINTAS_NEON.blocked) };
}

export function colorDe(tono: Tono, tintas: Tintas): string {
  return tono === "pulso" ? VUELO.color.pulso : tintas[tono];
}

/** mezcla dos colores #rrggbb (u = 0 → a, 1 → b) */
export function mezclarHex(a: string, b: string, u: number): string {
  if (u <= 0) return a;
  if (u >= 1) return b;
  const ca = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const cb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return "#" + ca.map((v, i) => Math.round(v + (cb[i] - v) * u).toString(16).padStart(2, "0")).join("");
}

/**
 * La cola rechazada: la misma curva de la pregunta, sin respuesta. Al impacto su cola se tiñe de rojo y
 * tiembla; luego un frente rojo corre de regreso por la curva hasta SEJUVE (acelerando) y detrás de él la
 * curva queda quebrada en brasas que se apagan. Al llegar a SEJUVE todo se apaga.
 */
function retroceso(c: CanvasRenderingContext2D, p: Lente, v: Vuelo, r: NonNullable<ReturnType<typeof retrocesoAcceso>>, tintas: Tintas) {
  const n = v.muestras.length - 1;
  const rojo = tintas.blocked, cian = VUELO.color.pulso;
  // temblor perpendicular a la curva en pantalla, amortiguado y determinista
  const temblor = (u: number) => 2.4 * (1 - suave(r.x / 0.9)) * Math.sin(u * 46 - r.x * 34);
  const proyectar = (u: number) => {
    const f = Math.max(0, Math.min(1, u)) * n, k = Math.min(n - 1, Math.floor(f)), s = f - k;
    const a = v.muestras[k], b = v.muestras[k + 1];
    return p.p(a.x + (b.x - a.x) * s, a.y + (b.y - a.y) * s, a.z + (b.z - a.z) * s);
  };
  const camino = (u0: number, u1: number, tiembla: boolean) => {
    const path = new Path2D();
    if (u1 - u0 < 1e-4) return path;
    const pasos = Math.max(2, Math.ceil((u1 - u0) * n * 1.5));
    let primero = true;
    for (let i = 0; i <= pasos; i++) {
      const u = u0 + ((u1 - u0) * i) / pasos;
      const q = proyectar(u);
      if (q.d <= 12) { primero = true; continue; }
      let x = q.x, y = q.y;
      if (tiembla) {
        const q2 = proyectar(u + 0.01);
        const dx = q2.x - q.x, dy = q2.y - q.y, l = Math.hypot(dx, dy) || 1;
        const d = temblor(u);
        x += (-dy / l) * d;
        y += (dx / l) * d;
      }
      if (primero) path.moveTo(x, y);
      else path.lineTo(x, y);
      primero = false;
    }
    return path;
  };
  const degradado = (u0: number, u1: number, color: string, a0: string, a1: string) => {
    const A = proyectar(u0), B = proyectar(u1);
    const g = c.createLinearGradient(A.x, A.y, B.x, B.y);
    g.addColorStop(0, color + a0);
    g.addColorStop(1, color + a1);
    return g;
  };
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  c.globalAlpha = r.apagado;
  // 1. la curva que todavía no alcanza el rojo: el trazo cian de siempre
  if (r.frente > 0.002) {
    c.strokeStyle = cian + "ab";
    c.lineWidth = 1.3;
    c.stroke(camino(0, r.frente, false));
  }
  // 2. la cola del impacto: cian que se tiñe de rojo y se desvanece mientras el rojo arranca de regreso
  const cola = VUELO.cola;
  const impacto = 1 - suave((r.x - 0.12) / 0.5);
  if (impacto > 0.01) {
    const u0 = 1 - cola, tramo = camino(u0, 1, true);
    for (const [color, peso] of [[cian, 1 - r.tinte], [rojo, r.tinte]] as const) {
      if (peso < 0.01) continue;
      c.globalAlpha = r.apagado * impacto * peso;
      c.lineWidth = VUELO.halo;
      c.strokeStyle = degradado(u0, 1, color, "00", "55");
      c.stroke(tramo);
      c.lineWidth = 3.2;
      c.strokeStyle = degradado(u0, 1, color, "00", "e0");
      c.stroke(tramo);
    }
    c.globalAlpha = r.apagado;
  }
  // 3. brasas: detrás del frente la curva queda quebrada en rojo y se apaga
  const largoFrente = 0.22;
  const finFrente = Math.min(1, r.frente + largoFrente);
  if (finFrente < 1) {
    c.globalAlpha = r.apagado * 0.75 * (1 - suave((r.x - 0.3) / 1.3));
    c.setLineDash([2, 7]);
    c.strokeStyle = rojo;
    c.lineWidth = 1.4;
    c.stroke(camino(finFrente, 1, true));
    c.setLineDash([]);
    c.globalAlpha = r.apagado;
  }
  // 4. el frente rojo que corre de regreso: cabeza brillante hacia SEJUVE, estela hacia Finanzas
  if (r.x > 0.05 && r.frente < 0.999) {
    const tramo = camino(r.frente, finFrente, true);
    c.lineWidth = VUELO.halo * 1.4;
    c.strokeStyle = degradado(r.frente, finFrente, rojo, "40", "00");
    c.stroke(tramo);
    c.lineWidth = 3.2;
    c.strokeStyle = degradado(r.frente, finFrente, rojo, "f0", "00");
    c.stroke(tramo);
    c.lineWidth = VUELO.nucleo;
    c.strokeStyle = degradado(r.frente, finFrente, VUELO.color.luz, "ff", "00");
    c.stroke(tramo);
  }
  // la cabeza: en Finanzas al impacto, luego sobre el frente
  const q = proyectar(r.frente);
  if (q.d > 12) {
    const radio = 15;
    const luz = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, radio);
    luz.addColorStop(0, mezclarHex(cian, rojo, r.tinte));
    luz.addColorStop(0.25, mezclarHex(cian, rojo, r.tinte) + "88");
    luz.addColorStop(1, rojo + "00");
    c.fillStyle = luz;
    c.fillRect(q.x - radio, q.y - radio, radio * 2, radio * 2);
    c.fillStyle = "#fff2f2";
    c.beginPath();
    c.arc(q.x, q.y, 2.3, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

/** opciones de un cuadro: `vibrar` = false en quieto / movimiento reducido */
export interface OpcionesCuadro {
  vibrar?: boolean;
}

export function crearAccesoNeon(capas: Capas, font: string, tintas: Tintas = TINTAS_NEON) {
  const maqueta = prepararMaqueta(capas);
  if (!maqueta) return null;
  const { c, lateral, ciudad, sedes } = maqueta;
  let area: Area | null = null;
  let camara: ReturnType<typeof prepararCamaraAcceso>;
  let dpr = 1;
  return {
    liberar() {
      maqueta.liberar();
    },
    get webgl() {
      return !!maqueta.gpu;
    },
    medir(a: Area) {
      area = a;
      camara = prepararCamaraAcceso(a);
      dpr = ajustarCapas(capas, a);
    },
    pintar(t: number, op: OpcionesCuadro = {}) {
      if (!area) return faseAcceso(t);
      const p = camara(t, op.vibrar ?? true);
      const espesor = relieveAcceso(t);
      const alturas = alturasAcceso(t);
      capas.suelo.style.transform = "matrix3d(" + p.matriz.join(",") + ")";
      lateral.setTransform(dpr, 0, 0, dpr, 0, 0);
      pintarCanto(lateral, p, espesor, area.w, area.h);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, area.w, area.h);
      const luces = lucesAcceso(t);
      // Finanzas se tiñe de rojo (edificio y pin) cuando rechaza: se distingue sin palabras
      const estados = luces.map((l) => ({ color: mezclarHex(l.color, tintas.blocked, l.alerta), fuerza: l.fuerza, signo: "" as const }));
      if (!maqueta.gpu?.pintar(p, alturas, espesor, estados)) {
        pintarCiudad2D(c, p, ciudad, alturas, espesor, new Map(ids.map((id, i) => [id, estados[i]])), area.w, area.h);
      }
      for (const a of arcosAcceso(t)) {
        arco(c, p, a.vuelo, a.edad, false, a.sostener, {
          color: a.tono === "pulso" ? undefined : colorDe(a.tono, tintas),
          bloqueo: tintas.blocked,
          guiones: a.punteado ? GUIONES_NO : undefined,
        });
      }
      const retro = retrocesoAcceso(t);
      if (retro) retroceso(c, p, retro.vuelo, retro, tintas);
      const marcas: Marca[] = [];
      const pines = new Map<string, Marca["pin"]>();
      for (const b of sedes) {
        const id = b.id!;
        const luz = luces[ids.indexOf(id)];
        const z = b.alto * alturas[b.grupo];
        const techo = p.p(b.x, b.y, z), pin = p.p(b.x, b.y, z + 6);
        pines.set(id, pin);
        const conMarca = luz.marca && luz.realce > 0.001;
        marcas.push({
          color: estados[ids.indexOf(id)].color, fuerza: luz.fuerza, signo: "", id, pin, techo,
          tenue: luz.tenue,
          marca: conMarca ? { forma: luz.marca!.forma, color: colorDe(luz.marca!.tono, tintas) } : undefined,
          sub: conMarca && luz.sub ? { texto: luz.sub.texto, color: colorDe(luz.sub.tono, tintas) } : undefined,
          realce: luz.realce,
          prioridad: (esProtagonista(id) ? 10 : 0) + luz.fuerza + (conMarca ? 1 : 0),
        });
      }
      // pulso de bitácora: un anillo rojo que se abre en las dos sedes cuando Finanzas rechaza
      for (const { id, edad } of pulsosAcceso(t)) {
        const q = pines.get(id);
        if (!q || q.d < 14) continue;
        const u = edad / PULSO.dur;
        c.save();
        c.globalAlpha = (1 - u) * (1 - u) * 0.9;
        c.strokeStyle = tintas.blocked;
        c.lineWidth = 1.6;
        c.beginPath();
        c.arc(q.x, q.y, 7 + 22 * Math.sqrt(u), 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
      rotular(c, marcas, area, font);
      return faseAcceso(t);
    },
  };
}
