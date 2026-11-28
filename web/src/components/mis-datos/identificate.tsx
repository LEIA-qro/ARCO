"use client";
/** Paso 1: la persona se identifica con su CURP y el folio de su solicitud, y resuelve el CAPTCHA. */
import { AlertCircle, ChevronDown, LockKeyhole, RotateCw } from "lucide-react";
import { forwardRef, useId, useRef, useState } from "react";
import { cn } from "cn";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { EJEMPLOS, type Ejemplo } from "@/lib/rastreador/simulado";
import { T, curpValida, curpVisible } from "@/lib/rastreador/textos";
import type { CodigoError } from "@/lib/rastreador/tipos";
import { BOTON_PRINCIPAL, ENTRADA, TITULO } from "./estilos";
import { RotuloDemo } from "./rotulo-demo";

export type AvisoInicio = "salida" | "expiro" | null;

interface Props {
  curp: string;
  folio: string;
  onCurp: (v: string) => void;
  onFolio: (v: string) => void;
  onConsultar: () => void;
  onEjemplo: (e: Ejemplo) => void;
  enviando: boolean;
  error: CodigoError | null;
  aviso: AvisoInicio;
  conEjemplos: boolean;
  /** el CAPTCHA (lo arma `portal.tsx`): va después del folio y antes de consultar */
  captcha?: { nodo: React.ReactNode; listo: boolean; onVacio: () => void };
}

export const Identificate = forwardRef<HTMLHeadingElement, Props>(function Identificate(
  { curp, folio, onCurp, onFolio, onConsultar, onEjemplo, enviando, error, aviso, conEjemplos, captcha },
  tituloRef,
) {
  const [faltan, setFaltan] = useState<{ curp?: boolean; folio?: boolean }>({});
  const [ejemplos, setEjemplos] = useState(false);
  const curpRef = useRef<HTMLInputElement>(null);
  const folioRef = useRef<HTMLInputElement>(null);
  const botonRef = useRef<HTMLButtonElement>(null);
  const idEjemplos = useId();

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (enviando) return;
    const f = { curp: !curpValida(curp), folio: !folio.trim() };
    setFaltan(f);
    if (f.curp) return curpRef.current?.focus();
    if (f.folio) return folioRef.current?.focus();
    if (captcha && !captcha.listo) return captcha.onVacio();
    onConsultar();
  }

  function usarEjemplo(e: Ejemplo) {
    setFaltan({});
    onEjemplo(e);
    setEjemplos(false);
    requestAnimationFrame(() => botonRef.current?.focus());
  }

  return (
    <div className="flex flex-col gap-7">
      {aviso && (
        <p role="status" className="rounded-lg bg-muted px-4 py-3 text-[15px] leading-snug text-foreground">
          {aviso === "salida" ? T.saliste : T.expiro}
        </p>
      )}

      <h1 ref={tituloRef} tabIndex={-1} className={TITULO}>
        {T.titulo}
      </h1>

      <form noValidate onSubmit={enviar} className="flex flex-col gap-5" aria-busy={enviando}>
        <Field data-invalid={faltan.curp || undefined}>
          <FieldLabel htmlFor="md-curp" className="text-[15px] font-medium">
            {T.curp}
          </FieldLabel>
          <Input
            ref={curpRef}
            id="md-curp"
            name="md-curp"
            value={curp}
            onChange={(e) => {
              onCurp(e.target.value.toUpperCase());
              if (faltan.curp) setFaltan((s) => ({ ...s, curp: false }));
            }}
            maxLength={22}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            enterKeyHint="next"
            aria-invalid={faltan.curp || undefined}
            aria-describedby={faltan.curp ? "md-curp-error" : undefined}
            className={cn(ENTRADA, "font-mono tracking-[0.04em] uppercase")}
          />
          {faltan.curp && <FieldError id="md-curp-error" className="text-[15px]">{T.faltaCurp}</FieldError>}
        </Field>

        <Field data-invalid={faltan.folio || undefined}>
          <FieldLabel htmlFor="md-folio" className="text-[15px] font-medium">
            {T.folio}
          </FieldLabel>
          <Input
            ref={folioRef}
            id="md-folio"
            name="md-folio"
            value={folio}
            onChange={(e) => {
              onFolio(e.target.value.toUpperCase());
              if (faltan.folio) setFaltan((s) => ({ ...s, folio: false }));
            }}
            maxLength={32}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="characters"
            spellCheck={false}
            enterKeyHint="go"
            aria-invalid={faltan.folio || undefined}
            aria-describedby={faltan.folio ? "md-folio-error" : "md-folio-ayuda"}
            className={cn(ENTRADA, "font-mono tracking-[0.04em] uppercase")}
          />
          {faltan.folio ? (
            <FieldError id="md-folio-error" className="text-[15px]">{T.faltaFolio}</FieldError>
          ) : (
            <FieldDescription id="md-folio-ayuda" className="text-[15px]">{T.folioAyuda}</FieldDescription>
          )}
        </Field>

        {captcha?.nodo}

        <div aria-live="assertive" className="empty:hidden">
          {error && (
            <Alert className="px-4 py-3">
              <AlertCircle className="size-4" aria-hidden="true" />
              <AlertDescription className="text-[15px] leading-snug text-foreground">
                {error === "IDENTIFICACION" ? T.errorIdentificacion : T.errorConexion}
              </AlertDescription>
            </Alert>
          )}
        </div>

        <Button ref={botonRef} type="submit" className={BOTON_PRINCIPAL} disabled={enviando}>
          {enviando ? (
            <>
              <Spinner aria-hidden="true" className="size-5" />
              {T.consultando}
            </>
          ) : error === "CONEXION" ? (
            <>
              <RotateCw aria-hidden="true" className="size-5" />
              {T.reintentar}
            </>
          ) : (
            T.consultar
          )}
        </Button>

        <p className="-mt-1 flex items-center justify-center gap-2 text-[15px] text-muted-foreground">
          <LockKeyhole className="size-4 shrink-0" aria-hidden="true" />
          {T.privacidad}
        </p>
      </form>

      {conEjemplos && (
        <div className="mt-3 flex flex-col gap-3 border-t border-border pt-6">
          <RotuloDemo />
          <button
            type="button"
            onClick={() => setEjemplos((v) => !v)}
            aria-expanded={ejemplos}
            aria-controls={idEjemplos}
            className="-mx-2 flex min-h-11 w-fit items-center gap-1.5 rounded-md px-2 text-[15px] font-medium text-signal-ink outline-none hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {T.ejemplos}
            <ChevronDown className={cn("size-4 transition-transform duration-200", ejemplos && "rotate-180")} aria-hidden="true" />
          </button>
          {ejemplos && (
            <ul id={idEjemplos} className="flex flex-col divide-y divide-border overflow-hidden rounded-lg border border-border">
              {(Object.keys(EJEMPLOS) as Ejemplo[]).map((k) => (
                <li key={k}>
                  <button
                    type="button"
                    onClick={() => usarEjemplo(k)}
                    className="flex min-h-12 w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-[15px] outline-none hover:bg-muted focus-visible:bg-muted focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
                  >
                    <span>{EJEMPLOS[k].nombre}</span>
                    <span className="font-mono text-sm text-muted-foreground">{curpVisible(EJEMPLOS[k].curp)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
});
