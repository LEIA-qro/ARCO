"use client";
/**
 * consulta-a · Verificar y mapa juntos (ui).
 *
 * Izquierda: el formulario REAL de Verificar del panel (PurposeHeader, VerifyForm, VerifyResult) en un
 * PuertoUI, alimentado por un controlador guionizado (sin red). Derecha: el mapa compartido; su cámara
 * baja a la zona de las sedes y sigue las consultas a Registro Civil y a CEA. Arriba, «Documentos
 * copiados · 0», que late al final y sigue en 0.
 *
 * El formulario y el mapa leen el MISMO instante del guion del mapa (`instanteMapa`): la fila de
 * Registro Civil se confirma cuando su sello regresa a SEJUVE en el mapa, la de CEA igual.
 * Nota honesta: el sistema real pregunta a los dos en paralelo; el guion del mapa los muestra uno tras
 * otro (una sola cosa a la vez en cámara). Por eso CEA sigue "consultando" mientras el mapa va a CEA.
 */
import { motion } from "motion/react";
import { useMemo } from "react";
import { PurposeHeader, VerifyForm, VerifyResult } from "@/components/panel/verificar/verify-view";
import { useDiscreto, useEscena, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { CursorFantasma, MapaPitch, PuertoUI, Rotulo, controladorVerificar, DATOS_PRUEBA, escrito, siFirmado, PROGRAMA_SEJUVE, type Parada } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";

const BEATS = [
  { dur: 2.2 }, //            0 · la cámara del mapa baja a la zona (encadena)
  { dur: 3.6, hold: 1 }, //   1 · el cursor teclea folio y CURP
  { dur: 2.8 }, //            2 · clic en Verificar: sale la consulta a Registro Civil
  { dur: 3.4, hold: 1 }, //   3 · Registro Civil y CEA confirman
  { dur: 1.4, hold: 2 }, //   4 · el 0 late y sigue en 0
] as const;

// segundos del guion del mapa (web/src/components/mapa/guion.ts): zoom 1.4→3.8 s; la consulta a
// Registro Civil sale en 5.4 s y su sello vuelve en ~8.0 s; la de CEA sale en 10.6 s y vuelve en ~13.2 s
const MAPA = { estado: 1.2, zona: 4.3, rcVuelve: 8.0, ceaVuelve: 13.2, fin: 13.9 } as const;

const CLIC = 0.55; // s dentro del beat 2
const T_FOLIO = 0.6;
const T_CURP = 2.2;

function instanteMapa(c: Cuadro): number {
  if (c.beat >= 3 || c.p(3) > 0) return mezcla(8.3, MAPA.fin, c.rampa(3, 0, 3.4, "lineal"));
  if (c.p(2) > 0) return mezcla(MAPA.zona, 8.3, c.rampa(2, CLIC + 0.05, 2.8, "lineal"));
  return mezcla(MAPA.estado, MAPA.zona, c.rampa(0, 0, 2.2, "lineal"));
}

/** el cursor recorre los beats 1 y 2 en un solo eje de tiempo */
const tCursor = (c: Cuadro) => c.en(1) + c.en(2);
const D1 = BEATS[1].dur;
const RUTA: Parada[] = [
  { x: 1000, y: 1120, t: 0 },
  { ancla: "#v-folio", dx: -60, dy: 6, t: 0.5 },
  { ancla: "#v-folio", dx: -60, dy: 6, t: 1.95 },
  { ancla: "#v-curp", dx: -60, dy: 6, t: 2.15 },
  { ancla: "#v-curp", dx: -60, dy: 6, t: D1 },
  { ancla: '[data-puerto="verificar"] button[type="submit"]', dx: 40, dy: 4, t: D1 + 0.45 },
  { ancla: '[data-puerto="verificar"] button[type="submit"]', dx: 40, dy: 4, t: D1 + CLIC, clic: true },
  { ancla: '[data-puerto="verificar"] button[type="submit"]', dx: 40, dy: 4, t: D1 + 1.1 },
  { x: 940, y: 1160, t: D1 + 1.8 },
];

/** estado del formulario como texto corto: cambia solo cuando el guion lo dice */
function clave(c: Cuadro): string {
  const s1 = c.en(1);
  const folio = escrito(DATOS_PRUEBA.folio, s1 - T_FOLIO).length;
  const curp = escrito(DATOS_PRUEBA.curp, s1 - T_CURP).length;
  const esc = s1 > T_FOLIO && s1 < T_CURP - 0.1 ? "folio" : s1 >= T_CURP && curp < DATOS_PRUEBA.curp.length ? "curp" : "";
  const s2 = c.en(2);
  const clic = c.p(2) > 0 && s2 >= CLIC;
  const oprimido = clic && s2 < CLIC + 0.18 ? 1 : 0;
  const m = instanteMapa(c);
  const rc = clic && m >= MAPA.rcVuelve ? 1 : 0;
  const cea = clic && m >= MAPA.ceaVuelve ? 1 : 0;
  return [folio, curp, esc, clic ? 1 : 0, oprimido, rc, cea].join("|");
}

function Formulario({ firmado }: { firmado: number }) {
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
      filas:
        clic === "1"
          ? { registro_civil: rc === "1" ? siFirmado("registro_civil", firmado) : null, cea: cea === "1" ? siFirmado("cea", firmado + 4200) : null }
          : undefined,
    });
  }, [k, firmado]);
  // el formulario se va y entra el resultado, como en la vista de la operadora
  const formO = useValor((q) => 1 - q.rampa(2, CLIC + 0.5, CLIC + 0.9, "lineal"));
  const resO = useValor((q) => q.rampa(2, CLIC + 0.6, CLIC + 1.0, "lineal"));
  // el resultado necesita las filas aunque el formulario siga a la vista
  const conFilas = c.rows.length > 0;
  return (
    <div className="relative h-full">
      <motion.div className="absolute inset-0 space-y-6" style={{ opacity: formO }}>
        <PurposeHeader c={c} codigos={PROGRAMA_SEJUVE ? [PROGRAMA_SEJUVE] : []} />
        <VerifyForm c={c} compact />
      </motion.div>
      {conFilas && (
        <motion.div className="absolute inset-0" style={{ opacity: resO }}>
          <VerifyResult c={c} compact />
        </motion.div>
      )}
    </div>
  );
}

