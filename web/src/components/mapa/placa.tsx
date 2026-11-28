/**
 * La placa del estado: sombra, canto (copias del contorno con altura constante en pantalla), cara y
 * límites municipales. (La mancha urbana se probó y se quitó: de cerca solo eran manchas y su recorte
 * dejaba un borde recto en el encuadre.) De cerca, donde ya no se ve el canto, el plano inclinado se
 * sigue leyendo por tres cosas: una retícula de 1 km sobre la cara (sus celdas salen escorzadas), la
 * bruma que aclara el fondo y las sombras de las marcas.
 */
import { memo, useId } from "react";
import { type Proyeccion } from "./escena";
import { CONTORNO, LIMITES, VISTA } from "./queretaro";

const SOMBRA_PX = { x: 12, y: 14 };
const COPIAS = 7;
/** 1 km en unidades de plano */
const KM = VISTA.esc;

const Contorno = memo(function Contorno({ className, ancho }: { className: string; ancho: number }) {
  return <path d={CONTORNO} className={className} strokeWidth={ancho} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />;
});
const Limites = memo(function Limites() {
  return <path d={LIMITES} fill="none" className="stroke-muted-foreground/35 dark:stroke-white/[0.16]" strokeWidth={1} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />;
});
/** retícula de 1 km en la parte visible del plano */
function reticula(P: Proyeccion, w: number, h: number): string | null {
  const esquinas = [P.inversa({ x: 0, y: 0 }), P.inversa({ x: w, y: 0 }), P.inversa({ x: 0, y: h }), P.inversa({ x: w, y: h })];
  const x0 = Math.floor(Math.min(...esquinas.map((q) => q.x)) / KM) * KM;
  const x1 = Math.ceil(Math.max(...esquinas.map((q) => q.x)) / KM) * KM;
  const y0 = Math.floor(Math.min(...esquinas.map((q) => q.y)) / KM) * KM;
  const y1 = Math.ceil(Math.max(...esquinas.map((q) => q.y)) / KM) * KM;
  if ((x1 - x0) / KM + (y1 - y0) / KM > 140) return null;
  let d = "";
  for (let x = x0; x <= x1 + 1e-6; x += KM) d += `M${x.toFixed(2)} ${y0.toFixed(2)}V${y1.toFixed(2)}`;
  for (let y = y0; y <= y1 + 1e-6; y += KM) d += `M${x0.toFixed(2)} ${y.toFixed(2)}H${x1.toFixed(2)}`;
  return d;
}

export function Placa({ P, cerca, w, h }: { P: Proyeccion; cerca: number; w: number; h: number }) {
  const id = useId().replace(/:/g, "");
  const sx = SOMBRA_PX.x / P.zoom;
  const sy = SOMBRA_PX.y / P.zoom;
  const grid = cerca > 0.15 ? reticula(P, w, h) : null;
  return (
    <g>
      <defs>
        <clipPath id={`c${id}`}>
          <path d={CONTORNO} />
        </clipPath>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" className="[stop-color:var(--muted)] dark:[stop-color:var(--card)]" stopOpacity={0.92} />
          <stop offset="0.42" className="[stop-color:var(--muted)] dark:[stop-color:var(--card)]" stopOpacity={0} />
        </linearGradient>
      </defs>
      <g transform={P.m(0)}>
        <g transform={`translate(${sx.toFixed(4)} ${sy.toFixed(4)})`}>
          <Contorno className="fill-foreground/[0.07] stroke-none dark:fill-black/60" ancho={0} />
        </g>
      </g>
      {Array.from({ length: COPIAS }, (_, i) => (
        <g key={i} transform={P.m((P.grosor * i) / (COPIAS - 1))}>
          <Contorno className="fill-input stroke-input dark:fill-secondary dark:stroke-secondary" ancho={2.5} />
        </g>
      ))}
      <g transform={P.m(P.grosor)}>
        <Contorno className="fill-background stroke-foreground/30 dark:fill-[color:var(--muted)] dark:stroke-white/25" ancho={1.25} />
        {grid && (
          <g clipPath={`url(#c${id})`} opacity={cerca}>
            <path d={grid} fill="none" className="stroke-foreground/[0.07] dark:stroke-white/[0.07]" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          </g>
        )}
        <Limites />
      </g>
      {/* bruma: el fondo del plano se aclara hacia arriba */}
      <rect x={0} y={0} width={w} height={h} fill={`url(#b${id})`} opacity={0.35 + 0.55 * cerca} />
    </g>
  );
}
