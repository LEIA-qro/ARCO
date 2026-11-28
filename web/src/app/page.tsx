"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { ArcoLockup } from "@/components/brand/logo";

// Mientras no exista la página de inicio, la raíz lleva al acceso.
// El logo se ve solo el instante que tarda en cambiar de ruta.
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    router.replace("/acceso/");
  }, [router]);

  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <ArcoLockup className="h-28 w-auto text-brand dark:text-foreground" />
    </main>
  );
}
