import type { Metadata } from "next";
import { PanelShell } from "@/components/panel/shell/panel-shell";

// cada vista pone su título (metaVista); la pestaña dice "Bitácora · ARCO"
export const metadata: Metadata = { title: { template: "%s · ARCO", default: "ARCO · Panel" } };

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return <PanelShell>{children}</PanelShell>;
}
