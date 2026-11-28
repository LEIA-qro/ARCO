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
  alturasAcceso, arcosAcceso, faseAcceso, lucesAcceso, prepararCamaraAcceso, PULSO, pulsosAcceso, relieveAcceso, type Tono,
} from "./guion-acceso";
import { esProtagonista } from "./guion-neon";
import { VUELO } from "./partitura";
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
    pintar(t: number) {
      if (!area) return faseAcceso(t);
      const p = camara(t);
      const espesor = relieveAcceso(t);
      const alturas = alturasAcceso(t);
      capas.suelo.style.transform = "matrix3d(" + p.matriz.join(",") + ")";
      lateral.setTransform(dpr, 0, 0, dpr, 0, 0);
      pintarCanto(lateral, p, espesor, area.w, area.h);
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, area.w, area.h);
      const luces = lucesAcceso(t);
      const estados = luces.map((l) => ({ color: l.color, fuerza: l.fuerza, signo: "" as const }));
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
          color: luz.color, fuerza: luz.fuerza, signo: "", id, pin, techo,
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
