import { puntadasDeEscena, ROTACION } from "@/components/acceso/partitura/simulacion";
import { clamp01, type V3 } from "../../escena";
import { ids, SEDES_VUELO, type SedeVuelo } from "./sedes-vuelo";
import { DEMO } from "../../sedes";

export const VUELO = {
  general: 0.72,
  acercamiento: 2.0,
  transformar: 1.72,
  edificio: 1.35,
  desfaseEdificios: 0.04,
  emision: 3.06,
  reaccion: 0.34,
  enlace: 0.055,
  estela: 0.68,
  apagar: 0.76,
  aproximacion: 0.70,
  duracionMin: 1.28,
  duracionMax: 2.24,
  alturaMin: 35,
  alturaMax: 81,
  factor: 0.115,
  urbanismo: { paso: 12, radioSede: 100, radioMunicipio: 46, altura: 32, espesor: 13 },
  camara: { focal: 1.08, inclinacion: 59, lateral: 18, anticipacion: 24, apertura: 0.73 },
  pin: { normal: 0.52, activo: 1 },
  muestras: 64,
  nucleo: 1.25,
  halo: 9,
  cola: 0.46,
  dpr: 1.65,
  color: { pulso: "#00dbff", luz: "#eaffff", firma: "#43dfab", bloqueo: "#ff5867" },
} as const;

export const suave = (x: number) => {
  const q = clamp01(x);
  return q * q * (3 - 2 * q);
};
export const cima = (id: SedeVuelo): V3 => ({
  x: SEDES_VUELO[id].x,
  y: SEDES_VUELO[id].y,
  z: SEDES_VUELO[id].alto + 6,
});

const consultas = ROTACION.flatMap((_, escena) => puntadasDeEscena(escena));
export function conexion(desde: SedeVuelo, hasta: SedeVuelo) {
  const consulta = desde === "sejuve" ? consultas.find((p) => p.custodio === hasta) : undefined;
  const firma = hasta === "sejuve" && consultas.some((p) => p.custodio === desde && !p.bloqueada);
  const indice = ids.indexOf(hasta);
  const a = cima(desde),
    b = cima(hasta);
  const largo = Math.hypot(b.x - a.x, b.y - a.y);
  const h =
    Math.min(VUELO.alturaMax, Math.max(VUELO.alturaMin, largo * VUELO.factor)) *
    (firma ? 0.72 : 1) *
    (1 + (indice % 3) * 0.035);
  const curva = (u: number): V3 => ({
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
    z: a.z + (b.z - a.z) * u + 4 * h * u * (1 - u),
  });
  const puntos = Array.from({ length: VUELO.muestras + 1 }, (_, i) => curva(i / VUELO.muestras));
  const longitudes = [0];
  for (let i = 1; i < puntos.length; i++) {
    const p = puntos[i],
      q = puntos[i - 1];
    longitudes.push(longitudes[i - 1] + Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z));
  }
  const total = longitudes[longitudes.length - 1];
  // Los vértices equidistantes permiten recortar la estela sin volver a integrar por cuadro.
  let tramo = 1;
  const muestras = puntos.map((_, i) => {
    const d = (i / VUELO.muestras) * total;
    while (tramo < longitudes.length - 1 && longitudes[tramo] < d) tramo++;
    return curva(
      (tramo - 1 + (d - longitudes[tramo - 1]) / (longitudes[tramo] - longitudes[tramo - 1])) / VUELO.muestras,
    );
  });
  const duracion = Math.max(VUELO.duracionMin, Math.min(VUELO.duracionMax, 0.92 + total / 555 - (firma ? 0.1 : 0)));
  return { desde, hasta, muestras, duracion, consulta, firma };
}

const principales = new Set<SedeVuelo>(DEMO);
const otras = ids.filter((id) => !principales.has(id));
const tramos = DEMO.flatMap((desde) => DEMO.filter((hasta) => hasta !== desde).map((hasta) => conexion(desde, hasta)));
export type Tramo = (typeof tramos)[number];
type Signo = "" | "firma" | "bloqueo";
export type Vuelo = Tramo & { inicio: number; signo: Signo };

const pausa = VUELO.reaccion + VUELO.enlace;
const duracionMedia = (VUELO.duracionMin + VUELO.duracionMax) / 2;
export const CICLO = (tramos.length + otras.length) * (duracionMedia + pausa);

// Cada vuelta usa los doce enlaces dirigidos una sola vez. Excluir el origen
// anterior impide las idas y vueltas. Solo hay doce vueltas válidas con cuatro sedes.
function itinerarios(ruta: Tramo[] = []): Tramo[][] {
  const ultimo = ruta.at(-1);
  const desde = ultimo?.hasta ?? "sejuve";
  if (ruta.length === tramos.length) return desde === "sejuve" ? [ruta] : [];
  return tramos
    .filter((v) => v.desde === desde && v.hasta !== ultimo?.desde && !ruta.includes(v))
    .flatMap((v) => itinerarios([...ruta, v]));
}
const opciones = itinerarios();
const vecinos = DEMO.filter((id) => id !== "sejuve");