function Documentos() {
  const s = useValor((c) => 1 + 0.14 * Math.sin(Math.PI * c.rampa(4, 0.1, 0.9, "inOut")));
  const anillo = useValor((c) => (c.p(4) > 0 ? 1 - c.rampa(4, 0.1, 1.2, "lineal") : 0));
  const anilloS = useValor((c) => mezcla(0.6, 1.8, c.rampa(4, 0.1, 1.2)));
  return (
    <div className="absolute flex items-baseline gap-6" style={{ left: ZONA.margen, top: ZONA.margen - 30 }}>
      <span className="text-[40px] leading-none text-muted-foreground">Documentos copiados</span>
      <span className="relative inline-grid place-items-center">
        <motion.span className="pointer-events-none absolute size-28 rounded-full border-4 border-signal" style={{ opacity: anillo, scale: anilloS }} aria-hidden="true" />
        <motion.span className="text-[96px] leading-none font-semibold tabular-nums" style={{ scale: s }}>
          0
        </motion.span>
      </span>
    </div>
  );
}

const MAPA_CAJA = { x: 944, y: 216, ancho: 880, alto: 768 } as const;

function ConsultaA() {
  const { reloj } = useEscena();
  // hora de la firma: la de pared al montar (fija al congelar)
  const firmado = useMemo(() => reloj.cuadro.ahora, [reloj]);
  const entra = useValor((c) => c.rampa(0, 0, 0.8));
  return (
    <div className="absolute inset-0 bg-background">
      <Documentos />
      <motion.div className="absolute inset-0" style={{ opacity: entra }}>
        <PuertoUI nombre="verificar" x={ZONA.margen} y={216} ancho={784} alto={768} escala={1.75} className="rounded-[28px] border-2 border-border bg-card" claseContenido="px-6 py-5">
          <Formulario firmado={firmado} />
        </PuertoUI>
      </motion.div>
      <MapaPitch
        instante={instanteMapa}
        {...MAPA_CAJA}
        className="overflow-hidden rounded-[28px] border-2 border-border"
        zona={(w, h) => ({ x0: 40, x1: w - 40, y0: 40, y1: h - 90 })}
      />
      <CursorFantasma ruta={RUTA} tiempo={tCursor} />
      <Rotulo />
    </div>
  );
}

export const consultaA: Escena = {
  id: "consulta-a",
  momento: "consulta",
  nombre: "Verificar y mapa juntos",
  tipo: "ui",
  beats: BEATS,
  Componente: ConsultaA,
  notas: [
    "Estas son cuatro dependencias corriendo en nuestras laptops, sin internet.",
    "La funcionaria de SEJUVE captura el folio…",
    "(clic) …la consulta viaja cifrada a Registro Civil y a la CEA…",
    "(verde) …cumple en segundos.",
    "Documentos copiados: cero.",
  ],
};
