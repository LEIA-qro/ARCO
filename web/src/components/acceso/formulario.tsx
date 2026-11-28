"use client";
/**
 * Camino real: usuario + contraseña → código TOTP. Máquina de estados con useReducer.
 * El paso 1 no llama al servidor; el paso 2 manda los tres datos en una sola petición
 * (node/auth.py valida usuario, contraseña y código juntos y no dice cuál falló).
 *
 * CAPTCHA (issue 91): va en el paso 1 y no se vuelve a pedir en el 2; el desafío resuelto viaja en
 * esa única petición. Se gasta en cada intento: tras cualquier fallo se regresa al paso 1 con uno
 * nuevo, conservando lo escrito (usuario y contraseña; el código si sigue sirviendo). Si vence
 * mientras la persona escribe el código, igual: paso 1, desafío nuevo, nada se borra.
 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useReducer, useRef, useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";
import { Spinner } from "@/components/ui/spinner";
import { Captcha } from "@/components/captcha/captcha";
import { TC, captchaListo, textoFalloCaptcha, type EstadoCaptcha, type FalloCaptcha, type TipoCaptcha } from "@/lib/arco/captcha";
import { dur, ease } from "@/lib/motion";
import { RegionError } from "./aviso";
import { CampoContrasena } from "./campo-contrasena";
import type { EstadoForzado } from "./revision";
import { AuthError, authErrorCode, type AccesoServicio, type Sesion } from "./servicio";
import { T, type ErrorPantalla } from "./textos";
import { BOTON_PRIMARIO } from "./estilos";

type Paso = "credenciales" | "codigo";
type Campo = "usuario" | "contrasena" | "codigo" | "captcha";

interface S {
  paso: Paso;
  usuario: string;
  contrasena: string;
  codigo: string;
  enviando: boolean;
  error: ErrorPantalla | null;
  vacios: Partial<Record<Campo, boolean>>;
  bloqueado: boolean;
  mayus: boolean;
  captcha: EstadoCaptcha | null;
  /** el último tipo de desafío elegido (quien pidió la pregunta de texto la conserva) */
  captchaTipo: TipoCaptcha;
  captchaFallo: FalloCaptcha | null;
  /** al volver al paso 1 por el CAPTCHA, el foco va a su campo */
  enfocarCaptcha: boolean;
}

type A =
  | { type: "set"; campo: Exclude<Campo, "captcha">; valor: string }
  | { type: "captcha"; valor: EstadoCaptcha | null }
  | { type: "captchaFallo"; fallo: FalloCaptcha }
  | { type: "vacios"; vacios: S["vacios"] }
  | { type: "paso"; paso: Paso }
  | { type: "enviar" }
  | { type: "fallo"; error: ErrorPantalla }
  | { type: "volver" }
  | { type: "desbloquear" }
  | { type: "mayus"; activo: boolean }
  | { type: "forzar"; estado: Partial<S> };

export const INICIAL: S = {
  paso: "credenciales",
  usuario: "",
  contrasena: "",
  codigo: "",
  enviando: false,
  error: null,
  vacios: {},
  bloqueado: false,
  mayus: false,
  captcha: null,
  captchaTipo: "imagen",
  captchaFallo: null,
  enfocarCaptcha: false,
};

/** Exportado para `formulario.test.ts`. */
export function reducer(s: S, a: A): S {
  switch (a.type) {
    case "set":
      return { ...s, [a.campo]: a.valor, vacios: { ...s.vacios, [a.campo]: false } };
    case "captcha": {
      // escribir borra el error; un desafío nuevo no (la persona tiene que ver por qué cambió)
      const escribiendo = !!a.valor && a.valor.id === s.captcha?.id;
      return {
        ...s,
        captcha: a.valor,
        captchaTipo: a.valor?.kind ?? s.captchaTipo,
        captchaFallo: escribiendo ? null : s.captchaFallo,
        vacios: escribiendo ? { ...s.vacios, captcha: false } : s.vacios,
      };
    }
    case "captchaFallo":
      // vencido o rechazado: de vuelta al paso 1 con uno nuevo; no se borra nada de lo escrito
      return { ...s, paso: "credenciales", enviando: false, error: null, captcha: null, captchaFallo: a.fallo, enfocarCaptcha: true };
    case "vacios":
      return { ...s, vacios: a.vacios };
    case "paso":
      // el código se conserva si se escribió antes de volver al paso 1 por el CAPTCHA
      return { ...s, paso: a.paso, enviando: false, error: null, vacios: {}, enfocarCaptcha: false };
    case "enviar":
      return { ...s, enviando: true, error: null, captchaFallo: null };
    case "fallo": {
      // el desafío ya se gastó: cualquier fallo regresa al paso 1 con uno nuevo
      const base = { ...s, enviando: false, error: a.error, paso: "credenciales" as const, captcha: null, enfocarCaptcha: true };
      if (a.error === "BLOQUEADO") return { ...base, bloqueado: true, codigo: "" };
      if (a.error === "CREDENCIALES") return { ...base, codigo: "" };
      return base;
    }
    case "volver":
      return { ...s, paso: "credenciales", contrasena: "", codigo: "", error: null, vacios: {} };
    case "desbloquear":
      return { ...s, bloqueado: false, error: null };
    case "mayus":
      return { ...s, mayus: a.activo };
    case "forzar":
      return { ...s, ...a.estado };
  }
}

