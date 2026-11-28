import type { Metadata } from "next";
import { PaginaFAQ } from "@/components/faq/pagina";

export const metadata: Metadata = {
  title: "Preguntas frecuentes · ARCO",
  description: "Preguntas frecuentes de ARCO: para quien lo usa y preguntas técnicas.",
};

export default function FAQPage() {
  return <PaginaFAQ />;
}
