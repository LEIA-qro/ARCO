"use client";
/**
 * solucion-j · Qué es ARCO · Como una terminal bancaria (datos).
 *
 * La analogía del guion, hecha diagrama tipográfico: dos renglones con la misma geometría. Arriba, en
 * gris, comercio y banco: sale una pregunta, vuelve «aprobado», la cuenta se queda en el banco. Abajo,
 * en tinta, SEJUVE y Registro Civil: sale una pregunta, vuelve un sí firmado, el acta se queda.
 *
 * Sin tarjetas ni terminales dibujadas (Felipe las descartó en solucion-b/c/d): solo palabras, una
 * línea y un punto. Se distingue de solucion-e (pantalla partida con iconos) en que los dos casos se
 * leen uno debajo del otro, término a término.
 */
import { Lock } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "cn";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import type { Cuadro, Escena } from "../../tipos";
import { Si, Viajero } from "./que-es";

const BEATS = [
  { dur: 2.8, hold: 4 }, // 0 · comercio y banco: pregunta, aprobado, la cuenta se queda
  { dur: 1.0, hold: 2 }, // 1 · debajo, SEJUVE y Registro Civil
  { dur: 2.4, hold: 6 }, // 2 · pregunta, sí firmado, el acta se queda
] as const;

const X0 = 96;
const X1 = 1824;
const LINEA = { x0: 620, x1: 1240 };

interface PropsRenglon {
  y: number;
  quien: string;
  dueno: string;
  seQueda: string;
  respuesta: ReactNode;
  /** beat y segundo en que entran los nombres, y beat y segundo en que corre la consulta */
  entra: (c: Cuadro) => number;
  ida: (c: Cuadro) => number;
  vuelta: (c: Cuadro) => number;
  llega: (c: Cuadro) => number;
  arco?: boolean;
}

function Renglon({ y, quien, dueno, seQueda, respuesta, entra, ida, vuelta, llega, arco }: PropsRenglon) {
  const o = useValor(entra);
  const dy = useValor((c) => mezcla(24, 0, entra(c)));
  const linea = useValor((c) => Math.min(1, ida(c) * 1.6));
  const queda = useValor((c) => (vuelta(c) > 0 ? 1 : 0) * Math.min(1, vuelta(c) * 3));
  const resp = useValor(llega);
  const respY = useValor((c) => mezcla(18, 0, llega(c)));
  return (
    <>
      <motion.div className={cn("absolute inset-0", !arco && "text-muted-foreground")} style={{ opacity: o, y: dy }}>
        <p className="absolute text-[80px] leading-none font-semibold tracking-[-0.03em]" style={{ left: X0, top: y - 40 }}>
          {quien}
        </p>
        <p className="absolute text-right text-[80px] leading-none font-semibold tracking-[-0.03em]" style={{ right: 1920 - X1, top: y - 40 }}>
          {dueno}
        </p>
      </motion.div>
      <motion.div className="absolute h-[4px] origin-left rounded-full bg-muted-foreground/40" style={{ left: LINEA.x0, top: y - 2, width: LINEA.x1 - LINEA.x0, scaleX: linea }} />
      <Viajero x0={LINEA.x0} x1={LINEA.x1} y={y} prog={ida} tono={arco ? "pregunta" : "neutro"} />
      <Viajero x0={LINEA.x1} x1={LINEA.x0} y={y} prog={vuelta} tono={arco ? "si" : "neutro"} />
      {/* lo que no se mueve, bajo su dueño */}
      <motion.p className={cn("absolute flex items-center gap-4 text-[40px] leading-none", arco ? "text-foreground" : "text-muted-foreground")} style={{ right: 1920 - X1, top: y + 70, opacity: queda }}>
        <Lock className="size-[36px]" aria-hidden="true" />
        {seQueda}
      </motion.p>
      {/* lo único que vuelve */}
      <motion.div className="absolute flex justify-center" style={{ left: LINEA.x0, width: LINEA.x1 - LINEA.x0, bottom: 1080 - y + 34, opacity: resp, y: respY }}>
        {respuesta}
      </motion.div>
    </>
  );
}

function SolucionJ() {
  return (
    <div className="absolute inset-0 bg-background">
      <Renglon
        y={350}
        quien="Comercio"
        dueno="Banco"
        seQueda="tu cuenta"
        respuesta={<span className="text-[72px] leading-none font-semibold tracking-tight text-muted-foreground">aprobado</span>}
        entra={(c) => c.rampa(0, 0, 0.7)}
        ida={(c) => c.rampa(0, 0.7, 1.6, "inOut")}
        vuelta={(c) => c.rampa(0, 1.7, 2.5, "inOut")}
        llega={(c) => c.rampa(0, 2.4, 2.8)}
      />

      <Renglon
        y={770}
        arco
        quien="SEJUVE"
        dueno="Registro Civil"
        seQueda="tu acta"
        respuesta={<Si px={150} />}
        entra={(c) => c.rampa(1, 0.2, 1.0)}
        ida={(c) => c.rampa(2, 0.2, 1.1, "inOut")}
        vuelta={(c) => c.rampa(2, 1.2, 2.0, "inOut")}
        llega={(c) => c.rampa(2, 1.9, 2.4)}
      />
    </div>
  );
}

export const solucionJ: Escena = {
  id: "solucion-j",
  momento: "solucion",
  nombre: "Qué es ARCO · Como una terminal bancaria",
  tipo: "datos",
  beats: BEATS,
  Componente: SolucionJ,
  notas: [
    "Les presentamos ARCO: Arquitectura de Resguardo y Consulta Oficial. Funciona como una terminal bancaria: el comercio nunca se queda con tu cuenta, solo recibe un «aprobado» del banco.",
    "(clic) Con ARCO, cuando SEJUVE necesita validar que un joven tiene entre 18 y 29 años y vive en Querétaro, no pide documentos:",
    "consulta a la dependencia dueña del dato y recibe solo un sí firmado. El expediente nunca sale de su dueño.",
  ],
};
