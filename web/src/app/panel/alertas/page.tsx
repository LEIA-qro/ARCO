import { AlertasView } from "@/components/panel/alertas/alertas-view";
import { metaVista } from "@/components/panel/lib/meta";

export const metadata = metaVista("/panel/alertas");

export default function Page() {
  return <AlertasView />;
}
