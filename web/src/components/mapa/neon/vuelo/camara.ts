import { MUESTRA_CONTORNO, centroSeguro, type Area } from "../../camara";
import { clamp01, type V3 } from "../../escena";
import { cima, descenso, muestra, progreso, suave, VUELO, type Momento, type Vuelo } from "./partitura";

import { SEDES_VUELO } from "./sedes-vuelo";

export const mezclar = (a: number, b: number, u: number) => a + (b - a) * u;
const vector = (a: V3, b: V3, u: number): V3 => ({
  x: mezclar(a.x, b.x, u),
  y: mezclar(a.y, b.y, u),
  z: mezclar(a.z, b.z, u),
});
export type Toma = { foco: V3; distancia: number; inclinacion: number };
export const fundir = (a: Toma, b: Toma, u: number): Toma => ({
  foco: vector(a.foco, b.foco, u),
  distancia: a.distancia * (b.distancia / a.distancia) ** u,
  inclinacion: mezclar(a.inclinacion, b.inclinacion, u),
});

// Una lente proyecta el terreno CSS y el canvas de volúmenes con la misma matriz.
// La división por profundidad hace que las fachadas cercanas pasen más rápido que el fondo.
export function lente(area: Area, giro: number, toma: Toma) {
  const centro = centroSeguro(area),
    f = area.h * VUELO.camara.focal,
    rad = Math.PI / 180;
  const cs = Math.cos(giro * rad),
    sn = Math.sin(giro * rad),
    cv = Math.cos(toma.inclinacion * rad),
    sv = Math.sin(toma.inclinacion * rad);
  const { foco, distancia } = toma;
  const profundidad = (x: number, y: number, z: number) =>
    distancia - sv * (sn * (x - foco.x) + cs * (y - foco.y)) - cv * (z - foco.z);
  function p(x: number, y: number, z: number) {
    const dx = x - foco.x,
      dy = y - foco.y,
      dz = z - foco.z,
      d = profundidad(x, y, z);
    const escala = f / Math.max(3, d);
    return {
      x: centro.x + escala * (cs * dx - sn * dy),
      y: centro.y + escala * (cv * (sn * dx + cs * dy) - sv * dz),
      d,
      escala,
    };
  }
  /**
   * Lo mismo que `p`, sin crear un objeto: escribe x, y, d y escala en `out[i]`…`out[i + 3]`. La ciudad en
   * 2D proyecta miles de puntos por cuadro; las cuentas son las mismas, así que el resultado es idéntico.
   */
  function en(out: Float64Array, i: number, x: number, y: number, z: number) {
    const dx = x - foco.x,
      dy = y - foco.y,
      dz = z - foco.z,
      d = distancia - sv * (sn * dx + cs * dy) - cv * dz;
    const escala = f / Math.max(3, d);
    out[i] = centro.x + escala * (cs * dx - sn * dy);
    out[i + 1] = centro.y + escala * (cv * (sn * dx + cs * dy) - sv * dz);
    out[i + 2] = d;
    out[i + 3] = escala;
  }
  // Matriz homogénea restringida al plano z=0. x/w e y/w coinciden con p().
  const wx = -sv * sn,
    wy = -sv * cs,
    w0 = profundidad(0, 0, 0);
  const x0 = -f * (cs * foco.x - sn * foco.y),
    y0 = f * (-cv * (sn * foco.x + cs * foco.y) + sv * foco.z);
  const matriz = [
    f * cs + centro.x * wx,
    f * cv * sn + centro.y * wx,
    0,
    wx,
    -f * sn + centro.x * wy,
    f * cv * cs + centro.y * wy,
    0,
    wy,
    0,
    0,
    1,
    0,
    x0 + centro.x * w0,
    y0 + centro.y * w0,
    0,
    w0,
  ].map((n) => n / distancia);
  // De coordenadas del mundo a clip space; ambas capas comparten la división por d.
  const wz = -cv;
  const columnas = [
    [f * cs, f * cv * sn, wx], [-f * sn, f * cv * cs, wy], [0, -f * sv, wz], [x0, y0, w0],
  ];
  const clip = new Float32Array(columnas.flatMap(([x, y, w], i) => [
    2 * (x + centro.x * w) / area.w - w, w - 2 * (y + centro.y * w) / area.h,
    w * 1.0004 - (i === 3 ? 6.0012 : 0), w,
  ]));
  return { p, en, matriz, clip, giro };
}
export type Lente = ReturnType<typeof lente>;

