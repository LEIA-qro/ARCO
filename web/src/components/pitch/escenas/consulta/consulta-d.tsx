"use client";
/**
 * consulta-d · Mapa con globo (ui).
 *
 * El mapa a sangre. Junto a SEJUVE, un globo con el formulario REAL de Verificar (VerifyForm compacto a
 * 1.75×, el mínimo legible). Se captura y se oprime «Verificar»; el globo vuelve a su sede.
 *
 * Al clic el mapa se parte en dos mitades, una por custodio, y las dos consultas salen a la vez (el
 * producto pregunta en paralelo; el guion del mapa compartido las enseña una tras otra, por eso dos
 * mapas). Bajo cada mitad, su globo: la fila REAL del resultado (`ResultRow`) de ese custodio, que pasa
 * de «Consultando…» a «Confirmado» cuando su sello vuelve a SEJUVE.
 */
import { motion } from "motion/react";
import { useMemo } from "react";
import { PurposeHeader, ResultRow, VerifyForm } from "@/components/panel/verificar/verify-view";
import { useDiscreto, useEscena, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { CursorFantasma, MapaPitch, PuertoUI, Rotulo, controladorVerificar, DATOS_PRUEBA, escrito, siFirmado, PROGRAMA_SEJUVE, type Parada } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { Capa, CeroDocumentos, MAPA, MapasParalelos, respuestas, SIN_RUIDO } from "./comun";

const BEATS = [
  { dur: 1.8 }, //            0 · la cámara baja a la zona; el globo sale de SEJUVE (encadena)
  { dur: 3.6, hold: 1 }, //   1 · teclea folio y CURP
  { dur: 4.6, hold: 1 }, //   2 · clic: el mapa se parte; salen las dos y vuelven los dos sí
  { dur: 1.4, hold: 2 }, //   3 · documentos copiados: 0
] as const;

const CLIC = 0.55;
const SALIDA = 1.4;
const T_FOLIO = 0.6;
const T_CURP = 2.2;

/** encuadre del mapa entero: las sedes a la derecha del globo */
const ZONA_D = (w: number, h: number) => ({ x0: ZONA.margen + 820, x1: w - ZONA.margen, y0: ZONA.margen + 40, y1: h - ZONA.margen - 40 });
/** dónde cae la cabeza de SEJUVE con ese encuadre (medido en captura; el mapa deriva unos px en vivo) */
const SEJUVE = { x: 1031, y: 631 } as const;

const GLOBO = { x: ZONA.margen, y: 150, ancho: 784, alto: 760 } as const;

const salida = (c: Cuadro) => (c.p(2) > 0 ? c.en(2) - SALIDA : -9);
const tCursor = (c: Cuadro) => c.en(1) + c.en(2);
const D1 = BEATS[1].dur;
const BOTON = '[data-puerto="globo"] button[type="submit"]';
const RUTA: Parada[] = [
  { x: 500, y: 1140, t: 0 },
  { ancla: "#v-folio", dx: -60, dy: 6, t: 0.5 },
  { ancla: "#v-folio", dx: -60, dy: 6, t: 1.95 },
  { ancla: "#v-curp", dx: -60, dy: 6, t: 2.15 },
  { ancla: "#v-curp", dx: -60, dy: 6, t: D1 },
  { ancla: BOTON, dx: 40, dy: 4, t: D1 + 0.45 },
  { ancla: BOTON, dx: 40, dy: 4, t: D1 + CLIC, clic: true },
  { ancla: BOTON, dx: 40, dy: 4, t: D1 + 0.9 },
  { x: 400, y: 1180, t: D1 + 1.5 },
];

function clave(c: Cuadro): string {
  const s1 = c.en(1);
  const folio = escrito(DATOS_PRUEBA.folio, s1 - T_FOLIO).length;
  const curp = escrito(DATOS_PRUEBA.curp, s1 - T_CURP).length;
  const esc = s1 > T_FOLIO && s1 < T_CURP - 0.1 ? "folio" : s1 >= T_CURP && curp < DATOS_PRUEBA.curp.length ? "curp" : "";
  const s2 = c.en(2);
  const clic = c.p(2) > 0 && s2 >= CLIC;
  const oprimido = clic && s2 < CLIC + 0.18 ? 1 : 0;
  const r = respuestas(salida(c));
  return [folio, curp, esc, clic ? 1 : 0, oprimido, r.rc ? 1 : 0, r.cea ? 1 : 0].join("|");
}

/** el globo: cola hacia SEJUVE; crece desde la sede y vuelve a ella */
function Globo({ children }: { children: React.ReactNode }) {
  const s = useValor((c) => mezcla(0.04, 1, c.rampa(0, 0.7, 1.6)) * mezcla(1, 0.04, c.rampa(2, CLIC + 0.25, CLIC + 0.75, "in")));
  const o = useValor((c) => c.rampa(0, 0.7, 1.0, "lineal") * (1 - c.rampa(2, CLIC + 0.55, CLIC + 0.75, "lineal")));
  const origen = `${((SEJUVE.x - GLOBO.x) / GLOBO.ancho) * 100}% ${((SEJUVE.y - GLOBO.y) / GLOBO.alto) * 100}%`;
  const colaY = SEJUVE.y - GLOBO.y;
  return (
    <motion.div className="absolute" style={{ left: GLOBO.x, top: GLOBO.y, width: GLOBO.ancho, height: GLOBO.alto, scale: s, opacity: o, transformOrigin: origen }}>
      <svg className="absolute overflow-visible" style={{ left: GLOBO.ancho - 2, top: colaY - 44 }} width="1" height="1" aria-hidden="true">
        <path d={`M0 0 L${SEJUVE.x - GLOBO.x - GLOBO.ancho - 26} 44 L0 88 Z`} className="fill-card stroke-border" strokeWidth="2" />
      </svg>
      {children}
    </motion.div>
  );
}

const MITAD = 960;
const FILA = { y: 766, alto: 184 } as const;

function ConsultaD() {
  const { reloj } = useEscena();
  const firmado = useMemo(() => reloj.cuadro.ahora, [reloj]);
  const k = useDiscreto(clave);
  const c = useMemo(() => {
    const [folio, curp, esc, clic, oprimido, rc, cea] = k.split("|");
    return controladorVerificar({
      folio: DATOS_PRUEBA.folio.slice(0, Number(folio)),
      curp: DATOS_PRUEBA.curp.slice(0, Number(curp)),
      cuenta: DATOS_PRUEBA.cuenta,
      escribiendo: esc === "folio" || esc === "curp" ? esc : null,
      oprimido: oprimido === "1",
      fase: clic === "1" ? undefined : "editando",
      filas: clic === "1" ? { registro_civil: rc === "1" ? siFirmado("registro_civil", firmado) : null, cea: cea === "1" ? siFirmado("cea", firmado + 400) : null } : undefined,
    });
  }, [k, firmado]);
  const nada = () => {};

  return (
    <div className="absolute inset-0 bg-background">
      <Capa o={(q) => 1 - q.rampa(2, SALIDA - 0.6, SALIDA - 0.1, "lineal")}>
        <MapaPitch instante={(q) => mezcla(MAPA.estado, MAPA.zona, q.rampa(0, 0, 1.8, "lineal"))} zona={ZONA_D} />
      </Capa>
      <MapasParalelos
        a={salida}
        ver={(q) => q.rampa(2, SALIDA - 0.6, SALIDA - 0.1, "lineal")}
        rc={{ x: 0, y: 0, ancho: MITAD - 2, alto: ZONA.alto }}
        cea={{ x: MITAD + 2, y: 0, ancho: MITAD - 2, alto: ZONA.alto }}
        zona={(w, h) => ({ x0: 80, x1: w - 80, y0: ZONA.margen + 40, y1: h - 330 })}
      />
      <Capa o={(q) => q.rampa(2, SALIDA - 0.6, SALIDA - 0.1, "lineal")} className="pointer-events-none absolute inset-y-0 left-[958px] w-1 bg-border" />

      <Globo>
        <PuertoUI nombre="globo" x={0} y={0} ancho={GLOBO.ancho} alto={GLOBO.alto} escala={1.75} className="rounded-[28px] border-2 border-border bg-card shadow-2xl" claseContenido="px-6 py-5 space-y-6">
          <PurposeHeader c={c} codigos={PROGRAMA_SEJUVE ? [PROGRAMA_SEJUVE] : []} />
          <VerifyForm c={c} compact />
        </PuertoUI>
      </Globo>

      {/* un globo por custodio: su fila real del resultado */}
      {c.rows.length > 0 && (
        <Capa o={(q) => q.rampa(2, SALIDA + 0.1, SALIDA + 0.5, "lineal")}>
          {c.rows.map((r, i) => (
            <PuertoUI key={r.custodian} nombre={`fila-${r.custodian}`} x={ZONA.margen + i * MITAD} y={FILA.y} ancho={MITAD - 2 * ZONA.margen} alto={FILA.alto} escala={1.9} claseContenido={SIN_RUIDO}>
              <ul>
                <ResultRow r={r} c={c} onRetry={nada} />
              </ul>
            </PuertoUI>
          ))}
        </Capa>
      )}

      <CeroDocumentos
        late={3}
        aparece={(q) => q.rampa(3, 0, 0.5)}
        className="absolute flex items-baseline gap-6 rounded-[28px] bg-background/85 px-10 py-6"
        style={{ left: "50%", top: ZONA.margen - 40, translate: "-50% 0" }}
      />
      <CursorFantasma ruta={RUTA} tiempo={tCursor} />
      <Rotulo className="rounded-full bg-background/80 px-4 py-2" />
    </div>
  );
}

export const consultaD: Escena = {
  id: "consulta-d",
  momento: "consulta",
  nombre: "Mapa con globo",
  tipo: "ui",
  beats: BEATS,
  Componente: ConsultaD,
  notas: [
    "Así responde ARCO con cuatro dependencias, sin internet.",
    "La funcionaria de SEJUVE captura el folio…",
    "(clic) …la consulta viaja cifrada a Registro Civil y a la CEA, a las dos a la vez… cumple en segundos.",
    "Documentos copiados: cero.",
  ],
};
