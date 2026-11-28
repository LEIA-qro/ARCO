"use client";
/**
 * Piezas propias del momento «cierre» (2:50–3:00), compartidas por sus seis opciones.
 *
 * - `segundosPitch(c)`: en qué segundo del pitch vamos. Si el reloj global de la presentación ya
 *   corre (o `?pitch=` lo fija con `?t=`), es ese y nada más. Si no (la escena abierta sola en el
 *   laboratorio, o congelada sin `?pitch=`), se simula que la escena arranca a las 2:50: 170 s + t.
 *   El contador SIEMPRE muestra 10,274 × esos segundos: a las 2:50 ≈ 1,746,580 y a las 3:00 =
 *   1,849,320. Nunca un número redondeado hacia arriba («casi 2 millones» no sale en pantalla).
 * - `SelloFinal`: el cierre de marca. Un círculo marino crece desde un punto de la escena (transform,
 *   no clip-path) y deja el lockup blanco con «Verificar sin copiar.». Es el estado que queda en
 *   pantalla durante las preguntas: quieto. Con `qr`, en ese beat el lockup, el lema y el pie se corren
 *   un poco a la izquierda y a la derecha entra el QR de la web (`qr.tsx`).
 */
import { motion } from "motion/react";
import { useRef, type ReactNode } from "react";
import { cn } from "cn";
import { ArcoLockup } from "@/components/brand/logo";
import { useCuadro, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Contador, formatoCifra } from "../../piezas";
import type { Cuadro } from "../../tipos";
import { CAJA_QR, LADO_QR, QrSitio } from "./qr";

/** Fortinet FortiGuard Labs: 324 mil millones de intentos en México en 2024 ≈ 10,274 por segundo */
export const TASA = 10274;
/** el cierre empieza a las 2:50 del pitch */
export const INICIO_CIERRE = 170;
/** las 3:00 */
export const FIN_PITCH = 180;
/** por debajo de esto el reloj global no viene de una presentación real (laboratorio): se simula */
const PITCH_REAL_MIN = 60;

export function segundosPitch(c: Cuadro): number {
  const p = c.pitch;
  // en `/pitch/` el reloj compartido arrancó con el clic del gancho: es el transcurrido real, sin mínimo
  if (p !== null && (c.presentacion || p >= PITCH_REAL_MIN)) return p;
  return INICIO_CIERRE + c.t;
}

export const FUENTE_FORTINET = `Fortinet FortiGuard Labs, México 2024 · ${formatoCifra(TASA)} intentos por segundo`;

/** «2:54» a partir de segundos */
export function reloj(s: number): string {
  const t = Math.max(0, Math.floor(s + 1e-9));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

/** diámetro que cubre el lienzo desde cualquier punto */
const DIAMETRO = 2 * Math.hypot(ZONA.ancho, ZONA.alto);

export interface PropsSelloFinal {
  /** beat en que entra el sello */
  beat: number;
  /** de dónde crece el círculo, en px del lienzo */
  desde: { x: number; y: number };
  /** opacidad del marino (1 = a sangre; < 1 deja ver lo de abajo) */
  opacidad?: number;
  /** lo que va bajo el lockup (el contador chico, una línea) */
  pie?: ReactNode;
  /** la fuente de la cifra del pie */
  fuente?: ReactNode;
  /** beat (posterior al del sello) en que la marca se hace a un lado y entra el QR de la web */
  qr?: number;
}

/** cuánto se corre la marca para hacerle sitio al QR, y dónde queda el QR (px del lienzo) */
const CORRE = 300;
const QR = { x: 1320, y: 344 } as const;
/** segundos, dentro de su beat: la marca se corre, el QR entra y sus módulos se encienden */
const T_QR = { corre: [0, 1.1], entra: [0.3, 1.0], onda: [0.35, 1.4] } as const;

export function SelloFinal({ beat, desde, opacidad = 1, pie, fuente, qr }: PropsSelloFinal) {
  const s = useValor((c) => c.rampa(beat, 0, 0.9, "inOut"));
  const fondo = useValor((c) => (c.p(beat) > 0 ? opacidad : 0));
  const logo = useValor((c) => c.rampa(beat, 0.45, 1.05));
  const logoY = useValor((c) => mezcla(24, 0, c.rampa(beat, 0.45, 1.1)));
  const lema = useValor((c) => c.rampa(beat, 0.65, 1.25));
  const lemaY = useValor((c) => mezcla(20, 0, c.rampa(beat, 0.65, 1.3)));
  const resto = useValor((c) => c.rampa(beat, 1.0, 1.6));
  const corre = useValor((c) => (qr === undefined ? 0 : mezcla(0, -CORRE, c.rampa(qr, ...T_QR.corre, "inOut"))));
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      <motion.div
        className="absolute rounded-full bg-brand"
        style={{ left: desde.x - DIAMETRO / 2, top: desde.y - DIAMETRO / 2, width: DIAMETRO, height: DIAMETRO, scale: s, opacity: fondo }}
        aria-hidden="true"
      />
      <motion.div className="absolute inset-0" style={{ x: corre }}>
        <motion.div className="absolute inset-x-0 top-[250px] flex justify-center text-white" style={{ opacity: logo, y: logoY }}>
          <ArcoLockup className="h-[280px] w-auto" />
        </motion.div>
        <motion.p className="absolute inset-x-0 top-[590px] text-center text-[96px] leading-none font-semibold tracking-[-0.03em] text-white" style={{ opacity: lema, y: lemaY }}>
          Verificar sin copiar.
        </motion.p>
        {pie && (
          <motion.div className="absolute inset-x-0 top-[800px] flex justify-center" style={{ opacity: resto }}>
            {pie}
          </motion.div>
        )}
      </motion.div>
      {qr !== undefined && (
        <QrSitio
          className="absolute"
          estilo={{ left: QR.x - (CAJA_QR - LADO_QR) / 2, top: QR.y - (CAJA_QR - LADO_QR) / 2 }}
          entrada={(c) => c.rampa(qr, ...T_QR.entra)}
          onda={(c) => c.rampa(qr, ...T_QR.onda, "inOut")}
        />
      )}
      {fuente && <motion.div style={{ opacity: resto }}>{fuente}</motion.div>}
    </div>
  );
}

/** el contador chico bajo el logo: sigue corriendo (ARCO no detiene intentos) o queda en `tope` */
export function PieContador({ tope, etiqueta = "intentos de ciberataque en México" }: { tope?: number; etiqueta?: string }) {
  return (
    <p className="flex items-baseline gap-5 text-white/75">
      <Contador tasa={TASA} desde={segundosPitch} tope={tope} className="text-[52px] leading-none font-semibold tracking-tight text-white" />
      <span className="text-[36px] leading-none">{etiqueta}</span>
    </p>
  );
}

/** el reloj del pitch («2:54»), escrito por ref; se detiene en `tope` segundos si se da */
export function RelojPitch({ tope, className }: { tope?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  useCuadro((c) => {
    const el = ref.current;
    if (!el) return;
    const s = segundosPitch(c);
    const t = reloj(tope === undefined ? s : Math.min(s, tope));
    if (el.textContent !== t) el.textContent = t;
  });
  return <span ref={ref} className={cn("tabular-nums", className)} />;
}
