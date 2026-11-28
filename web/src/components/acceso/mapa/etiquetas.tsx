/** Rótulos del mapa: siglas en Poppins y, bajo la sigla, la línea de estado ("Bloqueada"). */
import localFont from "next/font/local";
import { cn } from "cn";
import type { Vec } from "./escena";
import type { EstadoSede } from "./marcas";
import type { Colocado, Rotulo } from "./rotulos";
import { SEDES, type Sede } from "./sedes";

/** Poppins SemiBold (OFL), la de los encabezados de los sitios del gobierno estatal: solo para las siglas */
export const poppins = localFont({ src: "./fuentes/poppins-latin-600-normal.woff2", weight: "600", display: "swap", fallback: ["system-ui", "sans-serif"] });

/** etiquetas de las siglas (y la segunda línea de estado); se usan igual en la lámina */
export function Etiquetas({ rotulos, colocados }: { rotulos: Rotulo[]; colocados: Map<string, Colocado> }) {
  return (
    <g>
      {rotulos.map((r) => {
        const c = colocados.get(r.id);
        if (!c) return null;
        const sede = SEDES.find((s) => s.id === r.id);
        return (
          <text key={r.id} x={c.x} y={c.y} textAnchor={c.anchor} stroke="var(--background)" strokeWidth={6} paintOrder="stroke" strokeLinejoin="round">
            <tspan
              fontSize={r.f}
              fontWeight={600}
              className={cn(poppins.className, sede?.papel === "consulta" ? "fill-brand dark:fill-foreground" : sede?.papel === "presencia" ? "fill-muted-foreground" : "fill-foreground")}
              style={{ letterSpacing: "0.01em" }}
            >
              {r.texto}
            </tspan>
            {r.sub && (
              <tspan x={c.x} dy={r.sub.f * 1.25} fontSize={r.sub.f} fontWeight={600} className="fill-blocked font-sans">
                {r.sub.texto}
              </tspan>
            )}
          </text>
        );
      })}
    </g>
  );
}

export function rotuloDe(s: Sede, ancla: Vec, r: number, fs: number, estado: EstadoSede): Rotulo {
  const f = s.papel === "presencia" ? Math.max(14, Math.round(fs * 0.72)) : s.papel === "consulta" ? Math.round(fs * 1.1) : fs;
  return {
    id: s.id,
    texto: s.siglas,
    f,
    em: 0.72,
    ancla,
    r: r + (estado === "destino" || estado === "decidiendo" ? 7 : 2),
    lados: s.lados,
    sub: estado === "bloqueo" ? { texto: "Bloqueada", f: Math.max(14, Math.round(fs * 0.72)), em: 0.58 } : undefined,
  };
}

