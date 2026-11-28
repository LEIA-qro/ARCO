import Link from "next/link";
import { ArcoGlyph } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";

export const metadata = { title: "Página no encontrada · ARCO" };

/** 404 propio: en español y con salida (el de Next viene en inglés y sin enlace). */
export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col justify-center px-6 py-24">
      <ArcoGlyph className="size-10 text-brand dark:text-foreground" />
      <h1 className="mt-6 text-3xl font-semibold tracking-tight text-balance">Esta página no existe</h1>
      <div className="mt-8">
        <Button nativeButton={false} render={<Link href="/" />}>
          Ir al inicio
        </Button>
      </div>
    </main>
  );
}
