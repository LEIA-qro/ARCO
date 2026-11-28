"use client";
import Link from "next/link";
import { ArrowRight, Copy, CreditCard, ShieldX } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { cn } from "cn";
import { ArcoLockup } from "@/components/brand/logo";
import { BorderBeam } from "@/components/magic/border-beam";
import { Marquee } from "@/components/magic/marquee";
import { NumberTicker } from "@/components/magic/number-ticker";
import { TextAnimate } from "@/components/magic/text-animate";
import { Reveal, RevealGroup, RevealItem } from "@/components/motion/reveal";
import hero from "./hero.module.css";

/**
 * Textos que flotan sobre el mapa del inicio. Cada momento es un bloque sin posición propia: la página
 * lo coloca sobre el mapa y el mapa ancla, para esa sección, un instante del guion (guion.ts, MOMENTOS).
 * La historia va del problema a lo que es ARCO y a lo que deja; no narra la consulta paso a paso (eso
 * lo hace el mapa). Cifras: solo las de doc/pitch-analytics.md, con su fuente. Datos sintéticos.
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

/** Tarjeta opaca sobre el mapa (sin desenfoque de fondo: el mapa se anima detrás). */
const TARJETA = "relative overflow-hidden rounded-xl border border-border bg-card/90 [text-shadow:none]";
const FUENTE = "text-sm text-muted-foreground md:text-base";
const CIFRA = "font-semibold leading-none tracking-[-0.04em] tabular-nums text-brand dark:text-foreground";

/** Frase que entra palabra por palabra al llegar a pantalla; con movimiento reducido, texto fijo. */
function Frase({ children, className }: { children: string; className?: string }) {
  const quieto = useReducedMotion();
  if (quieto) return <p className={className}>{children}</p>;
  return (
    <TextAnimate as="p" by="word" animation="blurInUp" duration={0.9} once className={className}>
      {children}
    </TextAnimate>
  );
}

const DOCUMENTOS = ["Acta de nacimiento", "CURP", "Comprobante de domicilio", "Identificación oficial"] as const;

function Copias({ reverse }: { reverse?: boolean }) {
  return (
    <Marquee reverse={reverse} repeat={3} className="p-0 [--duration:32s] [--gap:0.75rem]">
      {DOCUMENTOS.map((d) => (
        <span key={d} className="inline-flex items-center gap-2 rounded-lg border border-border bg-card/90 px-3 py-2 text-sm text-foreground/80 md:text-base">
          <Copy aria-hidden className="size-4 text-muted-foreground" />
          {d}
        </span>
      ))}
    </Marquee>
  );
}

/** Hoy: el problema. Cifra de doc/pitch-analytics.md (beat 1), con su fuente. */
export function MomentoHoy() {
  return (
    <Bloque ancho="max-w-[40rem]">
      <h2 className={TITULO}>Cada trámite pide tus documentos otra vez.</h2>
      <p className={APOYO}>Y cada dependencia se queda con su copia.</p>
      <div aria-hidden className="flex flex-col gap-3 [text-shadow:none] [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
        <Copias />
        <Copias reverse />
      </div>
      <div className="flex items-end gap-4">
        <NumberTicker value={12.6} decimalPlaces={1} aria-label="12.6" className={cn(CIFRA, "text-[clamp(3rem,1.5rem+4vw,5rem)] tracking-[-0.04em]")} />
        <p className={cn(APOYO, "max-w-[18rem] pb-1 text-[clamp(1rem,0.85rem+0.4vw,1.25rem)]")}>trámites por persona al año. Querétaro, primer lugar nacional.</p>
      </div>
      <p className={FUENTE}>INEGI, ENCIG 2025. Población urbana de 18 años y más.</p>
    </Bloque>
  );
}

/** Qué es ARCO, en una frase. El mapa corre la consulta completa mientras se llega aquí. */
export function MomentoArco() {
  return (
    <Bloque>
      <h2 className={TITULO}>ARCO conecta a las dependencias.</h2>
      <Frase className={APOYO}>Una pregunta y la otra contesta sí o no, firmado. Ningún documento viaja.</Frase>
      <p className={cn(TARJETA, "flex items-center gap-3 self-start px-4 py-3 text-base text-foreground md:text-lg")}>
        <CreditCard aria-hidden className="size-5 shrink-0 text-muted-foreground" />
        Como la terminal de un comercio: solo recibe «aprobado».
      </p>
    </Bloque>
  );
}

