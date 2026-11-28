"use client";
/**
 * cierre-a · Contador frente al 0 (datos).
 *
 * Vuelve el contador del gancho, que nunca se detuvo: desde la esquina crece al centro con su valor
 * REAL para este segundo del pitch (10,274 × segundos; a las 2:50 ≈ 1.75 M). Con «no van a encontrar
 * documentos que robar» se corre a la izquierda y a su lado aparece un 0 quieto. El 0 se vuelve el
 * sello: de su centro crece el marino y queda el lockup. El contador sigue corriendo, chico, bajo el
 * logo durante las preguntas (ARCO no detiene intentos; quita lo que se puede robar). Cuatro segundos
 * después, sin clic, la marca se corre un poco a la izquierda y entra el QR de la web: ese es el cuadro
 * que se queda.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Contador, Fuente } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { FUENTE_FORTINET, PieContador, SelloFinal, TASA, segundosPitch } from "./comun";

const BEATS = [
  { dur: 1.2, hold: 1.5 }, // 0 · el contador vuelve al centro
  { dur: 1.2, hold: 1.5 }, // 1 · a su lado, el 0
  { dur: 1.6 }, //            2 · el 0 se vuelve el sello: lockup (encadena solo)
  { dur: 1.4, delay: 4, hold: 4 }, // 3 · 4 s quieto; la marca se corre y entra el QR de la web
] as const;

/** centro del 0 (de ahí crece el sello) */
const CERO = { x: 1440, y: 430 } as const;

function CierreA() {
  // el contador: de la esquina (donde lo dejó el gancho) al centro, y luego a la columna izquierda
  const vuelve = (c: Cuadro) => c.rampa(0, 0, 1.1, "inOut");
  const lado = (c: Cuadro) => c.rampa(1, 0, 1.0, "inOut");
  const cx = useValor((c) => mezcla(mezcla(700, 0, vuelve(c)), -480, lado(c)));
  const cy = useValor((c) => mezcla(-330, 0, vuelve(c)));
  const cs = useValor((c) => mezcla(0.22, 1, vuelve(c)) * mezcla(1, 0.6, lado(c)));
  const co = useValor((c) => c.rampa(0, 0, 0.5, "lineal"));
  const etiqueta = useValor((c) => c.rampa(0, 0.7, 1.2) * (1 - c.rampa(1, 0, 0.3, "lineal")));
  const etiquetaLado = useValor((c) => c.rampa(1, 0.6, 1.2));
  const cero = useValor((c) => c.rampa(1, 0.35, 1.0));
  const ceroS = useValor((c) => mezcla(0.9, 1, c.rampa(1, 0.35, 1.0)));
  const fuente = useValor((c) => c.rampa(0, 0.5, 1.0) * (1 - c.rampa(2, 0, 0.3, "lineal")));

  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-x-0 top-[310px] flex justify-center" style={{ x: cx, y: cy, scale: cs, opacity: co }}>
        <Contador tasa={TASA} desde={segundosPitch} className="text-[240px] leading-none font-semibold tracking-[-0.04em]" />
      </motion.div>
      <motion.p className="absolute inset-x-0 top-[600px] text-center text-[48px] text-muted-foreground" style={{ opacity: etiqueta }}>
        intentos de ciberataque en México
      </motion.p>

      {/* la pareja: intentos | documentos que robar */}
      <motion.p className="absolute top-[560px] left-[96px] w-[768px] text-center text-[44px] leading-tight text-muted-foreground" style={{ opacity: etiquetaLado }}>
        intentos de ciberataque
      </motion.p>
      <motion.div className="absolute top-[310px] left-[1056px] flex w-[768px] justify-center" style={{ opacity: cero, scale: ceroS }}>
        <span className="text-[240px] leading-none font-semibold tracking-[-0.04em] tabular-nums">0</span>
      </motion.div>
      <motion.p className="absolute top-[560px] left-[1056px] w-[768px] text-center text-[44px] leading-tight text-muted-foreground" style={{ opacity: etiquetaLado }}>
        documentos que robar
      </motion.p>

      <motion.div style={{ opacity: fuente }}>
        <Fuente>{FUENTE_FORTINET}</Fuente>
      </motion.div>

      <SelloFinal beat={2} qr={3} desde={CERO} pie={<PieContador />} fuente={<Fuente sobre="marino">{FUENTE_FORTINET}</Fuente>} />
    </div>
  );
}

export const cierreA: Escena = {
  id: "cierre-a",
  momento: "cierre",
  nombre: "Contador frente al 0",
  tipo: "datos",
  beats: BEATS,
  Componente: CierreA,
  notas: [
    "En los tres minutos de este pitch ocurrieron más de un millón y medio de intentos de ciberataque en México.",
    "Con ARCO, si intentan robar las copias de los queretanos… no van a encontrar documentos que robar.",
    "ARCO: verificar sin copiar. Somos Overfitters.",
    "(Sin clic: a los 4 s entra el QR.) La web está en arco-mexico.site. Preguntas.",
  ],
};
