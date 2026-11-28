import type { Metadata } from "next";
import { Xroad } from "@/components/pitch/xroad/xroad";

export const metadata: Metadata = {
  title: "¿Y X-Road? · ARCO",
  description: "ARCO va encima de X-Road: X-Road es el camino; ARCO decide qué viaja.",
  robots: { index: false, follow: false },
  other: { google: "notranslate" },
};

export default function XroadPage() {
  return <Xroad />;
}
