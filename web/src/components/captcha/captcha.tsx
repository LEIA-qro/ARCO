"use client";
/**
 * CAPTCHA autoalojado (issue 91), compartido por /acceso y /mis-datos.
 *
 *   <Captcha purpose="login" | "tracker" value={estado} onChange={…} disabled? error? ref={…} />
 *   estado: { id, respuesta, kind, vence } | null   ·   ref: { recargar(), enfocar() }
 *
 * La imagen llega como `data:image/png;base64,…` del nodo (tinta oscura sobre fondo transparente)
 * o `data:image/svg+xml;base64,…` del simulador, y se muestra con `<img>` (CSP `img-src 'self'
 * data:`); nunca se inserta marcado en el DOM. En oscuro se invierte con CSS. Sin reloj visible: al
 * vencer pide otro y lo anuncia. Con la fuente simulada (demostración sin backend) se rotula con
 * `rotulo`, pero solo después de montar: el HTML estático no sabe si habrá hub.
 */
import { RotateCw } from "lucide-react";
import { useCallback, useEffect, useId, useImperativeHandle, useRef, useState, useSyncExternalStore, type ReactNode, type Ref } from "react";
import { cn } from "cn";
import { Field, FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { TC, textoFalloCaptcha, type EstadoCaptcha, type FuenteCaptcha, type PropositoCaptcha, type TipoCaptcha } from "@/lib/arco/captcha";
import { crearControlCaptcha, type ControlCaptcha, type EstadoControl } from "./control";
import { fuenteCaptcha } from "./fuente";

export interface CaptchaHandle {
  /** desafío nuevo; se llama tras cada intento fallido */
  recargar(): void;
  /** foco al campo de respuesta (o al botón de recarga si no cargó) */
  enfocar(): void;
}

export interface CaptchaProps {
  purpose: PropositoCaptcha;
  value: EstadoCaptcha | null;
  onChange: (estado: EstadoCaptcha | null) => void;
  disabled?: boolean;
  /** error ya redactado (p. ej. `textoFalloCaptcha(...)`); se asocia al campo */
  error?: string | null;
  /** por omisión, la que toca según `?fuente=hub` */
  fuente?: FuenteCaptcha;
  /** rótulo de demostración de la superficie; solo se muestra con la fuente simulada */
  rotulo?: ReactNode;
  /** clases del campo de respuesta, para igualar a los demás campos del formulario */
  claseEntrada?: string;
  claseEtiqueta?: string;
  /** mueve el foco al campo en cuanto llega el primer desafío */
  enfocarAlCargar?: boolean;
  /** tipo del primer desafío (para conservar la pregunta de texto si el formulario se vuelve a montar) */
  tipoInicial?: TipoCaptcha;
  ref?: Ref<CaptchaHandle>;
}

const INICIAL: EstadoControl = { fase: "cargando", kind: "imagen", desafio: null, vence: null, fallo: null, esperaS: null, anuncio: "", vencio: false, serie: 0 };
const nada = () => () => {};

export function Captcha({ purpose, value, onChange, disabled, error, fuente, rotulo, claseEntrada, claseEtiqueta, enfocarAlCargar, tipoInicial, ref }: CaptchaProps) {
  const [ctl, setCtl] = useState<ControlCaptcha | null>(null);
  const cambio = useRef(onChange);
  cambio.current = onChange;
  const entradaRef = useRef<HTMLInputElement>(null);
  const recargaRef = useRef<HTMLButtonElement>(null);
  const enfocarPendiente = useRef(!!enfocarAlCargar);
  const tipoInicialRef = useRef(tipoInicial);

  useEffect(() => {
    const c = crearControlCaptcha({
      fuente: fuente ?? fuenteCaptcha(),
      purpose,
      tipoInicial: tipoInicialRef.current,
      onDesafio: (d) => cambio.current(d ? { id: d.desafio.challenge_id, respuesta: "", kind: d.desafio.kind, vence: d.vence } : null),
    });
    setCtl(c);
    // un tick después: si el árbol se vuelve a montar enseguida (al leer la URL, StrictMode), el
    // montaje descartado no gasta un desafío del cupo
    const t = setTimeout(() => c.iniciar(), 0);
    return () => {
      clearTimeout(t);
      c.destruir();
    };
  }, [fuente, purpose]);

  const [inicial] = useState<EstadoControl>(() => ({ ...INICIAL, kind: tipoInicial ?? "imagen" }));
  const estado = useSyncExternalStore(ctl?.subscribe ?? nada, () => ctl?.get() ?? inicial, () => inicial);

  const enfocar = useCallback(() => {
    if (ctl?.get().fase === "listo") entradaRef.current?.focus();
    else if (ctl?.get().fase === "error") recargaRef.current?.focus();
    else enfocarPendiente.current = true;
  }, [ctl]);

  useImperativeHandle(ref, () => ({ recargar: () => ctl?.recargar("fallo"), enfocar }), [ctl, enfocar]);

  useEffect(() => {
    if (estado.fase !== "cargando" && enfocarPendiente.current) {
      enfocarPendiente.current = false;
      enfocar();
    }
  }, [estado.fase, estado.serie, enfocar]);

  return (
    <CaptchaVista
      estado={estado}
      value={value}
      disabled={disabled}
      error={error}
      rotulo={rotulo}
      // antes de montar no se sabe (el HTML estático y el primer render deben coincidir)
      simulado={!!ctl && (fuente ?? fuenteCaptcha()).modo === "simulado"}
      claseEntrada={claseEntrada}
      claseEtiqueta={claseEtiqueta}
      entradaRef={entradaRef}
      recargaRef={recargaRef}
      onRespuesta={(v) => value && onChange({ ...value, respuesta: v })}
      onRecargar={() => {
        enfocarPendiente.current = true;
        ctl?.recargar("persona");
      }}
      onAlternar={() => {
        enfocarPendiente.current = true;
        ctl?.alternar();
      }}
    />
  );
}

export interface VistaProps {
  estado: EstadoControl;
  value: EstadoCaptcha | null;
  disabled?: boolean;
  error?: string | null;
  rotulo?: ReactNode;
  simulado: boolean;
  claseEntrada?: string;
  claseEtiqueta?: string;
  entradaRef?: Ref<HTMLInputElement>;
  recargaRef?: Ref<HTMLButtonElement>;
  onRespuesta: (v: string) => void;
  onRecargar: () => void;
  onAlternar: () => void;
}

/** Presentación pura (se prueba con `renderToStaticMarkup`). */
export function CaptchaVista({ estado, value, disabled, error, rotulo, simulado, claseEntrada, claseEtiqueta, entradaRef, recargaRef, onRespuesta, onRecargar, onAlternar }: VistaProps) {
  const base = useId();
  const idEntrada = `${base}-respuesta`;
  const idError = `${base}-error`;
  const idAviso = `${base}-aviso`;
  const { fase, kind, desafio } = estado;
  const imagen = kind === "imagen";
  const cargando = fase === "cargando";
  // si no se pudo cargar el desafío, eso va primero: "escribe los caracteres" no se puede cumplir
  const mensajeError = (fase === "error" && estado.fallo ? textoFalloCaptcha(estado.fallo, kind, estado.esperaS) : null) ?? error;
  const etiqueta = desafio?.prompt ?? (imagen ? `Escribe los 5 caracteres` : TC.cargando);
  // un `value` de otro desafío (o de antes de recargar) no cuenta
  const actual = value && desafio && value.id === desafio.challenge_id ? value : null;
  const describe = [mensajeError && idError, estado.vencio && fase === "listo" && idAviso].filter(Boolean).join(" ") || undefined;
  const nombreRecarga = imagen ? TC.otraImagen : TC.otraPregunta;

  const recarga = (
    <button
      ref={recargaRef}
      type="button"
      onClick={onRecargar}
      disabled={disabled || cargando}
      aria-label={nombreRecarga}
      className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground outline-none hover:bg-muted hover:text-foreground focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:opacity-50 dark:bg-input/20"
    >
      <RotateCw className={cn("size-[18px]", cargando && "motion-safe:animate-spin")} aria-hidden="true" />
    </button>
  );

  return (
    <Field data-invalid={!!mensajeError || undefined} className="gap-2" aria-busy={cargando || undefined}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={idEntrada} className={cn("text-sm leading-snug font-medium text-foreground", claseEtiqueta)}>
          {etiqueta}
        </label>
        {simulado && rotulo}
      </div>

      {imagen && (
        <div className="flex items-center gap-2">
          <div className="relative flex h-[72px] min-w-0 flex-1 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted dark:bg-input/20">
            {desafio?.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- data: URI generado, sin optimización posible
              <img key={desafio.challenge_id} src={desafio.image} alt={TC.altImagen} width={220} height={72} draggable={false} className="h-[72px] w-auto max-w-full select-none dark:invert dark:hue-rotate-180" />
            ) : cargando ? (
              <Spinner aria-hidden="true" className="size-5 text-muted-foreground" />
            ) : null}
          </div>
          {recarga}
        </div>
      )}

      <div className="flex items-center gap-2">
        <Input
          ref={entradaRef}
          id={idEntrada}
          name={imagen ? "captcha-caracteres" : "captcha-respuesta"}
          value={actual?.respuesta ?? ""}
          onChange={(e) => actual && onRespuesta(e.target.value)}
          disabled={disabled || cargando || !actual}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize={imagen ? "characters" : "none"}
          spellCheck={false}
          inputMode={imagen ? "text" : "numeric"}
          maxLength={imagen ? 8 : 12}
          aria-invalid={!!mensajeError || undefined}
          aria-describedby={describe}
          className={cn("h-11 bg-background px-3 text-base md:text-base", imagen && "font-mono tracking-[0.18em] uppercase", claseEntrada)}
        />
        {!imagen && recarga}
      </div>

      <div className="flex flex-col gap-1">
        {mensajeError && <FieldError id={idError}>{mensajeError}</FieldError>}
        {estado.vencio && fase === "listo" && !mensajeError && (
          <p id={idAviso} className="text-sm text-muted-foreground">
            {TC.vencio}
          </p>
        )}
        <button
          type="button"
          onClick={onAlternar}
          disabled={disabled || cargando}
          className="-mx-1 inline-flex min-h-11 w-fit items-center rounded-md px-1 text-sm font-medium text-signal-ink underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 dark:text-brand-3"
        >
          {imagen ? TC.noVeo : TC.usarImagen}
        </button>
      </div>

      <p aria-live="polite" className="sr-only">
        {estado.anuncio && fase === "listo" ? `${estado.anuncio} ${desafio?.prompt ?? ""}` : ""}
      </p>
    </Field>
  );
}
