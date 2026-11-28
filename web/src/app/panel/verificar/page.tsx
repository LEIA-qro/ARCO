import { VerifyPage } from "@/components/panel/verificar/verify-page";
import { metaVista } from "@/components/panel/lib/meta";

export const metadata = metaVista("/panel/verificar");

export default function Page() {
  return <VerifyPage />;
}
