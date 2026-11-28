"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { inicioDe } from "@/lib/permisos/derivar";
import { useSesion } from "@/lib/sesion/sesion";

/** `/panel` lleva al inicio del rol de la sesión (sin sesión, la guarda ya mandó al acceso). */
export function PanelHome() {
  const sesion = useSesion();
  const router = useRouter();
  const rol = sesion?.rol;
  useEffect(() => {
    if (rol) router.replace(inicioDe(rol));
  }, [rol, router]);
  return null;
}
