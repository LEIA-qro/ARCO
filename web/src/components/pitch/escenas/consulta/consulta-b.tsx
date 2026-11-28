"use client";
/**
 * consulta-b · La losa de SEJUVE (mundo).
 *
 * El mapa a sangre, con las sedes abajo. Del piso de SEJUVE se levanta una losa que se endereza: es el
 * formulario REAL de Verificar. Se captura, se oprime «Verificar» y la losa se vuelve a acostar en su
 * sede. Entonces el mundo se parte en dos franjas, una por custodio, y las dos consultas salen a la vez
 * (en el producto salen juntas; el guion del mapa compartido las enseña una tras otra, por eso dos
 * mapas). Regresan los dos sí y aparece «Documentos copiados 0».
 *
 * Versión honesta del plan B de la idea: la losa no interpola la matriz de la placa del mapa; se
 * levanta con un `rotateX` propio desde el pie de la sede.
 */
import { motion } from "motion/react";
import { useMemo } from "react";
import { PurposeHeader, VerifyForm } from "@/components/panel/verificar/verify-view";
import { useDiscreto, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { CursorFantasma, MapaPitch, PuertoUI, Rotulo, controladorVerificar, DATOS_PRUEBA, escrito, PROGRAMA_SEJUVE, type Parada } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { Capa, CeroDocumentos, MAPA, MapasParalelos } from "./comun";

const BEATS = [
  { dur: 1.8 }, //            0 · la cámara baja a la zona (encadena)
  { dur: 1.0 }, //            1 · la losa se levanta en SEJUVE (encadena)
  { dur: 3.6, hold: 1 }, //   2 · teclea folio y CURP
  { dur: 4.8, hold: 1 }, //   3 · clic: la losa se acuesta; el mundo se parte; ida y vuelta de las dos
  { dur: 1.4, hold: 2 }, //   4 · documentos copiados: 0
] as const;

const CLIC = 0.55;
const SALIDA = 1.5;
const T_FOLIO = 0.6;
const T_CURP = 2.2;

/** el encuadre deja las sedes abajo a la derecha: a la izquierda de SEJUVE hay sitio para la losa */
const ZONA_B = (w: number, h: number) => ({ x0: 880, x1: w - ZONA.margen, y0: 380, y1: h - 60 });
/** pin de SEJUVE con ese encuadre (medido en captura de la maqueta neon; el mapa no lo expone) */
const SEJUVE = { x: 1080, y: 783 } as const;
const LOSA = { ancho: 784, alto: 724 } as const;
/** la losa se apoya en SEJUVE por su orilla derecha: el resto de las sedes queda a la vista */
const LOSA_X = SEJUVE.x - LOSA.ancho + 90;
const PIE = `${((SEJUVE.x - LOSA_X) / LOSA.ancho) * 100}% 100%`;
const LOSA_Y = SEJUVE.y - 12 - LOSA.alto;

const salida = (c: Cuadro) => (c.p(3) > 0 ? c.en(3) - SALIDA : -9);
const tCursor = (c: Cuadro) => c.en(2) + c.en(3);
const D2 = BEATS[2].dur;
const BOTON = '[data-puerto="losa"] button[type="submit"]';
const RUTA: Parada[] = [
  { x: 1300, y: 1140, t: 0 },
  { ancla: "#v-folio", dx: 120, dy: 6, t: 0.5 },
  { ancla: "#v-folio", dx: 120, dy: 6, t: 1.95 },
  { ancla: "#v-curp", dx: 120, dy: 6, t: 2.15 },
  { ancla: "#v-curp", dx: 120, dy: 6, t: D2 },
  { ancla: BOTON, dx: 120, dy: 4, t: D2 + 0.45 },
  { ancla: BOTON, dx: 120, dy: 4, t: D2 + CLIC, clic: true },
  { ancla: BOTON, dx: 120, dy: 4, t: D2 + 0.85 },
  { x: 1400, y: 1180, t: D2 + 1.5 },
];

function clave(c: Cuadro): string {
  const s = c.en(2);
  const folio = escrito(DATOS_PRUEBA.folio, s - T_FOLIO).length;
  const curp = escrito(DATOS_PRUEBA.curp, s - T_CURP).length;
  const esc = s > T_FOLIO && s < T_CURP - 0.1 ? "folio" : s >= T_CURP && curp < DATOS_PRUEBA.curp.length ? "curp" : "";
  const s3 = c.en(3);
  const clic = c.p(3) > 0 && s3 >= CLIC;
  const oprimido = clic && s3 < CLIC + 0.18 ? 1 : 0;
  return [folio, curp, esc, clic ? 1 : 0, oprimido].join("|");
}

function Losa() {
  const k = useDiscreto(clave);
  const c = useMemo(() => {
    const [folio, curp, esc, clic, oprimido] = k.split("|");
    return controladorVerificar({
      folio: DATOS_PRUEBA.folio.slice(0, Number(folio)),
      curp: DATOS_PRUEBA.curp.slice(0, Number(curp)),
      cuenta: DATOS_PRUEBA.cuenta,
      escribiendo: esc === "folio" || esc === "curp" ? esc : null,
      oprimido: oprimido === "1",
      // al oprimir, el formulario queda «Consultando…» mientras la losa se acuesta
      fase: clic === "1" ? "consultando" : "editando",
    });
  }, [k]);
  // se levanta desde el piso (acostada = 88°) y se vuelve a acostar después del clic
  const giro = useValor((q) => mezcla(88, 0, q.rampa(1, 0, 1.0)) + mezcla(0, 88, q.rampa(3, CLIC + 0.3, CLIC + 0.9, "in")));
  const s = useValor((q) => mezcla(0.3, 1, q.rampa(1, 0, 1.0)) * mezcla(1, 0.3, q.rampa(3, CLIC + 0.3, CLIC + 0.9, "in")));
  const o = useValor((q) => q.rampa(1, 0, 0.3, "lineal") * (1 - q.rampa(3, CLIC + 0.75, CLIC + 0.95, "lineal")));
  return (
    <motion.div
      className="absolute"
      style={{ left: LOSA_X, top: LOSA_Y, width: LOSA.ancho, height: LOSA.alto, rotateX: giro, scale: s, opacity: o, transformPerspective: 1600, transformOrigin: PIE }}
    >
      <PuertoUI nombre="losa" x={0} y={0} ancho={LOSA.ancho} alto={LOSA.alto} escala={1.75} className="rounded-[28px] border-2 border-border bg-card shadow-2xl" claseContenido="px-6 py-4 space-y-4">
        <PurposeHeader c={c} codigos={PROGRAMA_SEJUVE ? [PROGRAMA_SEJUVE] : []} />
        <VerifyForm c={c} compact />
      </PuertoUI>
    </motion.div>
  );
}

const FRANJA = 538;

function ConsultaB() {
  const corte = (q: Cuadro) => q.rampa(3, SALIDA - 0.6, SALIDA - 0.1, "lineal");
  return (
    <div className="absolute inset-0 bg-background">
      <Capa o={(q) => 1 - corte(q)}>
        <MapaPitch instante={(q) => mezcla(MAPA.estado, MAPA.zona, q.rampa(0, 0, 1.8, "lineal"))} zona={ZONA_B} />
      </Capa>
      <MapasParalelos
        a={salida}
        ver={corte}
        rc={{ x: 0, y: 0, ancho: ZONA.ancho, alto: FRANJA }}
        cea={{ x: 0, y: FRANJA + 4, ancho: ZONA.ancho, alto: FRANJA }}
        zona={(w, h) => ({ x0: 360, x1: w - 360, y0: 60, y1: h - 50 })}
      />
      <Capa o={corte} className="pointer-events-none absolute inset-x-0 top-[538px] h-1 bg-border" />
      <Losa />
      <CeroDocumentos
        late={4}
        aparece={(q) => q.rampa(4, 0, 0.5)}
        className="absolute flex items-baseline gap-6 rounded-[28px] bg-background/90 px-10 py-6"
        style={{ left: "50%", top: FRANJA - 80, translate: "-50% 0" }}
      />
      <CursorFantasma ruta={RUTA} tiempo={tCursor} />
      <Rotulo className="rounded-full bg-background/80 px-4 py-2" />
    </div>
  );
}

export const consultaB: Escena = {
  id: "consulta-b",
  momento: "consulta",
  nombre: "La losa de SEJUVE",
  tipo: "mundo",
  beats: BEATS,
  Componente: ConsultaB,
  notas: [
    "Así responde ARCO con cuatro dependencias, sin internet.",
    "En SEJUVE…",
    "…la funcionaria captura el folio…",
    "(clic) …la consulta viaja cifrada a Registro Civil y a la CEA, a las dos a la vez… cumple en segundos.",
    "Documentos copiados: cero.",
  ],
};
