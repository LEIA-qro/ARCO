"use client";
/**
 * Lo que comparten las opciones del gancho: la tasa, el reloj del contador, la marca de los 5 s, la
 * fuente y el PDF de inscripción. Solo para esta carpeta.
 *
 * El contador cuenta desde que el presentador da el primer clic (entrar al beat 1): `c.desde(1)` son
 * los segundos REALES desde ese clic, así que lo que dice el número cuadra con el reloj de la sala.
 * Con `?t=` congelado vale `t` menos el inicio del beat 1 (determinista).
 * En `/pitch/` ese mismo clic arranca el reloj de la presentación (`c.pitch`) y el contador lo lee de
 * ahí: al volver atrás o recargar no se reinicia, y el cierre muestra el mismo número.
 */
import { cn } from "cn";
import { formatoCifra } from "../../piezas";
import type { Cuadro } from "../../tipos";

/**
 * Fortinet FortiGuard Labs: 324 mil millones de intentos en México en 2024 / 31,536,000 s = 10,274 por
 * segundo (archivo:doc/pitch-analytics.md; ojo: 2024 fue bisiesto, con 366 días saldría 10,246).
 */
export const TASA = 10274;
/** la voz: «En los cinco segundos que llevo aquí parado…» */
export const MARCA_S = 5;
/** 51,370: lo que marca el contador a los 5 s (más de 50 mil desde t = 4.87 s) */
export const A_LOS_5 = formatoCifra(TASA * MARCA_S);

/** en la presentación encadenada (`/pitch/`) manda su reloj compartido: el cierre sigue este mismo contador */
export const desdeClic = (c: Cuadro) => (c.presentacion ? c.pitch : c.desde(1));

export const FUENTE = `Fortinet FortiGuard Labs, México 2024 · ${formatoCifra(TASA)} intentos por segundo`;
/** cuando la tasa ya está en pantalla, la fuente no la repite */
export const FUENTE_CORTA = "Fortinet FortiGuard Labs, México 2024";

export const DOCUMENTOS = ["Identificación oficial", "CURP", "Comprobante de domicilio"] as const;

/** el PDF de inscripción: nombre y sus tres documentos */
export function Pdf({ className }: { className?: string }) {
  return (
    <div className={cn("w-[560px] rounded-2xl border-2 border-border bg-card p-8 shadow-2xl shadow-black/40", className)}>
      <p className="font-mono text-[30px] text-foreground">inscripcion.pdf</p>
      <ul className="mt-8 space-y-4">
        {DOCUMENTOS.map((t) => (
          <li key={t} className="flex items-center gap-4 rounded-lg bg-muted px-5 py-4 text-[30px] leading-none whitespace-nowrap">
            <span className="h-8 w-2 rounded-full bg-muted-foreground/40" aria-hidden="true" />
            {t}
          </li>
        ))}
      </ul>
    </div>
  );
}
export const PDF_ANCHO = 560;

/** una hoja chica (icono de documento) para mapas y lluvias */
export function Hoja({ className }: { className?: string }) {
  return (
    <svg width="64" height="80" viewBox="0 0 64 80" className={className} aria-hidden="true">
      <path d="M4 8 Q4 4 8 4 H42 L60 22 V72 Q60 76 56 76 H8 Q4 76 4 72 Z" className="fill-card stroke-foreground" strokeWidth="3" />
      <path d="M42 4 V22 H60" className="fill-none stroke-foreground" strokeWidth="3" />
      <path d="M14 38 H50 M14 50 H50 M14 62 H38" className="stroke-muted-foreground" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}
