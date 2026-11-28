import { IntegrityPage } from "@/components/panel/integridad/integrity-page";
import { metaVista } from "@/components/panel/lib/meta";

export const metadata = metaVista("/panel/integridad");

export default function Page() {
  return <IntegrityPage />;
}
