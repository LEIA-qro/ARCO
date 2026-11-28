"use client";
/**
 * solucion-d · Primer arco en el mapa (mundo).
 *
 * El mapa compartido (el mismo del acceso y del inicio) a sangre. El lockup arriba a la izquierda; la
 * cámara entra a la zona de las sedes y sigue la primera consulta: el sello sale de SEJUVE con su
 * fundamento, Registro Civil decide y regresa el sí firmado. La columna izquierda dice una sola cosa
 * por beat; el «Sí» gigante va ahí porque el sello real del mapa mide unos 11 px.
 *
 * Versión honesta: la idea pedía que «el PDF de Registro Civil intente seguir al sí y regrese». El mapa
 * no tiene ese PDF y dibujar encima de la sede exige conocer su posición en pantalla, que solo sabe el
 * motor del mapa (no se dibuja el estado fuera de él). Queda en la voz: «el documento nunca sale de su dueño».
 *
 * Tiempos del guion del mapa (components/mapa/guion.ts): zoom 1.4→3.8 s; la consulta a Registro Civil
 * sale en 5.4 s, llega en ~6.4, decide en ~6.6, sube en ~7.0 y el sello se asienta en ~8.0
 * (`MOMENTOS.firmado` ≈ 8.3).
 */
import { BadgeCheck } from "lucide-react";
import { motion } from "motion/react";
import { ArcoLockup } from "@/components/brand/logo";
import { MOMENTOS } from "@/components/mapa";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { MapaPitch, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { MARINO, PREGUNTA_RC } from "./comun";

const BEATS = [
  { dur: 1.2, hold: 1.5 }, // 0 · lockup sobre el estado
  { dur: 2.6, hold: 3 }, //   1 · la cámara entra a la zona y al par SEJUVE–Registro Civil
  { dur: 1.7, hold: 3 }, //   2 · sale la pregunta con su fundamento; Registro Civil decide
  { dur: 1.7, hold: 3.5 }, // 3 · regresa el sí firmado
] as const;

const M = { estado: 0.7, zona: 1.4, encuadre: 5.0, decide: 6.7, firmado: MOMENTOS.firmado } as const;

function instanteMapa(c: Cuadro): number {
  if (c.p(3) > 0) return mezcla(M.decide, M.firmado, c.rampa(3, 0, 1.7, "lineal"));
  if (c.p(2) > 0) return mezcla(M.encuadre, M.decide, c.rampa(2, 0, 1.7, "lineal"));
  if (c.p(1) > 0) return mezcla(M.zona, M.encuadre, c.rampa(1, 0, 2.6, "inOut"));
  return mezcla(M.estado, M.zona, c.rampa(0, 0, 1.2, "lineal"));
}

const COL = { x: ZONA.margen, w: 680 } as const;

function SolucionD() {
  const lockup = useValor((c) => c.rampa(0, 0, 1.0));
  const pregunta = useValor((c) => c.rampa(2, 0, 0.6) * (1 - c.rampa(3, 0.6, 1.0, "lineal")));
  const preguntaY = useValor((c) => mezcla(24, 0, c.rampa(2, 0, 0.6)));
  const fund = useValor((c) => c.rampa(2, 0.4, 1.0) * (1 - c.rampa(3, 0.6, 1.0, "lineal")));
  // el sí aparece cuando el sello del mapa ya viene de regreso
  const si = useValor((c) => c.rampa(3, 1.0, 1.7));
  const siS = useValor((c) => mezcla(0.9, 1, c.rampa(3, 1.0, 1.7)));
  return (
    <div className="absolute inset-0 bg-background">
      <MapaPitch
        instante={instanteMapa}
        zona={(w, h) => ({ x0: COL.x + COL.w + 40, x1: w - ZONA.margen, y0: ZONA.margen + 40, y1: h - ZONA.margen - 40 })}
        fondo={<div className="pointer-events-none absolute inset-y-0 left-0 w-[50%] bg-gradient-to-r from-background via-background/80 to-transparent" />}
      />

      <motion.div className="absolute h-[120px] w-[240px]" style={{ left: ZONA.margen, top: ZONA.margen, opacity: lockup }}>
        <ArcoLockup className={`h-full w-full ${MARINO}`} />
      </motion.div>

      <div className="absolute" style={{ left: COL.x, top: 380, width: COL.w }}>
        <motion.div style={{ opacity: pregunta, y: preguntaY }}>
          <p className="text-[40px] leading-tight text-muted-foreground">SEJUVE pregunta a Registro Civil</p>
          <p className="mt-4 text-[80px] leading-[1.05] font-semibold tracking-tight text-balance">{PREGUNTA_RC}</p>
        </motion.div>
        <motion.p className="mt-8 text-[36px] leading-none text-signal" style={{ opacity: fund }}>
          con fundamento legal
        </motion.p>
      </div>

      <motion.div className="absolute" style={{ left: COL.x, top: 360, width: COL.w, opacity: si, scale: siS, originX: 0 }}>
        <p className="text-[240px] leading-[0.8] font-semibold tracking-[-0.05em] text-ok">Sí</p>
        <p className="mt-10 inline-flex items-center gap-3 text-[44px] leading-none font-medium text-ok">
          <BadgeCheck className="size-[44px]" aria-hidden="true" />
          firmado por Registro Civil
        </p>
      </motion.div>

      <Rotulo />
    </div>
  );
}

export const solucionD: Escena = {
  id: "solucion-d",
  momento: "solucion",
  nombre: "Primer arco en el mapa",
  tipo: "mundo",
  beats: BEATS,
  Componente: SolucionD,
  notas: [
    "Les presentamos ARCO. Funciona como una terminal bancaria: el comercio nunca se queda con tu cuenta, solo recibe un «aprobado» del banco.",
    "Con ARCO, cuando SEJUVE necesita validar que un joven tiene entre 18 y 29 años y vive en Querétaro, no pide documentos…",
    "…consulta a la dependencia dueña del dato, con un fundamento legal registrado…",
    "…y recibe solo un «sí» firmado. El documento nunca sale de su dueño.",
  ],
};
