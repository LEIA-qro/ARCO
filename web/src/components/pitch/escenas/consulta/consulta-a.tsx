"use client";
/**
 * consulta-a · Verificar y mapa juntos (ui).
 *
 * Izquierda: el formulario REAL de Verificar del panel (PurposeHeader, VerifyForm, VerifyResult) en un
 * PuertoUI, alimentado por un controlador guionizado (sin red). Derecha: el mapa compartido; baja del
 * estado a la zona de las sedes. Arriba, «Documentos copiados 0», que late al final y sigue en 0.
 *
 * En paralelo, como el producto: al clic en «Verificar» el mapa se parte en dos (`MapasParalelos`):
 * arriba la consulta a Registro Civil, abajo la de CEA, saliendo al mismo tiempo. Cada fila del
 * resultado se confirma cuando el sello de su custodio vuelve a SEJUVE en su mapa. (El guion del mapa
 * compartido enseña una consulta tras otra; con un solo mapa la pantalla contradecía al producto.)
 */
import { useMemo } from "react";
import { PurposeHeader, VerifyForm, VerifyResult } from "@/components/panel/verificar/verify-view";
import { useDiscreto, useEscena } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { CursorFantasma, MapaPitch, PuertoUI, Rotulo, controladorVerificar, DATOS_PRUEBA, escrito, siFirmado, PROGRAMA_SEJUVE, type Parada } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { Capa, CeroDocumentos, MAPA, MapasParalelos, respuestas, SIN_RUIDO } from "./comun";

const BEATS = [
  { dur: 2.0 }, //            0 · la cámara del mapa baja a la zona (encadena)
  { dur: 3.6, hold: 1 }, //   1 · el cursor teclea folio y CURP; la cuenta CEA ya está
  { dur: 4.5, hold: 1 }, //   2 · clic: salen las dos consultas a la vez y vuelven los dos sí
  { dur: 1.4, hold: 2 }, //   3 · el 0 late y sigue en 0
] as const;

const CLIC = 0.55; // s dentro del beat 2
const SALIDA = 1.1; // s del beat 2 en que salen las consultas (a = 0)
const T_FOLIO = 0.6;
const T_CURP = 2.2;

/** segundos desde que salieron las dos consultas; muy negativo antes del clic */
const salida = (c: Cuadro) => (c.p(2) > 0 ? c.en(2) - SALIDA : -9);

const tCursor = (c: Cuadro) => c.en(1) + c.en(2);
const D1 = BEATS[1].dur;
const BOTON = '[data-puerto="verificar"] button[type="submit"]';
const RUTA: Parada[] = [
  { x: 1000, y: 1120, t: 0 },
  { ancla: "#v-folio", dx: -60, dy: 6, t: 0.5 },
  { ancla: "#v-folio", dx: -60, dy: 6, t: 1.95 },
  { ancla: "#v-curp", dx: -60, dy: 6, t: 2.15 },
  { ancla: "#v-curp", dx: -60, dy: 6, t: D1 },
  { ancla: BOTON, dx: 40, dy: 4, t: D1 + 0.45 },
  { ancla: BOTON, dx: 40, dy: 4, t: D1 + CLIC, clic: true },
  { ancla: BOTON, dx: 40, dy: 4, t: D1 + 1.1 },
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
  const r = respuestas(salida(c));
  return [folio, curp, esc, clic ? 1 : 0, oprimido, r.rc ? 1 : 0, r.cea ? 1 : 0].join("|");
}

function useControlador(firmado: number) {
  const k = useDiscreto(clave);
  return useMemo(() => {
    const [folio, curp, esc, clic, oprimido, rc, cea] = k.split("|");
    return controladorVerificar({
      folio: DATOS_PRUEBA.folio.slice(0, Number(folio)),
      curp: DATOS_PRUEBA.curp.slice(0, Number(curp)),
      cuenta: DATOS_PRUEBA.cuenta,
      escribiendo: esc === "folio" || esc === "curp" ? esc : null,
      oprimido: oprimido === "1",
      fase: clic === "1" ? undefined : "editando",
      // las dos filas nacen juntas al clic: el producto pregunta a los dos a la vez
      filas: clic === "1" ? { registro_civil: rc === "1" ? siFirmado("registro_civil", firmado) : null, cea: cea === "1" ? siFirmado("cea", firmado + 400) : null } : undefined,
    });
  }, [k, firmado]);
}

const CAJA = { x: ZONA.margen, y: 216, ancho: 784, alto: 768 } as const;
const DER = { x: 944, y: 216, ancho: 880, alto: 768 } as const;
const MEDIO = 372; // alto de cada mapa del par (con 24 px entre los dos)

function ConsultaA() {
  const { reloj } = useEscena();
  // hora de la firma: la de pared al montar (fija al congelar)
  const firmado = useMemo(() => reloj.cuadro.ahora, [reloj]);
  const c = useControlador(firmado);
  return (
    <div className="absolute inset-0 bg-background">
      <CeroDocumentos late={3} style={{ left: ZONA.margen, top: ZONA.margen - 30 }} />

      <Capa o={(q) => q.rampa(0, 0, 0.8) * (1 - q.rampa(2, CLIC + 0.5, CLIC + 0.9, "lineal"))}>
        <PuertoUI nombre="verificar" {...CAJA} escala={1.75} className="rounded-[28px] border-2 border-border bg-card" claseContenido="px-6 py-5 space-y-6">
          <PurposeHeader c={c} codigos={PROGRAMA_SEJUVE ? [PROGRAMA_SEJUVE] : []} />
          <VerifyForm c={c} compact />
        </PuertoUI>
      </Capa>
      {c.rows.length > 0 && (
        <Capa o={(q) => q.rampa(2, CLIC + 0.6, CLIC + 1.0, "lineal")}>
          <PuertoUI nombre="resultado" {...CAJA} escala={1.9} className="rounded-[28px] border-2 border-border bg-card" claseContenido={`px-5 py-5 ${SIN_RUIDO}`}>
            <VerifyResult c={c} compact />
          </PuertoUI>
        </Capa>
      )}

      {/* antes del clic: un solo mapa que baja a la zona de las sedes */}
      <Capa o={(q) => 1 - q.rampa(2, SALIDA - 0.6, SALIDA - 0.1, "lineal")}>
        <MapaPitch
          instante={(q) => mezcla(MAPA.estado, MAPA.zona, q.rampa(0, 0, 2.0, "lineal"))}
          {...DER}
          className="overflow-hidden rounded-[28px] border-2 border-border"
          zona={(w, h) => ({ x0: 40, x1: w - 40, y0: 40, y1: h - 90 })}
        />
      </Capa>
      {/* al clic: las dos consultas a la vez, cada una en su mapa */}
      <MapasParalelos
        a={salida}
        ver={(q) => q.rampa(2, SALIDA - 0.6, SALIDA - 0.1, "lineal")}
        rc={{ ...DER, alto: MEDIO }}
        cea={{ ...DER, y: DER.y + MEDIO + 24, alto: MEDIO }}
        clase="overflow-hidden rounded-[28px] border-2 border-border"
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
    "Así responde ARCO con cuatro dependencias, sin internet.",
    "La funcionaria de SEJUVE captura el folio…",
    "(clic) …la consulta viaja cifrada a Registro Civil y a la CEA, a las dos a la vez… cumple en segundos.",
    "Documentos copiados: cero.",
  ],
};
