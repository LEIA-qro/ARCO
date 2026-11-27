import { ArcoLockup } from "@/components/brand/logo";

// Página vacía a propósito: el stack está listo, el diseño todavía no empieza.
export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <ArcoLockup className="h-28 w-auto text-brand dark:text-foreground" />
    </main>
  );
}
