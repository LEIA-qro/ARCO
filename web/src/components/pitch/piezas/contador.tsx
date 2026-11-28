"use client";
/**
 * Cifras del pitch. Las dos escriben el texto por ref en cada cuadro (sin re-render) y usan
 * `tabular-nums` para que el número no baile.
 *
 * - `Contador`: contador de reloj real. Valor = inicial + tasa × segundos, donde los segundos los da
 *   `desde(cuadro)` (por omisión el reloj de la presentación, `c.pitch`, que arranca en el primer clic;
 *   para "desde que entró el beat 1" usa `c => c.desde(1)`). Con la escena congelada (`?t=`) el
 *   número es exacto para ese instante.
 * - `ContadorEsquina`: el mismo contador chico, arriba a la derecha dentro del margen, con su etiqueta.
 * - `Cifra`: conteo animado hasta `valor` CON sus decimales (12.6 no se vuelve 13): el progreso 0..1
 *   lo da la escena, p. ej. `c => c.rampa(0, 0, 1.2)`.
 */
import { useRef } from "react";
import { cn } from "cn";
import { useCuadro } from "../motor/contexto";
import { ZONA } from "../lienzo";
import type { Cuadro } from "../tipos";

const enteros = new Intl.NumberFormat("es-MX", { maximumFractionDigits: 0 });

/** formato es-MX con separador de miles y decimales fijos (12.6, 2.76, 10,274) */
export function formatoCifra(v: number, decimales = 0): string {
  if (decimales === 0) return enteros.format(Math.floor(v + 1e-9));
  return new Intl.NumberFormat("es-MX", { minimumFractionDigits: decimales, maximumFractionDigits: decimales }).format(v);
}

/** decimales con los que está escrito un número (12.6 → 1, 2.76 → 2) */
export const decimalesDe = (v: number) => (Number.isInteger(v) ? 0 : (String(v).split(".")[1]?.length ?? 0));

/** valor de un contador de reloj en `s` segundos */
export const valorContador = (tasa: number, s: number | null, inicial = 0) => inicial + tasa * Math.max(0, s ?? 0);

export interface PropsContador {
  /** cuánto sube por segundo (p. ej. 10274 intentos/s) */
  tasa: number;
  /** segundos transcurridos en este cuadro; null = todavía no arranca (muestra `inicial`) */
  desde?: (c: Cuadro) => number | null;
  inicial?: number;
  /** congela el número a partir de estos segundos (el cierre: "en estos 2:54…") */
  tope?: number;
  className?: string;
}

export function Contador({ tasa, desde = (c) => c.pitch, inicial = 0, tope, className }: PropsContador) {
  const ref = useRef<HTMLSpanElement>(null);
  const ultimo = useRef("");
  useCuadro((c) => {
    const el = ref.current;
    if (!el) return;
    const s = desde(c);
    const txt = formatoCifra(valorContador(tasa, tope === undefined || s === null ? s : Math.min(s, tope), inicial));
    if (txt !== ultimo.current) {
      ultimo.current = txt;
      el.textContent = txt;
    }
  });
  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {formatoCifra(inicial)}
    </span>
  );
}

export function ContadorEsquina({ etiqueta, className, ...props }: PropsContador & { etiqueta: string }) {
  return (
    <div className={cn("pointer-events-none absolute flex flex-col items-end text-right", className)} style={{ right: ZONA.margen, top: ZONA.margen - 24 }}>
      <Contador {...props} className="font-mono text-[56px] leading-none font-medium tracking-tight" />
      <span className="mt-2 text-[28px] leading-none text-muted-foreground">{etiqueta}</span>
    </div>
  );
}

export interface PropsCifra {
  valor: number;
  /** progreso 0..1 del conteo en este cuadro */
  progreso: (c: Cuadro) => number;
  /** por omisión, los del valor (12.6 → 1) */
  decimales?: number;
  prefijo?: string;
  sufijo?: string;
  className?: string;
}

export function Cifra({ valor, progreso, decimales, prefijo = "", sufijo = "", className }: PropsCifra) {
  const ref = useRef<HTMLSpanElement>(null);
  const ultimo = useRef("");
  const d = decimales ?? decimalesDe(valor);
  useCuadro((c) => {
    const el = ref.current;
    if (!el) return;
    const k = Math.min(1, Math.max(0, progreso(c)));
    // el último paso cae exacto en el valor (sin errores de redondeo en el 12.6)
    const txt = prefijo + formatoCifra(k >= 1 ? valor : valor * k, d) + sufijo;
    if (txt !== ultimo.current) {
      ultimo.current = txt;
      el.textContent = txt;
    }
  });
  return (
    <span ref={ref} className={cn("tabular-nums", className)}>
      {prefijo + formatoCifra(0, d) + sufijo}
    </span>
  );
}
