import { NodoView } from "@/components/panel/roles/admin-views";
import { metaVista } from "@/components/panel/lib/meta";

export const metadata = metaVista("/panel/nodo");

export default function Page() {
  return <NodoView />;
}