export function MomentoBloqueo() {
  return (
    <Bloque>
      <h2 className={TITULO}>Sin finalidad autorizada, no hay respuesta.</h2>
      <div className={cn(TARJETA, "flex items-center gap-4 self-start px-5 py-4")}>
        <ShieldX aria-hidden className="size-7 shrink-0 text-blocked" />
        <div className="flex flex-col gap-0.5">
          <p className="text-lg font-semibold text-blocked md:text-xl">Rechazada</p>
          <p className="text-base text-foreground/80 md:text-lg">SEJUVE pregunta a Finanzas por adeudos con el estado.</p>
        </div>
        <BorderBeam size={90} duration={5} borderWidth={1.5} colorFrom="var(--blocked)" colorTo="transparent" />
      </div>
      <p className={APOYO}>La consulta llega, Finanzas la rechaza y el intento queda registrado.</p>
    </Bloque>
  );
}

/** Lo que deja cada consulta: tres tarjetas. Los renglones de bitácora son ilustrativos (simulación). */
export function MomentoDeja() {
  return (
    <Bloque>
      <h2 className={TITULO}>Lo que deja cada consulta.</h2>
      <ul className="flex flex-col gap-3">
        <li className={cn(TARJETA, "flex items-center gap-5 px-5 py-4")}>
          <NumberTicker value={4} startValue={0} direction="down" aria-label="0" className={cn(CIFRA, "w-[1.2ch] text-center text-[clamp(3rem,1.5rem+3.5vw,4.5rem)] tracking-[-0.04em] text-ok dark:text-ok")} />
          <p className="text-lg text-foreground md:text-xl">copias de tus documentos en otra dependencia.</p>
        </li>
        <li className={cn(TARJETA, "flex flex-col gap-3 px-5 py-4")}>
          <p className="text-lg text-foreground md:text-xl">Una bitácora encadenada: si alguien borra un registro, se nota.</p>
          <RevealGroup each={0.35} className="flex flex-col gap-1 font-mono text-sm md:text-base">
            <RevealItem className="text-foreground/80">
              SEJUVE → Registro Civil <span className="text-ok">sí, firmado</span>
            </RevealItem>
            <RevealItem className="text-foreground/80">
              SEJUVE → Finanzas <span className="text-blocked">rechazada</span>
            </RevealItem>
            <RevealItem className="text-muted-foreground">cadena íntegra · 2 registros</RevealItem>
          </RevealGroup>
        </li>
        <li className={cn(TARJETA, "px-5 py-4")}>
          <Link href="/mis-datos/" className="group flex items-center justify-between gap-4 rounded-md text-lg text-foreground focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring md:text-xl">
            Tú puedes ver quién consultó tus datos.
            <ArrowRight aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
          </Link>
        </li>
      </ul>
    </Bloque>
  );
}

/** Cierre: por qué importa. Cifras de doc/pitch-analytics.md (beat 3), cada una con su fuente y cohorte. */
export function MomentoCierre() {
  return (
    <Bloque>
      <h2 className={TITULO}>Una copia que no existe no se puede robar.</h2>
      <dl className="grid grid-cols-2 gap-x-8 gap-y-2">
        <div className="flex flex-col gap-2">
          <dd className={cn(CIFRA, "whitespace-nowrap text-[clamp(2rem,1rem+2.6vw,3.5rem)]")}>
            <span className="mr-[0.25em] text-[0.45em] font-medium tracking-normal text-muted-foreground">USD</span>
            <NumberTicker value={2.76} decimalPlaces={2} aria-label="2.76" className="tracking-[-0.04em] text-inherit dark:text-inherit" /> M
          </dd>
          <dt className={FUENTE}>cuesta en promedio una brecha de datos en Latinoamérica. IBM, 2024.</dt>
        </div>
        <div className="flex flex-col gap-2">
          <dd className={cn(CIFRA, "whitespace-nowrap text-[clamp(2rem,1rem+2.6vw,3.5rem)]")}>
            <NumberTicker value={60} aria-label="60" className="tracking-[-0.04em] text-inherit dark:text-inherit" /> %
          </dd>
          <dt className={FUENTE}>de las brechas involucran el factor humano. Verizon DBIR, 2025.</dt>
        </div>
      </dl>
      <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href="/acceso/" className={ACCION_PRINCIPAL}>
          Entrar
        </Link>
        <Link href="/pitch/" className={ACCION_SECUNDARIA}>
          Ver la presentación
        </Link>
      </div>
    </Bloque>
  );
}
