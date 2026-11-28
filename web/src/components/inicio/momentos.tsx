import Link from "next/link";
import { cn } from "cn";
import { ArcoLockup } from "@/components/brand/logo";
import { Reveal } from "@/components/motion/reveal";
import hero from "./hero.module.css";

/**
 * Textos que flotan sobre el mapa del inicio. Cada momento es un bloque sin posición propia: la página
 * lo coloca sobre el mapa y el mapa ancla, para esa sección, un instante del guion (guion.ts, MOMENTOS).
 * Los hechos salen de BLUEPRINT.md (predicados §2, ejemplo de aserción y guion del pitch §5). Datos
 * sintéticos: nada de esto es una consulta real.
 */

/** Botón principal: mismo peso que el de la pantalla de acceso (marino; claro en oscuro). */
export const ACCION_PRINCIPAL =
  "inline-flex h-12 items-center justify-center rounded-lg bg-brand px-6 [text-shadow:none] text-base font-semibold text-primary-foreground transition-colors hover:bg-brand/90 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring dark:bg-signal dark:text-signal-foreground dark:hover:bg-signal/90 md:h-14 md:px-8 md:text-lg";

/** Acción secundaria: texto con subrayado, sin caja. */
export const ACCION_SECUNDARIA =
  "inline-flex h-12 items-center rounded-md px-1 text-base font-medium text-foreground underline decoration-foreground/30 underline-offset-[6px] transition-colors hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring md:h-14 md:text-lg";

/** Halo del color de fondo detrás de cada letra: separa el texto de las líneas del mapa. */
const HALO = "[text-shadow:0_0_2px_var(--background),0_0_12px_var(--background),0_0_28px_var(--background)]";

const APOYO = "text-pretty text-[clamp(1.125rem,0.85rem+0.75vw,1.625rem)] leading-snug text-foreground";
const DATO = "font-mono text-sm text-muted-foreground md:text-base";
const TITULO = "text-balance text-[clamp(2.25rem,1rem+3.5vw,4.5rem)] font-semibold leading-[1.02] tracking-[-0.03em]";

/** Bloque legible sobre el mapa: velo difuso sin borde y halo en el texto. */
function Bloque({ children, ancho = "max-w-[34rem]", className }: { children: React.ReactNode; ancho?: string; className?: string }) {
  return (
    <div className={cn("relative isolate w-full", ancho, HALO, className)}>
      <span aria-hidden className="pointer-events-none absolute -inset-x-10 -inset-y-8 -z-10 rounded-[50%] bg-background/80 blur-2xl lg:bg-background/55" />
      <Reveal className="flex flex-col gap-5 md:gap-6">{children}</Reveal>
    </div>
  );
}

/** Las siglas, una por fila: inicial y lo que despliega. */
const SIGLAS = [
  ["A", "rquitectura", "de"],
  ["R", "esguardo", "y"],
  ["C", "onsulta", ""],
  ["O", "ficial", ""],
] as const;

export function MomentoInicio() {
  return (
    <Bloque ancho="max-w-[44rem]">
      <h1 className={cn(hero.lockup, "text-brand dark:text-foreground")}>
        <ArcoLockup className="-my-[calc(var(--alto)*0.125)] -ml-[calc(var(--alto)*0.025)] h-(--alto) w-auto [--alto:clamp(6rem,3.5rem+8vw,11.5rem)] [filter:drop-shadow(0_0_14px_var(--background))]" />
      </h1>
      <p
        aria-label="Arquitectura de Resguardo y Consulta Oficial"
        className="flex flex-col text-[clamp(1.5rem,1rem+1.9vw,2.875rem)] leading-[1.12] tracking-[-0.025em]"
      >
        {SIGLAS.map(([inicial, palabra, nexo]) => (
          <span key={inicial} aria-hidden className={hero.fila}>
            <span className={cn(hero.inicial, "font-semibold text-brand dark:text-foreground")}>{inicial}</span>
            <span className={cn(hero.palabra, "text-foreground/70")}>
              {palabra}
              {nexo && <span className="text-foreground/45"> {nexo}</span>}
            </span>
          </span>
        ))}
      </p>
      <div className={cn(hero.resto, "flex flex-col gap-5 md:gap-6")}>
        <p className={APOYO}>Verificar sin copiar.</p>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/acceso/" className={ACCION_PRINCIPAL}>
            Entrar
          </Link>
          <Link href="/pitch/" className={ACCION_SECUNDARIA}>
            Ver la presentación
          </Link>
        </div>
      </div>
    </Bloque>
  );
}

export function MomentoPregunta() {
  return (
    <Bloque>
      <div className="flex flex-col gap-2">
        <p className={APOYO}>SEJUVE le pregunta a Registro Civil:</p>
        <h2 className={TITULO}>¿Tiene entre 18 y 29 años?</h2>
      </div>
      <p className={APOYO}>Con una finalidad registrada y su fundamento legal.</p>
      <p className={DATO}>
        SEJUVE-JUVENTUDES-2026 <span className="whitespace-nowrap">· LPDPPSO Qro, art. 64 fr. II</span>
      </p>
    </Bloque>
  );
}

export function MomentoFirmado() {
  return (
    <Bloque>
      <h2 className="text-[clamp(3.5rem,1rem+6vw,6rem)] font-semibold leading-none tracking-[-0.04em] text-ok">Sí.</h2>
      <p className={APOYO}>Registro Civil contesta con su firma. El acta se queda en su sistema.</p>
      <p className={DATO}>edad_en_rango_18_29: true · firma EdDSA</p>
    </Bloque>
  );
}

export function MomentoBloqueo() {
  return (
    <Bloque>
      <h2 className="text-[clamp(3rem,1rem+5vw,6rem)] font-semibold leading-none tracking-[-0.04em] text-blocked">Bloqueada.</h2>
      <p className={APOYO}>SEJUVE le pregunta a Finanzas por adeudos con el estado, sin una finalidad autorizada. La consulta llega y Finanzas la rechaza.</p>
      <p className={DATO}>decision: deny</p>
    </Bloque>
  );
}

export function MomentoCierre() {
  return (
    <Bloque>
      <h2 className={TITULO}>Cada consulta queda en una bitácora encadenada.</h2>
      <p className={APOYO}>Quién preguntó, a quién y para qué; la respuesta no se guarda. Si alguien borra un registro, la cadena se rompe y se nota.</p>
      <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href="/acceso/" className={ACCION_PRINCIPAL}>
          Entrar
        </Link>
        <Link href="/pitch/" className={ACCION_SECUNDARIA}>
          Ver la presentación
        </Link>
      </div>
      <Link href="/mis-datos/" className={cn(ACCION_SECUNDARIA, "self-start text-muted-foreground")}>
        ¿Quién consultó mis datos?
      </Link>
    </Bloque>
  );
}
