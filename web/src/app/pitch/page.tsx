import type { Metadata } from "next";
import { Presentacion } from "@/components/pitch/presentacion/presentacion";

export const metadata: Metadata = {
  title: "Presentación · ARCO",
  description: "ARCO, verificar sin copiar: la presentación de tres minutos.",
  // el navegador no ofrece traducir la presentación (ni la reescribe con «traducir siempre»)
  other: { google: "notranslate" },
};

export default function PitchPage() {
  return <Presentacion />;
}
