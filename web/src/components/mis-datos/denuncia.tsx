"use client";
/**
 * Denuncia de una consulta, en tres pantallas del flujo del portal: formulario → revisión → acuse.
 * Cada una es un paso del historial (Atrás vuelve al anterior sin perder lo escrito). Lo capturado
 * vive en el estado del portal; aquí solo se pinta y se valida.
 */
import { AlertCircle, Check, ChevronLeft, Copy, Download, RotateCw } from "lucide-react";
import { forwardRef, useEffect, useId, useRef, useState } from "react";
import { cn } from "cn";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { nodeLabel } from "@/lib/arco/labels";
import { contactoDe } from "@/lib/rastreador/contactos";
import {
  DESCRIPCION_MAX,
  MOTIVOS,
  MOTIVO_TEXTO,
  acuseTexto,
  contactoLegible,
  nombreAcuse,
  primerError,
  validarDenuncia,
  type AcuseDenuncia,
  type BorradorDenuncia,
  type CampoDenuncia,
  type ErroresDenuncia,
  type ViaContacto,
} from "@/lib/rastreador/denuncia";
import { T, desenlaceTexto, fechaLegible } from "@/lib/rastreador/textos";
import type { ConsultaCiudadana } from "@/lib/rastreador/tipos";
import { copiarTexto } from "./copiar";
import { TX } from "./textos-extra";
import { BOTON_PRINCIPAL, BOTON_TEXTO, ENTRADA, INVALIDO_NEUTRO, OPCION_INVALIDA, TITULO } from "./estilos";
import { BarraSesion } from "./tus-consultas";

// ---------------------------------------------------------------- piezas

/** La consulta denunciada, siempre a la vista: quién, cuándo, trámite y resultado. */
function ConsultaDenunciada({ c }: { c: ConsultaCiudadana }) {
  const bloqueada = c.desenlace === "bloqueada";
  return (
    <section aria-label={T.denunciaConsulta} className="rounded-xl border border-border bg-card px-4 py-4 sm:px-5">
      <p className="text-[17px] leading-snug text-foreground">
        <b className="font-semibold">{nodeLabel(c.solicitante)}</b> {bloqueada ? "intentó preguntar a" : "preguntó a"}{" "}
        <b className="font-semibold">{nodeLabel(c.custodio)}</b>
      </p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[15px] leading-snug">
        <dt className="text-muted-foreground">{T.cuando}</dt>
        <dd className="tabular text-foreground">
          <time dateTime={c.fecha}>{fechaLegible(c.fecha)}</time>
        </dd>
        <dt className="text-muted-foreground">{T.denunciaTramite}</dt>
        <dd className="text-foreground">{c.tramite}</dd>
        <dt className="text-muted-foreground">{T.denunciaResultado}</dt>
        <dd className={cn("font-medium", bloqueada ? "text-blocked" : "text-foreground")}>{desenlaceTexto(c).titulo}</dd>
      </dl>
    </section>
  );
}

function ErrorCampo({ id, texto }: { id: string; texto?: string }) {
  if (!texto) return null;
  return (
    <p id={id} className="flex items-start gap-1.5 text-[15px] leading-snug font-medium text-foreground">
      <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      {texto}
    </p>
  );
}

/** Fila táctil de 48 px para un radio o casilla nativos (foco y teclado del navegador). */
const FILA_OPCION =
  "flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border border-border bg-background px-3.5 py-2.5 text-[17px] leading-snug text-foreground transition-colors hover:bg-muted has-checked:border-brand has-checked:bg-secondary has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-background dark:bg-input/20 dark:has-checked:border-brand-3";
const MARCA = "size-5 shrink-0 accent-brand outline-none dark:scheme-dark dark:accent-brand-3";

// ---------------------------------------------------------------- 1 · formulario

interface PropsFormulario {
  consulta: ConsultaCiudadana;
  curpMascara: string;
  borrador: BorradorDenuncia;
  onCambio: (b: BorradorDenuncia) => void;
  onRevisar: () => void;
  onAtras: () => void;
  onSalir: () => void;
}

