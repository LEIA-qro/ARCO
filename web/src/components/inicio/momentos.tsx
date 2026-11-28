"use client";
import Link from "next/link";
import { BadgeCheck, Copy, ShieldX } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { cn } from "cn";
import { ArcoLockup } from "@/components/brand/logo";
import { BorderBeam } from "@/components/magic/border-beam";
import { Marquee } from "@/components/magic/marquee";
import { NumberTicker } from "@/components/magic/number-ticker";
import { TextAnimate } from "@/components/magic/text-animate";
import { problemaB } from "@/components/pitch/escenas/problema/problema-b";
import { queEsC } from "@/components/pitch/escenas/que-es/que-es-c";
import { valorH } from "@/components/pitch/escenas/valor/valor-h";
import { EscenaPitch } from "./escena-pitch";
import { Reveal } from "@/components/motion/reveal";
import hero from "./hero.module.css";

/**
 * Textos que flotan sobre el mapa del inicio. Cada momento es un bloque sin posición propia: la página
 * lo coloca sobre el mapa y el mapa ancla, para esa sección, un instante del guion (guion.ts, MOMENTOS).
 * La historia va del problema a lo que es ARCO y a lo que deja; no narra la consulta paso a paso (eso
 * lo hace el mapa). Cifras: solo las de archivo:doc/pitch-analytics.md, con su fuente. Datos sintéticos.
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

/** Sección donde manda el contenido (el mapa queda atenuado detrás): ancho completo, sin velo propio. */
/** escritorio: texto a la izquierda y la escena del pitch a la derecha */
const DOS_COLUMNAS = "lg:grid lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)] lg:items-center lg:gap-x-[clamp(2.5rem,4vw,5rem)]";

function Lienzo({ children, className }: { children: React.ReactNode; className?: string }) {
  // con la escena del pitch al lado, en escritorio usa todo el ancho útil
  const ancho = className?.includes(DOS_COLUMNAS) ? "max-w-[84rem] lg:max-w-[108rem]" : "max-w-[84rem]";
  return (
    <div className={cn("w-full", ancho, HALO)}>
      <Reveal className={cn("flex flex-col gap-8 md:gap-12", className)}>{children}</Reveal>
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
    <Marquee reverse={reverse} repeat={4} className="p-0 [--duration:32s] [--gap:0.75rem]">
      {DOCUMENTOS.map((d) => (
        <span key={d} className="inline-flex items-center gap-2 rounded-lg border border-border bg-card/90 px-3 py-2 text-sm text-foreground/80 md:text-base">
          <Copy aria-hidden className="size-4 text-muted-foreground" />
          {d}
        </span>
      ))}
    </Marquee>
  );
}

/** Hoy: el problema. Cifra de archivo:doc/pitch-analytics.md (beat 1), con su fuente. */
export function MomentoHoy() {
  return (
    <Lienzo className={DOS_COLUMNAS}>
      <div className="flex flex-col gap-4 md:gap-5">
        <h2 className={TITULO}>Cada trámite pide tus documentos otra vez.</h2>
        <p className={APOYO}>Y cada dependencia se queda con su copia.</p>
        <p className={cn(FUENTE, "hidden lg:block")}>12.6 trámites por persona al año en Querétaro, primer lugar nacional. INEGI, ENCIG 2025.</p>
      </div>
      {/* escritorio: la escena del pitch (barras, hojas, carpetas y ARCO 0) */}
      <EscenaPitch
        escena={problemaB}
        etiqueta="Querétaro, 12.6 trámites por persona al año contra 9.5 del promedio nacional. Hoy cada trámite deja copias en cuatro carpetas; con ARCO, cero documentos copiados."
        className="hidden lg:block"
      />
      {/* celular: las cintas y la cifra */}
      <div aria-hidden className="-ml-5 flex w-screen flex-col gap-3 [text-shadow:none] [mask-image:linear-gradient(to_right,transparent,black_8%,black_92%,transparent)] sm:-ml-8 lg:hidden">
        <Copias />
        <Copias reverse />
      </div>
      <div className="flex flex-col gap-3 lg:hidden">
        <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
          <NumberTicker value={12.6} decimalPlaces={1} aria-label="12.6" className={cn(CIFRA, "text-[clamp(4rem,2rem+7vw,9rem)] tracking-[-0.04em]")} />
          <p className={cn(APOYO, "max-w-[24rem] pb-[0.4em]")}>trámites por persona al año. Querétaro, primer lugar nacional.</p>
        </div>
        <p className={FUENTE}>INEGI, ENCIG 2025. Población urbana de 18 años y más.</p>
      </div>
    </Lienzo>
  );
}

