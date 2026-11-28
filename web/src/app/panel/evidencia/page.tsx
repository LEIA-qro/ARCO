import { EvidencePage } from "@/components/panel/evidencia/evidence-page";
import { metaVista } from "@/components/panel/lib/meta";

export const metadata = metaVista("/panel/evidencia");

export default function Page() {
  return <EvidencePage />;
}
