"use client";
/**
 * consulta-e · Lo que va a salir (ui).
 *
 * Antes del clic, qué sale hacia cada custodio y qué se le pregunta; después, lo que regresa. El
 * bloque «Lo que va a salir» que nombra la idea ya no existe en el producto: aquí se arma con la MISMA
 * fuente que usa el resultado real para su línea «Se envió solo la CURP, cifrada.» (los
 * `subject_fields` de la política firmada en CONFIG_FIRMADA) y con las preguntas del resultado real.
 * Al final se monta el resultado REAL (`VerifyResult`) y su línea dice lo mismo que se anunció.
 *
 * Una fila por custodio: [lo que sale] → [custodio] → [la pregunta, que se vuelve «sí»]. Las dos filas
 * corren a la vez: el producto pregunta a los dos en paralelo.
 */
import { motion } from "motion/react";
import { useMemo } from "react";
import { Check } from "lucide-react";
import { VerifyResult } from "@/components/panel/verificar/verify-view";
import { CONFIG_FIRMADA } from "@/lib/arco/config-firmada";
import { nodeLabel } from "@/lib/arco/labels";
import { useDiscreto, useEscena, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { PuertoUI, Rotulo, controladorVerificar, DATOS_PRUEBA, siFirmado, PROGRAMA_SEJUVE } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { Capa, CeroDocumentos, SIN_RUIDO } from "./comun";

const BEATS = [
  { dur: 1.2, hold: 1 }, //   0 · lo que sale hacia cada uno
  { dur: 2.6, hold: 1 }, //   1 · (clic en Verificar) las dos salen a la vez; vuelven los dos sí
  { dur: 1.0, hold: 1 }, //   2 · el resultado real dice lo mismo
  { dur: 1.4, hold: 2 }, //   3 · documentos copiados: 0
] as const;

type Custodio = "registro_civil" | "cea";
const CAMPO: Record<"curp" | "cuenta_cea", string> = { curp: "la CURP", cuenta_cea: "la cuenta CEA" };
/** las preguntas del resultado real (verify-view.tsx, ASK), en corto */
const PREGUNTA: Record<Custodio, string> = { registro_civil: "¿tiene entre 18 y 29 años?", cea: "¿cuenta activa en Querétaro?" };

/** lo que sale hacia el custodio según la política firmada del programa (igual que `enviado()`) */
function sale(custodio: Custodio): string {
  const p = CONFIG_FIRMADA.policies.find((x) => x.custodian === custodio && x.purpose_code === PROGRAMA_SEJUVE);
  return p ? `${p.subject_fields.map((f) => CAMPO[f]).join(" y ")}, cifrada` : "—";
}

/** s del beat 1 en que vuelve cada sí (las dos salen a la vez en 0.2 s) */
const VUELVE: Record<Custodio, number> = { registro_civil: 1.6, cea: 1.9 };

const COL = { sale: ZONA.margen, flecha1: 720, custodio: 830, flecha2: 1165, pregunta: 1250 } as const;

function Fila({ custodio, y }: { custodio: Custodio; y: number }) {
  const entra = useValor((c) => c.rampa(0, custodio === "cea" ? 0.25 : 0, custodio === "cea" ? 0.95 : 0.7));
  // el sobre viaja a la vez en las dos filas
  const ida = useValor((c) => mezcla(COL.flecha1 - 10, COL.custodio - 50, c.rampa(1, 0.2, 0.9, "inOut")));
  const sobre = useValor((c) => (c.p(1) > 0 ? 1 - c.rampa(1, 0.8, 1.0, "lineal") : 0));
  const preguntaO = useValor((c) => 1 - c.rampa(1, VUELVE[custodio] - 0.15, VUELVE[custodio], "lineal"));
  const siO = useValor((c) => c.rampa(1, VUELVE[custodio], VUELVE[custodio] + 0.3, "lineal"));
  const siS = useValor((c) => mezcla(0.7, 1, c.rampa(1, VUELVE[custodio], VUELVE[custodio] + 0.4)));
  const fuera = useValor((c) => 1 - c.rampa(2, 0, 0.4, "lineal"));
  return (
    <motion.div className="absolute inset-x-0" style={{ top: y, opacity: fuera }}>
      <motion.div className="relative h-[120px]" style={{ opacity: entra }}>
        <p className="absolute text-[52px] leading-[120px] font-semibold tracking-tight" style={{ left: COL.sale }}>
          {sale(custodio)}
        </p>
        <span className="absolute top-[58px] h-1 w-[80px] rounded-full bg-signal" style={{ left: COL.flecha1 }} aria-hidden="true" />
        <motion.span className="absolute top-[42px] size-9 rotate-45 rounded-[6px] border-4 border-signal bg-background" style={{ left: 0, x: ida, opacity: sobre }} aria-hidden="true" />
        <p className="absolute text-[44px] leading-[120px] font-medium" style={{ left: COL.custodio }}>
          {nodeLabel(custodio)}
        </p>
        <span className="absolute top-[58px] h-1 w-[56px] rounded-full bg-muted-foreground/60" style={{ left: COL.flecha2 }} aria-hidden="true" />
        <motion.p className="absolute text-[40px] leading-[120px] text-muted-foreground" style={{ left: COL.pregunta, opacity: preguntaO }}>
          {PREGUNTA[custodio]}
        </motion.p>
        <motion.p className="absolute flex h-[120px] items-center gap-5 text-[56px] font-semibold text-ok" style={{ left: COL.pregunta, opacity: siO, scale: siS, transformOrigin: "0% 50%" }}>
          <span className="grid size-16 place-items-center rounded-full bg-ok text-background">
            <Check className="size-10" strokeWidth={3} />
          </span>
          sí, firmado
        </motion.p>
      </motion.div>
    </motion.div>
  );
}

function Resultado() {
  const { reloj } = useEscena();
  const firmado = useMemo(() => reloj.cuadro.ahora, [reloj]);
  const listo = useDiscreto((c) => c.p(2) > 0);
  const c = useMemo(
    () => controladorVerificar({ folio: DATOS_PRUEBA.folio, curp: DATOS_PRUEBA.curp, cuenta: DATOS_PRUEBA.cuenta, filas: { registro_civil: siFirmado("registro_civil", firmado), cea: siFirmado("cea", firmado + 300) } }),
    [firmado],
  );
  if (!listo) return null;
  return (
    <Capa o={(q) => q.rampa(2, 0.3, 0.9, "lineal") * (1 - 0.9 * q.rampa(3, 0, 0.5, "lineal"))}>
      <PuertoUI nombre="resultado-e" x={360} y={200} ancho={1200} alto={700} escala={2.2} claseContenido={SIN_RUIDO}>
        <VerifyResult c={c} compact />
      </PuertoUI>
    </Capa>
  );
}

function ConsultaE() {
  return (
    <div className="absolute inset-0 bg-background">
      <Fila custodio="registro_civil" y={330} />
      <Fila custodio="cea" y={560} />
      <Resultado />
      <CeroDocumentos late={3} grande aparece={(q) => q.rampa(3, 0.1, 0.6)} className="absolute inset-0 flex items-baseline justify-center gap-10 pt-[440px]" />
      <Rotulo />
    </div>
  );
}

export const consultaE: Escena = {
  id: "consulta-e",
  momento: "consulta",
  nombre: "Lo que va a salir",
  tipo: "ui",
  beats: BEATS,
  Componente: ConsultaE,
  notas: [
    "La funcionaria de SEJUVE captura el folio. Hacia cada dependencia sale solo un identificador, cifrado.",
    "(clic) La consulta viaja cifrada a Registro Civil y a la CEA… cumple en segundos.",
    "Y la pantalla real de Verificar dice exactamente eso.",
    "Documentos copiados: cero.",
  ],
};
