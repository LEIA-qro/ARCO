import { describe, expect, it } from "vitest";
import { CICLO, cima, crearRecorrido, elevacion, iluminacion, muestra, progreso, VUELO } from "./partitura";
import { readFileSync } from "node:fs";
import { ids, SEDES_VUELO } from "./sedes-vuelo";
import { prepararCamara } from "./camara";
import { MUESTRA_CONTORNO } from "../../camara";
const instante = crearRecorrido(2026);

function leerVuelta(reloj: ReturnType<typeof crearRecorrido>, n: number) {
  const inicio = VUELO.emision + n * CICLO;
  const vuelos = [];
  let t = inicio;
  while (t < inicio + CICLO - 1e-6) {
    const v = reloj(t + 1e-6).actual;
    vuelos.push(v);
    t += v.duracion + VUELO.reaccion + VUELO.enlace;
  }
  return vuelos;
}
const vuelos = leerVuelta(instante, 0);

describe("Neon Arc Flight", () => {
  it("une cada curva a ambos pines con muestras crecientes y vuelo sobre el plano", () => {
    for (const v of vuelos) {
      const a = cima(v.desde),
        b = cima(v.hasta);
      expect(v.muestras[0]).toEqual({ x: a.x, y: a.y, z: a.z });
      expect(v.muestras.at(-1)!.x).toBeCloseTo(b.x);
      expect(v.muestras.at(-1)!.y).toBeCloseTo(b.y);
      expect(v.muestras.at(-1)!.z).toBeCloseTo(b.z);
      expect(v.muestras[VUELO.muestras / 2].z).toBeGreaterThan(Math.max(a.z, b.z));
      const dist = v.muestras
        .slice(1)
        .map((p, i) => Math.hypot(p.x - v.muestras[i].x, p.y - v.muestras[i].y, p.z - v.muestras[i].z));
      expect(Math.max(...dist) / Math.min(...dist)).toBeLessThan(1.02);
    }
  });
  it("cambia el itinerario y evita regresar enseguida incluso al enlazar vueltas", () => {
    const itinerarios = new Set<string>();
    const comienzos = new Set<string>();
    for (let semilla = 0; semilla < 16; semilla++) {
      const reloj = crearRecorrido(semilla);
      let penultima = "", ultima = "sejuve";
      for (let n = 0; n < 8; n++) {
        const vuelta = leerVuelta(reloj, n);
        expect(new Set(vuelta.map((v) => v.hasta))).toEqual(new Set(ids));
        expect(new Set(vuelta.map((v) => v.desde + "/" + v.hasta)).size).toBe(vuelta.length);
        itinerarios.add(vuelta.map((v) => v.hasta).join("/"));
        if (n === 0) comienzos.add(vuelta[0].hasta);
        for (const v of vuelta) {
          expect(v.desde).toBe(ultima);
          expect(v.hasta).not.toBe(ultima);
          expect(v.hasta).not.toBe(penultima);
          penultima = ultima;
          ultima = v.hasta;
        }
      }
    }
    expect(itinerarios.size).toBeGreaterThan(6);
    expect(comienzos.size).toBe(3);
  });
  it("resuelve los viajes por tiempo al adelantar o retroceder la vista", () => {
    const reloj = crearRecorrido(42);
    for (const t of [0, 4.2, 86400, 17, CICLO * 50 + 2, 0, 2 * CICLO]) {
      expect(reloj(t)).toEqual(crearRecorrido(42)(t));
    }
  });
  it("solo anuncia decisiones y respuestas asociadas a una consulta de la simulación", () => {
    const pendientes = new Set<string>();
    for (let vuelta = 0; vuelta < 12; vuelta++) {
      for (const v of leerVuelta(instante, vuelta)) {
        if (v.desde === "sejuve") {
          expect(v.signo).toBe(v.hasta === "finanzas" ? "bloqueo" : "firma");
          if (v.signo === "firma") pendientes.add(v.hasta);
        } else {
          const responde = v.hasta === "sejuve" && pendientes.delete(v.desde);
          expect(v.firma).toBe(responde);
          expect(v.signo).toBe(responde ? "firma" : "");
        }
      }
    }
  });
  it("conserva el color propio de cada sede en su pin y durante su activación", () => {
    const catalogo = JSON.parse(readFileSync("src/components/mapa/dependencias.json", "utf8")) as { id: string }[];
    expect(ids.map((id) => id.replace("_", "-")).sort()).toEqual(catalogo.map((s) => s.id).sort());
    expect(new Set(ids.map((id) => SEDES_VUELO[id].color)).size).toBe(ids.length);
    for (const id of ids) for (const v of vuelos) {
      for (const u of [0, 0.79, 1.01]) {
        const t = VUELO.emision + v.inicio + v.duracion * u;
        expect(iluminacion(id, instante(t), t).color).toBe(SEDES_VUELO[id].color);
      }
    }
  });
  it("superpone el descenso y la elevación sin reiniciarlos al cerrar el recorrido", () => {
    expect(elevacion(VUELO.general, 0)).toBe(0);
    expect(elevacion(VUELO.general + 0.8, 6)).toBeGreaterThan(0);
    expect(elevacion(VUELO.general + VUELO.acercamiento, 6)).toBe(1);
    const area = { w: 960, h: 900, seguro: { x0: 38, x1: 922, y0: 151, y1: 823 } };
    const camara = prepararCamara(area);
    const planoGeneral = camara(0, false, instante(0));
    for (const q of MUESTRA_CONTORNO) {
      const b = planoGeneral.p(q.x, q.y, 0);
      expect(b.x).toBeGreaterThan(area.seguro.x0);
      expect(b.x).toBeLessThan(area.seguro.x1);
      expect(b.y).toBeGreaterThan(area.seguro.y0);
      expect(b.y).toBeLessThan(area.seguro.y1);
    }
    const q = cima("sejuve");
    const ver = (t: number) => camara(t, false, instante(t)).p(q.x, q.y, q.z);
    expect(ver(VUELO.emision).escala / ver(0).escala).toBeGreaterThan(4);
    const final = VUELO.emision + CICLO;
    expect(ver(final).x).toBeCloseTo(ver(final - 0.0001).x, 2);
    expect(ver(final).y).toBeCloseTo(ver(final - 0.0001).y, 2);
  });

  it("mantiene el receptor oscuro hasta la aproximación y comunica la decisión solo al llegar", () => {
    for (const v of vuelos) {
      const inicio = VUELO.emision + v.inicio;
      const estado = (u: number) => {
        const t = inicio + v.duracion * u;
        return iluminacion(v.hasta, instante(t), t);
      };
      expect(estado(0.60).fuerza).toBe(0);
      expect(estado(0.79).fuerza).toBeGreaterThan(0);
      expect(estado(0.91).fuerza).toBeGreaterThan(estado(0.79).fuerza);
      expect(estado(0.999).signo).toBe("");
      expect(estado(1.001).signo).toBe(v.signo);
    }
    expect(iluminacion("cea", instante(2.6), 2.6).fuerza).toBe(0);
    expect(iluminacion("sejuve", instante(1.5), 1.5).fuerza).toBe(0);
    expect(iluminacion("sejuve", instante(2.68), 2.68).fuerza).toBeGreaterThan(0.95);
  });

  it.each([400, 960])("sigue la energía dentro del encuadre de %i px hasta cada destino", (w) => {
    const area = { w, h: 800, seguro: { x0: 30, x1: w - 30, y0: 140, y1: 735 } };
    const camara = prepararCamara(area);
    for (const v of vuelos) {
      for (let i = 0; i <= VUELO.muestras; i++) {
        const t = VUELO.emision + v.inicio + v.duracion * i / VUELO.muestras;
        const q = muestra(v, progreso(v, t - VUELO.emision - v.inicio));
        const b = camara(t, false, instante(t)).p(q.x, q.y, q.z);
        expect(b.x).toBeGreaterThan(area.seguro.x0);
        expect(b.x).toBeLessThan(area.seguro.x1);
        expect(b.y).toBeGreaterThan(area.seguro.y0);
        expect(b.y).toBeLessThan(area.seguro.y1);
      }
    }
  });
});
