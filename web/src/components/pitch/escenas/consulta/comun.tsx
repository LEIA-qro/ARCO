"use client";
/**
 * Piezas propias del momento «consulta» (solo las usan las escenas de esta carpeta).
 *
 * El problema que resuelven: el guion del mapa compartido (components/mapa/guion.ts) enseña una
 * consulta a la vez (Registro Civil, luego CEA), pero el producto pregunta a los dos EN PARALELO al
 * oprimir «Verificar». Para que la pantalla no contradiga al producto, `MapasParalelos` monta dos
 * `MapaPitch` a la vez: uno sigue la consulta a Registro Civil y el otro la de CEA, con el mismo
 * reloj (`a` = segundos desde que salieron las dos). Nadie redibuja el mapa ni sus marcas.
 */
import { motion } from "motion/react";
import type { ReactNode } from "react";
import { MapaPitch } from "../../piezas";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import type { Cuadro } from "../../tipos";

/**
 * Segundos del guion del mapa (components/mapa/guion.ts, con FASE de acceso/partitura/simulacion.ts
 * estirada ×1.8): bajada 0.99 s, sí del custodio 1.62 s, el sello vuelve a SEJUVE en 2.61 s y se
 * asienta en 3.01 s; la consulta dura 3.31 s. Registro Civil sale en 5.40 s y CEA en 10.61 s.
 */
export const MAPA = {
  estado: 1.2,
  zona: 4.3,
  rc: 5.4,
  cea: 10.61,
  llega: 0.99,
  vuelve: 2.61,
  asentado: 3.25,
} as const;

/**
 * Las dos consultas salen JUNTAS (a = 0). CEA tarda un poco más en decidir: después de llegar, su
 * reloj corre al 85 %, así que su sello vuelve ~0.3 s después que el de Registro Civil.
 */
const LENTO_CEA = 0.85;
const reloj = (custodio: "rc" | "cea", a: number) => (custodio === "rc" || a <= MAPA.llega ? a : MAPA.llega + (a - MAPA.llega) * LENTO_CEA);

/** la fila de cada custodio se confirma cuando su sello llega de vuelta a SEJUVE en el mapa */
export function respuestas(a: number): { rc: boolean; cea: boolean } {
  return { rc: reloj("rc", a) >= MAPA.vuelve + 0.1, cea: reloj("cea", a) >= MAPA.vuelve + 0.1 };
}

/** instante del mapa que sigue a un custodio, `a` s después de la salida (desde −0.5: la cámara llega) */
export const instanteDe = (custodio: "rc" | "cea", a: number) => MAPA[custodio] + Math.min(MAPA.asentado, Math.max(-0.5, reloj(custodio, a)));

export interface Caja {
  x: number;
  y: number;
  ancho: number;
  alto: number;
}

/**
 * Dos mapas, uno por custodio, corriendo al mismo tiempo. `a(c)`: segundos desde que salieron las dos
 * consultas (negativo = todavía no salen). `ver(c)`: opacidad del par.
 */
export function MapasParalelos({ a, ver, rc, cea, clase, zona }: { a: (c: Cuadro) => number; ver: (c: Cuadro) => number; rc: Caja; cea: Caja; clase?: string; zona?: (w: number, h: number) => { x0: number; x1: number; y0: number; y1: number } }) {
  const o = useValor(ver);
  const z = zona ?? ((w: number, h: number) => ({ x0: 32, x1: w - 32, y0: 32, y1: h - 60 }));
  return (
    <motion.div className="absolute inset-0" style={{ opacity: o }}>
      <MapaPitch instante={(c) => instanteDe("rc", a(c))} {...rc} zona={z} atribucion={false} className={clase} />
      <MapaPitch instante={(c) => instanteDe("cea", a(c))} {...cea} zona={z} className={clase} />
    </motion.div>
  );
}

/**
 * «Documentos copiados 0»: la etiqueta del producto es «Documentos o datos fuente recibidos por
 * SEJUVE»; la voz dice «Documentos copiados: cero». Nunca «datos». Late en el beat `late` y sigue en 0.
 */
export function CeroDocumentos({ late, aparece, className, style, grande = false }: { late: number; aparece?: (c: Cuadro) => number; className?: string; style?: React.CSSProperties; grande?: boolean }) {
  const o = useValor((c) => (aparece ? aparece(c) : 1));
  const s = useValor((c) => 1 + 0.14 * Math.sin(Math.PI * c.rampa(late, 0.1, 0.9, "inOut")));
  const anillo = useValor((c) => (c.p(late) > 0 ? 1 - c.rampa(late, 0.1, 1.2, "lineal") : 0));
  const anilloS = useValor((c) => mezcla(0.6, 1.8, c.rampa(late, 0.1, 1.2)));
  return (
    <motion.div className={className ?? "absolute flex items-baseline gap-6"} style={{ ...style, opacity: o }}>
      <span className={`${grande ? "text-[56px]" : "text-[40px]"} leading-none text-muted-foreground`}>Documentos copiados</span>
      <span className="relative inline-grid place-items-center">
        <motion.span className={`pointer-events-none absolute ${grande ? "size-40" : "size-28"} rounded-full border-4 border-signal`} style={{ opacity: anillo, scale: anilloS }} aria-hidden="true" />
        <motion.span className={`${grande ? "text-[160px]" : "text-[96px]"} leading-none font-semibold tabular-nums`} style={{ scale: s }}>
          0
        </motion.span>
      </span>
    </motion.div>
  );
}

/**
 * Quita del resultado real lo que no se lee desde el fondo ni dice nada en el pitch: las horas en
 * monoespaciada de 12 px y el botón «Ver comprobante» (no se abre: en simulación dice "sin firma real").
 * Lo demás es el componente tal cual.
 */
export const SIN_RUIDO = "[&_.font-mono]:hidden [&_li_button]:hidden";

export function Capa({ children, o, className }: { children?: ReactNode; o: (c: Cuadro) => number; className?: string }) {
  const v = useValor(o);
  return (
    <motion.div className={className ?? "absolute inset-0"} style={{ opacity: v }}>
      {children}
    </motion.div>
  );
}
