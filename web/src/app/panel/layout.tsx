import type { Metadata } from "next";
import { PanelShell } from "@/components/panel/shell/panel-shell";

export const metadata: Metadata = { title: "ARCO · Panel" };

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return <PanelShell>{children}</PanelShell>;
}