export const FormularioDenuncia = forwardRef<HTMLHeadingElement, PropsFormulario>(function FormularioDenuncia(
  { consulta, curpMascara, borrador: b, onCambio, onRevisar, onAtras, onSalir },
  tituloRef,
) {
  const [errores, setErrores] = useState<ErroresDenuncia>({});
  const [intentado, setIntentado] = useState(false);
  const base = useId();
  const id = (c: CampoDenuncia) => `${base}-${c}`;
  const refs = useRef<Partial<Record<CampoDenuncia, HTMLElement | null>>>({});

  // tras el primer intento, los errores se corrigen mientras se escribe
  const cambiar = (parcial: Partial<BorradorDenuncia>) => {
    const nuevo = { ...b, ...parcial };
    onCambio(nuevo);
    if (intentado) setErrores(validarDenuncia(nuevo));
  };

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const err = validarDenuncia(b);
    setErrores(err);
    setIntentado(true);
    const primero = primerError(err);
    if (primero) return refs.current[primero]?.focus();
    onRevisar();
  }

  const otro = b.motivo === "otro";
  const restantes = DESCRIPCION_MAX - b.descripcion.length;
  const describe = (c: CampoDenuncia, extra?: string) => [errores[c] ? `${id(c)}-error` : null, extra].filter(Boolean).join(" ") || undefined;

  return (
    <div className="flex flex-col gap-6">
      <BarraSesion curpMascara={curpMascara} onSalir={onSalir}>
        <Button variant="ghost" className={cn(BOTON_TEXTO, "-ml-3")} onClick={onAtras}>
          <ChevronLeft className="size-5" aria-hidden="true" />
          {T.atras}
        </Button>
      </BarraSesion>

      <h1 ref={tituloRef} tabIndex={-1} className={TITULO}>
        {T.denunciar}
      </h1>

      <ConsultaDenunciada c={consulta} />

      <form noValidate onSubmit={enviar} className="flex flex-col gap-7">
        <fieldset className="flex flex-col gap-2.5" aria-describedby={describe("motivo")}>
          <legend className="mb-2.5 text-[17px] font-semibold text-foreground">{T.denunciaMotivo}</legend>
          {MOTIVOS.map((m, i) => (
            <label key={m} className={cn(FILA_OPCION, errores.motivo && OPCION_INVALIDA)}>
              <input
                ref={i === 0 ? (el) => void (refs.current.motivo = el) : undefined}
                type="radio"
                name={`${base}-motivo`}
                value={m}
                checked={b.motivo === m}
                onChange={() => cambiar({ motivo: m })}
                className={MARCA}
              />
              {MOTIVO_TEXTO[m]}
            </label>
          ))}
          <ErrorCampo id={`${id("motivo")}-error`} texto={errores.motivo} />
        </fieldset>

        <div className="flex flex-col gap-2">
          <label htmlFor={id("descripcion")} className="text-[17px] font-semibold text-foreground">
            {otro ? T.denunciaDescripcionOtro : T.denunciaDescripcion}
            {!otro && <span className="font-normal text-muted-foreground"> {T.opcional}</span>}
          </label>
          <Textarea
            ref={(el) => void (refs.current.descripcion = el)}
            id={id("descripcion")}
            value={b.descripcion}
            onChange={(e) => cambiar({ descripcion: e.target.value.slice(0, DESCRIPCION_MAX) })}
            maxLength={DESCRIPCION_MAX}
            rows={3}
            aria-invalid={!!errores.descripcion || undefined}
            aria-describedby={describe("descripcion", `${id("descripcion")}-cuenta`)}
            className={cn("min-h-28 resize-none rounded-lg bg-background px-3.5 py-3 text-[17px] leading-snug md:text-[17px] dark:bg-input/20", INVALIDO_NEUTRO)}
          />
          <p id={`${id("descripcion")}-cuenta`} className={cn("text-right text-sm tabular text-muted-foreground", restantes < 50 && "text-foreground")}>
            {restantes === 1 ? "Queda 1 carácter" : `Quedan ${restantes} caracteres`}
          </p>
          <ErrorCampo id={`${id("descripcion")}-error`} texto={errores.descripcion} />
        </div>

        <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 text-[17px] font-semibold text-foreground">{T.denunciaRespuesta}</legend>
          <p className="-mt-1 text-[15px] text-muted-foreground">{T.denunciaRespuestaAyuda}</p>
          <div className="grid grid-cols-2 gap-2.5">
            {(["correo", "telefono"] as ViaContacto[]).map((v) => (
              <label key={v} className={cn(FILA_OPCION, "justify-center")}>
                <input
                  type="radio"
                  name={`${base}-via`}
                  value={v}
                  checked={b.via === v}
                  onChange={() => cambiar({ via: v, contacto: "" })}
                  className={MARCA}
                />
                {v === "correo" ? T.correo : T.telefono}
              </label>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor={id("contacto")} className="text-[15px] font-medium text-foreground">
              {b.via === "correo" ? T.tuCorreo : T.tuTelefono}
            </label>
            <Input
              ref={(el) => void (refs.current.contacto = el)}
              id={id("contacto")}
              key={b.via}
              value={b.contacto}
              onChange={(e) => cambiar({ contacto: e.target.value })}
              type={b.via === "correo" ? "email" : "tel"}
              inputMode={b.via === "correo" ? "email" : "tel"}
              autoComplete={b.via === "correo" ? "email" : "tel-national"}
              maxLength={b.via === "correo" ? 120 : 20}
              spellCheck={false}
              aria-invalid={!!errores.contacto || undefined}
              aria-describedby={describe("contacto")}
              className={cn(ENTRADA, INVALIDO_NEUTRO)}
            />
            <ErrorCampo id={`${id("contacto")}-error`} texto={errores.contacto} />
          </div>
        </fieldset>

        <div className="flex flex-col gap-2">
          <label className={cn(FILA_OPCION, "items-start py-3", errores.declaro && OPCION_INVALIDA)}>
            <input
              ref={(el) => void (refs.current.declaro = el)}
              type="checkbox"
              checked={b.declaro}
              onChange={(e) => cambiar({ declaro: e.target.checked })}
              aria-invalid={!!errores.declaro || undefined}
              aria-describedby={describe("declaro")}
              className={cn(MARCA, "mt-0.5")}
            />
            <span>{T.denunciaDeclaro}</span>
          </label>
          <ErrorCampo id={`${id("declaro")}-error`} texto={errores.declaro} />
        </div>

        <Button type="submit" className={BOTON_PRINCIPAL}>
          {T.denunciaRevisar}
        </Button>
      </form>
    </div>
  );
});

// ---------------------------------------------------------------- 2 · revisión

interface PropsRevision {
  consulta: ConsultaCiudadana;
  curpMascara: string;
  borrador: BorradorDenuncia;
  enviando: boolean;
  error: boolean;
  onEnviar: () => void;
  onCorregir: () => void;
  onSalir: () => void;
}

function Linea({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 py-3.5 first:pt-0 last:pb-0">
      <dt className="text-sm text-muted-foreground">{etiqueta}</dt>
      <dd className="text-[17px] leading-snug break-words text-foreground">{children}</dd>
    </div>
  );
}

export const RevisarDenuncia = forwardRef<HTMLHeadingElement, PropsRevision>(function RevisarDenuncia(
  { consulta, curpMascara, borrador: b, enviando, error, onEnviar, onCorregir, onSalir },
  tituloRef,
) {
  return (
    <div className="flex flex-col gap-6">
      <BarraSesion curpMascara={curpMascara} onSalir={onSalir}>
        <Button variant="ghost" className={cn(BOTON_TEXTO, "-ml-3")} onClick={onCorregir} disabled={enviando}>
          <ChevronLeft className="size-5" aria-hidden="true" />
          {T.atras}
        </Button>
      </BarraSesion>

      <h1 ref={tituloRef} tabIndex={-1} className={TITULO}>
        {T.denunciaRevisa}
      </h1>

      <ConsultaDenunciada c={consulta} />

      <dl className="flex flex-col divide-y divide-border rounded-xl border border-border bg-card px-4 py-4 sm:px-5">
        <Linea etiqueta={T.denunciaMotivoCorto}>{b.motivo ? MOTIVO_TEXTO[b.motivo] : ""}</Linea>
        {b.descripcion.trim() && (
          <Linea etiqueta={T.denunciaDescripcionCorto}>
            <span className="whitespace-pre-line">{b.descripcion.trim()}</span>
          </Linea>
        )}
        <Linea etiqueta={b.via === "correo" ? T.respuestaCorreo : T.respuestaTelefono}>
          <span className={b.via === "telefono" ? "tabular" : undefined}>{contactoLegible(b)}</span>
        </Linea>
      </dl>

      <div aria-live="assertive" className="empty:hidden">
        {error && (
          <Alert className="px-4 py-3">
            <AlertCircle className="size-4" aria-hidden="true" />
            <AlertDescription className="text-[15px] leading-snug text-foreground">{T.denunciaError}</AlertDescription>
          </Alert>
        )}
      </div>

      <div className="flex flex-col gap-3">
        {/* sigue enfocable mientras envía: un botón disabled suelta el foco al body (teclado y lector) */}
        <Button className={BOTON_PRINCIPAL} onClick={onEnviar} disabled={enviando} focusableWhenDisabled aria-busy={enviando}>
          {enviando ? (
            <>
              <Spinner aria-hidden="true" className="size-5" />
              {T.enviando}
            </>
          ) : error ? (
            <>
              <RotateCw aria-hidden="true" className="size-5" />
              {T.reintentar}
            </>
          ) : (
            T.enviarDenuncia
          )}
        </Button>
        <Button variant="outline" className="h-12 w-full rounded-lg text-[17px] font-medium" onClick={onCorregir} disabled={enviando}>
          {T.corregirDenuncia}
        </Button>
      </div>
    </div>
  );
});

// ---------------------------------------------------------------- 3 · acuse

interface PropsAcuse {
  consulta: ConsultaCiudadana;
  curpMascara: string;
  borrador: BorradorDenuncia;
  acuse: AcuseDenuncia;
  onVolver: () => void;
  onSalir: () => void;
}

export const AcuseDenunciaVista = forwardRef<HTMLHeadingElement, PropsAcuse>(function AcuseDenunciaVista(
  { consulta, curpMascara, borrador: b, acuse: a, onVolver, onSalir },
  tituloRef,
) {
  const [estado, setEstado] = useState<"copiado" | "guardado" | "fallo" | null>(null);
  const unidad = contactoDe(consulta.solicitante);
  const texto = acuseTexto(a, consulta, b);

  useEffect(() => {
    if (!estado || estado === "fallo") return;
    const t = setTimeout(() => setEstado(null), 2500);
    return () => clearTimeout(t);
  }, [estado]);

  function guardar() {
    try {
      const url = URL.createObjectURL(new Blob([texto], { type: "text/plain;charset=utf-8" }));
      const enlace = document.createElement("a");
      enlace.href = url;
      enlace.download = nombreAcuse(a);
      document.body.appendChild(enlace);
      enlace.click();
      enlace.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setEstado("guardado");
    } catch {
      setEstado("fallo");
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <BarraSesion curpMascara={curpMascara} onSalir={onSalir} />

      <div className="flex flex-col gap-3">
        {/* la palomita verde confirma un registro real; en demo no se registró nada */}
        {!a.simulada && (
          <span className="grid size-11 place-items-center rounded-full bg-secondary text-ok" aria-hidden="true">
            <Check className="size-5" />
          </span>
        )}
        <h1 ref={tituloRef} tabIndex={-1} className={TITULO}>
          {a.simulada ? TX.acuseTituloPrueba : T.acuseTitulo}
        </h1>
      </div>

      {a.simulada && (
        <p className="rounded-lg bg-muted px-4 py-3 text-[15px] leading-snug text-foreground">{T.acuseDemo}</p>
      )}

      <div className="flex flex-col gap-1 rounded-xl border border-border bg-card px-4 py-4 sm:px-5">
        <span className="text-sm text-muted-foreground">{T.acuseFolio}</span>
        <span className="font-mono text-[1.375rem] font-semibold tracking-[0.04em] text-foreground">{a.folio}</span>
        <span className="tabular text-[15px] text-muted-foreground">
          <time dateTime={a.recibida}>{fechaLegible(a.recibida)}</time>
        </span>
      </div>

      <dl className="flex flex-col divide-y divide-border rounded-xl border border-border bg-card px-4 py-4 sm:px-5">
        <Linea etiqueta={T.acuseTurnada}>{a.turnadaA}</Linea>
        {/* contacto y plazo solo cuando contactos.ts los tenga confirmados: nada de "pendiente" */}
        {unidad.contacto && <Linea etiqueta={T.acuseContactoUnidad}>{unidad.contacto}</Linea>}
        <Linea etiqueta={T.acuseSigue}>{b.via === "correo" ? T.acuseSigueCorreo : T.acuseSigueTelefono}</Linea>
        {unidad.plazo && <Linea etiqueta={T.acusePlazo}>{unidad.plazo}</Linea>}
      </dl>

      <div className="flex flex-col gap-3">
        <div className="grid grid-cols-2 gap-2.5">
          <Button variant="outline" className="h-12 gap-2 rounded-lg text-[15px] font-medium" onClick={async () => setEstado((await copiarTexto(texto)) ? "copiado" : "fallo")}>
            {estado === "copiado" ? <Check className="size-4 text-ok" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {estado === "copiado" ? T.copiado : T.copiarAcuse}
          </Button>
          <Button variant="outline" className="h-12 gap-2 rounded-lg text-[15px] font-medium" onClick={guardar}>
            {estado === "guardado" ? <Check className="size-4 text-ok" aria-hidden="true" /> : <Download className="size-4" aria-hidden="true" />}
            {estado === "guardado" ? T.guardado : T.guardarAcuse}
          </Button>
        </div>
        <p role="status" className="min-h-5 text-center text-[15px] text-muted-foreground">
          {estado === "fallo" ? TX.acuseFallo : ""}
        </p>
        <Button className={BOTON_PRINCIPAL} onClick={onVolver}>
          {T.volverConsultas}
        </Button>
      </div>
    </div>
  );
});
