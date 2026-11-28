"use client";
/**
 * gancho-b · Copias sobre el mapa (mundo).
 *
 * El mapa compartido (`MapaPitch`) en penumbra, con el contador encima. Corre 5 s, se fija la marca de
 * los 5 s y el contador se va a la esquina. Cae una hoja (el PDF de inscripción) sobre la capital; la
 * cámara del mapa entra del estado a la zona de las sedes y la hoja se reparte en cuatro copias grises,
 * una en cada sede (SEJUVE, Registro Civil, CEA, Finanzas). Queda «¿?».
 *
 * El mapa no se dibuja aquí: `instanteMapa(c)` dice qué segundo de su guion se ve (estado quieto hasta
 * el beat 4, luego el zoom de 1.4 → 4.4 s). Las copias aterrizan sobre las cabezas de las sedes en el
 * encuadre de la zona (instante 4.4) con esta `zona`; sus posiciones se midieron en el lienzo
 * de 1920×1080 (`SEDES_PX`, maqueta neon) porque el mapa no expone dónde quedan sus sedes en pantalla.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Contador, ContadorEsquina, Fuente, MapaPitch } from "../../piezas";
import type { Caja2 } from "@/components/mapa";
import type { Cuadro, Escena } from "../../tipos";
import { A_LOS_5, FUENTE, Hoja, MARCA_S, TASA, desdeClic } from "./comun";

const BEATS = [
  { dur: 0.8, hold: 0.6 }, // 0 · mapa en penumbra y el 0
  { dur: MARCA_S }, //        1 · corre el contador (encadena a los 5 s)
  { dur: 0.7, hold: 1.5 }, // 2 · marca de los 5 s
  { dur: 1.4, hold: 0.8 }, // 3 · el contador a la esquina; cae la hoja sobre la capital
  { dur: 2.4 }, //            4 · la cámara entra del estado a la zona (encadena)
  { dur: 1.8, hold: 1 }, //   5 · cuatro copias, una por sede
  { dur: 1, hold: 2 }, //     6 · ¿?
] as const;

/** guion del mapa (components/mapa/guion.ts): estado quieto hasta 1.4 s; zoom a la zona 1.4 → 3.8; quieto hasta 4.4 */
const M = { estado: 1.0, zoom0: 1.4, zona: 4.4 } as const;

function instanteMapa(c: Cuadro): number {
  if (c.p(4) > 0) return mezcla(M.zoom0, M.zona, c.rampa(4, 0, 2.4, "lineal"));
  return M.estado;
}

/** el mapa se encuadra a la derecha; la columna izquierda es del contador y del «¿?» */
const zona = (w: number, h: number): Caja2 => ({ x0: 860, x1: w - ZONA.margen, y0: 260, y1: h - ZONA.margen - 40 });

/**
 * Medidas en el lienzo (capturas de la maqueta neon con esta `zona` y `ESCALA_MAPA`): en el encuadre del
 * estado, el centro de las cuatro sedes (ahí cae la hoja); en el de la zona (instante 4.4), el punto
 * donde se posa cada copia (centro de su base), encima del rótulo de su sede sin taparlo. El mapa no
 * expone dónde quedan sus sedes en pantalla: si cambia la cámara o la escala, hay que medir otra vez.
 */
const CAPITAL = { x: 1300, y: 660 };
const SEDES_PX = [
  { id: "sejuve", x: 1052, y: 640 },
  { id: "registro_civil", x: 1430, y: 460 },
  { id: "cea", x: 1630, y: 342 },
  { id: "finanzas", x: 1254, y: 768 },
] as const;
/** de dónde salen las copias: donde estaba la hoja cuando la cámara terminó de entrar */
const CENTRO = { x: 1340, y: 600 };
/** tamaño de las copias sobre el mapa */
const COPIA = 0.7;

const HOJA = { w: 64, h: 80 };

function Copia({ i }: { i: number }) {
  const s = SEDES_PX[i];
  const t0 = i * 0.22;
  const vuelo = (c: Cuadro) => c.rampa(5, t0, t0 + 1.0, "inOut");
  const x = useValor((c) => mezcla(CENTRO.x, s.x, vuelo(c)) - HOJA.w / 2);
  // se posa encima de la cabeza de la sede, con un arco hacia arriba
  const y = useValor((c) => mezcla(CENTRO.y, s.y, vuelo(c)) - Math.sin(Math.PI * vuelo(c)) * 90 - HOJA.h);
  const o = useValor((c) => c.rampa(5, t0, t0 + 0.25) * (1 - 0.6 * c.rampa(6, 0, 0.6)));
  return (
    <motion.div className="absolute top-0 left-0 origin-bottom" style={{ x, y, opacity: o, scale: COPIA }}>
      <Hoja className="opacity-80 grayscale" />
    </motion.div>
  );
}

