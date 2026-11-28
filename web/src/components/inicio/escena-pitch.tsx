"use client";
/**
 * Una escena del pitch dentro de la portada: la MISMA escena del laboratorio (su lienzo de 1920×1080 y
 * su reloj), sin copiarla, metida en una caja 16:9.
 *
 * - El lienzo del pitch es `position: fixed` a toda la ventana; la caja lleva `contain: layout paint`,
 *   que la vuelve el bloque contenedor de lo fijo: el lienzo se escala a la caja y no a la ventana.
 * - Corre sola (modo automático del pitch) cuando la caja entra en pantalla, y se desmonta al salir
 *   del todo: cada visita la vuelve a contar desde el principio y fuera de pantalla no hay reloj.
 * - Las pausas entre beats del pitch están pensadas para que hable el presentador; aquí se recortan a
 *   `PAUSA_MAX` segundos.
 * - `?t=<s>` (revisión) la congela en ese segundo, como en el laboratorio. Con movimiento reducido el
 *   reloj del pitch la muestra resuelta.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "cn";
import { Lienzo } from "@/components/pitch/lienzo";
import { EscenaViva } from "@/components/pitch/motor/contexto";
import type { ParametrosPitch } from "@/components/pitch/motor/parametros";
import type { Escena } from "@/components/pitch/tipos";

/** segundos máximos de pausa entre beats (en el pitch, lo que habla el presentador) */
export const PAUSA_MAX = 1.4;

/** la escena con las pausas recortadas: lo animado dura lo mismo, solo se espera menos */
export function recortarPausas(escena: Escena, max = PAUSA_MAX): Escena {
  return { ...escena, beats: escena.beats.map((b) => (b.hold === undefined ? b : { ...b, hold: Math.min(b.hold, max) })) };
}

function parametros(): ParametrosPitch {
  const q = new URLSearchParams(window.location.search);
  const crudo = q.get("t");
  const t = crudo === null || crudo.trim() === "" ? NaN : Number(crudo);
  return {
    t: Number.isFinite(t) && t >= 0 ? t : null,
    beat: 0,
    auto: true,
    pitch: null,
    zonas: false,
    reducido: q.get("movimiento") === "reducido",
  };
}

export function EscenaPitch({ escena, etiqueta, className }: { escena: Escena; etiqueta: string; className?: string }) {
  const caja = useRef<HTMLDivElement>(null);
  const [viva, setViva] = useState(false);
  const corta = useMemo(() => recortarPausas(escena), [escena]);
  const [param, setParam] = useState<ParametrosPitch | null>(null);

  useEffect(() => {
    setParam(parametros());
    const el = caja.current;
    if (!el) return;
    // entra cuando se ve casi entera; sale cuando ya no se ve nada (no parpadea en el borde)
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.intersectionRatio >= 0.6) setViva(true);
        else if (!e.isIntersecting) setViva(false);
      },
      { threshold: [0, 0.6] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={caja}
      role="img"
      aria-label={etiqueta}
      className={cn("relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-background [contain:layout_paint] [text-shadow:none]", className)}
    >
      {viva && param && (
        <div aria-hidden="true">
          <Lienzo>
            <EscenaViva escena={corta} parametros={param} />
          </Lienzo>
        </div>
      )}
    </div>
  );
}
