"use client";
/**
 * solucion-e · Banco contra ARCO (híbrida).
 *
 * Pantalla partida con la misma geometría a los dos lados: a la izquierda comercio → banco, a la
 * derecha SEJUVE → Registro Civil. Las dos preguntas salen a la vez y las dos respuestas regresan a la
 * vez: «aprobado» (neutro, es el banco) y «sí · firmado» (verde: la firma es de ARCO).
 */
import { BadgeCheck, Building2, Landmark, Store } from "lucide-react";
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { ArcoLockup } from "@/components/brand/logo";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import type { Cuadro, Escena } from "../../tipos";
import { Banco, MARINO } from "./comun";

const BEATS = [
  { dur: 1.0, hold: 4 }, //   0 · los dos lados
  { dur: 1.0 }, //            1 · las dos preguntas salen a la vez (encadena)
  { dur: 1.4, hold: 6 }, //   2 · las dos respuestas regresan
] as const;

const Y = 460;
const LADOS = [
  { a: 270, b: 730 },
  { a: 1190, b: 1650 },
] as const;
const MEDIO = 110;

const ida = (c: Cuadro) => c.rampa(1, 0, 1.0, "inOut");
const vuelta = (c: Cuadro) => c.rampa(2, 0, 1.0, "out");

function Nodo({ x, icono, nombre, marino }: { x: number; icono: ReactNode; nombre: string; marino?: boolean }) {
  return (
    <div className="absolute w-[400px] text-center" style={{ left: x - 200, top: Y - 110 }}>
      <div className={`grid h-[220px] place-items-center ${marino ? MARINO : "text-foreground/80"}`}>{icono}</div>
      <p className="mt-6 text-[48px] leading-none font-semibold tracking-tight">{nombre}</p>
    </div>
  );
}

function Flujo({ lado, respuesta }: { lado: 0 | 1; respuesta: ReactNode }) {
  const { a, b } = LADOS[lado];
  const x0 = a + MEDIO;
  const x1 = b - MEDIO;
  const linea = useValor((c) => c.rampa(0, 0.3, 0.9, "inOut"));
  const punto = useValor((c) => mezcla(x0, x1, ida(c)));
  const puntoO = useValor((c) => (ida(c) > 0 && ida(c) < 1 ? 1 : 0));
  const resp = useValor((c) => mezcla((x1 - x0) / 2, 0, vuelta(c)));
  const respO = useValor((c) => c.rampa(2, 0, 0.3, "lineal"));
  const pulso = useValor((c) => 1 + 0.08 * Math.sin(Math.PI * c.rampa(2, 0.9, 1.4, "lineal")));
  return (
    <>
      <motion.div className="absolute h-[6px] origin-left rounded-full bg-muted-foreground/40" style={{ left: x0, top: Y - 3, width: x1 - x0, scaleX: linea }} />
      <motion.span className="absolute size-[28px] rounded-full bg-signal" style={{ left: -14, top: Y - 14, x: punto, opacity: puntoO }} />
      <motion.div className="absolute grid w-[480px] place-items-center" style={{ left: (x0 + x1) / 2 - 240, top: Y + 260, x: resp, opacity: respO, scale: pulso }}>
        {respuesta}
      </motion.div>
    </>
  );
}

function SolucionE() {
  const entra = useValor((c) => c.rampa(0, 0, 0.7));
  const entraY = useValor((c) => mezcla(20, 0, c.rampa(0, 0, 0.7)));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-0" style={{ opacity: entra, y: entraY }}>
        <div className="absolute top-[120px] bottom-[120px] left-[958px] w-[4px] rounded-full bg-border" />

        <p className="absolute text-[44px] leading-none font-medium text-muted-foreground" style={{ left: 96, top: 154 }}>
          Terminal bancaria
        </p>
        <div className="absolute h-[96px] w-[192px]" style={{ left: 1056, top: 128 }}>
          <ArcoLockup className={`h-full w-full ${MARINO}`} />
        </div>

        <Nodo x={LADOS[0].a} icono={<Store className="size-[200px]" strokeWidth={1.25} />} nombre="Comercio" />
        <Nodo x={LADOS[0].b} icono={<Banco ancho={200} />} nombre="Banco" />
        <Nodo x={LADOS[1].a} icono={<Building2 className="size-[200px]" strokeWidth={1.25} />} nombre="SEJUVE" marino />
        <Nodo x={LADOS[1].b} icono={<Landmark className="size-[200px]" strokeWidth={1.25} />} nombre="Registro Civil" marino />
      </motion.div>

      <Flujo lado={0} respuesta={<span className="rounded-full border-[3px] border-border bg-muted px-8 py-4 text-[44px] leading-none font-semibold whitespace-nowrap">aprobado</span>} />
      <Flujo
        lado={1}
        respuesta={
          <span className="inline-flex items-center gap-3 rounded-full bg-ok/15 px-8 py-4 text-[44px] leading-none font-semibold whitespace-nowrap text-ok">
            <BadgeCheck className="size-[44px]" aria-hidden="true" />
            sí · firmado
          </span>
        }
      />
    </div>
  );
}

export const solucionE: Escena = {
  id: "solucion-e",
  momento: "solucion",
  nombre: "Banco contra ARCO",
  tipo: "hibrida",
  beats: BEATS,
  Componente: SolucionE,
  notas: [
    "Les presentamos ARCO. Funciona como una terminal bancaria: el comercio nunca se queda con tu cuenta…",
    "(clic) …solo recibe un «aprobado» del banco. Con ARCO, SEJUVE no pide documentos: consulta a la dependencia dueña del dato, con un fundamento legal registrado…",
    "…y recibe solo un «sí» firmado. El documento nunca sale de su dueño.",
  ],
};
