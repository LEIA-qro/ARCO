/**
 * Piezas locales del momento «problema»: la hoja (un documento copiado), la carpeta y el sobre. Son
 * iconos, no cifras, y no llevan texto: la escena vigente (`problema-b`) rotula ella misma las carpetas
 * con las cuatro dependencias de la demo. `CIFRA` y su fuente (12.6 trámites por persona) ya solo las
 * usan las opciones archivadas: el dato salió del pitch.
 */
import { cn } from "cn";

/** INEGI, ENCIG 2025 (archivo:doc/pitch-analytics.md): Querétaro, 1.er lugar nacional */
export const CIFRA = { qro: 12.6, nacional: 9.5 } as const;
export const FUENTE_ENCIG = "INEGI, ENCIG 2025 · población de 18 años y más en ciudades de 100 mil habitantes o más";

/** hoja con esquina doblada; `borde` la perfila con el color del fondo para que varias encimadas se distingan */
export function Hoja({ ancho = 96, className, tono = "claro", borde = false }: { ancho?: number; className?: string; tono?: "claro" | "gris" | "acento"; borde?: boolean }) {
  const alto = Math.round(ancho * 1.3);
  const relleno = tono === "acento" ? "fill-signal" : tono === "gris" ? "fill-muted-foreground/45" : "fill-foreground";
  const linea = tono === "acento" ? "stroke-signal-foreground/45" : "stroke-background/55";
  return (
    <svg width={ancho} height={alto} viewBox="0 0 100 130" className={cn("block", className)} aria-hidden="true">
      <path d="M6 4 H70 L94 28 V124 Q94 126 92 126 H8 Q6 126 6 124 Z" className={cn(relleno, borde && "stroke-background")} strokeWidth={borde ? 5 : undefined} strokeLinejoin="round" />
      <path d="M70 4 V28 H94" className="fill-background/25" />
      {[52, 70, 88, 106].map((y, i) => (
        <path key={y} d={`M20 ${y} H${i === 3 ? 58 : 80}`} className={linea} strokeWidth="6" strokeLinecap="round" />
      ))}
    </svg>
  );
}

export function Carpeta({ ancho = 240, className }: { ancho?: number; className?: string }) {
  return (
    <svg width={ancho} height={Math.round(ancho * 0.74)} viewBox="0 0 220 163" className={cn("block", className)} aria-hidden="true">
      <path d="M8 22 Q8 10 20 10 H82 L100 28 H200 Q212 28 212 40 V150 Q212 160 200 160 H20 Q8 160 8 150 Z" className="fill-muted stroke-muted-foreground/60" strokeWidth="3" />
      <path d="M8 56 H212" className="stroke-muted-foreground/30" strokeWidth="3" />
    </svg>
  );
}

/** frente de la carpeta: va ENCIMA de las hojas para que parezcan meterse */
export function FrenteCarpeta({ ancho = 240, className }: { ancho?: number; className?: string }) {
  return (
    <svg width={ancho} height={Math.round(ancho * 0.74)} viewBox="0 0 220 163" className={cn("block", className)} aria-hidden="true">
      <path d="M8 74 H212 V150 Q212 160 200 160 H20 Q8 160 8 150 Z" className="fill-muted stroke-muted-foreground/60" strokeWidth="3" />
    </svg>
  );
}

export function Sobre({ ancho = 200, className }: { ancho?: number; className?: string }) {
  return (
    <svg width={ancho} height={Math.round(ancho * 0.66)} viewBox="0 0 200 132" className={cn("block", className)} aria-hidden="true">
      <rect x="4" y="4" width="192" height="124" rx="10" className="fill-card stroke-foreground/70" strokeWidth="4" />
      <path d="M8 10 L100 74 L192 10" className="fill-none stroke-foreground/70" strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}
