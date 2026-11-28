"use client";
/**
 * CAPTCHA de /acceso y /mis-datos (issue 91): ALTCHA, CAPTCHA de código abierto por prueba de trabajo.
 *
 *   <Captcha purpose="login" | "tracker" value={estado} onChange={…} disabled? error? ref={…} />
 *   estado: { id, respuesta, kind, vence } | null   ·   ref: { recargar(), enfocar() }
 *
 * El nodo firma un desafío; `<altcha-widget>` lo resuelve en un Web Worker del mismo origen cuando la
 * persona marca "No soy un robot" (o lo hace con el teclado). No hay imágenes ni pregunta que leer, así
 * que tampoco hace falta una alternativa accesible aparte. Lo que produce el widget (la carga útil
 * firmada con la solución) viaja en `respuesta`; solo el nodo decide si vale. Sin reloj visible: al
 * vencer pide otro y lo anuncia. Con la fuente simulada (demostración sin backend) se rotula con
 * `rotulo`, pero solo después de montar: el HTML estático no sabe si habrá hub.
 */
import "altcha/altcha.css";
import type {} from "altcha/types/react";
import { RotateCw } from "lucide-react";
import { useCallback, useEffect, useId, useImperativeHandle, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type Ref } from "react";
import { cn } from "cn";
import { FieldError } from "@/components/ui/field";
import { Spinner } from "@/components/ui/spinner";
import { TC, textoFalloCaptcha, type EstadoCaptcha, type FuenteCaptcha, type PropositoCaptcha } from "@/lib/arco/captcha";
import { crearControlCaptcha, type ControlCaptcha, type EstadoControl } from "./control";
import { fuenteCaptcha } from "./fuente";

export interface CaptchaHandle {
  /** desafío nuevo; se llama tras cada intento fallido */
  recargar(): void;
  /** foco a la casilla del widget (o al botón de recarga si no cargó) */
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
  /** mueve el foco al reto en cuanto llega el primer desafío */
  enfocarAlCargar?: boolean;
  ref?: Ref<CaptchaHandle>;
}

const INICIAL: EstadoControl = { fase: "cargando", kind: "altcha", desafio: null, vence: null, fallo: null, esperaS: null, anuncio: "", vencio: false, serie: 0 };
const nada = () => () => {};

/** Lo que el widget avisa en `statechange` (`detail.state`) y, al verificar, la carga útil. */
type EventoEstado = CustomEvent<{ state?: string; payload?: string }>;

