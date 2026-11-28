"use client";
/**
 * solucion-a · Terminal que da el Sí (híbrida).
 *
 * El lockup ARCO (el componente de marca, no un redibujo) entra y se va a la esquina. Una tarjeta sin
 * marca entra por abajo a una terminal; la pantalla dice «aprobado» en marino (el lado del banco, no
 * el verde de la firma). La pantalla crece y se vuelve el comprobante «Sí» firmado de la página de
 * inicio 3 (reimplementado a escala de lienzo en `comun.tsx`). Al final todo se va menos el «Sí», que
 * se encoge, y queda la frase con el número honesto: 0 documentos copiados.
 */
import { motion } from "motion/react";
import { ArcoLockup } from "@/components/brand/logo";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { Aprobado, Comprobante, MARINO, SiGigante, Tarjeta, Terminal } from "./comun";

const BEATS = [
  { dur: 1.2, hold: 1.2 }, // 0 · lockup
  { dur: 2.4, hold: 3.5 }, // 1 · tarjeta → terminal → aprobado
  { dur: 1.4, hold: 8 }, //   2 · la pantalla se vuelve el comprobante Sí
  { dur: 1.1, hold: 2.5 }, // 3 · el Sí se encoge; 0 documentos copiados
] as const;

// geometría (px del lienzo)
const TERM = { x: 700, y: 110, w: 520, h: 700 } as const;
const PANT = { x: TERM.x + 45, y: TERM.y + 45, w: 440, h: 300 } as const; // pantalla (dentro del borde de 5 px)
const COMP = { x: 440, y: 300, w: 1040, h: 480 } as const;

// el «Sí» del comprobante (abajo a la derecha) y adónde va al encogerse
const SI = { cx: COMP.x + COMP.w - 56 - 100, cy: COMP.y + COMP.h - 60 - 96 } as const;
const SI_FIN = { cx: 960, cy: 410, s: 0.72 } as const;

const aCaja = (c: Cuadro) => c.rampa(2, 0.2, 1.1, "inOut");

