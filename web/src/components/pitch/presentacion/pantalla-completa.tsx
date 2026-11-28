"use client";

import { Maximize, Minimize } from "lucide-react";
import { useEffect, useState } from "react";
import { alternarPantallaCompleta } from "./teclas";

/**
 * Botón de pantalla completa de la presentación (lo mismo que la tecla F). Como «Salir», solo se ve y
 * solo se puede pulsar cuando se mueve el puntero; no avanza la escena ni se queda con el foco.
 */
export function BotonPantallaCompleta() {
  const [completa, setCompleta] = useState(false);

  useEffect(() => {
    const sync = () => setCompleta(!!document.fullscreenElement);
    sync();
    document.addEventListener("fullscreenchange", sync);
    return () => document.removeEventListener("fullscreenchange", sync);
  }, []);

  const Icono = completa ? Minimize : Maximize;
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={completa ? "Salir de pantalla completa" : "Pantalla completa"}
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        e.currentTarget.blur();
        alternarPantallaCompleta();
      }}
      className="pointer-events-none inline-flex items-center gap-1.5 rounded-md bg-black/70 py-1.5 pr-3 pl-2 text-[13px] text-white/85 opacity-0 transition-opacity duration-300 hover:bg-black/90 hover:text-white group-data-activo/pitch:pointer-events-auto group-data-activo/pitch:opacity-100"
    >
      <Icono className="size-3.5" aria-hidden="true" />
      {completa ? "Salir de pantalla completa" : "Pantalla completa"}
    </button>
  );
}
