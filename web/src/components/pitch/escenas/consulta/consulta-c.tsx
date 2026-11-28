"use client";
/**
 * consulta-c · Solo Verificar (ui).
 *
 * La pantalla REAL de Verificar a 2.2×, más ancha que el lienzo: la cámara empieza en el formulario,
 * el cursor teclea folio y CURP y oprime «Verificar», y la cámara pasea a la derecha, al resultado:
 * las dos filas nacen juntas («Consultando…», el producto pregunta a los dos a la vez) y se confirman.
 * Al final la pantalla se apaga y queda «Documentos copiados 0».
 *
 * Sin mapa: que la pregunta viaja lo dice la voz. Lo que se ve es exactamente lo que ve la funcionaria.
 */
import { useMemo } from "react";
import { PurposeHeader, VerifyForm, VerifyResult } from "@/components/panel/verificar/verify-view";
import { useDiscreto, useEscena } from "../../motor/contexto";
import { Camara, CursorFantasma, PuertoUI, Rotulo, controladorVerificar, DATOS_PRUEBA, entreRegiones, escrito, siFirmado, PROGRAMA_SEJUVE, type Parada } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { Capa, CeroDocumentos } from "./comun";

const BEATS = [
  { dur: 0.8 }, //            0 · entra el formulario
  { dur: 3.6, hold: 1 }, //   1 · teclea folio y CURP
  { dur: 1.8 }, //            2 · clic; la cámara va al resultado (encadena)
  { dur: 2.0, hold: 1 }, //   3 · los dos sí llegan
  { dur: 1.4, hold: 2 }, //   4 · documentos copiados: 0
] as const;

const CLIC = 0.55;
const T_FOLIO = 0.6;
const T_CURP = 2.2;
/** s del beat 3 en que contesta cada custodio (las dos consultas salieron juntas al clic) */
const SI = { rc: 0.7, cea: 1.05 } as const;

const tCursor = (c: Cuadro) => c.en(1) + c.en(2);
const D1 = BEATS[1].dur;
const BOTON = '[data-puerto="verificar-c"] button[type="submit"]';
const RUTA: Parada[] = [
  { x: 700, y: 1140, t: 0 },
  { ancla: "#v-folio", dx: 80, dy: 10, t: 0.5 },
  { ancla: "#v-folio", dx: 80, dy: 10, t: 1.95 },
  { ancla: "#v-curp", dx: 80, dy: 10, t: 2.15 },
  { ancla: "#v-curp", dx: 80, dy: 10, t: D1 },
  { ancla: BOTON, dx: 90, dy: 6, t: D1 + 0.45 },
  { ancla: BOTON, dx: 90, dy: 6, t: D1 + CLIC, clic: true },
  { ancla: BOTON, dx: 90, dy: 6, t: D1 + 0.9 },
  { x: 500, y: 1180, t: D1 + 1.5 },
];

function clave(c: Cuadro): string {
  const s1 = c.en(1);
  const folio = escrito(DATOS_PRUEBA.folio, s1 - T_FOLIO).length;
  const curp = escrito(DATOS_PRUEBA.curp, s1 - T_CURP).length;
  const esc = s1 > T_FOLIO && s1 < T_CURP - 0.1 ? "folio" : s1 >= T_CURP && curp < DATOS_PRUEBA.curp.length ? "curp" : "";
  const s2 = c.en(2);
  const clic = c.p(2) > 0 && s2 >= CLIC;
  const oprimido = clic && s2 < CLIC + 0.18 ? 1 : 0;
  const rc = c.en(3) >= SI.rc ? 1 : 0;
  const cea = c.en(3) >= SI.cea ? 1 : 0;
  return [folio, curp, esc, clic ? 1 : 0, oprimido, rc, cea].join("|");
}

// la pantalla, más ancha que el lienzo: formulario a la izquierda, resultado a la derecha
const ESCALA = 2.2;
const PUERTO = { x: 96, y: 80, ancho: 2400, alto: 920 } as const;
const FORM = { ancho: 416, alto: 400 }; // px del panel
const RES = { x: 500, ancho: 540 };
const A = { x: 0, y: 0, w: 1920, h: 1080 };
const B = { x: 780, y: 0, w: 1920, h: 1080 };

function ConsultaC() {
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

  return (
    <div className="absolute inset-0 bg-background">
      <Capa o={(q) => q.rampa(0, 0, 0.8) * (1 - 0.94 * q.rampa(4, 0, 0.6, "lineal"))}>
        <Camara region={(q) => entreRegiones(A, B, q.rampa(2, CLIC + 0.35, 1.8, "inOut"))}>
          <PuertoUI nombre="verificar-c" {...PUERTO} escala={ESCALA} claseContenido="[&_li_button]:hidden">
            <div className="absolute top-2 left-0 space-y-6" style={{ width: FORM.ancho, height: FORM.alto }}>
              <PurposeHeader c={c} codigos={PROGRAMA_SEJUVE ? [PROGRAMA_SEJUVE] : []} />
              <VerifyForm c={c} compact />
            </div>
            <div className="absolute top-2" style={{ left: RES.x, width: RES.ancho }}>
              <VerifyResult c={c} compact />
            </div>
          </PuertoUI>
        </Camara>
      </Capa>
      <CeroDocumentos late={4} grande aparece={(q) => q.rampa(4, 0.2, 0.7)} className="absolute inset-0 flex items-baseline justify-center gap-10 pt-[440px]" />
      <CursorFantasma ruta={RUTA} tiempo={tCursor} />
      <Rotulo />
    </div>
  );
}

export const consultaC: Escena = {
  id: "consulta-c",
  momento: "consulta",
  nombre: "Solo Verificar",
  tipo: "ui",
  beats: BEATS,
  Componente: ConsultaC,
  notas: [
    "Así responde ARCO con cuatro dependencias, sin internet.",
    "La funcionaria de SEJUVE captura el folio…",
    "(clic) …la consulta viaja cifrada a Registro Civil y a la CEA…",
    "…cumple en segundos.",
    "Documentos copiados: cero.",
  ],
};
