"use client";
/**
 * `/pitch/xroad/`: la lámina «¿Y X-Road?» sola, en el lienzo de 1920×1080. Escondida: no la enlaza nada,
 * no está en `presentacion/secuencia.ts` ni en el laboratorio. Esc vuelve a `/pitch/`.
 * Acepta los parámetros de siempre (`?t=`, `?tema=claro`, `?zonas=1`, `?movimiento=reducido`).
 */
import { useEffect, useState } from "react";
import { Lienzo } from "../lienzo";
import { EscenaViva } from "../motor/contexto";
import { leerParametros, type ParametrosPitch } from "../motor/parametros";
import { useTemaPitch } from "../presentacion/tema";
import { xroadEscena } from "./xroad-escena";

export function Xroad() {
  useTemaPitch();
  const [parametros, setParametros] = useState<ParametrosPitch | null>(null);

  useEffect(() => {
    // una sola vez: la URL se lee en el cliente (el export estático no la conoce)
    setParametros(leerParametros(window.location.search));
    const tecla = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) window.location.assign("/pitch/");
    };
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, []);

  if (!parametros) return <div className="fixed inset-0 bg-black" />;
  return (
    <Lienzo zonas={parametros.zonas}>
      <EscenaViva escena={xroadEscena} parametros={parametros} />
    </Lienzo>
  );
}
