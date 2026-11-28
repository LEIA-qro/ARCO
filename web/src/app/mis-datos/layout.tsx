import type { Metadata } from "next";
import { MarcoMisDatos } from "@/components/mis-datos/marco";

export const metadata: Metadata = {
  title: "Mis datos · ARCO",
  description: "Consulta qué dependencias revisaron tus datos, cuándo y para qué trámite.",
  // la página no tiene nada que indexar: cada persona ve solo lo suyo
  robots: { index: false, follow: false },
};

/** Superficie propia del ciudadano: sin el shell del panel, sin barra lateral ni paleta. */
export default function MisDatosLayout({ children }: { children: React.ReactNode }) {
  return <MarcoMisDatos>{children}</MarcoMisDatos>;
}
