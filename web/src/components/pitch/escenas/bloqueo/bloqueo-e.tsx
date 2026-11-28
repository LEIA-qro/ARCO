"use client";
/**
 * bloqueo-e · Verificar no la puede mandar (ui, versión honesta de «Estado bloqueado en Verificar»).
 *
 * La idea original (el estado `?estado=politica` de Verificar) es falsa para esta escena: bloquea a
 * CEA y dice «Bloqueado en SEJUVE, no salió ninguna pregunta». Lo cierto, con la pantalla REAL de
 * Verificar: desde el panel normal, la pregunta a Finanzas ni existe. SEJUVE solo pregunta lo que su
 * política firmada permite (Registro Civil y CEA). Para que llegue a Finanzas hace falta un cliente
 * alterado, y entonces es Finanzas quien la rechaza.
 *
 * Izquierda: `PurposeHeader` y `VerifyResult` reales con un controlador guionizado (sin red): dos
 * confirmaciones, ninguna de Finanzas. Derecha: una frase por beat.
 */
import { motion } from "motion/react";
import { useMemo } from "react";
import { PurposeHeader, VerifyResult } from "@/components/panel/verificar/verify-view";
import { useEscena, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { DATOS_PRUEBA, PROGRAMA_SEJUVE, PuertoUI, Rotulo, controladorVerificar, siFirmado } from "../../piezas";
import type { Escena } from "../../tipos";

const BEATS = [
  { dur: 1.0, hold: 1.2 }, // 0 · Verificar con sus dos respuestas: Finanzas ni aparece
  { dur: 1.2, hold: 2.5 }, // 1 · con un cliente alterado sale, y Finanzas la rechaza
] as const;

const PANEL = { x: ZONA.margen, y: 156, w: 800, h: 768 } as const;
const DER = { x: 1000, w: 1920 - ZONA.margen - 1000 } as const;

function Verificar({ firmado }: { firmado: number }) {
  const c = useMemo(
    () =>
      controladorVerificar({
        folio: DATOS_PRUEBA.folio,
        curp: DATOS_PRUEBA.curp,
        cuenta: DATOS_PRUEBA.cuenta,
        filas: { registro_civil: siFirmado("registro_civil", firmado), cea: siFirmado("cea", firmado + 4200) },
      }),
    [firmado],
  );
  return (
    <div className="space-y-6">
      <PurposeHeader c={c} codigos={PROGRAMA_SEJUVE ? [PROGRAMA_SEJUVE] : []} />
      <VerifyResult c={c} compact />
    </div>
  );
}

function BloqueoE() {
  const { reloj } = useEscena();
  const firmado = useMemo(() => reloj.cuadro.ahora, [reloj]);
  const entra = useValor((c) => c.rampa(0, 0, 0.8) * (1 - 0.6 * c.rampa(1, 0, 0.6)));
  const a = useValor((c) => c.rampa(0, 0.3, 1.0) * (1 - c.rampa(1, 0, 0.35, "lineal")));
  const aY = useValor((c) => mezcla(20, 0, c.rampa(0, 0.3, 1.0)));
  const b = useValor((c) => c.rampa(1, 0.3, 1.0));
  const bY = useValor((c) => mezcla(24, 0, c.rampa(1, 0.3, 1.0)));
  const codigo = useValor((c) => c.rampa(1, 0.7, 1.2));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-0" style={{ opacity: entra }}>
        <PuertoUI nombre="verificar" x={PANEL.x} y={PANEL.y} ancho={PANEL.w} alto={PANEL.h} escala={1.9} className="rounded-[28px] border-2 border-border bg-card" claseContenido="px-6 py-6 [&_.font-mono]:hidden [&_li_button]:hidden">
          <Verificar firmado={firmado} />
        </PuertoUI>
      </motion.div>

      <div className="absolute" style={{ left: DER.x, top: 380, width: DER.w }}>
        <motion.div style={{ opacity: a, y: aY }}>
          <p className="text-[40px] leading-tight text-muted-foreground">Desde Verificar</p>
          <p className="mt-4 text-[96px] leading-none font-semibold tracking-tight">
            Finanzas
            <br />
            ni aparece.
          </p>
        </motion.div>
      </div>

      <div className="absolute" style={{ left: DER.x, top: 380, width: DER.w }}>
        <motion.div style={{ opacity: b, y: bY }}>
          <p className="text-[40px] leading-tight text-muted-foreground">Con un cliente alterado, llega…</p>
          <p className="mt-4 text-[96px] leading-none font-semibold tracking-tight text-blocked">
            …y Finanzas
            <br />
            la rechaza.
          </p>
        </motion.div>
        <motion.p style={{ opacity: codigo }} className="mt-10 font-mono text-[28px] text-muted-foreground">
          POLICY_NO_PURPOSE
        </motion.p>
      </div>

      <Rotulo />
    </div>
  );
}

export const bloqueoE: Escena = {
  id: "bloqueo-e",
  momento: "bloqueo",
  nombre: "Estado bloqueado en Verificar",
  tipo: "ui",
  beats: BEATS,
  Componente: BloqueoE,
  notas: [
    "Desde el panel de SEJUVE, la pregunta a Finanzas ni existe: SEJUVE solo pregunta lo que su política firmada permite.",
    "(clic) Y aunque alguien manipule el sistema de SEJUVE y la mande, la consulta llega y Finanzas la rechaza: no hay fundamento legal. Ningún dato salió y el intento quedó en ambas bitácoras.",
  ],
};
