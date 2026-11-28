"use client";
/**
 * cierre-b · Robar el servidor (ui).
 *
 * El contraste de la landing 5 (`components/inicio/contraste.tsx` de la rama cs/landing-5) a escala de
 * sala: el mismo trámite de SEJUVE hecho de dos formas, con 40 solicitudes de prueba. Copiar guarda
 * dos documentos por solicitud (acta y recibo); Verificar guarda dos respuestas sí/no firmadas.
 * Se enciende «Suponer que roban el servidor de SEJUVE»: el lado Copiar se invierte y expone 80
 * documentos; el lado Verificar sigue en 0 documentos y dice lo que sí se expone (las respuestas).
 *
 * Esa pieza no existe en esta rama y trae useInView, animate() y setState por cuadro, así que aquí
 * se reimplementa la misma idea (retícula de pares, interruptor, inversión) leyendo el reloj del pitch.
 * El contador del gancho vuelve arriba con su valor real.
 */
import { motion, type MotionValue } from "motion/react";
import { useRef, type ReactNode } from "react";
import { cn } from "cn";
import { useCuadro, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Contador, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { FUENTE_FORTINET, FuenteMarino, PieContador, SelloFinal, TASA, segundosPitch } from "./comun";

const BEATS = [
  { dur: 1.0, hold: 1 }, //   0 · vuelve el contador
  { dur: 1.8, hold: 1 }, //   1 · el contraste: se llenan las dos retículas
  { dur: 1.2, hold: 2 }, //   2 · roban el servidor
  { dur: 1.6, hold: 4 }, //   3 · sello
] as const;

const SOLICITUDES = 40;
const POR_FILA = 8;
const U = 28; // lado de una unidad
const G1 = 6; // entre los dos objetos de una solicitud
const G2 = 18; // entre solicitudes
const PAR = U * 2 + G1;
const W_RET = POR_FILA * PAR + (POR_FILA - 1) * G2;
const H_RET = (SOLICITUDES / POR_FILA) * U + (SOLICITUDES / POR_FILA - 1) * G2;

const CARTA = { y: 300, w: 840, h: 620, izq: 96, der: 984 } as const;

/** cuántas solicitudes van en este cuadro */
const llenas = (c: Cuadro) => Math.round(SOLICITUDES * c.rampa(1, 0.3, 1.6, "inOut"));
const robado = (c: Cuadro) => c.rampa(2, 0.25, 0.75, "inOut");

function Celda({ i, k, tipo, invertida }: { i: number; k: number; tipo: "copia" | "respuesta"; invertida: boolean }) {
  const o = useValor((c) => (i < llenas(c) ? 1 : 0));
  const hueco = useValor((c) => (i < llenas(c) ? 0 : 1));
  const x = (i % POR_FILA) * (PAR + G2) + k * (U + G1);
  const y = Math.floor(i / POR_FILA) * (U + G2);
  const vacia = <motion.rect style={{ opacity: hueco }} x={x + 1} y={y + 1} width={U - 2} height={U - 2} rx={4} className={cn("fill-none", invertida ? "stroke-background/30" : "stroke-border")} strokeWidth={2} strokeDasharray="5 5" />;
  const llena =
    tipo === "copia" ? (
      <path d={`M${x + 2} ${y}H${x + U - 11}L${x + U - 2} ${y + 9}V${y + U}H${x + 2}Z`} className={invertida ? (k === 0 ? "fill-background" : "fill-background/55") : k === 0 ? "fill-foreground" : "fill-muted-foreground/60"} />
    ) : (
      <circle cx={x + U / 2} cy={y + U / 2} r={7} className="fill-ok" />
    );
  return (
    <>
      {vacia}
      <motion.g style={{ opacity: o }}>{llena}</motion.g>
    </>
  );
}

function Reticula({ tipo, invertida = false }: { tipo: "copia" | "respuesta"; invertida?: boolean }) {
  const celdas = [];
  for (let i = 0; i < SOLICITUDES; i++) for (let k = 0; k < 2; k++) celdas.push(<Celda key={`${i}-${k}`} i={i} k={k} tipo={tipo} invertida={invertida} />);
  return (
    <svg width={W_RET} height={H_RET} viewBox={`0 0 ${W_RET} ${H_RET}`} aria-hidden="true">
      {celdas}
    </svg>
  );
}

/** número que sigue a la retícula (2 por solicitud), o fijo */
function Numero({ fijo, className }: { fijo?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useCuadro((c) => {
    if (fijo !== undefined || !ref.current) return;
    const t = String(2 * llenas(c));
    if (ref.current.textContent !== t) ref.current.textContent = t;
  });
  return (
    <span ref={ref} className={cn("text-[150px] leading-none font-semibold tracking-[-0.04em] tabular-nums", className)}>
      {fijo ?? 0}
    </span>
  );
}

function Lado({ nombre, cuando, tipo, robo, invertida, opacidad, children }: { nombre: string; cuando: string; tipo: "copia" | "respuesta"; robo: boolean; invertida?: boolean; opacidad?: MotionValue<number>; children?: ReactNode }) {
  return (
    <motion.div className={cn("absolute inset-0 flex flex-col gap-7 rounded-[28px] px-9 py-8", invertida ? "bg-foreground text-background" : "border-2 border-border bg-card")} style={{ opacity: opacidad }}>
      <p className="text-[48px] leading-none font-semibold tracking-tight">
        {nombre} <span className={cn("font-normal", invertida ? "text-background/70" : "text-muted-foreground")}>· {cuando}</span>
      </p>
      <p className="flex items-baseline gap-5">
        <Numero fijo={tipo === "respuesta" ? 0 : undefined} />
        <span className="text-[40px] leading-tight">{robo ? "documentos expuestos" : "documentos copiados"}</span>
      </p>
      <Reticula tipo={tipo} invertida={invertida} />
      {children}
    </motion.div>
  );
}

function Interruptor() {
  const k = useValor((c) => mezcla(0, 44, robado(c)));
  const pista = useValor((c) => robado(c));
  const o = useValor((c) => c.rampa(1, 0, 0.6));
  return (
    <motion.div className="absolute flex items-center gap-6" style={{ left: CARTA.izq, top: 196, opacity: o }}>
      <span className="relative h-14 w-[100px] rounded-full border-2 border-input bg-muted">
        <motion.span className="absolute inset-[-2px] rounded-full bg-foreground" style={{ opacity: pista }} />
        <motion.span className="absolute top-[6px] left-[6px] size-10 rounded-full bg-muted-foreground" style={{ x: k }} />
      </span>
      <span className="text-[40px] leading-none">Suponer que roban el servidor de SEJUVE</span>
    </motion.div>
  );
}

function CierreB() {
  const cont = useValor((c) => c.rampa(0, 0, 0.8));
  const contY = useValor((c) => mezcla(-20, 0, c.rampa(0, 0, 0.8)));
  const cartas = useValor((c) => c.rampa(1, 0, 0.6));
  const cartasY = useValor((c) => mezcla(30, 0, c.rampa(1, 0, 0.7)));
  const r = useValor(robado);
  const nr = useValor((c) => 1 - robado(c));
  const expone = useValor((c) => c.rampa(2, 0.6, 1.2));
  return (
    <div className="absolute inset-0 bg-background">
      {/* el contador, de vuelta, arriba a la derecha y legible */}
      <motion.div className="absolute flex items-baseline gap-5" style={{ right: 96, top: 96, opacity: cont, y: contY }}>
        <Contador tasa={TASA} desde={segundosPitch} className="text-[64px] leading-none font-semibold tracking-tight" />
        <span className="text-[32px] leading-none text-muted-foreground">intentos de ciberataque</span>
      </motion.div>

      <Interruptor />

      <motion.div className="absolute inset-0" style={{ opacity: cartas, y: cartasY }}>
        <div className="absolute" style={{ left: CARTA.izq, top: CARTA.y, width: CARTA.w, height: CARTA.h }}>
          <Lado nombre="Copiar" cuando="hoy" tipo="copia" robo={false} opacidad={nr} />
          <Lado nombre="Copiar" cuando="hoy" tipo="copia" robo invertida opacidad={r} />
        </div>
        <div className="absolute" style={{ left: CARTA.der, top: CARTA.y, width: CARTA.w, height: CARTA.h }}>
          <Lado nombre="Verificar" cuando="con ARCO" tipo="respuesta" robo={false} opacidad={nr} />
          <Lado nombre="Verificar" cuando="con ARCO" tipo="respuesta" robo opacidad={r}>
            <motion.p className="text-[36px] leading-none text-muted-foreground" style={{ opacity: expone }}>
              Solo 80 sí/no firmados.
            </motion.p>
          </Lado>
        </div>
      </motion.div>

      <Rotulo texto="Ejemplo · 40 solicitudes de prueba" />

      <SelloFinal beat={3} desde={{ x: CARTA.der + 120, y: CARTA.y + 180 }} pie={<PieContador />} fuente={<FuenteMarino>{FUENTE_FORTINET}</FuenteMarino>} />
    </div>
  );
}

export const cierreB: Escena = {
  id: "cierre-b",
  momento: "cierre",
  nombre: "Robar el servidor",
  tipo: "ui",
  beats: BEATS,
  Componente: CierreB,
  notas: [
    "En los tres minutos de este pitch ocurrieron más de un millón y medio de intentos de ciberataque en México.",
    "Con ARCO, si intentan robar las copias de los queretanos…",
    "…no van a encontrar documentos que robar.",
    "ARCO: verificar sin copiar. Somos Overfitters.",
  ],
};
