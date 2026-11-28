"use client";
/**
 * valor-c · Cadena que se pliega (mundo).
 *
 * El mapa compartido vuelve a la zona de las sedes con el resumen de la demo. Sobre las dos rutas que
 * tienen política firmada (SEJUVE→Registro Civil, SEJUVE→CEA) cae un sello con su fundamento, el que
 * cita la política (arts. 16 fr. II, 63, 64 fr. II; no los 19 y 33 del guion). Finanzas no recibe sello:
 * no hay política. Los sellos se pliegan en el paquete `evidencia_sejuve_AAAA-MM-DD.zip`, la cámara abre al
 * estado y queda USD 2.76 M.
 *
 * Los sellos y el zip van en la capa del lienzo, encima del mapa: el mapa no se dibuja aquí. Sus
 * posiciones son las de las sedes en el encuadre de la zona con esta caja (medidas en captura).
 */
import { motion } from "motion/react";
import { useMemo } from "react";
import { FileArchive } from "lucide-react";
import { MOMENTOS } from "@/components/mapa";
import { useEscena, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { CREDITO_MAPA, Cifra, Fuente, MapaPitch, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { FUENTE_IBM, FUNDAMENTO, nombreZip } from "./paquete";

/** el fundamento de la política firmada sin el nombre de la ley: «arts. 16 fr. II, 63, 64 fr. II» */
const ARTICULOS = FUNDAMENTO.replace(/^LPDPPSO-Qro\s+/, "");

const BEATS = [
  { dur: 1.8, hold: 1 }, //  0 · la cámara vuelve a la zona: el resumen
  { dur: 1.4, hold: 1 }, //  1 · caen los sellos en las rutas con política
  { dur: 1.6, hold: 1 }, //  2 · se pliegan en el zip
  { dur: 2.2, hold: 2 }, //  3 · la cámara abre al estado; USD 2.76 M
] as const;

// guion del mapa: resumen en la zona (MOMENTOS.resumen = T_RESUMEN + 0.6); sale a T_RESUMEN + 1.6 y
// llega al estado 2.2 s después
const R = MOMENTOS.resumen;
const M = { desde: R - 1.7, zona: R, sale: R + 1.0, estado: R + 3.2 } as const;

function instanteMapa(c: Cuadro): number {
  if (c.p(3) > 0) return mezcla(M.sale, M.estado, c.rampa(3, 0, 2.2, "lineal"));
  if (c.p(1) > 0) return M.zona;
  return mezcla(M.desde, M.zona, c.rampa(0, 0, 1.8, "lineal"));
}

const COL = { x: ZONA.margen, w: 640 } as const;
const zonaMapa = (w: number, h: number) => ({ x0: COL.x + COL.w + 60, x1: w - ZONA.margen, y0: ZONA.margen, y1: h - ZONA.margen - 40 });

/**
 * Posición (lienzo) de cada sello en el encuadre del resumen con esta caja (medida en captura de la
 * maqueta neon): el de Registro Civil a media ruta desde SEJUVE; el de CEA encima de su sede (su ruta
 * pasa junto a Registro Civil y los dos sellos se encimarían). Ninguno tapa un rótulo de las cuatro sedes.
 */
const SELLOS = [
  { id: "registro_civil", x: 1190, y: 500, giro: -4 },
  { id: "cea", x: 1520, y: 150, giro: 4 },
] as const;

/** dónde queda el zip */
const ZIP = { x: COL.x, y: 380 } as const;

function Sello({ i, x, y, giro }: { i: number; x: number; y: number; giro: number }) {
  const t0 = 0.15 + i * 0.4;
  const cae = (c: Cuadro) => c.rampa(1, t0, t0 + 0.35, "in");
  const plega = (c: Cuadro) => c.rampa(2, 0.1 + i * 0.15, 0.9 + i * 0.15, "inOut");
  const o = useValor((c) => (c.p(1) > 0 && c.en(1) >= t0 ? 0.3 + 0.7 * cae(c) : 0) * (1 - c.rampa(2, 0.7 + i * 0.15, 1.0 + i * 0.15, "lineal")));
  const s = useValor((c) => mezcla(1.6, 1, cae(c)) * mezcla(1, 0.2, plega(c)));
  const dx = useValor((c) => mezcla(0, ZIP.x + 60 - x, plega(c)));
  const dy = useValor((c) => mezcla(0, ZIP.y + 60 - y, plega(c)));
  return (
    <motion.div className="absolute" style={{ left: x, top: y, x: dx, y: dy, opacity: o, scale: s, rotate: giro }}>
      <div className="-translate-x-1/2 -translate-y-1/2 rounded-xl border-4 border-signal bg-background/85 px-5 py-2 text-signal">
        <p className="font-mono text-[28px] leading-tight whitespace-nowrap">{ARTICULOS}</p>
      </div>
    </motion.div>
  );
}

function ValorC() {
  const { reloj } = useEscena();
  const zip = useMemo(() => nombreZip(reloj.cuadro.ahora), [reloj]);
  const titulo = useValor((c) => c.rampa(0, 0.6, 1.4) * (1 - c.rampa(2, 0, 0.4, "lineal")));
  const zipO = useValor((c) => c.rampa(2, 0.6, 1.2) * (1 - c.rampa(3, 0, 0.5, "lineal")));
  const zipS = useValor((c) => mezcla(0.6, 1, c.rampa(2, 0.6, 1.4)));
  const cifra = useValor((c) => c.rampa(3, 0.8, 1.6));
  const cifraY = useValor((c) => mezcla(30, 0, c.rampa(3, 0.8, 1.8)));
  const rotulo = useValor((c) => 1 - c.rampa(3, 0.5, 1.0, "lineal"));
  return (
    <div className="absolute inset-0 bg-background">
      <MapaPitch
        instante={instanteMapa}
        zona={zonaMapa}
        fondo={<div className="pointer-events-none absolute inset-y-0 left-0 w-[45%] bg-gradient-to-r from-background via-background/80 to-transparent" />}
        atribucion={false}
      />

      <motion.div className="absolute" style={{ left: COL.x, top: 380, width: COL.w, opacity: titulo }}>
        <p className="text-[72px] leading-[1.05] font-semibold tracking-tight text-balance">Cada consulta lleva su ley</p>
      </motion.div>

      {SELLOS.map((s, i) => (
        <Sello key={s.id} i={i} x={s.x} y={s.y} giro={s.giro} />
      ))}

      <motion.div className="absolute flex items-center gap-6" style={{ left: ZIP.x, top: ZIP.y, opacity: zipO, scale: zipS }}>
        <FileArchive className="size-[120px] shrink-0 text-signal" strokeWidth={1.5} />
        <p className="font-mono text-[36px] leading-tight">{zip}</p>
      </motion.div>

      <motion.div className="absolute" style={{ left: COL.x, top: 300, width: 700, opacity: cifra, y: cifraY }}>
        <p className="text-[170px] leading-none font-semibold tracking-[-0.04em] whitespace-nowrap">
          <Cifra valor={2.76} prefijo="USD " sufijo=" M" progreso={(c) => c.rampa(3, 0.8, 2.0)} />
        </p>
        <p className="mt-8 text-[44px] leading-tight text-muted-foreground">por brecha de datos<br />en Latinoamérica</p>
      </motion.div>
      {/* el rótulo va a la izquierda: la cifra y el mapa, juntos a la derecha */}
      <Fuente esquina="abajo-derecha" lineas={[{ texto: FUENTE_IBM, opacidad: cifra }, CREDITO_MAPA]} />
      <motion.div style={{ opacity: rotulo }}>
        <Rotulo />
      </motion.div>
    </div>
  );
}

export const valorC: Escena = {
  id: "valor-c",
  momento: "valor",
  nombre: "Cadena que se pliega",
  tipo: "mundo",
  beats: BEATS,
  Componente: ValorC,
  notas: [
    "ARCO destraba la coordinación entre dependencias porque nadie cede su base ni su padrón.",
    "Cada consulta aplica por diseño la ley estatal: solo viaja por una ruta con fundamento firmado.",
    "Y genera evidencia para controles de ISO 27001, exportable con un clic.",
    "Cero licencias, cero nube, y mitigación de riesgo frente a brechas que en Latinoamérica cuestan casi 3 millones de dólares.",
  ],
};
