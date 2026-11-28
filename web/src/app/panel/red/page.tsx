import { RedView } from "@/components/panel/red/red-view";
import { metaVista } from "@/components/panel/lib/meta";

export const metadata = metaVista("/panel/red");

export default function Page() {
  return <RedView />;
}
