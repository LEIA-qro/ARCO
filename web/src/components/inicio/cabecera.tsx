import Link from "next/link";
import { ArcoLockup } from "@/components/brand/logo";
import hero from "./hero.module.css";
import { EnlacesExternos } from "./enlaces-externos";
import { MenuMovil } from "./menu-movil";

const ENLACE =
  "inline-flex h-11 items-center rounded-md px-2 text-sm font-medium text-foreground/80 transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring md:text-base";

const ENTRAR =
  "inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring dark:bg-signal dark:text-signal-foreground dark:hover:bg-signal/90 md:h-11 md:px-5 md:text-base";

/**
 * Barra superior de la landing. Sin posición propia: la landing la monta fija arriba.
 * `logoFijo`: el logo se ve desde el inicio (en la landing aparece al hacer scroll).
 */
export function Cabecera({ logoFijo = false }: { logoFijo?: boolean }) {
  return (
    <header className="w-full bg-linear-to-b from-background from-40% to-transparent">
      <div className="mx-auto flex h-16 max-w-[120rem] items-center justify-between gap-4 px-4 md:h-20 md:px-8">
        <div className="flex items-center gap-3 md:gap-4">
          <Link href="/" aria-label="ARCO, inicio" className={`${logoFijo ? "" : hero.logoCabecera} rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring`}>
            <ArcoLockup aria-hidden className="h-9 w-auto text-brand dark:text-foreground md:h-11" />
          </Link>
          {/* hueco = ancho del logo (h-9 → 72 px; md:h-11 → 88 px) + el gap (12 / 16 px) */}
          <div className={logoFijo ? "" : `${hero.glifosCabecera} [--hueco-logo:84px] md:[--hueco-logo:104px]`}>
            <EnlacesExternos />
          </div>
        </div>
        <nav aria-label="Principal" className="flex items-center gap-1 md:gap-4">
          <Link href="/faq/" className={`${ENLACE} max-sm:hidden`}>FAQ</Link>
          <Link href="/pitch/" className={`${ENLACE} max-sm:hidden`}>Presentación</Link>
          <Link href="/mis-datos/" className={`${ENLACE} max-sm:hidden`}>
            <span className="lg:hidden">Mis datos</span>
            <span className="hidden lg:inline">¿Quién consultó mis datos?</span>
          </Link>
          <MenuMovil />
          <Link href="/acceso/" className={`${ENTRAR} ml-2`}>Entrar</Link>
        </nav>
      </div>
    </header>
  );
}