export function Captcha({ purpose, value, onChange, disabled, verificando, error, fuente, rotulo, enfocarAlCargar, ref }: CaptchaProps) {
  const [ctl, setCtl] = useState<ControlCaptcha | null>(null);
  const [widgetListo, setWidgetListo] = useState(false);
  const cambio = useRef(onChange);
  cambio.current = onChange;
  const widgetRef = useRef<HTMLElement>(null);
  const recargaRef = useRef<HTMLButtonElement>(null);
  const enfocarPendiente = useRef(!!enfocarAlCargar);

  useEffect(() => {
    let vivo = true;
    void import("./altcha-registro").then(() => vivo && setWidgetListo(true));
    return () => {
      vivo = false;
    };
  }, []);

  useEffect(() => {
    const c = crearControlCaptcha({
      fuente: fuente ?? fuenteCaptcha(),
      purpose,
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

  const estado = useSyncExternalStore(ctl?.subscribe ?? nada, () => ctl?.get() ?? INICIAL, () => INICIAL);
  const desafio = estado.desafio;

  // el resultado del widget: la carga útil al verificar; nada en cualquier otro estado
  const actualRef = useRef(value);
  actualRef.current = value;
  useEffect(() => {
    const el = widgetRef.current;
    if (!el || !desafio) return;
    const vence = estado.vence ?? Date.now();
    const alCambiar = (ev: Event) => {
      const { state, payload } = (ev as EventoEstado).detail ?? {};
      const respuesta = state === "verified" && payload ? payload : "";
      if ((actualRef.current?.respuesta ?? "") === respuesta && actualRef.current?.id === desafio.challenge_id) return;
      cambio.current({ id: desafio.challenge_id, respuesta, kind: desafio.kind, vence });
    };
    el.addEventListener("statechange", alCambiar);
    return () => el.removeEventListener("statechange", alCambiar);
  }, [desafio, estado.vence, widgetListo]);

  const enfocar = useCallback(() => {
    const fase = ctl?.get().fase;
    if (fase === "listo" && widgetRef.current) {
      const el = widgetRef.current;
      const casilla = (el.shadowRoot ?? el).querySelector<HTMLElement>("input[type='checkbox'], button, [tabindex]");
      (casilla ?? el).focus();
    } else if (fase === "error") recargaRef.current?.focus();
    else enfocarPendiente.current = true;
  }, [ctl]);

  useImperativeHandle(ref, () => ({ recargar: () => ctl?.recargar("fallo"), enfocar }), [ctl, enfocar]);

  useEffect(() => {
    if (estado.fase !== "cargando" && widgetListo && enfocarPendiente.current) {
      enfocarPendiente.current = false;
      enfocar();
    }
  }, [estado.fase, estado.serie, widgetListo, enfocar]);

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
      widgetListo={widgetListo}
      widgetRef={widgetRef}
      recargaRef={recargaRef}
      onRecargar={() => {
        enfocarPendiente.current = true;
        ctl?.recargar("persona");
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
  /** el módulo del widget ya se cargó en el navegador */
  widgetListo: boolean;
  widgetRef?: Ref<HTMLElement>;
  recargaRef?: Ref<HTMLButtonElement>;
  onRecargar: () => void;
}

const FOCO = "outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card";

/** Colores del widget con los del tema (claro y oscuro salen solos de las variables). */
const TEMA = {
  "--altcha-color-base": "var(--card)",
  "--altcha-color-base-content": "var(--foreground)",
  "--altcha-border-color": "var(--border)",
  "--altcha-checkbox-border-color": "var(--muted-foreground)",
  "--altcha-color-primary": "var(--brand)",
  "--altcha-color-primary-content": "var(--primary-foreground)",
  "--altcha-color-success": "var(--signal)",
  "--altcha-color-success-content": "var(--signal-foreground)",
  "--altcha-color-error": "var(--destructive)",
  "--altcha-spinner-color": "var(--brand)",
  "--altcha-border-radius": "0.75rem",
  "--altcha-max-width": "23rem",
} as CSSProperties;

/** Presentación pura (se prueba con `renderToStaticMarkup`). */
export function CaptchaVista({ estado, value, disabled, verificando, error, rotulo, simulado, widgetListo, widgetRef, recargaRef, onRecargar }: VistaProps) {
  const base = useId();
  const idError = `${base}-error`;
  const idAviso = `${base}-aviso`;
  const { fase, desafio } = estado;
  const cargando = fase === "cargando";
  // si no se pudo cargar el desafío, eso va primero
  const mensajeError = (fase === "error" && estado.fallo ? textoFalloCaptcha(estado.fallo, "altcha", estado.esperaS) : null) ?? error;
  // un `value` de otro desafío (o de antes de recargar) no cuenta
  const actual = value && desafio && value.id === desafio.challenge_id ? value : null;
  const esperando = !!verificando && fase === "listo" && !!actual?.respuesta;
  const describe = [mensajeError && idError, estado.vencio && fase === "listo" && idAviso].filter(Boolean).join(" ") || undefined;

  return (
    <div data-slot="captcha" data-invalid={!!mensajeError || undefined} className="flex w-full flex-col gap-2" aria-busy={cargando || undefined}>
      {simulado && rotulo && <div className="flex justify-end">{rotulo}</div>}

      <div role="group" aria-label={TC.nombre} aria-describedby={describe} className={cn("relative w-full max-w-[23rem]", disabled && "pointer-events-none opacity-60")} aria-disabled={disabled || undefined}>
        {desafio && widgetListo && fase === "listo" ? (
          // un widget nuevo por desafío: así nunca queda el estado "verificado" de uno anterior
          <div key={desafio.challenge_id} className="contents">
            <altcha-widget
              ref={widgetRef}
              challenge={JSON.stringify(desafio.challenge)}
              language="es-419"
              type="checkbox"
              auto="off"
              workers={2}
              configuration={JSON.stringify({ hideLogo: true, minDuration: 400 })}
              style={TEMA}
            />
          </div>
        ) : (
          <div className={cn("flex h-[4.5rem] items-center gap-3 rounded-xl border bg-card px-4 text-sm text-muted-foreground", mensajeError ? "border-destructive" : "border-border")}>
            {cargando ? (
              <>
                <Spinner aria-hidden="true" className="size-4" />
                {TC.cargando}
              </>
            ) : (
              <span>&nbsp;</span>
            )}
          </div>
        )}
        {esperando && (
          <div role="status" className="absolute inset-0 flex items-center justify-center gap-2 rounded-xl bg-card/85 text-sm font-medium text-foreground">
            <Spinner aria-hidden="true" className="size-4" />
            {TC.verificando}
          </div>
        )}
      </div>

      <div className="flex">
        <button
          ref={recargaRef}
          type="button"
          onClick={onRecargar}
          disabled={disabled || cargando}
          className={cn("inline-flex min-h-11 items-center gap-2 rounded-md px-2.5 text-sm font-medium text-foreground hover:bg-muted disabled:opacity-50", FOCO)}
        >
          <RotateCw className={cn("size-4 text-muted-foreground", cargando && "motion-safe:animate-spin")} aria-hidden="true" />
          {TC.otra}
        </button>
      </div>

      {mensajeError && <FieldError id={idError}>{mensajeError}</FieldError>}
      {estado.vencio && fase === "listo" && !mensajeError && (
        <p id={idAviso} className="text-sm text-muted-foreground">
          {TC.vencio}
        </p>
      )}

      <p aria-live="polite" className="sr-only">
        {estado.anuncio && fase === "listo" ? estado.anuncio : ""}
      </p>
    </div>
  );
}
