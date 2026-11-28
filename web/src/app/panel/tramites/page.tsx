import { TramitesView } from "@/components/panel/roles/operator-views";
import { metaVista } from "@/components/panel/lib/meta";

export const metadata = metaVista("/panel/tramites");

export default function Page() {
  return <TramitesView />;
}
