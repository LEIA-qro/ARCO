"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { inicioDe } from "@/lib/permisos/derivar";
import { ROLES } from "@/lib/permisos/matriz";
import type { RolId } from "@/lib/permisos/tipos";
import { guardarSesion, sesionDemo, type Sesion } from "@/lib/sesion/sesion";
import { identidadDe } from "./identidad";

/**
 * Ruta de otro rol (ESPEC §4.3): se dice de quién es y quién eres. Nunca se pinta la vista, ni
 * deshabilitada. En demo se ofrece entrar como el dueño (se queda en la misma ruta).
 */
export function SinPermiso({ sesion, duenos }: { sesion: Sesion; duenos: RolId[] }) {
  const dueno = duenos[0] ? ROLES[duenos[0]] : null;
  return (
    <Bloque
      titulo={dueno ? `Esta vista es de ${dueno.nombre}` : "Esta vista no es de tu rol"}
      cuerpo={`Estás como ${identidadDe(sesion)}. ${ROLES[sesion.rol].nuncaVe}`}
    >
      <Button nativeButton={false} render={<Link href={inicioDe(sesion.rol)} />}>
        Ir a tu inicio
      </Button>
      {sesion.origen === "demo" && dueno && (
        <Button variant="outline" onClick={() => guardarSesion(sesionDemo(dueno.id, sesion.dependencia))}>
          Entrar como {dueno.nombre}
        </Button>
      )}
    </Bloque>
  );
}

/** Vista del grupo Demo con una sesión que no es de demo. */
export function SoloDemo({ sesion }: { sesion: Sesion }) {
  return (
    <Bloque titulo="Esta vista solo existe en modo demo">
      <Button nativeButton={false} render={<Link href={inicioDe(sesion.rol)} />}>
        Ir a tu inicio
      </Button>
    </Bloque>
  );
}

function Bloque({ titulo, cuerpo, children }: { titulo: string; cuerpo?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-24">
      <h2 className="text-3xl font-semibold tracking-tight text-balance">{titulo}</h2>
      {cuerpo && <p className="mt-3 text-lg text-pretty text-muted-foreground">{cuerpo}</p>}
      <div className="mt-8 flex flex-wrap gap-3">{children}</div>
    </div>
  );
}
