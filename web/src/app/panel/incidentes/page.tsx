import { IncidentesView } from "@/components/panel/incidentes/incidentes-view";
import { metaVista } from "@/components/panel/lib/meta";

export const metadata = metaVista("/panel/incidentes");

export default function Page() {
  return <IncidentesView />;
}
