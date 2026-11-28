import type { Metadata } from "next";
import { PantallaAcceso } from "@/components/acceso/pantalla";

export const metadata: Metadata = {
  title: "Entrar · ARCO",
  description: "Acceso para personal autorizado de las dependencias.",
};

export default function AccesoPage() {
  return <PantallaAcceso />;
}
