import type { Metadata } from "next";
import { Laboratorio } from "@/components/pitch/laboratorio/laboratorio";

export const metadata: Metadata = {
  title: "Laboratorio del pitch · ARCO",
  description: "Las opciones de escena del pitch, por momento.",
};

export default function LaboratorioPage() {
  return <Laboratorio />;
}
