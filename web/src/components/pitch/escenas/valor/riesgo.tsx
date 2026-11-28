/**
 * Piezas comunes de las opciones de «valor» centradas en el riesgo (valor-g, valor-h, valor-i).
 *
 * Las tres dicen lo mismo: una brecha de datos en Latinoamérica cuesta en promedio USD 2.76 M, y hoy
 * el mismo expediente está guardado en varias dependencias: cada una es un lugar donde puede ocurrir.
 * Con ARCO el expediente vive solo en su dueña: de cuatro lugares a uno.
 *
 * Higiene (archivo:doc/pitch.md, archivo:doc/pitch-analytics.md):
 * - La cifra es el promedio de UN incidente. Sale una sola vez por pantalla, nunca multiplicada ni
 *   sumada, y nunca como «ahorro»: es riesgo que se mitiga.
 * - Queda un lugar, no cero: la dueña del dato lo sigue guardando.
 * - Las cuatro dependencias son las de la demo, como ejemplo (`EJEMPLO` lo rotula): no se afirma
 *   cuántas guardan copias en el estado.
 * - «Expuesto» no lleva rojo (el rojo es solo lo que el producto bloquea) ni ámbar: es lo que está
 *   encendido (tinta plena) frente a lo apagado (contorno punteado).
 */
import { cn } from "cn";

/** la dueña del expediente va primero; las otras tres son las que hoy guardan copia */
export const DEPENDENCIAS = ["Registro Civil", "SEJUVE", "CEA", "Secretaría de Finanzas"] as const;

/** IBM y Ponemon, Cost of a Data Breach Report 2024 (cohorte 2024, Latinoamérica) */
export const BRECHA = { valor: 2.76, prefijo: "USD ", sufijo: " M", leyenda: "por brecha de datos en Latinoamérica" } as const;

export const EJEMPLO = "Ejemplo · datos de prueba";

/**
 * El expediente: una hoja con la esquina doblada.
 * - `lleno`: está ahí (tinta plena sobre el fondo).
 * - `sobre-tinta`: está ahí, dibujado sobre una superficie de tinta (colores invertidos).
 * - `hueco`: ya no está; queda el contorno punteado.
 */
export function Expediente({ ancho = 100, tono = "lleno", className }: { ancho?: number; tono?: "lleno" | "sobre-tinta" | "hueco"; className?: string }) {
  const alto = Math.round(ancho * 1.3);
  if (tono === "hueco") {
    return (
      <svg width={ancho} height={alto} viewBox="0 0 100 130" className={cn("block", className)} aria-hidden="true">
        <path d="M7 5 H68 L93 30 V125 H7 Z" className="fill-none stroke-muted-foreground/55" strokeWidth="3" strokeDasharray="7 8" strokeLinejoin="round" />
      </svg>
    );
  }
  const inv = tono === "sobre-tinta";
  return (
    <svg width={ancho} height={alto} viewBox="0 0 100 130" className={cn("block", className)} aria-hidden="true">
      <path d="M6 4 H69 L94 29 V124 Q94 126 92 126 H8 Q6 126 6 124 Z" className={inv ? "fill-background" : "fill-foreground"} />
      <path d="M69 4 V29 H94 Z" className={inv ? "fill-foreground/30" : "fill-background/35"} />
      {[54, 72, 90, 108].map((y, i) => (
        <path key={y} d={`M20 ${y} H${i === 3 ? 56 : 80}`} className={inv ? "stroke-foreground/45" : "stroke-background/55"} strokeWidth="6" strokeLinecap="round" />
      ))}
    </svg>
  );
}
