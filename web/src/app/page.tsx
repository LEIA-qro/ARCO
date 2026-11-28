import type { Metadata } from "next";
import { Inicio } from "@/components/inicio/inicio";

export const metadata: Metadata = {
  title: "ARCO · Verificar sin copiar",
  description: "Una dependencia le pregunta a otra y recibe un sí o un no, firmado. Ningún documento viaja. Simulación con datos sintéticos.",
};

// La raíz es la página de inicio (ya no redirige al acceso).
export default function Home() {
  return <Inicio />;
}
