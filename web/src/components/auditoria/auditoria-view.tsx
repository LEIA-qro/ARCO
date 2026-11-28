"use client";
/**
 * Auditoría (R8): una sola tarea. Cargar el paquete de evidencia y revisarlo aquí, en el navegador,
 * sin red: SHA-256 del zip y de cada archivo, el hash recalculado y el encadenado de cada entrada,
 * y el último punto de control contra la bitácora. Del contenido de las filas solo queda si su hash cuadró.
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useCallback, useId, useRef, useState } from "react";
import { ArrowLeft, Check, Copy, FileArchive, LogOut, X } from "lucide-react";
import { ArcoGlyph } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { sha256 } from "@/components/panel/lib/sha256";
import { clearPanelSession } from "@/components/panel/lib/panel-state";
import { GuardaVista } from "@/components/panel/shell/guarda";
import { IdentidadChip } from "@/components/panel/shell/identidad";
import { nodeLabel } from "@/lib/arco/labels";
import { PaqueteInvalido, bitacorasDe, compararPunto, puntosDe, ultimoPunto, veredicto, verificarEncadenado, type Bitacora, type ResultadoCadena, type ResultadoPunto, type Veredicto } from "@/lib/auditoria/cadena";
import { ZipInvalido, leerZip } from "@/lib/auditoria/unzip";
import { rutaCambioRol } from "@/lib/sesion/navegacion";
import { cerrarSesion, useSesion } from "@/lib/sesion/sesion";
import { cn } from "@/lib/utils";

// ---------------------------------------------------------------- marco

/** Encabezado propio, sin el shell del funcionario: marca, volver al acceso (demo), identidad y Salir. La guarda decide quién entra. */
export function AuditoriaMarco({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const sesion = useSesion();
  return (
    <div className="flex min-h-dvh flex-col bg-background text-[16px] text-foreground">
      <header className="border-b border-border">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center gap-2 sm:gap-3 px-4 sm:px-6">
          <ArcoGlyph className="size-8 shrink-0 text-brand dark:text-foreground" />
          <span className="text-[17px] font-semibold tracking-[-0.01em]">Auditoría</span>
          {sesion && (
            <div className="ml-auto flex min-w-0 items-center gap-0 sm:gap-1.5">
              {rutaCambioRol(sesion) && (
                <Button variant="ghost" size="sm" className="h-8 gap-1.5" nativeButton={false} render={<Link href={rutaCambioRol(sesion)!} />}>
                  <ArrowLeft className="size-4" aria-hidden />
                  <span className="max-sm:sr-only">Cambiar de rol (demo)</span>
                </Button>
              )}
              <IdentidadChip />
              <Button
                variant="ghost"
                size="sm"
                className="h-8 gap-1.5"
                onClick={() => {
                  clearPanelSession();
                  void cerrarSesion();
                }}
              >
                <LogOut className="size-4" aria-hidden />
                <span className="max-sm:sr-only">Salir</span>
              </Button>
            </div>
          )}
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pt-12">
        <GuardaVista pathname={pathname}>{children}</GuardaVista>
      </main>
    </div>
  );
}

// ---------------------------------------------------------------- revisión

interface RevisionBitacora {
  b: Bitacora;
  cadena: ResultadoCadena;
  punto: ResultadoPunto | null;
  v: Veredicto;
}

interface Revision {
  nombre: string;
  bytes: number;
  zipSha: string;
  archivos: { name: string; sha: string; bytes: number }[];
  bitacoras: RevisionBitacora[];
}

async function revisar(f: File): Promise<Revision> {
  const buf = new Uint8Array(await f.arrayBuffer());
  const archivos = await leerZip(buf);
  const bitacoras = bitacorasDe(archivos);
  const puntos = puntosDe(archivos);
  return {
    nombre: f.name,
    bytes: buf.length,
    zipSha: sha256(buf),
    archivos: archivos.map((a) => ({ name: a.name, sha: sha256(a.data), bytes: a.data.length })),
    bitacoras: bitacoras.map((b) => {
      const cadena = verificarEncadenado(b.entradas);
      const p = ultimoPunto(b, puntos, bitacoras.length === 1);
      const punto = p ? compararPunto(b.entradas, p) : null;
      return { b, cadena, punto, v: veredicto(cadena, punto) };
    }),
  };
}

const tamano = (n: number) => (n < 1024 ? `${n} B` : n < 1024 * 1024 ? `${(n / 1024).toFixed(n < 10240 ? 1 : 0)} KB` : `${(n / (1024 * 1024)).toFixed(1)} MB`);
/**
 * Lo que pegó la persona, listo para comparar. Acepta la línea de `shasum -a 256` / `sha256sum`
 * (hash y nombre), `SHA256 (x) = …`, `sha256:` o `0x` delante y el hash partido en varias líneas.
 * Si todavía no hay 64 caracteres hexadecimales no se compara: dice cuántos faltan o que no lo parece.
 */
function leerSha(dado: string): { sha: string } | { faltan: number } | { malo: true } | null {
  const t = dado.trim();
  if (!t) return null;
  const suelto = t.match(/(?<![0-9a-f])[0-9a-f]{64}(?![0-9a-f])/i);
  if (suelto) return { sha: suelto[0].toLowerCase() };
  const junto = t.toLowerCase().replace(/^(sha-?256:|0x)\s*/, "").replace(/\s+/g, "");
  if (!/^[0-9a-f]+$/.test(junto) || junto.length > 64) return { malo: true };
  return junto.length === 64 ? { sha: junto } : { faltan: 64 - junto.length };
}

export function AuditoriaView() {
  const [estado, setEstado] = useState<"vacio" | "leyendo" | "listo" | "error">("vacio");
  const [rev, setRev] = useState<Revision | null>(null);
  const [error, setError] = useState<{ nombre: string; motivo: string } | null>(null);
  const [arrastre, setArrastre] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const turno = useRef(0);

  const cargar = useCallback(async (f: File | undefined) => {
    if (!f) return;
    const t = ++turno.current;
    setEstado("leyendo");
    setError(null);
    setRev(null);
    try {
      const r = await revisar(f);
      if (t !== turno.current) return;
      setRev(r);
      setEstado("listo");
    } catch (e) {
      if (t !== turno.current) return;
      setError({ nombre: f.name, motivo: e instanceof ZipInvalido || e instanceof PaqueteInvalido ? e.message : "No se pudo leer el archivo." });
      setEstado("error");
    } finally {
      if (input.current) input.current.value = "";
    }
  }, []);

  return (
    <div className="flex flex-col gap-7">
      <div className="space-y-3">
        <h1 className="text-[1.75rem] leading-[1.15] font-semibold tracking-[-0.022em] sm:text-[2rem]">Verifica un paquete de evidencia</h1>
        <p className="border-l-2 border-border pl-3 text-sm leading-snug text-muted-foreground">Aquí se recalculan los hashes y el encadenado, no las firmas. verify.py revisa los datos de los nodos, no este .zip.</p>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setArrastre(true);
        }}
        onDragLeave={(e) => {
          // pasar encima del botón o del texto también dispara dragleave: solo cuenta si sale de la zona
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setArrastre(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setArrastre(false);
          void cargar(e.dataTransfer.files[0]);
        }}
        className={cn("flex flex-col items-stretch gap-3 rounded-xl border border-dashed p-5 transition-colors sm:flex-row sm:items-center", arrastre && "border-foreground bg-muted")}
      >
        {/* el input solo es el mecanismo del botón: fuera del orden de Tab y del lector */}
        <input ref={input} id="paquete" type="file" accept=".zip,application/zip" tabIndex={-1} aria-hidden className="sr-only" onChange={(e) => void cargar(e.target.files?.[0])} />
        {/* focusableWhenDisabled: mientras lee, el foco se queda en el botón en vez de caer a <body> */}
        <Button size="lg" className="h-12 px-6 text-base font-semibold" onClick={() => input.current?.click()} disabled={estado === "leyendo"} focusableWhenDisabled>
          {estado === "leyendo" ? <Spinner /> : <FileArchive />}
          {rev ? "Cargar otro paquete" : "Cargar paquete"}
        </Button>
        <p className="text-[15px] text-muted-foreground">
          {estado === "leyendo" ? "Leyendo…" : rev ? (
            <>
              <span className="font-mono break-all text-foreground">{rev.nombre}</span> · {tamano(rev.bytes)}
            </>
          ) : (
            "o arrastra aquí el .zip. Se lee en este navegador; no se envía."
          )}
        </p>
      </div>

      {!rev && <p className="-mt-3 text-[15px] text-muted-foreground">El DPO lo descarga en Evidencia.</p>}

      {estado === "error" && error && (
        <p role="alert" className="border-l-4 border-blocked py-1 pl-4 text-[15px]">
          <span className="font-semibold text-blocked">
            No se pudo revisar <span className="font-mono break-all">{error.nombre}</span>.
          </span>{" "}
          {error.motivo}
        </p>
      )}

      {rev && <Resultado rev={rev} />}
    </div>
  );
}

