import { ArcoLockup } from "@/components/brand/logo";

// Página provisional: solo confirma que el stack (Tailwind, tokens, fuentes, marca) compila.
export default function Home() {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="grid justify-items-center gap-4 text-center">
        <ArcoLockup className="h-28 w-auto text-brand dark:text-foreground" />
        <p className="text-muted-foreground">Verificar sin copiar.</p>
      </div>
    </main>
  );
}
