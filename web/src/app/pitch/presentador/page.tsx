import type { Metadata } from "next";
import { Presentador } from "@/components/pitch/presentacion/presentador";

export const metadata: Metadata = {
  title: "Vista de presentador · ARCO",
  description: "Notas, reloj y plan de la presentación de ARCO para quien la da.",
  robots: { index: false },
};

export default function PresentadorPage() {
  return <Presentador />;
}
