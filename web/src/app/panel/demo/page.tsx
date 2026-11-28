import { DemoStage } from "@/components/panel/demo/demo-stage";
import { metaVista } from "@/components/panel/lib/meta";

export const metadata = metaVista("/panel/demo");

export default function Page() {
  return <DemoStage />;
}
