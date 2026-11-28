import { EventosView } from "@/components/panel/eventos/eventos-view";
import { metaVista } from "@/components/panel/lib/meta";

export const metadata = metaVista("/panel/eventos");

export default function Page() {
  return <EventosView />;
}
