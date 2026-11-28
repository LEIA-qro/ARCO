"use client";
import { AlertCircleIcon, LockIcon, WifiOffIcon, InfoIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { cn } from "cn";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ease } from "@/lib/motion";
import { ERRORES, type ErrorPantalla } from "./textos";

/**
 * Región `aria-live="assertive"` siempre presente; adentro, la alerta del error actual.
 * Entra como `card-in` (0.25 s: sube 16 px y escala desde 0.985).
 */
export function RegionError({ error, onAccion, className }: { error: ErrorPantalla | null; onAccion?: (tipo: "volver" | "reintentar") => void; className?: string }) {
  const reduce = useReducedMotion();
  const tx = error ? ERRORES[error] : null;
  const Icono = error === "BLOQUEADO" ? LockIcon : error === "SIN_CONEXION" ? WifiOffIcon : tx?.tono === "neutro" ? InfoIcon : AlertCircleIcon;
  return (
    <div aria-live="assertive" className={className}>
      {tx && (
        <motion.div
          key={error}
          initial={reduce ? false : { opacity: 0, y: 16, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.25, ease: ease.out }}
        >
          <Alert
            variant={tx.tono === "error" ? "destructive" : "default"}
            role={tx.tono === "error" ? "alert" : "status"}
            className={cn("gap-1 rounded-lg px-3.5 py-3 text-sm", tx.tono === "error" ? "border-destructive/40 bg-destructive/[0.04]" : "border-border bg-muted")}
          >
            <Icono />
            <AlertTitle className="font-semibold">{tx.titulo}</AlertTitle>
            {tx.cuerpo && <AlertDescription className={cn("text-pretty", tx.tono === "error" ? "text-foreground/80" : "text-muted-foreground")}>{tx.cuerpo}</AlertDescription>}
            {tx.accion && onAccion && (
              <div className="col-start-2 mt-1.5">
                <Button
                  type="button"
                  variant={tx.accion.tipo === "reintentar" ? "outline" : "link"}
                  size="sm"
                  className={cn(tx.accion.tipo === "volver" && "h-auto px-0 text-destructive")}
                  onClick={() => onAccion(tx.accion!.tipo)}
                >
                  {tx.accion.texto}
                </Button>
              </div>
            )}
          </Alert>
        </motion.div>
      )}
    </div>
  );
}

/** Aviso que no es error del usuario (sesión vencida, sesión cerrada). */
export function AvisoEstado({ texto }: { texto: string }) {
  return (
    <div role="status" className="flex items-start gap-2.5 rounded-lg border border-signal/60 bg-signal/10 px-3.5 py-2.5 text-sm text-foreground">
      <InfoIcon className="mt-0.5 size-4 shrink-0 text-signal-ink" aria-hidden="true" />
      <span>{texto}</span>
    </div>
  );
}
