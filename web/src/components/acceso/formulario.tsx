"use client";
/**
 * Camino real: usuario + contraseña → código TOTP. Máquina de estados con useReducer.
 * Variante "una" (recomendada): el paso 1 no llama al servidor; el paso 2 manda los tres datos.
 * Variante "dos": el paso 1 valida la contraseña y el paso 2 el código (estado "código incorrecto").
 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { cn } from "cn";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "@/components/ui/input-otp";
import { Spinner } from "@/components/ui/spinner";
import { dur, ease } from "@/lib/motion";
import { RegionError } from "./aviso";
import { CampoContrasena } from "./campo-contrasena";
import type { EstadoForzado } from "./revision";
import { authErrorCode, type AccesoServicio, type Sesion, type Validacion } from "./servicio";
import { T, type ErrorPantalla } from "./textos";

type Paso = "credenciales" | "codigo";
type Campo = "usuario" | "contrasena" | "codigo";

interface S {
  paso: Paso;
  usuario: string;
  contrasena: string;
  codigo: string;
  desafio: string | null;
  enviando: boolean;
  error: ErrorPantalla | null;
  vacios: Partial<Record<Campo, boolean>>;
  bloqueado: boolean;
  mayus: boolean;
}

type A =
  | { type: "set"; campo: Campo; valor: string }
  | { type: "vacios"; vacios: S["vacios"] }
  | { type: "paso"; paso: Paso; desafio?: string | null }
  | { type: "enviar" }
  | { type: "fallo"; error: ErrorPantalla }
  | { type: "volver" }
  | { type: "desbloquear" }
  | { type: "mayus"; activo: boolean }
  | { type: "forzar"; estado: Partial<S> };

const INICIAL: S = { paso: "credenciales", usuario: "", contrasena: "", codigo: "", desafio: null, enviando: false, error: null, vacios: {}, bloqueado: false, mayus: false };

function reducer(s: S, a: A): S {
  switch (a.type) {
    case "set":
      return { ...s, [a.campo]: a.valor, vacios: { ...s.vacios, [a.campo]: false } };
    case "vacios":
      return { ...s, vacios: a.vacios };
    case "paso":
      return { ...s, paso: a.paso, desafio: a.desafio ?? s.desafio, enviando: false, error: null, vacios: {}, codigo: "" };
    case "enviar":
      return { ...s, enviando: true, error: null };
    case "fallo": {
      const base = { ...s, enviando: false, error: a.error };
      if (a.error === "BLOQUEADO") return { ...base, bloqueado: true, codigo: "" };
      if (a.error === "CREDENCIALES" || a.error === "CODIGO") return { ...base, codigo: "" };
      if (a.error === "CREDENCIALES_PASO1") return { ...base, contrasena: "" };
      return base;
    }
    case "volver":
      return { ...s, paso: "credenciales", contrasena: "", codigo: "", desafio: null, error: null, vacios: {} };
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
  const paso2 = { paso: "codigo" as const, usuario: "sejuve.op01", contrasena: "••••••••••" };
  switch (e) {
    case "codigo":
      return paso2;
    case "vacio":
      return { vacios: { usuario: true, contrasena: true } };
    case "vacio-codigo":
      return { ...paso2, codigo: "135", vacios: { codigo: true } };
    case "mayus":
      return { usuario: "sejuve.op01", contrasena: "••••", mayus: true };
    case "validando":
      return { ...paso2, codigo: "135790", enviando: true };
    case "credenciales":
      return { ...paso2, error: "CREDENCIALES" };
    case "credenciales-paso1":
      return { usuario: "sejuve.op01", error: "CREDENCIALES_PASO1" };
    case "codigo-incorrecto":
      return { ...paso2, error: "CODIGO" };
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

export function FormularioAcceso({
  servicio,
  validacion,
  forzado,
  onSesion,
}: {
  servicio: AccesoServicio;
  validacion: Validacion;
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

  const enfocarError = useCallback((e: ErrorPantalla) => {
    requestAnimationFrame(() => {
      if (e === "CREDENCIALES_PASO1") contrasenaRef.current?.focus();
      else if (e === "CREDENCIALES" || e === "CODIGO") codigoRef.current?.focus();
    });
  }, []);

  async function continuar() {
    const vacios = { usuario: !s.usuario.trim(), contrasena: !s.contrasena };
    if (vacios.usuario || vacios.contrasena) {
      dispatch({ type: "vacios", vacios });
      (vacios.usuario ? usuarioRef : contrasenaRef).current?.focus();
      return;
    }
    if (validacion === "una") {
      dispatch({ type: "paso", paso: "codigo" });
      return;
    }
    dispatch({ type: "enviar" });
    try {
      const { desafio } = await servicio.loginPaso1({ usuario: s.usuario.trim(), contrasena: s.contrasena });
      dispatch({ type: "paso", paso: "codigo", desafio });
    } catch (e) {
      const code = authErrorCode(e);
      const err: ErrorPantalla = code === "CREDENCIALES" ? "CREDENCIALES_PASO1" : code;
      dispatch({ type: "fallo", error: err });
      enfocarError(err);
    }
  }

  async function entrar(codigo = s.codigo) {
    if (s.enviando || s.bloqueado) return;
    if (codigo.length !== 6) {
      dispatch({ type: "vacios", vacios: { codigo: true } });
      codigoRef.current?.focus();
      return;
    }
    dispatch({ type: "enviar" });
    try {
      const sesion =
        validacion === "una"
          ? await servicio.login({ usuario: s.usuario.trim(), contrasena: s.contrasena, codigo })
          : await servicio.loginPaso2({ desafio: s.desafio ?? "", codigo });
      onSesion(sesion);
    } catch (e) {
      const err = authErrorCode(e);
      dispatch({ type: "fallo", error: err });
      enfocarError(err);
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
      <Compas paso={s.paso} />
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
            className="mt-7 flex flex-col gap-5"
            aria-busy={s.enviando}
          >
            <header>
              <h1 className="text-[2rem] leading-tight font-semibold tracking-[-0.025em] text-foreground">{T.titulo}</h1>
              <p className="mt-1.5 text-sm text-muted-foreground">{T.subtitulo}</p>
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

            <RegionError error={s.error} onAccion={accion} className="empty:-mt-5" />

            <Button type="submit" size="lg" className="h-11 w-full text-[0.95rem]" disabled={bloqueado || s.enviando} aria-busy={s.enviando}>
              {s.enviando && <Spinner />}
              {T.continuar}
            </Button>

            <p className="text-sm leading-snug text-muted-foreground">{T.sinAcceso}</p>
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
            className="mt-7 flex flex-col gap-5"
            aria-busy={s.enviando}
          >
            <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/60 py-1.5 pr-1.5 pl-3">
              <span className="min-w-0 truncate font-mono text-sm text-foreground">{s.usuario}</span>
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
                aria-invalid={s.vacios.codigo || s.error === "CREDENCIALES" || s.error === "CODIGO" || undefined}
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
                          aria-invalid={s.vacios.codigo || s.error === "CREDENCIALES" || s.error === "CODIGO" || undefined}
                          className="h-14 w-12 bg-background font-mono text-2xl font-medium tabular first:rounded-l-lg last:rounded-r-lg"
                        />
                      ))}
                    </InputOTPGroup>
                  </span>
                ))}
              </InputOTP>
              {s.vacios.codigo && <FieldError id="acceso-codigo-error">{T.vacioCodigo}</FieldError>}
            </Field>

            <RegionError error={s.error} onAccion={accion} className="empty:-mt-5" />

            <Button type="submit" size="lg" className="h-11 w-full text-[0.95rem]" disabled={bloqueado || s.enviando} aria-busy={s.enviando}>
              {s.enviando && <Spinner aria-hidden="true" />}
              {s.enviando ? T.verificando : T.entrar}
            </Button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}

/** El formulario también se lee como compás: dos tiempos sobre una línea, de izquierda a derecha. */
function Compas({ paso }: { paso: Paso }) {
  const pasos: { id: Paso; n: string; texto: string }[] = [
    { id: "credenciales", n: "01", texto: "Credenciales" },
    { id: "codigo", n: "02", texto: "Código" },
  ];
  const i = paso === "credenciales" ? 0 : 1;
  return (
    <ol className="flex items-center gap-3 font-mono text-xs" aria-label="Pasos de acceso">
      {pasos.map((p, k) => (
        <li key={p.id} className="flex items-center gap-3" aria-current={k === i ? "step" : undefined}>
          {k > 0 && <span aria-hidden="true" className={cn("h-px w-10 transition-colors", i >= k ? "bg-foreground" : "bg-border")} />}
          <span className={cn("flex items-center gap-2 transition-colors", k === i ? "text-foreground" : k < i ? "text-muted-foreground" : "text-muted-foreground/70")}>
            <span className={cn("size-2 rounded-full border-[1.5px]", k === i ? "border-foreground bg-foreground" : k < i ? "border-ok bg-ok" : "border-muted-foreground/60")} aria-hidden="true" />
            <span className="tabular">{p.n}</span>
            <span>{p.texto}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
