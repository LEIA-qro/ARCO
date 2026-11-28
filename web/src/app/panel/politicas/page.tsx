import { PoliticasView } from "@/components/panel/politicas/politicas-view";
import { metaVista } from "@/components/panel/lib/meta";

export const metadata = metaVista("/panel/politicas");

export default function Page() {
  return <PoliticasView />;
}
