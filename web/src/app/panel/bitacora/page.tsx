import { BitacoraView } from "@/components/panel/bitacora/bitacora-view";
import { metaVista } from "@/components/panel/lib/meta";

export const metadata = metaVista("/panel/bitacora");

export default function Page() {
  return <BitacoraView />;
}
