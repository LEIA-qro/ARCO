"use client";
import { useEffect, useState } from "react";
import { cn } from "cn";
import type { AccesoServicio } from "./servicio";
import { T } from "./textos";

type Estado = "comprobando" | "ok" | "sin_conexion";

/** Indicador del pie: GET /api/health al montar y cada 10 s con la pestaña visible, límite de 2 s. */
export function EstadoHub({ servicio }: { servicio: AccesoServicio }) {
  const [estado, setEstado] = useState<Estado>(() => {
    const i = servicio.instantanea?.();
    return i ? (i.salud ? "ok" : "sin_conexion") : "comprobando";
  });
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

  return (
    <p role="status" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
      <span
        aria-hidden="true"
        className={cn("size-2 rounded-full", estado === "ok" ? "bg-ok" : estado === "sin_conexion" ? "bg-muted-foreground" : "border border-muted-foreground")}
      />
      <span className={cn(estado === "ok" && "text-foreground")}>{estado === "ok" ? T.hubOk : estado === "sin_conexion" ? T.hubNo : T.hubComprobando}</span>
      {estado === "sin_conexion" && <span className="font-mono text-xs">{T.hubDireccion}</span>}
    </p>
  );
}
