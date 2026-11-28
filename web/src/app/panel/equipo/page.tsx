import { EquipoView } from "@/components/panel/equipo/equipo-view";
import { metaVista } from "@/components/panel/lib/meta";

export const metadata = metaVista("/panel/equipo");

export default function Page() {
  return <EquipoView />;
}