/** Plano general: el estado completo, cenital, ajustado al contorno real dentro de la zona segura. */
export function tomaGeneral(area: Area): Toma {
  const general: Toma = { foco: { x: 500, y: 540, z: 0 }, distancia: 1700, inclinacion: 0 };
  // Ajuste sobre el contorno real con perspectiva, también para ventanas verticales.
  const s = area.seguro,
    c = centroSeguro(area);
  let lo = 650,
    hi = 12000;
  for (let i = 0; i < 16; i++) {
    general.distancia = (lo + hi) / 2;
    const l = lente(area, 0, general);
    const cabe = MUESTRA_CONTORNO.every((q) => {
      const b = l.p(q.x, q.y, 0);
      return Math.abs(b.x - c.x) < (s.x1 - s.x0) * 0.455 && Math.abs(b.y - c.y) < (s.y1 - s.y0) * 0.425;
    });
    if (cabe) hi = general.distancia;
    else lo = general.distancia;
  }
  general.distancia = hi * 1.07;
  return general;
}

export function prepararCamara(area: Area) {
  const general = tomaGeneral(area);
  const s = area.seguro;
  const cerca = (area.h * VUELO.camara.focal) / Math.min(area.w / 176, (s.y1 - s.y0) / 131, 7.2);
  const tomaSede = (q: V3): Toma => ({
    foco: { ...q, z: q.z * 0.49 }, distancia: cerca, inclinacion: VUELO.camara.inclinacion,
  });
  const inicial = tomaSede(cima("sejuve"));
  return (t: number, reducido: boolean, m: Momento) => {
    if (reducido) return lente(area, 0, { ...general, inclinacion: 16 });
    const v = m.actual;
    const pausa = VUELO.reaccion + VUELO.enlace;
    let salida: Vuelo = v, edadSalida = m.edad;
    if (m.edad >= v.duracion) {
      salida = m.siguiente;
      edadSalida -= v.duracion + pausa;
    }
    // La cámara prepara el hombro del siguiente vuelo durante la estabilización.
    // La misma curva atraviesa su salida, aunque el pulso todavía esté en el pin.
    const encuadrar = (toma: Toma, giro: number) => {
      const anticipo = suave((edadSalida + pausa) / (pausa + 0.12)) * (1 - suave((edadSalida - 0.12) / 0.42));
      const a = salida.muestras[0], b = salida.muestras[salida.muestras.length - 1];
      const largo = Math.hypot(b.x - a.x, b.y - a.y);
      toma.foco.x += anticipo * 2.4 * (b.x - a.x) / largo;
      toma.foco.y += anticipo * 2.4 * (b.y - a.y) / largo;
      return lente(area, giro + anticipo * Math.sign(b.x - a.x) * 2.1, toma);
    };
    if (t < VUELO.emision) {
      const u = descenso(t);
      return encuadrar(fundir(general, inicial, u), SEDES_VUELO.sejuve.rumbo * u);
    }
    const u = progreso(v, m.edad);
    const a = v.muestras[0], b = v.muestras[v.muestras.length - 1];
    const cabeza = muestra(v, u);
    const largo = Math.hypot(b.x - a.x, b.y - a.y);
    const dx = (b.x - a.x) / largo, dy = (b.y - a.y) / largo;
    const hombro = Math.sin(Math.PI * u);
    const toma = tomaSede(cabeza);
    // Un travelling al costado de la curva deja ver el pulso y la ciudad delante de él.
    const cfg = VUELO.camara;
    toma.foco.x += hombro * (cfg.anticipacion * dx - cfg.lateral * dy);
    toma.foco.y += hombro * (cfg.anticipacion * dy + cfg.lateral * dx);
    const base = mezclar(a.z, b.z, u);
    toma.foco.z = base * 0.49 + (cabeza.z - base) * 0.68;
    toma.distancia *= 1 + cfg.apertura * hombro;
    toma.inclinacion -= 8 * hombro;
    const giro = mezclar(SEDES_VUELO[v.desde].rumbo, SEDES_VUELO[v.hasta].rumbo, suave(u));
    return encuadrar(toma, giro);
  };
}
