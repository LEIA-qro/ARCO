import type { Metadata } from "next";
import { AuditoriaMarco } from "@/components/auditoria/auditoria-view";

export const metadata: Metadata = {
  title: "Auditoría · ARCO",
  robots: { index: false, follow: false },
};

/** Superficie propia del auditor: sin el shell del panel. */
export default function AuditoriaLayout({ children }: { children: React.ReactNode }) {
  return <AuditoriaMarco>{children}</AuditoriaMarco>;
}
