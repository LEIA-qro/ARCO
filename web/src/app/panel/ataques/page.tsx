import { AtaquesView } from "@/components/panel/ataques/ataques-view";
import { metaVista } from "@/components/panel/lib/meta";

export const metadata = metaVista("/panel/ataques");

export default function Page() {
  return <AtaquesView />;
}
