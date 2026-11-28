"use client";
import { useEffect, useState } from "react";
import type { AccesoServicio } from "./servicio";
import { T } from "./textos";

type Estado = "comprobando" | "ok" | "sin_conexion";

/** Indicador del pie: sondeo de salud del servicio al montar y cada 10 s con la pestaña visible, límite de 2 s. */
export function EstadoHub({ servicio }: { servicio: AccesoServicio }) {
  // el primer cuadro es igual en el servidor y en el cliente (la fuente hub solo se conoce en el cliente)
  const [estado, setEstado] = useState<Estado>("comprobando");
  useEffect(() => {
    const i = servicio.instantanea?.();
    if (i) setEstado(i.salud ? "ok" : "sin_conexion");
  }, [servicio]);
  useEffect(() => {
    let vivo = true;
    let timer: ReturnType<typeof setInterval> | null = null;
    const probar = async () => {
      const limite = new Promise<boolean>((r) => setTimeout(() => r(false), 2000));
      const ok = await Promise.race([servicio.health().catch(() => false), limite]);
      if (vivo) setEstado(ok ? "ok" : "sin_conexion");
    };
    const arrancar = () => {
      if (timer) clearInterval(timer);
      timer = null;
      if (document.hidden) return;
      probar();
      timer = setInterval(probar, 10_000);
    };
    arrancar();
    document.addEventListener("visibilitychange", arrancar);
    return () => {
      vivo = false;
      if (timer) clearInterval(timer);
      document.removeEventListener("visibilitychange", arrancar);
    };
  }, [servicio]);

  // solo se dice algo cuando hay un problema; "disponible" es lo normal y no necesita texto
  if (estado !== "sin_conexion") return <p role="status" className="sr-only">{estado === "ok" ? T.hubOk : T.hubComprobando}</p>;
  return (
    <p role="status" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
      <span aria-hidden="true" className="size-2 rounded-full bg-muted-foreground" />
      <span>{T.hubNo}</span>
      <span className="font-mono text-xs">{T.hubDireccion}</span>
    </p>
  );
}
