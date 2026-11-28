"use client";
/**
 * solucion-h · Qué es ARCO · Anatomía de una consulta (datos).
 *
 * Una sola consulta, despiezada en sus cuatro partes reales, de arriba abajo sobre un mismo hilo:
 * la pregunta de sí o no con su finalidad, la política firmada que la autoriza, la respuesta firmada
 * y el registro en las dos bitácoras. Solo tipografía; ningún producto.
 *
 * Datos reales de `config/global_config.yaml`: finalidad `SEJUVE-JUVENTUDES-2026`, política
 * `POL-SEJUVE-RC-001`, predicado edad 18–29. El fundamento es el artículo de la LPDPPSO-Qro (nunca el
 * `legal_basis` crudo, que trae huecos). Las bitácoras guardan la decisión y un hash, no el sí.
 */
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "cn";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import type { Escena } from "../../tipos";
import { FUNDAMENTO, PREGUNTA_RC, Sello } from "./comun";
import { FINALIDAD, POLITICA, Si } from "./que-es";

const BEATS = [
  { dur: 1.2, hold: 4 }, // 0 · la pregunta y su finalidad
  { dur: 1.0, hold: 3 }, // 1 · la política que la autoriza
  { dur: 1.2, hold: 4 }, // 2 · la respuesta firmada
  { dur: 1.2, hold: 5 }, // 3 · las dos bitácoras
] as const;

const HILO = 430; // x del hilo
const YS = [200, 425, 650, 875] as const; // centro de cada parte
const TX = "3f9a1c7e";

function Parte({ i, nombre, children }: { i: number; nombre: string; children: ReactNode }) {
  const o = useValor((c) => c.rampa(i, 0.15, 0.8));
  const x = useValor((c) => mezcla(36, 0, c.rampa(i, 0.15, 0.8)));
  const nodo = useValor((c) => c.rampa(i, 0, 0.4));
  const y = YS[i];
  return (
    <>
      <motion.p className="absolute w-[290px] text-right text-[36px] leading-none text-muted-foreground" style={{ left: 96, top: y - 18, opacity: o }}>
        {nombre}
      </motion.p>
      <motion.span
        className={cn("absolute size-[28px] rounded-full ring-[10px] ring-background", i === 2 ? "bg-ok" : i === 3 ? "bg-foreground" : "bg-signal")}
        style={{ left: HILO - 14, top: y - 14, scale: nodo, opacity: nodo }}
      />
      <motion.div className="absolute flex h-[200px] flex-col justify-center" style={{ left: HILO + 70, top: y - 100, width: 1824 - HILO - 70, opacity: o, x }}>
        {children}
      </motion.div>
    </>
  );
}

function Bitacora({ de }: { de: string }) {
  return (
    <div>
      <p className="text-[44px] leading-none font-semibold tracking-tight">{de}</p>
      <p className="mt-4 font-mono text-[30px] leading-none text-muted-foreground">tx {TX} · permitida</p>
    </div>
  );
}

function SolucionH() {
  // el hilo baja hasta la parte que toca
  const hilo = useValor((c) => {
    let fin = 0;
    for (let i = 1; i < YS.length; i++) fin = mezcla(fin, YS[i] - YS[0], c.rampa(i, 0, 0.5, "inOut"));
    return fin / (YS[3] - YS[0]);
  });
  return (
    <div className="absolute inset-0 bg-background">
      <motion.span className="absolute w-[4px] origin-top rounded-full bg-muted-foreground/40" style={{ left: HILO - 2, top: YS[0], height: YS[3] - YS[0], scaleY: hilo }} />

      <Parte i={0} nombre="Pregunta">
        <p className="text-[84px] leading-none font-semibold tracking-[-0.03em]">{PREGUNTA_RC}</p>
        <p className="mt-6 text-[34px] leading-none text-muted-foreground">
          SEJUVE a Registro Civil · finalidad <span className="font-mono text-foreground">{FINALIDAD}</span>
        </p>
      </Parte>

      <Parte i={1} nombre="Política">
        <p className="font-mono text-[64px] leading-none font-medium tracking-tight">{POLITICA}</p>
        <p className="mt-6 text-[34px] leading-none text-muted-foreground">firmada · {FUNDAMENTO}</p>
      </Parte>

      <Parte i={2} nombre="Respuesta">
        <div className="flex items-center gap-12">
          <Si px={170} insignia={false} />
          <Sello />
        </div>
      </Parte>

      <Parte i={3} nombre="Bitácoras">
        <div className="flex gap-28">
          <Bitacora de="SEJUVE" />
          <Bitacora de="Registro Civil" />
        </div>
      </Parte>
    </div>
  );
}

export const solucionH: Escena = {
  id: "solucion-h",
  momento: "solucion",
  nombre: "Qué es ARCO · Anatomía de una consulta",
  tipo: "datos",
  beats: BEATS,
  Componente: SolucionH,
  notas: [
    "Les presentamos ARCO: Arquitectura de Resguardo y Consulta Oficial. Cuando SEJUVE necesita validar que un joven tiene entre 18 y 29 años, no pide documentos: le hace una pregunta de sí o no a la dependencia dueña del dato, con su finalidad.",
    "(clic) Una política firmada dice qué se puede preguntar y con qué fundamento. Lo que no está ahí, se rechaza.",
    "(clic) La respuesta es solo un sí, firmado. Como una terminal bancaria: el comercio no se queda con tu cuenta, recibe un aprobado.",
    "(clic) Y la consulta queda registrada en las dos dependencias. El expediente nunca sale de su dueño.",
  ],
};