/** Con varias bitácoras, las rotas primero; luego las que no tienen punto de control y al final las íntegras. */
const ORDEN: Record<Veredicto["estado"], number> = { ruptura: 0, encadenada: 1, integra: 2 };

/** "1 con ruptura · 3 íntegras", con el vocabulario de los titulares. */
function Resumen({ bitacoras }: { bitacoras: RevisionBitacora[] }) {
  const cuantas = (e: Veredicto["estado"]) => bitacoras.filter((x) => x.v.estado === e).length;
  const partes = [
    { n: cuantas("ruptura"), una: "con ruptura", varias: "con ruptura", color: "text-blocked" },
    { n: cuantas("encadenada"), una: "encadenada", varias: "encadenadas", color: "" },
    { n: cuantas("integra"), una: "íntegra", varias: "íntegras", color: "text-ok" },
  ].filter((p) => p.n);
  return (
    <h2 className="text-[17px] font-semibold">
      {partes.map((p, i) => (
        <Fragment key={p.una}>
          {i > 0 && <span className="font-normal text-muted-foreground"> · </span>}
          <span className={p.color}>
            {p.n} {p.n === 1 ? p.una : p.varias}
          </span>
        </Fragment>
      ))}
    </h2>
  );
}

function Resultado({ rev }: { rev: Revision }) {
  const varias = rev.bitacoras.length > 1;
  const bitacoras = varias ? [...rev.bitacoras].sort((a, b) => ORDEN[a.v.estado] - ORDEN[b.v.estado]) : rev.bitacoras;
  return (
    <div className="flex flex-col gap-8">
      <section aria-label="Cadena" className="flex flex-col gap-4">
        {varias && <Resumen bitacoras={rev.bitacoras} />}
        {bitacoras.map((x) => (
          <VeredictoBitacora key={x.b.archivo} x={x} titulo={varias ? (x.b.nodo ? nodeLabel(x.b.nodo) : x.b.archivo) : null} />
        ))}
      </section>
      <ShaZip sha={rev.zipSha} />
      <section aria-label="Archivos del paquete">
        <h2 className="mb-2 text-[15px] font-semibold">
          Archivos <span className="font-normal text-muted-foreground">· {rev.archivos.length}</span>
        </h2>
        <ul className="divide-y border-y">
          {rev.archivos.map((a) => (
            <li key={a.name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-0.5 py-2 sm:grid-cols-[minmax(10rem,1fr)_auto_auto]">
              {/* el nombre se parte en vez de cortarse: la extensión es lo que distingue registro_civil.json de .pub */}
              <span className="col-span-2 font-mono text-sm font-medium wrap-anywhere sm:col-span-1">
                {a.name.split("/").map((parte, i) => (
                  <Fragment key={i}>
                    {i > 0 && (
                      <>
                        /<wbr />
                      </>
                    )}
                    {parte}
                  </Fragment>
                ))}
              </span>
              <Hash h={a.sha} className="text-xs text-muted-foreground" />
              <Copiar texto={a.sha} etiqueta={`Copiar el SHA-256 de ${a.name}`} size="icon-xs" />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/** "Falta la entrada 10" · "Faltan las entradas 10 y 11" · "Faltan las entradas 10 a 12" (las que faltan siempre son seguidas). */
function faltanEntradas(desde: number, hasta: number): string {
  if (desde === hasta) return `Falta la entrada ${desde}`;
  return `Faltan las entradas ${desde} ${hasta === desde + 1 ? "y" : "a"} ${hasta}`;
}

/** En las frases se dice "entrada N"; "seq" queda para los rótulos (titular y punto de control), como en el archivo. */
function porQue({ v, cadena, punto }: RevisionBitacora): string {
  if (v.estado !== "ruptura") return cadena.revisadas ? "Cada entrada corresponde a su hash y apunta al de la anterior." : "La bitácora no tiene entradas.";
  if (!cadena.ok) {
    const { ruptura: r, faltan, motivo } = cadena;
    const hueco = faltan.length ? faltanEntradas(faltan[0], faltan[faltan.length - 1]) : null;
    if (motivo === "orden") return `La entrada ${r} está repetida o fuera de orden.`;
    if (motivo === "hueco") return `${hueco} en la numeración.`;
    if (motivo === "contenido") return `El hash de la entrada ${r} no corresponde a su contenido.`;
    return hueco ? `${hueco}, y la entrada ${r} no apunta al hash de la anterior.` : `La entrada ${r} no apunta al hash de la anterior.`;
  }
  if (!punto || punto.estado === "coincide") return "";
  const seq = punto.punto.seq;
  if (punto.estado === "distinto") return `La entrada ${seq} tiene otro hash que el del punto de control.`;
  // se cortó el final: el punto de control conoce entradas que la bitácora ya no trae
  if (seq > cadena.ultimo) return `${faltanEntradas(cadena.ultimo + 1, seq)}: el punto de control registró la ${seq} y la bitácora ${cadena.revisadas ? `termina en la ${cadena.ultimo}` : "está vacía"}.`;
  return `El punto de control registró la entrada ${seq} y la bitácora ya no la tiene.`;
}

function titular(v: Veredicto, revisadas: number): string {
  if (v.estado === "ruptura") return `Ruptura en seq ${v.ruptura}`;
  if (v.estado === "integra") return `Íntegra: seq ${v.primero}–${v.ultimo}`;
  return revisadas ? `Encadenada: seq ${v.primero}–${v.ultimo}` : "Bitácora vacía";
}

/** Verde solo si encadena, cada hash cuadra y el punto de control coincide; sin punto de control, color normal. */
function VeredictoBitacora({ x, titulo }: { x: RevisionBitacora; titulo: string | null }) {
  const { v, cadena, punto } = x;
  const porque = porQue(x);
  return (
    <div role="status" className={cn("border-l-4 py-1 pl-5", v.estado === "integra" ? "border-ok" : v.estado === "ruptura" ? "border-blocked" : "border-muted-foreground")}>
      {titulo && <p className="text-sm font-medium text-muted-foreground">{titulo}</p>}
      <p className={cn("text-2xl font-semibold tracking-tight", v.estado === "integra" ? "text-ok" : v.estado === "ruptura" ? "text-blocked" : "text-foreground")}>{titular(v, cadena.revisadas)}</p>
      <p className="mt-1 text-[15px]">{porque}</p>
      <p className={cn("mt-1 text-sm", punto ? "text-muted-foreground" : "text-foreground")}>
        {!punto
          ? "Sin punto de control: no se puede saber si cortaron el final."
          : punto.estado === "coincide"
            ? `Último punto de control: seq ${punto.punto.seq}, coincide${punto.posteriores ? ` (${punto.posteriores} ${punto.posteriores === 1 ? "entrada posterior" : "entradas posteriores"})` : " con la última entrada"}.`
            : `Último punto de control: seq ${punto.punto.seq}, ${punto.estado === "falta" ? "falta en la bitácora" : "con otro hash"}.`}
      </p>
    </div>
  );
}

function ShaZip({ sha }: { sha: string }) {
  const id = useId();
  const [dado, setDado] = useState("");
  const leido = leerSha(dado);
  // rojo solo con 64 caracteres que no coinciden; incompleto o mal pegado es neutro
  const coincide = leido && "sha" in leido ? leido.sha === sha : null;
  return (
    <section aria-label="SHA-256 del paquete" className="flex flex-col gap-4">
      <div>
        <h2 className="mb-1 text-[15px] font-semibold">SHA-256 del paquete</h2>
        <div className="flex items-center gap-1.5">
          <Hash h={sha} className="min-w-0 text-[13px]" />
          <Copiar texto={sha} etiqueta="Copiar el SHA-256 del paquete" size="icon-sm" />
        </div>
      </div>
      <Field>
        <FieldLabel htmlFor={id} className="text-[15px] font-medium">
          SHA-256 que te dieron <span className="font-normal text-muted-foreground">(opcional)</span>
        </FieldLabel>
        <Input id={id} value={dado} onChange={(e) => setDado(e.target.value)} spellCheck={false} autoComplete="off" aria-invalid={coincide === false || undefined} className="h-11 font-mono text-[13px]" placeholder="64 caracteres hexadecimales" />
        {coincide !== null ? (
          <p role="status" className={cn("flex items-center gap-1.5 text-[15px] font-medium", coincide ? "text-ok" : "text-blocked")}>
            {coincide ? <Check className="size-4" aria-hidden /> : <X className="size-4" aria-hidden />}
            {coincide ? "Coincide" : "No coincide"}
          </p>
        ) : (
          leido && (
            <p role="status" className="text-[15px] text-muted-foreground">
              {"faltan" in leido ? (leido.faltan === 1 ? "Falta 1 carácter." : `Faltan ${leido.faltan} caracteres.`) : "No parece un SHA-256: son 64 caracteres hexadecimales."}
            </p>
          )
        )}
      </Field>
    </section>
  );
}

/**
 * Un SHA-256 en una línea si cabe; si no, en dos mitades de 32 (más fáciles de comparar a ojo que un
 * corte donde caiga). Un clic lo selecciona entero y al copiarlo sale sin espacios.
 */
function Hash({ h, className }: { h: string; className?: string }) {
  return (
    <span className={cn("font-mono select-all", className)}>
      <span className="inline-block">{h.slice(0, 32)}</span>
      <wbr />
      <span className="inline-block">{h.slice(32)}</span>
    </span>
  );
}

function Copiar({ texto, etiqueta, size }: { texto: string; etiqueta: string; size: "icon-xs" | "icon-sm" }) {
  const [copiado, setCopiado] = useState(false);
  return (
    <Button
      size={size}
      variant="ghost"
      aria-label={etiqueta}
      onClick={() => {
        void navigator.clipboard?.writeText(texto).then(() => {
          setCopiado(true);
          setTimeout(() => setCopiado(false), 1600);
        });
      }}
    >
      {copiado ? <Check /> : <Copy />}
    </Button>
  );
}