function GanchoB() {
  const aEsquina = (c: Cuadro) => c.rampa(3, 0, 1.1, "inOut");
  const gx = useValor((c) => mezcla(0, 0, aEsquina(c)));
  const go = useValor((c) => c.rampa(0, 0, 0.8) * (1 - c.rampa(3, 0, 0.5, "lineal")));
  const etiqueta = useValor((c) => c.rampa(0, 0.2, 0.8) * (1 - c.rampa(3, 0, 0.4, "lineal")));
  const marca = useValor((c) => c.rampa(2, 0, 0.5) * (1 - c.rampa(3, 0, 0.4, "lineal")));
  const marcaY = useValor((c) => mezcla(16, 0, c.rampa(2, 0, 0.6)));
  const esquina = useValor((c) => c.rampa(3, 0.4, 0.9, "lineal"));
  // penumbra: oscura mientras habla el contador; aclara un poco cuando entra la cámara
  const penumbra = useValor((c) => mezcla(0.62, 0.3, c.rampa(4, 0, 1.6)));

  // la hoja cae sobre la capital, acompaña a la cámara hasta el centro de las sedes y ahí se reparte
  const viaje = (c: Cuadro) => c.rampa(4, 0, 2.4, "inOut");
  const hojaX = useValor((c) => mezcla(CAPITAL.x, CENTRO.x, viaje(c)) - HOJA.w / 2);
  const hojaY = useValor((c) => mezcla(-520, 0, c.rampa(3, 0.5, 1.4, "in")) + mezcla(CAPITAL.y - 12, CENTRO.y, viaje(c)) - HOJA.h);
  const hojaO = useValor((c) => c.rampa(3, 0.5, 0.8) * (1 - c.rampa(5, 0, 0.5, "lineal")));
  const pregunta = useValor((c) => c.rampa(6, 0, 1));
  const preguntaS = useValor((c) => mezcla(0.92, 1, c.rampa(6, 0, 1)));
  const fuente = useValor((c) => c.rampa(0, 0.3, 0.8) * (1 - c.rampa(3, 0, 0.5)));

  return (
    <div className="absolute inset-0 bg-background">
      <MapaPitch instante={instanteMapa} zona={zona} />
      <motion.div className="pointer-events-none absolute inset-0 bg-background" style={{ opacity: penumbra }} />

      <motion.div className="absolute flex flex-col items-start" style={{ left: ZONA.margen, top: 120, x: gx, opacity: go }}>
        <Contador tasa={TASA} desde={desdeClic} className="text-[220px] leading-none font-semibold tracking-[-0.04em]" />
      </motion.div>
      <motion.p className="absolute text-[44px] text-muted-foreground" style={{ left: ZONA.margen, top: 370, opacity: etiqueta }}>
        intentos de ciberataque en México
      </motion.p>
      <motion.p className="absolute font-mono text-[40px] text-foreground" style={{ left: ZONA.margen, top: 450, opacity: marca, y: marcaY }}>
        <span className="text-muted-foreground">a los {MARCA_S} s · </span>
        {A_LOS_5}
      </motion.p>

      <motion.div style={{ opacity: esquina }} className="absolute inset-0">
        <ContadorEsquina tasa={TASA} desde={desdeClic} etiqueta="intentos de ciberataque" />
      </motion.div>

      <motion.div className="absolute top-0 left-0" style={{ x: hojaX, y: hojaY, opacity: hojaO }}>
        <Hoja />
      </motion.div>
      {SEDES_PX.map((s, i) => (
        <Copia key={s.id} i={i} />
      ))}

      <motion.p
        className="absolute top-[300px] origin-left text-[360px] leading-none font-semibold tracking-tight text-foreground"
        style={{ left: ZONA.margen, opacity: pregunta, scale: preguntaS }}
        aria-label="Nadie sabe cuántas copias hay"
      >
        ¿?
      </motion.p>

      <motion.div style={{ opacity: fuente }}>
        <Fuente>{FUENTE}</Fuente>
      </motion.div>
    </div>
  );
}

export const ganchoB: Escena = {
  id: "gancho-b",
  momento: "gancho",
  nombre: "Copias sobre el mapa",
  tipo: "mundo",
  beats: BEATS,
  Componente: GanchoB,
  notas: [
    "(en silencio; clic para arrancar el contador)",
    "(2 s de silencio mirando el contador)",
    "En los cinco segundos que llevo aquí parado, en México ocurrieron más de 50 mil intentos de ciberataque.",
    "Y aun así, para inscribirnos a este hackathon, los cinco subimos identificación oficial, CURP y comprobante de domicilio en un PDF.",
    "(la cámara entra a la capital)",
    "Una pregunta: ¿cuántas copias de sus documentos tiene hoy el gobierno del estado?",
    "Nadie lo sabe. Y cada copia es una fuga esperando ocurrir.",
  ],
};
