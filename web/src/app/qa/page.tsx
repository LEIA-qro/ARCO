import type { Metadata } from "next";
import { PaginaQA } from "@/components/qa/pagina";

export const metadata: Metadata = {
  title: "Preguntas y respuestas · ARCO",
  description: "Preguntas frecuentes de ARCO: para quien lo usa y las preguntas difíciles del jurado.",
};

export default function QAPage() {
  return <PaginaQA />;
}
