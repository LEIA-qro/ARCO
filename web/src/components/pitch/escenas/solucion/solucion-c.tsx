"use client";
/**
 * solucion-c · Viaja la pregunta (ui).
 *
 * La figura 1 de la página de inicio 1 (arco-wt/l1, inicio/figura), reimplementada a escala de lienzo
 * y gobernada por el reloj del pitch (allá corre con su propio `animate`): SEJUVE a la izquierda,
 * Registro Civil y CEA a la derecha con su expediente. Las dos preguntas cruzan A LA VEZ (el sistema
 * real pregunta en paralelo), cada una con su fundamento; en cada custodio se marca el renglón y
 * regresa un «Sí» firmado. Al final la cámara se acerca al expediente de Registro Civil: no se movió.
 *
 * Finanzas no sale aquí: su rechazo es el momento «bloqueo».
 */
import { BadgeCheck } from "lucide-react";
import { motion } from "motion/react";
import { useRef } from "react";
import { useCuadro, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { LIENZO, type Region } from "../../lienzo";
import { Camara, Rotulo, entreRegiones } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { Expediente, MARINO } from "./comun";

const BEATS = [
  { dur: 0.9, hold: 3 }, //   0 · SEJUVE, los custodios y las dos preguntas
  { dur: 1.8, hold: 2 }, //   1 · las preguntas cruzan con su fundamento; se marca el renglón
  { dur: 1.4, hold: 4 }, //   2 · regresan dos «Sí» firmados
  { dur: 1.6, hold: 3 }, //   3 · la cámara al expediente de Registro Civil
] as const;

const X0 = 560; // salida de las preguntas (borde de SEJUVE)
const X1 = 1180; // llegada (borde del custodio)
const FILAS = [
  { y: 330, sigla: "Registro Civil", pregunta: "¿18–29 años?", renglon: 2 },
  { y: 720, sigla: "CEA", pregunta: "¿Vive en Qro?", renglon: 4 },
] as const;
const HOJA = { x: 1610, w: 170, h: 210 } as const;

// encuadre final: Registro Civil y su expediente
const CERCA: Region = { x: 1150, y: 180, w: 720, h: 405 };
const encuadre = (c: Cuadro) => entreRegiones(LIENZO, CERCA, c.rampa(3, 0, 1.6, "inOut"));

const ida = (c: Cuadro) => c.rampa(1, 0, 1.2, "inOut");
const marca = (c: Cuadro, k: number) => c.rampa(1, 1.15 + k * 0.1, 1.5 + k * 0.1);
const vuelta = (c: Cuadro, k: number) => c.rampa(2, k * 0.15, 1.1 + k * 0.15, "inOut");

function Fila({ k }: { k: 0 | 1 }) {
  const f = FILAS[k];
  const pregX = useValor((c) => mezcla(0, X1 - X0 - 300, ida(c)));
  const pregO = useValor((c) => c.rampa(0, 0.3 + k * 0.15, 0.8 + k * 0.15) * (1 - c.rampa(1, 1.1, 1.4, "lineal")));
  const traza = useValor((c) => ida(c));
  const siX = useValor((c) => mezcla(X1 - X0 - 320, 0, vuelta(c, k)));
  const siO = useValor((c) => c.rampa(2, k * 0.15, k * 0.15 + 0.3, "lineal"));
  const verde = useValor((c) => vuelta(c, k));
  const marcaRef = useRef<SVGGElement>(null);
  const hechoRef = useRef<SVGPathElement>(null);
  useCuadro((c) => {
    const m = marca(c, k);
    marcaRef.current?.setAttribute("opacity", String(Math.sin(Math.PI * m) * 0.9));
    hechoRef.current?.setAttribute("opacity", String(c.rampa(1, 1.35 + k * 0.1, 1.7 + k * 0.1)));
  });
  return (
    <>
      {/* carril punteado y la traza de la pregunta */}
      <div className="absolute border-t-[4px] border-dotted border-border" style={{ left: X0, top: f.y - 2, width: X1 - X0 }} />
      <motion.div className="absolute h-[4px] origin-left bg-signal" style={{ left: X0, top: f.y - 2, width: X1 - X0, scaleX: traza }} />
      <motion.div className="absolute h-[4px] origin-right bg-ok" style={{ left: X0, top: f.y - 2, width: X1 - X0, scaleX: verde }} />
      <span className="absolute h-[64px] w-[6px] rounded-full bg-foreground" style={{ left: X1, top: f.y - 32 }} />

      {/* la pregunta viaja */}
      <motion.span
        className="absolute rounded-full border-[3px] border-signal bg-background px-7 py-3 text-[40px] leading-none font-medium whitespace-nowrap"
        style={{ left: X0 + 20, top: f.y - 100, x: pregX, opacity: pregO }}
      >
        {f.pregunta}
      </motion.span>

      {/* el sí regresa */}
      <motion.span
        className="absolute inline-flex items-center gap-3 rounded-full bg-ok/15 px-7 py-3 text-[44px] leading-none font-semibold whitespace-nowrap text-ok"
        style={{ left: X0 + 20, top: f.y + 24, x: siX, opacity: siO }}
      >
        <BadgeCheck className="size-[44px]" aria-hidden="true" />
        Sí · firmado
      </motion.span>

      {/* el custodio y su expediente, fijo */}
      <p className="absolute text-[56px] leading-none font-semibold tracking-tight" style={{ left: X1 + 50, top: f.y - 28 }}>
        {f.sigla}
      </p>
      <svg className="absolute overflow-visible" style={{ left: 0, top: 0 }} width={1} height={1} aria-hidden="true">
        <Expediente x={HOJA.x} y={f.y - HOJA.h / 2} w={HOJA.w} h={HOJA.h} renglon={f.renglon} marcaRef={marcaRef} hechoRef={hechoRef} />
      </svg>
    </>
  );
}

/** un solo rótulo para las dos preguntas: las dos viajan con fundamento */
function Fundamento() {
  const o = useValor((c) => c.rampa(1, 0.2, 0.7) * (1 - c.rampa(2, 0, 0.4, "lineal")));
  return (
    <motion.p className="absolute w-[620px] text-center text-[40px] leading-none text-signal" style={{ left: X0, top: (FILAS[0].y + FILAS[1].y) / 2 - 20, opacity: o }}>
      con fundamento legal
    </motion.p>
  );
}

function SolucionC() {
  const entra = useValor((c) => c.rampa(0, 0, 0.6));
  const caption = useValor((c) => c.rampa(3, 1.1, 1.6));
  return (
    <div className="absolute inset-0 overflow-hidden bg-background">
      <Camara region={encuadre}>
        <motion.div className="absolute inset-0" style={{ opacity: entra }}>
          {/* SEJUVE con su corchete hacia los dos carriles */}
          <p className={`absolute text-[88px] leading-none font-semibold tracking-tight ${MARINO}`} style={{ left: 96, top: 480 }}>
            SEJUVE
          </p>
          <div className="absolute w-[6px] rounded-full bg-foreground" style={{ left: X0 - 6, top: FILAS[0].y - 40, height: FILAS[1].y - FILAS[0].y + 80 }} />
          <Fundamento />
          <Fila k={0} />
          <Fila k={1} />
        </motion.div>
      </Camara>
      <motion.p className="absolute inset-x-0 top-[800px] text-center text-[64px] leading-none font-semibold tracking-tight" style={{ opacity: caption }}>
        El acta no salió de Registro Civil.
      </motion.p>
      <Rotulo />
    </div>
  );
}

export const solucionC: Escena = {
  id: "solucion-c",
  momento: "solucion",
  nombre: "Viaja la pregunta",
  tipo: "ui",
  beats: BEATS,
  Componente: SolucionC,
  notas: [
    "Les presentamos ARCO. Funciona como una terminal bancaria: el comercio nunca se queda con tu cuenta, solo recibe un «aprobado». Con ARCO, cuando SEJUVE necesita validar que un joven tiene entre 18 y 29 años y vive en Querétaro, no pide documentos…",
    "…consulta a la dependencia dueña del dato, con un fundamento legal registrado…",
    "…y recibe solo un «sí» firmado.",
    "El documento nunca sale de su dueño.",
  ],
};
