"use client";
/**
 * Piezas de las opciones de «Viabilidad» con el guion del 28-nov (piloto-g … piloto-j). Las cuatro
 * tienen DOS partes:
 *
 * 1. Viable: corre sobre los sistemas que el estado ya usa (la cifra de un caso extranjero se quitó el 28-nov).
 * 2. Modular: cada dependencia se suma una por una, sin detener a las demás. «No reemplaza los
 *    sistemas, se conecta encima» va dentro de este gesto: el conector se monta sobre el sistema que
 *    ya existe y nada se apaga.
 *
 */
import { motion, type MotionValue } from "motion/react";
import { cn } from "cn";
import { ArcoGlyph } from "@/components/brand/logo";

/** las cuatro dependencias de la demo, con el nombre que llevan en ella */
export const DEPENDENCIAS = ["SEJUVE", "Registro Civil", "CEA", "Secretaría de Finanzas"] as const;

/** otras dependencias estatales, con las siglas del mapa (`mapa/neon/vuelo/sedes-vuelo.ts`): las que siguen */
export const SIGUIENTES = ["DIF", "AMEQ", "USEBEQ", "SEGOB", "SEDEQ", "SESEQ", "SSC"] as const;

/** la voz del guion (archivo:doc/pitch.md, 2:35–3:00): parte 1 = la primera razón; parte 2 = la segunda y la tercera */
export const VOZ_1 = "Y es viable: corre sobre los sistemas que el estado ya usa…";
export const VOZ_2 = "(clic) …se conecta encima de ellos, y es modular: cada institución se suma sin detener a las demás. (clic: vuelve el contador)";

/** el conector de ARCO: la pieza azul con la marca (el mismo de «Qué es ARCO») */
export function Conector({ ancho, alto, className }: { ancho: number; alto: number; className?: string }) {
  const lado = Math.round(Math.min(ancho, alto) * 0.56);
  return (
    <div
      className={cn("grid place-items-center bg-signal text-signal-foreground shadow-xl shadow-black/30", className)}
      style={{ width: ancho, height: alto, borderRadius: Math.round(Math.min(ancho, alto) * 0.17) }}
    >
      <ArcoGlyph style={{ width: lado, height: lado }} aria-hidden="true" />
    </div>
  );
}

/** renglones de un sistema: barras grises, los expedientes que nadie toca */
export function Renglones({ filas, alto = 12, className }: { filas: readonly number[]; alto?: number; className?: string }) {
  return (
    <div className={cn("flex h-full flex-col justify-between", className)}>
      {filas.map((f, i) => (
        <span key={i} className="block rounded-full bg-muted-foreground/55" style={{ width: `${f * 100}%`, height: alto }} />
      ))}
    </div>
  );
}

/** un punto que viaja; solo se ve mientras viaja */
export function Punto({ x, y, visible, tono = "pregunta", r = 12 }: { x: MotionValue<number>; y: MotionValue<number> | number; visible: MotionValue<number>; tono?: "pregunta" | "si"; r?: number }) {
  return (
    <motion.span
      className={cn("absolute rounded-full", tono === "si" ? "bg-ok" : "bg-signal")}
      style={{ left: -r, top: -r, width: 2 * r, height: 2 * r, x, y, opacity: visible }}
    />
  );
}

/** 1 mientras `k` está entre 0 y 1 (lo que viaja solo existe en el camino) */
export const enCamino = (k: number) => (k > 0 && k < 1 ? 1 : 0);
