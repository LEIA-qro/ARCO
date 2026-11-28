"use client";
/**
 * Guarda de las vistas (ESPEC §4.3). Aplica `veredictoRuta(sesion, ruta)`:
 * - sin sesión → /acceso (con `volver`, y `motivo` si venció o se cerró);
 * - vista de otro rol → <SinPermiso>; vista de demo sin modo demo → <SoloDemo>;
 * - ciudadano o auditor en /panel → su superficie.
 * Nunca pinta la vista ajena.
 */
import { useRouter } from "next/navigation";
import { createContext, useContext, useEffect } from "react";
import { veredictoRuta, type Veredicto } from "@/lib/permisos/derivar";
import { motivoSinSesion, useSesion, useSesionCargada } from "@/lib/sesion/sesion";
import { SinPermiso, SoloDemo } from "./sin-permiso";

type VeredictoOk = Extract<Veredicto, { tipo: "ok" }>;
const VeredictoContext = createContext<VeredictoOk | null>(null);

/** Dentro de una vista: con qué alcance y desfase la ve la sesión (null fuera de la guarda o en rutas libres). */
export function useVeredicto(): VeredictoOk | null {
  return useContext(VeredictoContext);
}

export function rutaDeAcceso(ruta: string, motivo: "expirada" | "salida" | null): string {
  const q = new URLSearchParams();
  if (motivo) q.set("motivo", motivo);
  if (motivo !== "salida") q.set("volver", ruta);
  return `/acceso?${q.toString()}`;
}

export function GuardaVista({ pathname, children }: { pathname: string; children: React.ReactNode }) {
  const sesion = useSesion();
  const cargada = useSesionCargada();
  const router = useRouter();
  const v = cargada ? veredictoRuta(sesion, pathname) : null;

  useEffect(() => {
    if (!v) return;
    if (v.tipo === "sin_sesion") router.replace(rutaDeAcceso(pathname, motivoSinSesion()));
    else if (v.tipo === "otra_superficie") router.replace(v.destino);
  }, [v?.tipo, v && v.tipo === "otra_superficie" ? v.destino : null, pathname, router]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!v || v.tipo === "sin_sesion" || v.tipo === "otra_superficie") return null;
  if (v.tipo === "no_es_tuya") return <SinPermiso sesion={sesion!} duenos={v.duenos} />;
  if (v.tipo === "solo_demo") return <SoloDemo sesion={sesion!} />;
  return <VeredictoContext.Provider value={v.tipo === "ok" ? v : null}>{children}</VeredictoContext.Provider>;
}