/** Estados que se pueden abrir por URL para revisión. */
function estadoForzado(e: EstadoForzado | null): Partial<S> | null {
  const paso2 = { paso: "codigo" as const, usuario: "sejuve_op01", contrasena: "••••••••••" };
  switch (e) {
    case "codigo":
      return paso2;
    case "vacio":
      return { vacios: { usuario: true, contrasena: true } };
    case "vacio-codigo":
      return { ...paso2, codigo: "135", vacios: { codigo: true } };
    case "mayus":
      return { usuario: "sejuve_op01", contrasena: "••••", mayus: true };
    case "validando":
      return { ...paso2, codigo: "135790", enviando: true };
    case "credenciales":
      return { ...paso2, error: "CREDENCIALES" };
    case "bloqueada":
      return { ...paso2, error: "BLOQUEADO", bloqueado: true };
    case "sin-conexion":
      return { ...paso2, codigo: "135790", error: "SIN_CONEXION" };
    case "generico":
      return { ...paso2, error: "GENERICO" };
    default:
      return null;
  }
}

const BLOQUEO_MS = 5 * 60_000;
const ID_CAPTCHA = "acceso-captcha";

export function FormularioAcceso({
  servicio,
  forzado,
  onSesion,
}: {
  servicio: AccesoServicio;
  /** se acepta por compatibilidad con la pantalla; solo hay una variante */
  validacion?: string;
  forzado: EstadoForzado | null;
  onSesion: (s: Sesion) => void;
}) {
  // el estado pedido por URL es el estado inicial (la pantalla se monta de nuevo si cambia)
  const [s, dispatch] = useReducer(reducer, forzado, (f) => ({ ...INICIAL, ...(estadoForzado(f) ?? {}) }));
  const reduce = useReducedMotion();
  const usuarioRef = useRef<HTMLInputElement>(null);
  const contrasenaRef = useRef<HTMLInputElement>(null);
  const codigoRef = useRef<HTMLInputElement>(null);
  const [montado, setMontado] = useState(false);
  const conCaptcha = !!servicio.captcha;

  useEffect(() => setMontado(true), []);

  // el bloqueo se levanta solo a los 5 min; sin cuenta regresiva visible (no revela nada)
  useEffect(() => {
    if (!s.bloqueado || forzado === "bloqueada") return;
    const t = setTimeout(() => dispatch({ type: "desbloquear" }), BLOQUEO_MS);
    return () => clearTimeout(t);
  }, [s.bloqueado, forzado]);

  // foco: al cambiar de paso, al primer campo que hay que corregir
  useEffect(() => {
    if (!montado || forzado) return;
    if (s.paso === "codigo") codigoRef.current?.focus();
  }, [s.paso, montado, forzado]);

  // si el desafío vence mientras la persona está en el paso del código, se pide otro sin esperar al envío
  const vence = s.paso === "codigo" && conCaptcha && !forzado ? (s.captcha?.vence ?? null) : null;
  useEffect(() => {
    if (vence === null || s.enviando) return;
    const t = setTimeout(() => dispatch({ type: "captchaFallo", fallo: "CAPTCHA_EXPIRED" }), Math.max(0, vence - Date.now() - 2000));
    return () => clearTimeout(t);
  }, [vence, s.enviando]);

  async function continuar() {
    const vacios = { usuario: !s.usuario.trim(), contrasena: !s.contrasena, captcha: conCaptcha && !forzado && !captchaListo(s.captcha) };
    if (vacios.usuario || vacios.contrasena || vacios.captcha) {
      dispatch({ type: "vacios", vacios });
      if (vacios.usuario) usuarioRef.current?.focus();
      else if (vacios.contrasena) contrasenaRef.current?.focus();
      else document.getElementById(ID_CAPTCHA)?.querySelector<HTMLInputElement>("input")?.focus();
      return;
    }
    dispatch({ type: "paso", paso: "codigo" });
  }

  async function entrar(codigo = s.codigo) {
    if (s.enviando || s.bloqueado) return;
    if (codigo.length !== 6) {
      dispatch({ type: "vacios", vacios: { codigo: true } });
      codigoRef.current?.focus();
      return;
    }
    const captcha = conCaptcha && !forzado ? s.captcha : null;
    if (conCaptcha && !forzado && !captchaListo(captcha)) {
      dispatch({ type: "captchaFallo", fallo: "CAPTCHA_EXPIRED" });
      return;
    }
    dispatch({ type: "enviar" });
    try {
      onSesion(await servicio.login({ usuario: s.usuario.trim(), contrasena: s.contrasena, codigo, captcha: captcha ? { id: captcha.id, respuesta: captcha.respuesta.trim() } : null }));
    } catch (e) {
      const err = authErrorCode(e);
      if (err === "CAPTCHA" && e instanceof AuthError) dispatch({ type: "captchaFallo", fallo: e.captcha ?? "CAPTCHA_INVALID" });
      else dispatch({ type: "fallo", error: err });
    }
  }

  function accion(tipo: "volver" | "reintentar") {
    if (tipo === "volver") {
      dispatch({ type: "volver" });
      requestAnimationFrame(() => contrasenaRef.current?.focus());
    } else if (s.paso === "codigo") entrar();
    else continuar();
  }

  const bloqueado = s.bloqueado;
  const transicion = { duration: reduce ? 0 : dur.base, ease: ease.out };

  return (
    <div>
      <AnimatePresence mode="wait" initial={false}>
        {s.paso === "credenciales" ? (
          <motion.form
            key="credenciales"
            noValidate
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -12 }}
            transition={transicion}
            onSubmit={(e) => {
              e.preventDefault();
              continuar();
            }}
            className="flex flex-col gap-5"
            aria-busy={s.enviando}
          >
            <header>
              <h1 className="text-[2rem] leading-tight font-semibold tracking-[-0.025em] text-foreground">
                {T.titulo}
              </h1>
            </header>

            <Field data-invalid={s.vacios.usuario || undefined}>
              <FieldLabel htmlFor="acceso-usuario">{T.usuario}</FieldLabel>
              <Input
                ref={usuarioRef}
                id="acceso-usuario"
                name="username"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                className="h-11 bg-background px-3 text-base md:text-base"
                value={s.usuario}
                onChange={(e) => dispatch({ type: "set", campo: "usuario", valor: e.target.value })}
                aria-invalid={s.vacios.usuario || undefined}
                aria-describedby={s.vacios.usuario ? "acceso-usuario-error" : undefined}
                disabled={bloqueado || s.enviando}
              />
              {s.vacios.usuario && <FieldError id="acceso-usuario-error">{T.vacioUsuario}</FieldError>}
            </Field>

            <Field data-invalid={s.vacios.contrasena || undefined}>
              <FieldLabel htmlFor="acceso-contrasena">{T.contrasena}</FieldLabel>
              <CampoContrasena
                ref={contrasenaRef}
                id="acceso-contrasena"
                name="password"
                value={s.contrasena}
                onChange={(e) => dispatch({ type: "set", campo: "contrasena", valor: e.target.value })}
                onMayus={(activo) => dispatch({ type: "mayus", activo })}
                aria-invalid={s.vacios.contrasena || undefined}
                aria-describedby={[s.vacios.contrasena && "acceso-contrasena-error", s.mayus && "acceso-mayus"].filter(Boolean).join(" ") || undefined}
                disabled={bloqueado || s.enviando}
              />
              {s.vacios.contrasena && <FieldError id="acceso-contrasena-error">{T.vacioContrasena}</FieldError>}
              {s.mayus && (
                <p id="acceso-mayus" className="text-sm font-medium text-signal-ink">
                  {T.mayus}
                </p>
              )}
            </Field>

            {conCaptcha && (
              <div id={ID_CAPTCHA}>
                <Captcha
                  purpose="login"
                  fuente={servicio.captcha}
                  value={s.captcha}
                  onChange={(valor) => dispatch({ type: "captcha", valor })}
                  disabled={bloqueado || s.enviando}
                  tipoInicial={s.captchaTipo}
                  enfocarAlCargar={s.enfocarCaptcha && !forzado}
                  error={
                    s.captchaFallo
                      ? textoFalloCaptcha(s.captchaFallo, s.captchaTipo)
                      : s.vacios.captcha
                        ? s.captchaTipo === "imagen" ? TC.vacioImagen : TC.vacioTexto
                        : null
                  }
                  rotulo={
                    // mismo rótulo que el mapa: sin hub, todo el acceso es una simulación
                    <span className="inline-flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
                      <span className="size-1.5 rounded-full border border-current" aria-hidden="true" />
                      {T.simulacion}
                    </span>
                  }
                />
              </div>
            )}

            <RegionError error={s.error} onAccion={accion} className="empty:-mt-5" />

            <Button type="submit" size="lg" className={BOTON_PRIMARIO} disabled={bloqueado || s.enviando} aria-busy={s.enviando}>
              {s.enviando && <Spinner />}
              {T.continuar}
            </Button>

          </motion.form>
        ) : (
          <motion.form
            key="codigo"
            noValidate
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            transition={transicion}
            onSubmit={(e) => {
              e.preventDefault();
              entrar();
            }}
            className="flex flex-col gap-5"
            aria-busy={s.enviando}
          >
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/60 py-1.5 pr-1.5 pl-3">
              <span className="min-w-0 truncate text-sm font-medium text-foreground">{s.usuario}</span>
              <Button type="button" variant="ghost" size="sm" onClick={() => dispatch({ type: "volver" })} disabled={s.enviando}>
                {T.cambiar}
              </Button>
            </div>

            <header>
              <h1 className="text-[2rem] leading-tight font-semibold tracking-[-0.025em] text-foreground">{T.codigoTitulo}</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">{T.codigoTexto}</p>
            </header>

            <Field data-invalid={s.vacios.codigo || undefined}>
              <FieldLabel htmlFor="acceso-codigo" className="sr-only">
                {T.codigoTitulo}
              </FieldLabel>
              <InputOTP
                ref={codigoRef}
                id="acceso-codigo"
                maxLength={6}
                inputMode="numeric"
                pattern="^[0-9]*$"
                autoComplete="one-time-code"
                value={s.codigo}
                onChange={(v) => dispatch({ type: "set", campo: "codigo", valor: v.replace(/\D/g, "") })}
                onComplete={(v: string) => entrar(v)}
                disabled={bloqueado || s.enviando}
                aria-invalid={s.vacios.codigo || s.error === "CREDENCIALES" || undefined}
                aria-describedby={s.vacios.codigo ? "acceso-codigo-error" : undefined}
                containerClassName="gap-3"
              >
                {[0, 3].map((inicio, gi) => (
                  <span key={inicio} className="contents">
                    {gi === 1 && <InputOTPSeparator className="text-muted-foreground" />}
                    <InputOTPGroup>
                      {[0, 1, 2].map((j) => (
                        <InputOTPSlot
                          key={j}
                          index={inicio + j}
                          aria-invalid={s.vacios.codigo || s.error === "CREDENCIALES" || undefined}
                          className="h-14 w-12 bg-background text-2xl font-medium tabular first:rounded-l-lg last:rounded-r-lg"
                        />
                      ))}
                    </InputOTPGroup>
                  </span>
                ))}
              </InputOTP>
              {s.vacios.codigo && <FieldError id="acceso-codigo-error">{T.vacioCodigo}</FieldError>}
            </Field>

            <RegionError error={s.error} onAccion={accion} className="empty:-mt-5" />

            <Button type="submit" size="lg" className={BOTON_PRIMARIO} disabled={bloqueado || s.enviando} aria-busy={s.enviando}>
              {s.enviando && <Spinner aria-hidden="true" />}
              {s.enviando ? T.verificando : T.entrar}
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

