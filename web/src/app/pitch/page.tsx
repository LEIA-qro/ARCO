import type { Metadata } from "next";
import { Presentacion } from "@/components/pitch/presentacion/presentacion";

export const metadata: Metadata = {
  title: "Presentación · ARCO",
  description: "ARCO, verificar sin copiar: la presentación de tres minutos.",
};

export default function PitchPage() {
  return <Presentacion />;
}
