"use client";
/**
 * CAPTCHA autoalojado (issue 91), compartido por /acceso y /mis-datos.
 *
 *   <Captcha purpose="login" | "tracker" value={estado} onChange={…} disabled? error? ref={…} />
 *   estado: { id, respuesta, kind, vence } | null   ·   ref: { recargar(), enfocar() }
 *
 * El reto es una cuadrícula de 3 × 3 imágenes y "Selecciona todas las imágenes con …". Cada casilla
 * es una casilla de verificación con su imagen: `data:image/png;base64,…` del nodo o
 * `data:image/svg+xml;base64,…` del simulador, siempre con `<img>` (CSP `img-src 'self' data:`);
 * nunca se inserta marcado en el DOM. Lo elegido viaja como índices ("0,4,7") en `respuesta`; qué
 * casillas son las correctas solo lo sabe el servidor. "No puedo ver las imágenes" cambia a una
 * pregunta de texto. Sin reloj visible: al vencer pide otro y lo anuncia. Con la fuente simulada
 * (demostración sin backend) se rotula con `rotulo`, pero solo después de montar: el HTML estático
 * no sabe si habrá hub.
 */
import { Check, RotateCw } from "lucide-react";
import { useCallback, useEffect, useId, useImperativeHandle, useRef, useState, useSyncExternalStore, type ReactNode, type Ref } from "react";
import { cn } from "cn";
import { FieldError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { CASILLAS, TC, alternarCasilla, casillasElegidas, textoFalloCaptcha, type EstadoCaptcha, type FuenteCaptcha, type PropositoCaptcha, type TipoCaptcha } from "@/lib/arco/captcha";
import { crearControlCaptcha, type ControlCaptcha, type EstadoControl } from "./control";
import { fuenteCaptcha } from "./fuente";

export interface CaptchaHandle {
  /** desafío nuevo; se llama tras cada intento fallido */
  recargar(): void;
  /** foco a la primera casilla o al campo de respuesta (o al botón de recarga si no cargó) */
  enfocar(): void;
}

export interface CaptchaProps {
  purpose: PropositoCaptcha;
  value: EstadoCaptcha | null;
  onChange: (estado: EstadoCaptcha | null) => void;
  disabled?: boolean;
  /** la respuesta ya se envió y se espera al servidor: se dice sobre el reto */
  verificando?: boolean;
  /** error ya redactado (p. ej. `textoFalloCaptcha(...)`); se asocia al reto */
  error?: string | null;
  /** por omisión, la que toca según `?fuente=hub` */
  fuente?: FuenteCaptcha;
  /** rótulo de demostración de la superficie; solo se muestra con la fuente simulada */
  rotulo?: ReactNode;
  /** clases del campo de la pregunta de texto, para igualar a los demás campos del formulario */
  claseEntrada?: string;
  claseEtiqueta?: string;
  /** mueve el foco al reto en cuanto llega el primer desafío */
  enfocarAlCargar?: boolean;
  /** tipo del primer desafío (para conservar la pregunta de texto si el formulario se vuelve a montar) */
  tipoInicial?: TipoCaptcha;
  ref?: Ref<CaptchaHandle>;
}

const INICIAL: EstadoControl = { fase: "cargando", kind: "imagen", desafio: null, vence: null, fallo: null, esperaS: null, anuncio: "", vencio: false, serie: 0 };
const nada = () => () => {};

export function Captcha({ purpose, value, onChange, disabled, verificando, error, fuente, rotulo, claseEntrada, claseEtiqueta, enfocarAlCargar, tipoInicial, ref }: CaptchaProps) {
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
      verificando={verificando}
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
  verificando?: boolean;
  error?: string | null;
  rotulo?: ReactNode;
  simulado: boolean;
  claseEntrada?: string;
  claseEtiqueta?: string;
  /** la primera casilla (imágenes) o el campo (pregunta de texto) */
  entradaRef?: Ref<HTMLInputElement>;
  recargaRef?: Ref<HTMLButtonElement>;
  onRespuesta: (v: string) => void;
  onRecargar: () => void;
  onAlternar: () => void;
}

const INDICES = Array.from({ length: CASILLAS }, (_, i) => i);
const FOCO = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";

/** Presentación pura (se prueba con `renderToStaticMarkup`). */
export function CaptchaVista({ estado, value, disabled, verificando, error, rotulo, simulado, claseEntrada, claseEtiqueta, entradaRef, recargaRef, onRespuesta, onRecargar, onAlternar }: VistaProps) {
  const base = useId();
  const idTitulo = `${base}-titulo`;
  const idEntrada = `${base}-respuesta`;
  const idError = `${base}-error`;
  const idAviso = `${base}-aviso`;
  const { fase, kind, desafio } = estado;
  const imagen = kind === "imagen";
  const cargando = fase === "cargando";
  // si no se pudo cargar el desafío, eso va primero: "selecciona las imágenes" no se puede cumplir
  const mensajeError = (fase === "error" && estado.fallo ? textoFalloCaptcha(estado.fallo, kind, estado.esperaS) : null) ?? error;
  // un `value` de otro desafío (o de antes de recargar) no cuenta
  const actual = value && desafio && value.id === desafio.challenge_id ? value : null;
  const describe = [mensajeError && idError, estado.vencio && fase === "listo" && idAviso].filter(Boolean).join(" ") || undefined;
  const elegidas = imagen && actual ? casillasElegidas(actual.respuesta) : [];
  const imagenes = imagen && desafio?.images?.length === CASILLAS ? desafio.images : null;
  const quieto = disabled || cargando || !actual;
  const esperando = !!verificando && fase === "listo" && !!actual;

  return (
    <div data-slot="captcha" data-invalid={!!mensajeError || undefined} className="flex w-full flex-col gap-2" aria-busy={cargando || undefined}>
      {simulado && rotulo && <div className="flex justify-end">{rotulo}</div>}

      <div className={cn("w-full max-w-[23rem] overflow-hidden rounded-xl border bg-card", mensajeError ? "border-destructive" : "border-border")}>
        <div className="bg-brand px-4 py-3 text-white">
          {imagen ? (
            <p id={idTitulo} className="text-sm leading-snug text-white/85">
              {TC.instruccion}{" "}
              <strong className="block text-xl leading-tight font-semibold tracking-tight text-white">
                {desafio?.target ?? (cargando ? <span className="my-1 block h-5 w-28 rounded bg-white/20 motion-safe:animate-pulse" /> : "\u00a0")}
              </strong>
            </p>
          ) : (
            <label htmlFor={idEntrada} className={cn("block text-lg leading-snug font-semibold text-white", claseEtiqueta)}>
              {desafio?.prompt ?? (cargando ? TC.cargando : "\u00a0")}
            </label>
          )}
        </div>

        {imagen ? (
          <div role="group" aria-labelledby={idTitulo} aria-describedby={describe} className="relative grid grid-cols-3 gap-1 p-1">
            {INDICES.map((i) =>
              imagenes ? (
                <label
                  key={`${desafio!.challenge_id}-${i}`}
                  className={cn(
                    "relative block aspect-square overflow-hidden rounded-md bg-signal/25 has-[:checked]:outline-2 has-[:checked]:-outline-offset-2 has-[:checked]:outline-signal has-[:focus-visible]:z-10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-card",
                    quieto ? "cursor-default" : "cursor-pointer",
                  )}
                >
                  <input
                    ref={i === 0 ? entradaRef : undefined}
                    type="checkbox"
                    className="peer sr-only"
                    checked={elegidas.includes(i)}
                    onChange={() => actual && onRespuesta(alternarCasilla(actual.respuesta, i))}
                    disabled={quieto}
                    aria-label={TC.casilla(i + 1, CASILLAS)}
                    aria-describedby={describe}
                    aria-invalid={!!mensajeError || undefined}
                  />
                  {/* eslint-disable-next-line @next/next/no-img-element -- data: URI generado, sin optimización posible */}
                  <img
                    src={imagenes[i]}
                    alt=""
                    width={120}
                    height={120}
                    draggable={false}
                    className="size-full rounded-md object-cover transition-transform duration-150 ease-out select-none peer-checked:scale-[0.82] peer-disabled:opacity-60 motion-reduce:transition-none"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1 left-1 flex size-6 scale-50 items-center justify-center rounded-full bg-signal text-signal-foreground opacity-0 shadow-sm transition duration-150 ease-out peer-checked:scale-100 peer-checked:opacity-100 motion-reduce:transition-none"
                  >
                    <Check className="size-4" strokeWidth={3} />
                  </span>
                </label>
              ) : (
                <div key={i} className={cn("aspect-square rounded-md bg-muted", cargando && "motion-safe:animate-pulse")} />
              ),
            )}
            {esperando && (
              <div role="status" className="absolute inset-0 flex items-center justify-center gap-2 bg-card/85 text-sm font-medium text-foreground">
                <Spinner aria-hidden="true" className="size-4" />
                {TC.verificando}
              </div>
            )}
          </div>
        ) : (
          <div className="p-3">
            <Input
              ref={entradaRef}
              id={idEntrada}
              name="captcha-respuesta"
              value={actual?.respuesta ?? ""}
              onChange={(e) => actual && onRespuesta(e.target.value)}
              disabled={quieto}
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              inputMode="numeric"
              maxLength={12}
              aria-invalid={!!mensajeError || undefined}
              aria-describedby={describe}
              className={cn("h-11 bg-background px-3 text-base md:text-base", claseEntrada)}
            />
          </div>
        )}

        <div className="flex items-center justify-between gap-1 border-t border-border px-1 py-0.5">
          <button
            ref={recargaRef}
            type="button"
            onClick={onRecargar}
            disabled={disabled || cargando}
            className={cn("inline-flex min-h-11 items-center gap-2 rounded-md px-2.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50", FOCO)}
          >
            <RotateCw className={cn("size-4 text-muted-foreground", cargando && "motion-safe:animate-spin")} aria-hidden="true" />
            {imagen ? TC.otraImagen : TC.otraPregunta}
          </button>
          <button
            type="button"
            onClick={onAlternar}
            disabled={disabled || cargando}
            className={cn("inline-flex min-h-11 items-center rounded-md px-2.5 text-right text-sm font-medium text-signal-ink underline-offset-4 hover:underline disabled:opacity-50 dark:text-brand-3", FOCO)}
          >
            {imagen ? TC.noVeo : TC.usarImagen}
          </button>
        </div>
      </div>

      {mensajeError && <FieldError id={idError}>{mensajeError}</FieldError>}
      {estado.vencio && fase === "listo" && !mensajeError && (
        <p id={idAviso} className="text-sm text-muted-foreground">
          {TC.vencio}
        </p>
      )}

      <p aria-live="polite" className="sr-only">
        {estado.anuncio && fase === "listo" ? `${estado.anuncio} ${desafio?.prompt ?? ""}` : ""}
      </p>
    </div>
  );
}