/** Qué es ARCO, en una frase; en escritorio, la escena del conector del pitch. */
export function MomentoArco() {
  return (
    <Lienzo className={DOS_COLUMNAS}>
      <div className="flex flex-col gap-5 md:gap-6">
        <h2 className={TITULO}>ARCO conecta a las dependencias.</h2>
        <Frase className={APOYO}>Una pregunta y la otra contesta sí o no, firmado. Ningún documento viaja.</Frase>
        <p className={cn(TARJETA, "flex items-center gap-3 self-start px-4 py-3 text-base text-foreground md:text-lg")}>
          <BadgeCheck aria-hidden className="size-5 shrink-0 text-ok" />
          SEJUVE confirma la edad con Registro Civil, sin pedir papeles.
        </p>
      </div>
      <EscenaPitch
        escena={queEsC}
        etiqueta="El conector de ARCO se monta en la frontera de cada dependencia y solo lee su sistema. SEJUVE pregunta a Registro Civil si tiene entre 18 y 29 años y a CEA si vive en Querétaro; las dos contestan sí. Documentos copiados: 0."
        className="hidden lg:block"
      />
    </Lienzo>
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
          <p className="text-base text-foreground/80 md:text-lg">SEJUVE pregunta a la Secretaría de Finanzas por adeudos con el estado.</p>
        </div>
        <BorderBeam size={90} duration={5} borderWidth={1.5} colorFrom="var(--blocked)" colorTo="transparent" />
      </div>
      <p className={APOYO}>La consulta llega, la Secretaría la rechaza y el intento queda registrado.</p>
    </Bloque>
  );
}

/** Lo que deja cada consulta: tres afirmaciones, sin cajas. */
const DEJA = [
  { titulo: "Cero copias.", detalle: "Tus documentos se quedan con quien los emitió." },
  { titulo: "Todo queda registrado.", detalle: "Una bitácora encadenada: si alguien borra un registro, se nota." },
  { titulo: "Tú lo puedes ver.", detalle: "Quién consultó tus datos, cuándo y para qué.", href: "/mis-datos/" },
] as const;

export function MomentoDeja() {
  return (
    <Lienzo>
      <h2 className={APOYO}>Lo que deja cada consulta</h2>
      <ul className="grid gap-x-12 gap-y-10 md:grid-cols-3">
        {DEJA.map((d) => (
          <li key={d.titulo} className="flex flex-col gap-3 border-t border-foreground/25 pt-6">
            <p className="text-balance text-[clamp(2rem,1.2rem+2.2vw,3.5rem)] font-semibold leading-[1.02] tracking-[-0.03em] text-brand dark:text-foreground">{d.titulo}</p>
            <p className="max-w-[24rem] text-pretty text-lg leading-snug text-foreground/75 md:text-xl">{d.detalle}</p>
            {"href" in d && (
              <Link href={d.href} className={cn(ACCION_SECUNDARIA, "h-11 self-start md:h-11")}>
                Ver mis datos
              </Link>
            )}
          </li>
        ))}
      </ul>
    </Lienzo>
  );
}

/** Cierre: por qué importa. Cifras de archivo:doc/pitch-analytics.md (beat 3), cada una con su fuente y cohorte. */
export function MomentoCierre() {
  return (
    <Lienzo className={DOS_COLUMNAS}>
      <div className="flex flex-col gap-8 md:gap-12">
        <h2 className="max-w-[16ch] text-balance text-[clamp(2.5rem,1rem+5vw,6rem)] font-semibold leading-[0.98] tracking-[-0.04em] text-brand dark:text-foreground lg:text-[clamp(2.5rem,1rem+3.6vw,5rem)]">
          Una copia que no existe no se puede robar.
        </h2>
        {/* celular: las dos cifras; en escritorio la cifra la cuenta la escena */}
        <dl className="flex flex-wrap gap-x-16 gap-y-8 lg:hidden">
          <div className="flex max-w-[20rem] flex-col gap-2">
            <dd className={cn(CIFRA, "whitespace-nowrap text-[clamp(2.25rem,1rem+3vw,4rem)]")}>
              <span className="mr-[0.25em] text-[0.45em] font-medium tracking-normal text-muted-foreground">USD</span>
              <NumberTicker value={2.76} decimalPlaces={2} aria-label="2.76" className="tracking-[-0.04em] text-inherit dark:text-inherit" /> M
            </dd>
            <dt className={FUENTE}>cuesta en promedio una brecha de datos en Latinoamérica. IBM, 2024.</dt>
          </div>
          <div className="flex max-w-[20rem] flex-col gap-2">
            <dd className={cn(CIFRA, "whitespace-nowrap text-[clamp(2.25rem,1rem+3vw,4rem)]")}>
              <NumberTicker value={60} aria-label="60" className="tracking-[-0.04em] text-inherit dark:text-inherit" /> %
            </dd>
            <dt className={FUENTE}>de las brechas involucran el factor humano. Verizon DBIR, 2025.</dt>
          </div>
        </dl>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/acceso/" className={ACCION_PRINCIPAL}>
            Entrar
          </Link>
          <Link href="/pitch/" className={ACCION_SECUNDARIA}>
            Ver la presentación
          </Link>
        </div>
      </div>
      <EscenaPitch
        escena={valorH}
        etiqueta="USD 2.76 millones cuesta en promedio una brecha de datos en Latinoamérica (IBM, 2024). Hoy cuatro dependencias guardan el expediente; con ARCO, una."
        className="hidden lg:block"
      />
    </Lienzo>
  );
}
