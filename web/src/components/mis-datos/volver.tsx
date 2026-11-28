"use client";
/**
 * Camino visible de regreso, sin depender del Atrás del navegador. En modo demo (se entró como
 * Ciudadano desde el acceso) lleva al acceso con el rol preseleccionado; sin sesión, a la portada,
 * que es de donde llega el ciudadano (el acceso es el login de funcionarios).
 * Es un enlace normal: el portal se desmonta y lo de la persona se borra con él.
 */
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { T } from "@/lib/rastreador/textos";
import { rutaCambioRol } from "@/lib/sesion/navegacion";
import { useSesion } from "@/lib/sesion/sesion";

export function VolverAlAcceso() {
  const cambio = rutaCambioRol(useSesion());
  return (
    <Link
      href={cambio ?? "/"}
      prefetch={false}
      className="-mr-2 ml-auto flex min-h-11 items-center gap-1.5 rounded-md px-2 text-[15px] font-medium text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
    >
      <ArrowLeft className="size-4" aria-hidden="true" />
      {cambio ? (
        <>
          <span className="rounded-sm bg-signal px-1.5 py-px text-xs font-semibold text-signal-foreground">Demo</span>
          {T.cambiarRol}
        </>
      ) : (
        T.volverInicio
      )}
    </Link>
  );
}
