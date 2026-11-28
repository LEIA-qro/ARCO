"use client";
/**
 * cierre-c · Rima sobre el mapa (mundo).
 *
 * El mapa compartido (MapaPitch) parte del resumen en la zona de las sedes (las tres consultas ya
 * resueltas) y la cámara abre de vuelta al estado completo, el encuadre del arranque. El contador del
 * gancho regresa al cielo con su valor real. Sobre la capital, «+0 copias»: ARCO no borra las copias
 * que ya existen, evita las nuevas. Al final el marino cubre el mapa casi del todo (se adivina el
 * estado debajo) y queda el lockup con el contador corriendo, chico.
 *
 * Desvío honesto: las «cuatro pilas de copias» de la idea viven en el plano continuo del equipo 4 y
 * no existen en el mapa compartido; dibujarlas aquí sería pintar el estado fuera del módulo del mapa.
 * Queda una sola marca «+0 copias» anclada a la capital.
 */
import { motion } from "motion/react";
import { T_QUIETO } from "@/components/mapa";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { CREDITO_MAPA, Contador, Fuente, MapaPitch, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { FUENTE_FORTINET, PieContador, SelloFinal, TASA, segundosPitch } from "./comun";

const BEATS = [
  { dur: 2.6, hold: 1 }, //   0 · la cámara abre al estado; el contador vuelve al cielo
  { dur: 1.0, hold: 1.5 }, // 1 · +0 copias sobre la capital
  { dur: 1.6, hold: 4 }, //   2 · sello sobre el mapa
] as const;

/**
 * Del API pública del mapa solo sale T_QUIETO (= resumen + 0.6). En guion.ts la cámara deja la zona
 * en resumen + 1.6 y llega al estado 2.2 s después: estado = T_QUIETO + 3.2.
 */
const T_ESTADO = T_QUIETO + 3.2;

function instanteMapa(c: Cuadro): number {
  return mezcla(T_QUIETO, T_ESTADO, c.rampa(0, 0, 2.6, "lineal"));
}

/**
 * Un punto del estado en su encuadre (px del lienzo; medido en captura de la maqueta neon con esta zona):
 * dentro del borde poniente, junto a SEJUVE, sin tapar ningún rótulo.
 */
const CAPITAL = { x: 776, y: 738 } as const;

function CierreC() {
  // al entrar el sello se apaga todo lo de encima del mapa: bajo el marino solo se adivina el estado
  const fuera = (c: Cuadro) => 1 - c.rampa(2, 0, 0.4, "lineal");
  const cont = useValor((c) => c.rampa(0, 0.6, 1.8) * fuera(c));
  const contY = useValor((c) => mezcla(40, 0, c.rampa(0, 0.6, 1.9)));
  const marca = useValor((c) => c.rampa(1, 0, 0.7) * fuera(c));
  const linea = useValor((c) => c.rampa(1, 0, 0.6) * fuera(c));
  const rotulo = useValor(fuera);
  const fuente = useValor((c) => c.rampa(0, 0.8, 1.6) * (1 - c.rampa(2, 0, 0.3, "lineal")));
  return (
    <div className="absolute inset-0 bg-background">
      <MapaPitch
        instante={instanteMapa}
        zona={(w, h) => ({ x0: 300, x1: w - 300, y0: 380, y1: h - 110 })}
        fondo={<div className="pointer-events-none absolute inset-x-0 top-0 h-[420px] bg-gradient-to-b from-background via-background/85 to-transparent" />}
        atribucion={false}
      />

      {/* el contador en el cielo */}
      <motion.div className="absolute inset-x-0 top-[96px] flex flex-col items-center" style={{ opacity: cont, y: contY }}>
        <Contador tasa={TASA} desde={segundosPitch} className="text-[160px] leading-none font-semibold tracking-[-0.04em]" />
        <p className="mt-4 text-[44px] leading-none text-muted-foreground">intentos de ciberataque en México</p>
      </motion.div>

      {/* +0 sobre la capital */}
      <motion.svg className="pointer-events-none absolute inset-0" width="1920" height="1080" style={{ opacity: linea }} aria-hidden="true">
        <circle cx={CAPITAL.x} cy={CAPITAL.y} r={14} className="fill-none stroke-foreground" strokeWidth={4} />
        <path d={`M${CAPITAL.x - 12} ${CAPITAL.y - 8} L${CAPITAL.x - 130} ${CAPITAL.y - 110} H${CAPITAL.x - 170}`} className="fill-none stroke-foreground" strokeWidth={3} />
      </motion.svg>
      <motion.p className="absolute text-[72px] leading-none font-semibold tracking-tight" style={{ right: 1920 - (CAPITAL.x - 186), top: CAPITAL.y - 148, opacity: marca }}>
        +0 <span className="text-[44px] font-normal text-muted-foreground">copias</span>
      </motion.p>

      <motion.div style={{ opacity: rotulo }}>
        <Rotulo />
      </motion.div>
      {/* el rótulo va a la izquierda: la cifra y el mapa, juntos a la derecha; bajo el sello (marino al 95 %) se apagan */}
      <Fuente esquina="abajo-derecha" lineas={[{ texto: "Fortinet FortiGuard Labs, México 2024", opacidad: fuente }, { texto: CREDITO_MAPA, opacidad: rotulo }]} />

      <SelloFinal beat={2} desde={CAPITAL} opacidad={0.95} pie={<PieContador />} fuente={<Fuente sobre="marino">{FUENTE_FORTINET}</Fuente>} />
    </div>
  );
}

export const cierreC: Escena = {
  id: "cierre-c",
  momento: "cierre",
  nombre: "Rima sobre el mapa",
  tipo: "mundo",
  beats: BEATS,
  Componente: CierreC,
  notas: [
    "En los tres minutos de este pitch ocurrieron más de un millón y medio de intentos de ciberataque en México.",
    "Con ARCO, si intentan robar las copias de los queretanos… no van a encontrar documentos que robar.",
    "ARCO: verificar sin copiar. Somos Overfitters.",
  ],
};
