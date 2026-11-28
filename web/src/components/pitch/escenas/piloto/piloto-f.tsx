"use client";
/**
 * piloto-f · Mapa teñido (mundo).
 *
 * El estado completo en el mapa compartido, con «Piloto · 90 días» al lado. Se tiñe de azul ENTERO,
 * parejo, y a su lado sube «21.3 %» con «de los queretanos tiene de 18 a 29 años» y su fuente (la voz
 * dice «más de 1 de cada 5»; repetirlo en pantalla debajo del 21.3 % sobraba).
 *
 * Versión honesta de la idea: teñir uno de cada cinco municipios mentiría sobre cómo se reparte la
 * población (la cifra es estatal; no dice dónde viven). Por eso el tinte es uniforme sobre todo el
 * estado. Y no se dibuja el estado: el tinte es una capa con `mix-blend-mode` entre la placa y las
 * marcas (`color-dodge` en oscuro: aclara lo que ya tiene luz y deja el negro en negro; `color-burn` en
 * claro: oscurece lo que ya tiene tono y deja el blanco en blanco). Una máscara la apaga detrás del texto.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Cifra, Fuente, MapaPitch } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { FUENTE_JOVENES, JOVENES } from "./comun";

const BEATS = [
  { dur: 1.2, hold: 1 }, //  0 · el estado completo
  { dur: 1.6, hold: 2.5 }, // 1 · se tiñe y sube 21.3 %
] as const;

const instanteMapa = (c: Cuadro) => mezcla(0.4, 1.0, c.rampa(0, 0, 1.2, "lineal"));
const COL = { x: ZONA.margen, w: 760 } as const;

function PilotoF() {
  const entra = useValor((c) => c.rampa(0, 0, 1.0));
  const titulo = useValor((c) => c.rampa(0, 0.4, 1.1) * (1 - c.rampa(1, 0, 0.35, "lineal")));
  const tinte = useValor((c) => c.rampa(1, 0, 1.2, "inOut"));
  const cifra = useValor((c) => c.rampa(1, 0.1, 0.7));
  const cifraY = useValor((c) => mezcla(30, 0, c.rampa(1, 0.1, 0.9)));
  const frase = useValor((c) => c.rampa(1, 0.7, 1.5));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-0" style={{ opacity: entra }}>
        <MapaPitch
          instante={instanteMapa}
          zona={(w, h) => ({ x0: COL.x + COL.w + 60, x1: w - ZONA.margen, y0: ZONA.margen, y1: h - ZONA.margen - 40 })}
          fondo={
            <motion.div
              className="pointer-events-none absolute inset-0 bg-signal mix-blend-color-burn [mask-image:linear-gradient(to_right,transparent_38%,black_55%)] dark:mix-blend-color-dodge"
              style={{ opacity: tinte }}
              aria-hidden="true"
            />
          }
        />
      </motion.div>

      <motion.div className="absolute" style={{ left: COL.x, top: 380, width: COL.w, opacity: titulo }}>
        <p className="text-[48px] leading-none text-muted-foreground">Piloto</p>
        <p className="mt-5 text-[150px] leading-none font-semibold tracking-[-0.04em]">90 días</p>
      </motion.div>

      <div className="absolute" style={{ left: COL.x, top: 250, width: COL.w }}>
        <motion.p className="text-[220px] leading-none font-semibold tracking-[-0.045em] text-signal-ink" style={{ opacity: cifra, y: cifraY }}>
          <Cifra valor={JOVENES} progreso={(c) => c.rampa(1, 0.1, 1.3, "out")} sufijo=" %" />
        </motion.p>
        <motion.p className="mt-10 text-[64px] leading-[1.1] font-medium tracking-tight text-balance" style={{ opacity: frase }}>
          de los queretanos tiene de 18 a 29 años
        </motion.p>
      </div>
      <motion.div style={{ opacity: frase }}>
        <Fuente>{FUENTE_JOVENES}</Fuente>
      </motion.div>
    </div>
  );
}

export const pilotoF: Escena = {
  id: "piloto-f",
  momento: "piloto",
  nombre: "Mapa teñido",
  tipo: "mundo",
  beats: BEATS,
  Componente: PilotoF,
  notas: ["Proponemos un piloto de 90 días entre SEJUVE, Registro Civil y CEA, en un solo programa…", "…con alcance potencial a más de 1 de cada 5 queretanos."],
};
