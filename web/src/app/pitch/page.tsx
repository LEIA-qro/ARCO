import type { Metadata } from "next";
import { IrAlLaboratorio } from "./ir-al-laboratorio";

export const metadata: Metadata = {
  title: "Presentación · ARCO",
  description: "Las escenas candidatas de la presentación de ARCO.",
};

// Mientras el pitch encadenado no exista, /pitch/ abre el laboratorio de escenas.
export default function PitchPage() {
  return <IrAlLaboratorio />;
}
