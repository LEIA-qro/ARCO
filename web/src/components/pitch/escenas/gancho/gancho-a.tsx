"use client";
/**
 * gancho-a · Contador (datos).
 *
 * Negro. Un número gigante corre desde el primer clic a 10,274 intentos por segundo (Fortinet, México
 * 2024). A los 5 s se fija debajo «51,370 cada 5 segundos» y el número sigue corriendo: la escena se
 * queda ahí mientras habla el presentador.
 *
 * Todo sale del reloj: `c.desde(1)` (segundos reales desde el primer clic) para el contador y
 * `c.rampa(i, …)` para lo demás. Cero setState por cuadro.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Contador, Fuente } from "../../piezas";
import type { Escena } from "../../tipos";
import { A_LOS_5, FUENTE, MARCA_S, TASA, desdeClic } from "./comun";

const BEATS = [
  { dur: 0.8, hold: 0.6 }, // 0 · negro y el 0
  { dur: MARCA_S }, //        1 · corre el contador (encadena solo a los 5 s)
  { dur: 0.7, hold: 14 }, //  2 · «51,370 cada 5 segundos»; el contador sigue mientras se habla
] as const;

function GanchoA() {
  const go = useValor((c) => c.rampa(0, 0, 0.8));
  const etiqueta = useValor((c) => c.rampa(0, 0.2, 0.8));
  const marca = useValor((c) => c.rampa(2, 0, 0.5));
  const marcaY = useValor((c) => mezcla(16, 0, c.rampa(2, 0, 0.6)));
  const fuente = useValor((c) => c.rampa(0, 0.3, 0.8));

  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-x-0 top-[300px] flex flex-col items-center" style={{ opacity: go }}>
        <Contador tasa={TASA} desde={desdeClic} className="text-[260px] leading-none font-semibold tracking-[-0.04em]" />
      </motion.div>
      <motion.p className="absolute inset-x-0 top-[600px] text-center text-[44px] text-muted-foreground" style={{ opacity: etiqueta }}>
        intentos de ciberataque en México
      </motion.p>
      <motion.p className="absolute inset-x-0 top-[690px] text-center font-mono text-[40px] text-foreground" style={{ opacity: marca, y: marcaY }}>
        {A_LOS_5} <span className="text-signal">cada {MARCA_S} segundos</span>
      </motion.p>

      <motion.div style={{ opacity: fuente }}>
        <Fuente>{FUENTE}</Fuente>
      </motion.div>
    </div>
  );
}

export const ganchoA: Escena = {
  id: "gancho-a",
  momento: "gancho",
  nombre: "Contador",
  tipo: "datos",
  beats: BEATS,
  Componente: GanchoA,
  notas: [
    "(en silencio; clic para arrancar el contador)",
    "(2 s de silencio mirando el contador)",
    "En los cinco segundos que llevo aquí parado, en México ocurrieron más de 50 mil intentos de ciberataque. Y aun así, para inscribirnos a este hackathon, los cinco subimos identificación oficial, CURP y comprobante de domicilio en un PDF. Una pregunta: ¿cuántas copias de sus documentos tiene hoy el gobierno del estado? Nadie lo sabe. Y cada copia es una fuga esperando ocurrir.",
  ],
};