function SolucionA() {
  // lockup: centro → esquina
  const esquina = (c: Cuadro) => c.rampa(1, 0, 0.8, "inOut");
  const lo = useValor((c) => c.rampa(0, 0, 1.0));
  const ls = useValor((c) => mezcla(0.94, 1, c.rampa(0, 0, 1.2)) * mezcla(1, 0.3, esquina(c)));
  const lx = useValor((c) => mezcla(0, 96 + 114 - 960, esquina(c)));
  const ly = useValor((c) => mezcla(0, 96 + 57 - 540, esquina(c)));

  // terminal y tarjeta
  const to = useValor((c) => c.rampa(1, 0.2, 0.8) * (1 - c.rampa(2, 0, 0.5, "lineal")));
  const ty = useValor((c) => mezcla(40, 0, c.rampa(1, 0.2, 0.9)));
  const tarjetaY = useValor((c) => mezcla(420, 0, c.rampa(1, 0.5, 1.4, "inOut")));
  const tarjetaO = useValor((c) => c.rampa(1, 0.5, 0.8, "lineal") * (1 - c.rampa(2, 0, 0.4, "lineal")));
  const aprobado = useValor((c) => c.rampa(1, 1.5, 2.1) * (1 - c.rampa(2, 0, 0.25, "lineal")));
  const aprobadoS = useValor((c) => mezcla(0.88, 1, c.rampa(1, 1.5, 2.1)));

  // la pantalla crece hasta el tamaño del comprobante (placa vacía) y entra el contenido
  const placaO = useValor((c) => (c.p(2) > 0 ? 1 : 0) * (1 - c.rampa(2, 1.0, 1.3, "lineal")));
  const placaSx = useValor((c) => mezcla(PANT.w / COMP.w, 1, aCaja(c)));
  const placaSy = useValor((c) => mezcla(PANT.h / COMP.h, 1, aCaja(c)));
  const placaX = useValor((c) => mezcla(PANT.x + PANT.w / 2 - (COMP.x + COMP.w / 2), 0, aCaja(c)));
  const placaY = useValor((c) => mezcla(PANT.y + PANT.h / 2 - (COMP.y + COMP.h / 2), 0, aCaja(c)));
  const compO = useValor((c) => c.rampa(2, 0.95, 1.4, "lineal"));
  const resto = useValor((c) => 1 - c.rampa(3, 0, 0.45, "lineal"));
  const siO = useValor((c) => c.rampa(2, 1.0, 1.4, "lineal"));
  const siS = useValor((c) => mezcla(1.25, 1, c.rampa(2, 1.0, 1.4, "out")) * mezcla(1, SI_FIN.s, c.rampa(3, 0.15, 1.0, "inOut")));
  const siX = useValor((c) => mezcla(0, SI_FIN.cx - SI.cx, c.rampa(3, 0.15, 1.0, "inOut")));
  const siY = useValor((c) => mezcla(0, SI_FIN.cy - SI.cy, c.rampa(3, 0.15, 1.0, "inOut")));
  const frase = useValor((c) => c.rampa(3, 0.55, 1.1));
  const fraseY = useValor((c) => mezcla(24, 0, c.rampa(3, 0.55, 1.1)));
  const rotulo = useValor((c) => c.rampa(2, 1.0, 1.4, "lineal"));

  return (
    <div className="absolute inset-0 bg-background">
      {/* lockup */}
      <motion.div className="absolute top-[350px] left-[580px] h-[380px] w-[760px]" style={{ opacity: lo, scale: ls, x: lx, y: ly }}>
        <ArcoLockup className={`h-full w-full ${MARINO}`} />
      </motion.div>

      {/* la tarjeta va DETRÁS de la terminal: entra por la ranura de abajo */}
      <motion.div className="absolute" style={{ left: 960 - 95, top: TERM.y + TERM.h - 120, y: tarjetaY, opacity: tarjetaO }}>
        <div className="origin-top-left translate-x-[190px] rotate-90 text-foreground/70">
          <Tarjeta ancho={300} />
        </div>
      </motion.div>
      <motion.div className="absolute" style={{ left: TERM.x, top: TERM.y, opacity: to, y: ty }}>
        <Terminal
          pantalla={
            <motion.div className="h-full" style={{ opacity: aprobado, scale: aprobadoS }}>
              <Aprobado />
            </motion.div>
          }
        />
      </motion.div>

      {/* la pantalla crece y se vuelve el comprobante */}
      <motion.div
        className="absolute rounded-[40px] bg-muted"
        style={{ left: COMP.x, top: COMP.y, width: COMP.w, height: COMP.h, opacity: placaO, scaleX: placaSx, scaleY: placaSy, x: placaX, y: placaY }}
      />
      <motion.div className="absolute" style={{ left: COMP.x, top: COMP.y, opacity: compO }}>
        <Comprobante resto={resto} si={<span className="invisible block text-[240px] leading-[0.8]">Sí</span>} />
      </motion.div>
      <motion.div className="absolute grid h-[192px] w-[200px] place-items-center" style={{ left: SI.cx - 100, top: SI.cy - 96, opacity: siO, scale: siS, x: siX, y: siY }}>
        <SiGigante />
      </motion.div>

      <motion.p className="absolute inset-x-0 top-[540px] text-center text-[72px] leading-none font-semibold tracking-tight" style={{ opacity: frase, y: fraseY }}>
        0 documentos copiados
      </motion.p>

      <motion.div style={{ opacity: rotulo }}>
        <Rotulo />
      </motion.div>
    </div>
  );
}

export const solucionA: Escena = {
  id: "solucion-a",
  momento: "solucion",
  nombre: "Terminal que da el Sí",
  tipo: "hibrida",
  beats: BEATS,
  Componente: SolucionA,
  notas: [
    "Les presentamos ARCO.",
    "Funciona como una terminal bancaria: el comercio nunca se queda con tu cuenta, solo recibe un «aprobado» del banco.",
    "Con ARCO, cuando SEJUVE necesita validar que un joven tiene entre 18 y 29 años y vive en Querétaro, no pide documentos: consulta a la dependencia dueña del dato, con un fundamento legal registrado, y recibe solo un «sí» firmado.",
    "El documento nunca sale de su dueño.",
  ],
};
