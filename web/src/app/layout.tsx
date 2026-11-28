import "./globals.css";
import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";

export const metadata: Metadata = {
  title: "ARCO",
  description: "Arquitectura de Resguardo y Consulta Oficial. Verificar sin copiar.",
};

// Sigue el tema del sistema sin parpadeo. `?tema=claro|oscuro` lo fuerza (útil para el proyector).
// La página de inicio (`/`) y el laboratorio del pitch van en oscuro por defecto.
const themeScript = `(function(){try{var q=new URLSearchParams(location.search).get("tema");var d=q?q==="oscuro":location.pathname==="/"||location.pathname.indexOf("/pitch/laboratorio")===0||matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <TooltipProvider>{children}</TooltipProvider>
        <Toaster />
      </body>
    </html>
  );
}
