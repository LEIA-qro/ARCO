"use client";
/**
 * problema-d · Deslizador Copiar vs Verificar (ui).
 *
 * El contraste de la landing 5 (`web/src/components/inicio/contraste.tsx`, rama `cs/landing-5`):
 * el mismo trámite de SEJUVE hecho de dos formas, con su retícula de «1 cuadro = 1 documento
 * guardado». En «Copiar» las solicitudes suben de 1 a 40 y cada una deja dos copias (acta y recibo);
 * el selector pasa a «Verificar» y las copias se van: 0 documentos.
 *
 * Versión honesta: la pieza real no está en esta rama y se mueve sola (useInView + animate +
 * setState por cuadro), así que no se puede montar en PuertoUI y gobernarla con el reloj. Aquí va su
 * misma idea y su mismo dibujo (retícula, dos documentos por solicitud, «documentos copiados en
 * SEJUVE»), conducidos por el reloj del pitch. La landing usa 2 documentos por solicitud, no 3.
 * Las cantidades son de ejemplo (datos de prueba), no estadísticas: lo dice el rótulo.
 */
import { useRef } from "react";
import { motion } from "motion/react";
import { cn } from "cn";
import { useCuadro, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";

const BEATS = [
  { dur: 0.8, hold: 0.5 }, // 0 · el selector en «Copiar»
  { dur: 3.4, hold: 3 }, //   1 · las solicitudes suben y las copias llenan la pantalla
  { dur: 1.8, hold: 3 }, //   2 · el selector pasa a «Verificar»: 0
] as const;

const MAX = 40;
const POR_FILA = 10;
const U = 54; // ancho de un documento
const UH = Math.round(U * 1.3);
const G1 = 8; // entre los dos documentos de una solicitud
const G2 = 30; // entre solicitudes
const PAR = 2 * U + G1;
const ANCHO = POR_FILA * PAR + (POR_FILA - 1) * G2;
const X0 = (ZONA.ancho - ANCHO) / 2;
const Y0 = 470;
const FILA = UH + 28;

/** solicitudes en este cuadro: 1 → 40 en el beat 1 */
const solicitudes = (c: Cuadro) => (c.p(1) > 0 ? mezcla(1, MAX, c.rampa(1, 0, 3.4, "inOut")) : 0);
const cambio = (c: Cuadro) => c.rampa(2, 0, 0.6, "inOut");
const DOC_PATH = `M2 0H${U - 14}L${U - 2} 12V${UH}H2Z`;

function Documento({ i, k }: { i: number; k: 0 | 1 }) {
  const x = X0 + (i % POR_FILA) * (PAR + G2) + k * (U + G1);
  const y = Y0 + Math.floor(i / POR_FILA) * FILA;
  // aparece cuando el conteo llega a su solicitud; en «Verificar» se va (de la última a la primera)
  const t0 = 0.5 + ((MAX - 1 - i) / MAX) * 0.9;
  const o = useValor((c) => (solicitudes(c) >= i + 1 ? 1 : 0) * (1 - c.rampa(2, t0, t0 + 0.35, "lineal")));
  const yv = useValor((c) => y - 18 * c.rampa(2, t0, t0 + 0.35, "in"));
  return (
    <>
      <rect x={x + 1} y={y + 1} width={U - 2} height={UH - 2} rx={3} className="fill-none stroke-border" strokeWidth={2} strokeDasharray="5 5" />
      <motion.path d={DOC_PATH} style={{ x, y: yv, opacity: o }} className={k === 0 ? "fill-foreground" : "fill-muted-foreground/60"} />
    </>
  );
}

function Conteo() {
  const ref = useRef<HTMLSpanElement>(null);
  const ultimo = useRef("");
  useCuadro((c) => {
    const el = ref.current;
    if (!el) return;
    const n = Math.round(solicitudes(c));
    // en «Verificar» baja a 0 al ritmo en que se van las copias
    const quedan = Math.round(n * (1 - c.rampa(2, 0.5, 1.75, "lineal")));
    const txt = String(2 * quedan);
    if (txt !== ultimo.current) {
      ultimo.current = txt;
      el.textContent = txt;
    }
  });
  return (
    <span ref={ref} className="tabular-nums">
      0
    </span>
  );
}

function Selector() {
  const x = useValor((c) => mezcla(0, 400, cambio(c)));
  const copiar = useValor((c) => mezcla(1, 0.45, cambio(c)));
  const verificar = useValor((c) => mezcla(0.45, 1, cambio(c)));
  return (
    <div className="relative flex h-[112px] w-[816px] rounded-full border-2 border-border bg-muted p-2">
      <motion.div className="absolute top-2 left-2 h-[92px] w-[396px] rounded-full bg-foreground" style={{ x }} />
      <SelectorOpcion texto="Copiar" o={copiar} k={0} />
      <SelectorOpcion texto="Verificar" o={verificar} k={1} />
    </div>
  );
}

/** cada opción, dos veces: en tinta (fuera de la perilla) y en fondo (dentro de la perilla), recortadas */
function SelectorOpcion({ texto, o, k }: { texto: string; o: ReturnType<typeof useValor>; k: 0 | 1 }) {
  const dentro = useValor((c) => (k === 0 ? 1 - cambio(c) : cambio(c)));
  return (
    <div className="relative grid h-full w-[400px] place-items-center text-[52px] leading-none font-semibold">
      <motion.span style={{ opacity: o }}>{texto}</motion.span>
      <motion.span className="absolute text-background" style={{ opacity: dentro }}>
        {texto}
      </motion.span>
    </div>
  );
}

function ProblemaD() {
  const entra = useValor((c) => c.rampa(0, 0, 0.8));
  const entraY = useValor((c) => mezcla(24, 0, c.rampa(0, 0, 0.8)));
  const reticula = useValor((c) => c.rampa(0, 0.2, 0.8));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-x-0 top-[120px] flex justify-center" style={{ opacity: entra, y: entraY }}>
        <Selector />
      </motion.div>

      <motion.p className="absolute inset-x-0 top-[290px] flex items-baseline justify-center gap-8" style={{ opacity: entra }}>
        <span className="w-[260px] text-right text-[140px] leading-none font-semibold tracking-[-0.04em]">
          <Conteo />
        </span>
        <span className="text-[48px] leading-none text-muted-foreground">documentos copiados</span>
      </motion.p>

      <motion.svg
        className={cn("absolute top-0 left-0")}
        width={ZONA.ancho}
        height={ZONA.alto}
        viewBox={`0 0 ${ZONA.ancho} ${ZONA.alto}`}
        style={{ opacity: reticula }}
        aria-hidden="true"
      >
        {Array.from({ length: MAX }, (_, i) => (
          <g key={i}>
            <Documento i={i} k={0} />
            <Documento i={i} k={1} />
          </g>
        ))}
      </motion.svg>

      <Rotulo />
    </div>
  );
}

export const problemaD: Escena = {
  id: "problema-d",
  momento: "problema",
  nombre: "Deslizador Copiar vs Verificar",
  tipo: "ui",
  beats: BEATS,
  Componente: ProblemaD,
  notas: [
    "Querétaro es primer lugar nacional: 12.6 trámites por persona al año.",
    "Y hoy cada trámite pide los mismos documentos: viajan por correo y se quedan en carpetas de cuatro dependencias. Copias vulnerables, trámites lentos y miedo legal a compartir datos.",
    "No son tres problemas: es un solo fallo de arquitectura. Copiar para verificar.",
  ],
};