export function crearRecorrido(semilla = Math.floor(Math.random() * 0x100000000)) {
  function indiceAleatorio(limite: number, indice: number) {
    let x = (semilla + Math.imul(indice + 1, 0x9e3779b9)) >>> 0;
    x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
    x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
    return ((x ^ (x >>> 15)) >>> 0) % limite;
  }
  const elegir = <T>(lista: T[], indice: number) => lista[indiceAleatorio(lista.length, indice)];
  const vecinoPar = (n: number) => elegir(vecinos, n);
  function orden(n: number) {
    // El primer y último vecino de SEJUVE coinciden en estas vueltas. Elegir un
    // vecino distinto en vueltas contiguas protege también la unión entre ellas.
    const primero = n % 2 === 0 ? vecinoPar(n) : elegir(
      vecinos.filter((id) => id !== vecinoPar(n - 1) && id !== vecinoPar(n + 1)), n,
    );
    return elegir(opciones.filter((v) => v[0].hasta === primero), n + 0x715);
  }
  function conVisitas(n: number) {
    const adicionales = [...otras];
    for (let i = adicionales.length - 1; i > 0; i--) {
      const j = indiceAleatorio(i + 1, (n + 1) * ids.length + i);
      [adicionales[i], adicionales[j]] = [adicionales[j], adicionales[i]];
    }
    const ruta = orden(n);
    // Intercalamos las visitas en los enlaces escénicos entre custodios, conservando
    // las consultas, respuestas y bloqueos del guion de ARCO en sus enlaces reales.
    let libres = ruta.filter((v) => v.desde !== "sejuve" && v.hasta !== "sejuve").length;
    return ruta.flatMap((v) => {
      if (v.desde === "sejuve" || v.hasta === "sejuve") return [v];
      const intermedias = adicionales.splice(0, Math.ceil(adicionales.length / libres--));
      const paradas = [v.desde, ...intermedias, v.hasta];
      return paradas.slice(1).map((hasta, i) => conexion(paradas[i], hasta));
    });
  }
  function vuelta(n: number): Vuelo[] {
    const pendientes = new Set<SedeVuelo>();
    // Cada enlace ocurre una vez por vuelta. La vuelta anterior basta para saber
    // si la última consulta a cada custodio aún espera su respuesta.
    if (n > 0) for (const v of orden(n - 1)) {
      if (v.consulta && !v.consulta.bloqueada) pendientes.add(v.hasta);
      if (v.firma) pendientes.delete(v.desde);
    }

    const ruta = conVisitas(n);
    // Misma duración total para poder saltar en el reloj; cada arco conserva su ritmo según la distancia.
    const media = ruta.reduce((suma, v) => suma + v.duracion, 0) / ruta.length;
    const limite = media < duracionMedia ? VUELO.duracionMax : VUELO.duracionMin;
    const ajuste = (duracionMedia - media) / (limite - media);
    let cursor = 0;
    return ruta.map((v) => {
      const inicio = cursor;
      const duracion = v.duracion + ajuste * (limite - v.duracion);
      cursor += duracion + pausa;
      const firma = v.firma && pendientes.delete(v.desde);
      let signo: Signo = firma ? "firma" : "";
      if (v.consulta) {
        signo = v.consulta.bloqueada ? "bloqueo" : "firma";
        if (!v.consulta.bloqueada) pendientes.add(v.hasta);
      }
      return { ...v, inicio, duracion, firma, signo };
    });
  }

  let indiceVuelta = -1;
  let previa: Vuelo[] = [], actual: Vuelo[] = [], proxima: Vuelo[] = [];
  return (t: number) => {
    const transcurrido = t - VUELO.emision;
    const n = Math.max(0, Math.floor(transcurrido / CICLO));
    if (n !== indiceVuelta) {
      previa = n === indiceVuelta + 1 ? actual : n > 0 ? vuelta(n - 1) : [];
      actual = n === indiceVuelta + 1 && proxima.length ? proxima : vuelta(n);
      proxima = vuelta(n + 1);
      indiceVuelta = n;
    }
    const local = transcurrido - n * CICLO;
    const i = Math.max(0, actual.findLastIndex((v) => v.inicio <= local));
    const vuelo = actual[i];
    const anterior = actual[i - 1] ?? previa.at(-1) ?? null;
    return {
      actual: vuelo, anterior, siguiente: actual[i + 1] ?? proxima[0],
      edad: local - vuelo.inicio,
      edadAnterior: anterior ? local - anterior.inicio + (i === 0 ? CICLO : 0) : Infinity,
    };
  };
}
export type Momento = ReturnType<ReturnType<typeof crearRecorrido>>;

// El mismo parámetro espacial conduce el encuadre, la cabeza de energía y la activación.
export function progreso(v: Vuelo, edad: number) {
  return suave(edad / v.duracion);
}

export const descenso = (t: number) => suave((t - VUELO.general) / VUELO.acercamiento);
export const relieve = (t: number) => suave((t - VUELO.general) / VUELO.transformar);
export const elevacion = (t: number, grupo: number) =>
  suave((t - VUELO.general - grupo * VUELO.desfaseEdificios) / VUELO.edificio);

export function muestra(v: Vuelo, u: number): V3 {
  const k = clamp01(u) * (v.muestras.length - 1);
  const i = Math.min(Math.floor(k), v.muestras.length - 2);
  const a = v.muestras[i], b = v.muestras[i + 1], f = k - i;
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, z: a.z + (b.z - a.z) * f };
}

export interface EstadoLuz {
  color: string;
  fuerza: number;
  signo: "" | "firma" | "bloqueo";
}
export const llegada = (u: number) => suave((u - VUELO.aproximacion) / (1 - VUELO.aproximacion));

export function iluminacion(id: SedeVuelo, m: Momento, t: number): EstadoLuz {
  const v = m.actual;
  const color = SEDES_VUELO[id].color;
  if (m.edad < 0) return { color, fuerza: id === "sejuve" ? llegada(descenso(t)) : 0, signo: "" };
  if (id === v.hasta) {
    return { color, fuerza: llegada(progreso(v, m.edad)), signo: m.edad >= v.duracion ? v.signo : "" };
  }
  if (id === v.desde) {
    return { color, fuerza: 1 - suave(m.edad / VUELO.apagar), signo: m.anterior?.signo ?? "" };
  }
  return { color, fuerza: 0, signo: "" };
}
