"use client";
/**
 * Portal ciudadano: identifícate → tus consultas → detalle (con qué puedes hacer) → denuncia →
 * revisión → acuse. Los datos viven en estado de React: nada va a la URL ni se guarda en el
 * navegador. Cada paso es una entrada del historial (`historial.ts`): Atrás retrocede un paso y,
 * desde el primero, sale a donde venías; en `history.state` solo va el nombre del paso. La CURP completa solo existe mientras la persona la escribe; al recibir la
 * respuesta se descarta y queda solo enmascarada. Todo se borra con "Salir", al cerrar la pestaña
 * y tras 10 minutos sin uso.
 *
 * CAPTCHA (issue 91) en "Identifícate": con el hub se canjea en `/api/captcha/verify` por un pase de
 * un solo uso que solo existe en memoria durante la consulta (`lib/rastreador/captcha.ts`); sin hub
 * se usa el simulado de la demostración, que no protege nada. Cada intento gasta el desafío. Lo que
 * escribe la persona en el CAPTCHA tampoco va a la URL ni al historial, y se borra con todo lo demás.
 *
 * Para revisión, `?ver=` abre un estado con los datos de ejemplo (nunca lleva una CURP):
 * consultas · bloqueo · vacio · detalle · incorrecta · error · cargando · salida · expiro.
 * `?denuncia=falla` hace fallar el primer envío de una denuncia (para ver el reintento).
 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { dur, ease } from "@/lib/motion";
import { ES_SIMULADO, crearCliente, crearPresentarDenuncia } from "@/lib/rastreador/cliente";
import { aDenuncia, borradorNuevo, type AcuseDenuncia, type BorradorDenuncia } from "@/lib/rastreador/denuncia";
import { EJEMPLOS, type Ejemplo } from "@/lib/rastreador/simulado";
import { T, curpVisible, normalizarCurp } from "@/lib/rastreador/textos";
import { ErrorRastreador, type CodigoError, type ConsultaCiudadana } from "@/lib/rastreador/tipos";
import { Info } from "lucide-react";
import { Captcha, type CaptchaHandle } from "@/components/captcha/captcha";
import { fuenteCaptcha } from "@/components/captcha/fuente";
import { CaptchaError, TC, captchaListo, textoFalloCaptcha, type EstadoCaptcha, type FalloCaptcha, type TipoCaptcha } from "@/lib/arco/captcha";
import { consultarConCaptcha } from "@/lib/rastreador/captcha";
import { AcuseDenunciaVista, FormularioDenuncia, RevisarDenuncia } from "./denuncia";
import { DetalleConsulta } from "./detalle-consulta";
import { decidirPop, escribirEstado, leerEstado, type Paso } from "./historial";
import { Identificate, type AvisoInicio } from "./identificate";
import { ENTRADA } from "./estilos";
import { TusConsultas } from "./tus-consultas";

const INACTIVIDAD_MS = 10 * 60_000;


interface Resultado {
  curpMascara: string;
  consultas: ConsultaCiudadana[];
}

const VER = ["consultas", "bloqueo", "vacio", "detalle", "incorrecta", "error", "cargando", "salida", "expiro"] as const;
type Ver = (typeof VER)[number];

function leerVer(search: string): Ver | null {
  const v = new URLSearchParams(search).get("ver");
  return (VER as readonly string[]).includes(v ?? "") ? (v as Ver) : null;
}


interface Denunciada {
  acuse: AcuseDenuncia;
  borrador: BorradorDenuncia;
}

/** n de la entrada actual del historial (0 si no es del portal). */
function nActual(): number {
  return leerEstado(window.history.state)?.n ?? 0;
}

export function Portal() {
  const reduce = useReducedMotion();
  const [vista, setVista] = useState<Paso>("identificate");
  const [curp, setCurp] = useState("");
  const [folio, setFolio] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<CodigoError | null>(null);
  const [aviso, setAviso] = useState<AvisoInicio>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [borrador, setBorrador] = useState<BorradorDenuncia | null>(null);
  const [envio, setEnvio] = useState<"listo" | "enviando" | "error">("listo");
  const [denunciadas, setDenunciadas] = useState<Record<string, Denunciada>>({});
  const [ver, setVer] = useState<Ver | null>(null);
  const [fallaDenuncia, setFallaDenuncia] = useState(false);
  const [captcha, setCaptcha] = useState<EstadoCaptcha | null>(null);
  const [captchaTipo, setCaptchaTipo] = useState<TipoCaptcha>("imagen");
  const [captchaError, setCaptchaError] = useState<FalloCaptcha | "VACIO" | null>(null);
  /** cambia para montar el CAPTCHA de nuevo (al borrar todo) */
  const [captchaSerie, setCaptchaSerie] = useState(0);
  const captchaRef = useRef<CaptchaHandle>(null);
  const moverFoco = useRef(false);
  // el foco va al título de cada paso nuevo (no en la primera carga). Con AnimatePresence el paso
  // nuevo se monta cuando termina de salir el anterior: por eso es un ref de callback.
  const tituloRef = useCallback((el: HTMLHeadingElement | null) => {
    if (!el || !moverFoco.current) return;
    moverFoco.current = false;
    window.scrollTo({ top: 0 });
    el.focus({ preventScroll: true });
  }, []);
  const vigente = useRef(0);
  /** n de la entrada del historial en la que está la pantalla */
  const pos = useRef(0);
  /** n de la entrada del detalle abierto (de ahí cuelgan la denuncia y su acuse) */
  const nDetalle = useRef(0);
  /** tras enviar: al volver a la entrada del detalle, se apila el acuse encima */
  const acusePendiente = useRef(false);

  const buscar = useMemo(() => crearCliente({ fallar: ver === "error", latenciaMs: ver ? 0 : 700 }), [ver]);
  const presentar = useMemo(() => crearPresentarDenuncia({ fallos: fallaDenuncia ? 1 : 0 }), [fallaDenuncia]);

  const consulta =
    resultado && abierta ? (abierta === "__primera__" ? resultado.consultas[0] : resultado.consultas.find((c) => c.clave === abierta)) : undefined;
  const hecha = consulta ? denunciadas[consulta.clave] : undefined;
  const clavesDenunciadas = useMemo(() => new Set(Object.keys(denunciadas)), [denunciadas]);

  // lo que el manejador de popstate necesita saber sin volver a suscribirse
  const datos = useRef({ vista, resultado, consulta, borrador, hecha });
  datos.current = { vista, resultado, consulta, borrador, hecha };

  /** Muestra un paso. `push` apila una entrada en el historial; si no, reescribe la actual. */
  const ir = useCallback(
    (paso: Paso, modo: "push" | "replace" | "nada" = ver ? "replace" : "push") => {
      moverFoco.current = true;
      setVista(paso);
      if (modo === "push") {
        pos.current = nActual() + 1;
        escribirEstado("push", paso, pos.current);
      } else if (modo === "replace") {
        pos.current = nActual();
        escribirEstado("replace", paso, pos.current);
      }
      if (paso === "detalle") nDetalle.current = pos.current;
    },
    [ver],
  );

  /** Botón Atrás de la pantalla: es el mismo Atrás del navegador. */
  const retroceder = useCallback(
    (alterno: Paso) => {
      if (!ver && pos.current > 0) window.history.back();
      else ir(alterno, "replace");
    },
    [ver, ir],
  );

  /** Borra todo lo de la persona y vuelve al inicio (y a la primera entrada del portal). */
  const borrar = useCallback((motivo: AvisoInicio, historial = true) => {
    vigente.current++;
    acusePendiente.current = false;
    setCurp("");
    setFolio("");
    setResultado(null);
    setAbierta(null);
    setBorrador(null);
    setEnvio("listo");
    setDenunciadas({});
    setError(null);
    setEnviando(false);
    setCaptcha(null);
    setCaptchaError(null);
    setCaptchaSerie((n) => n + 1);
    setAviso(motivo);
    moverFoco.current = true;
    setVista("identificate");
    // las entradas de adelante quedan, pero sin datos: no resucitan nada (historial.ts)
    if (historial && pos.current > 0) {
      const n = pos.current;
      pos.current = 0;
      window.history.go(-n);
    }
  }, []);

  /** `resuelto` null = estados de revisión `?ver=` (datos de ejemplo, sin CAPTCHA) */
  const consultar = useCallback(
    async (id: { curp: string; folio: string }, resuelto: EstadoCaptcha | null = null) => {
      const turno = ++vigente.current;
      setEnviando(true);
      setError(null);
      setCaptchaError(null);
      setAviso(null);
      try {
        const consultas = resuelto ? await consultarConCaptcha({ fuente: fuenteCaptcha(), buscar }, id, resuelto) : await buscar(id);
        if (turno !== vigente.current) return;
        setResultado({ curpMascara: curpVisible(normalizarCurp(id.curp)), consultas });
        // la CURP completa ya no hace falta
        setCurp("");
        setFolio("");
        ir("consultas");
      } catch (e) {
        if (turno !== vigente.current) return;
        if (e instanceof CaptchaError) {
          setCaptchaError(e.codigo);
          captchaRef.current?.enfocar();
        } else setError(e instanceof ErrorRastreador ? e.codigo : "CONEXION");
        // el desafío ya se gastó (acierto o no): uno nuevo para el siguiente intento
        if (resuelto) captchaRef.current?.recargar();
      } finally {
        if (turno === vigente.current) setEnviando(false);
      }
    },
    [buscar, ir],
  );

  const enviarDenuncia = useCallback(async () => {
    const { consulta: c, borrador: b } = datos.current;
    if (!c || !b || envio === "enviando") return;
    const turno = vigente.current;
    setEnvio("enviando");
    try {
      const acuse = await presentar(aDenuncia(b, c), c.solicitante);
      if (turno !== vigente.current) return;
      setDenunciadas((m) => ({ ...m, [c.clave]: { acuse, borrador: b } }));
      setBorrador(null);
      setEnvio("listo");
      // el acuse sustituye a la denuncia y a la revisión en el historial: Atrás lleva al detalle
      // y no deja reenviar
      const delta = nDetalle.current - pos.current;
      if (!ver && delta < 0) {
        acusePendiente.current = true;
        moverFoco.current = true;
        setVista("acuse");
        window.history.go(delta);
      } else ir("acuse", ver ? "replace" : "push");
    } catch {
      if (turno === vigente.current) setEnvio("error");
    }
  }, [envio, presentar, ver, ir]);

  // la entrada en la que se monta el portal es "identifícate": al recargar no queda ningún dato
  useLayoutEffect(() => {
    const e = leerEstado(window.history.state);
    pos.current = e?.n ?? 0;
    if (!e || e.paso !== "identificate") escribirEstado("replace", "identificate", pos.current);
  }, []);

  useEffect(() => {
    const valido = (p: Paso): boolean => {
      const d = datos.current;
      if (p === "identificate") return true;
      if (!d.resultado) return false;
      if (p === "consultas") return true;
      if (!d.consulta) return false;
      if (p === "detalle") return true;
      if (p === "acuse") return !!d.hecha;
      return !d.hecha && d.borrador?.clave === d.consulta.clave;
    };
    const alVolver = (ev: PopStateEvent) => {
      const destino = leerEstado(ev.state);
      if (!destino) return;
      if (acusePendiente.current && destino.paso === "detalle") {
        acusePendiente.current = false;
        pos.current = destino.n + 1;
        escribirEstado("push", "acuse", pos.current);
        return;
      }
      const d = decidirPop(destino, pos.current, datos.current.vista, valido);
      pos.current = destino.n;
      if (d.tipo === "saltar") {
        window.history.go(d.delta);
        return;
      }
      const paso = d.tipo === "mostrar" ? d.paso : "identificate";
      if (d.tipo === "reiniciar") escribirEstado("replace", "identificate", destino.n);
      if (paso === "detalle") nDetalle.current = destino.n;
      if (paso === "revision" || paso === "denuncia") setEnvio((e) => (e === "enviando" ? e : "listo"));
      moverFoco.current = true;
      setVista(paso);
    };
    window.addEventListener("popstate", alVolver);
    return () => window.removeEventListener("popstate", alVolver);
  }, []);

  // estado de revisión pedido por URL (solo en el cliente: el sitio es estático)
  useLayoutEffect(() => {
    setVer(leerVer(window.location.search));
    setFallaDenuncia(new URLSearchParams(window.location.search).get("denuncia") === "falla");
  }, []);

  useEffect(() => {
    if (!ver) return;
    const ej = (k: Ejemplo) => ({ curp: EJEMPLOS[k].curp, folio: EJEMPLOS[k].folio });
    const llenar = (k: Ejemplo) => {
      setCurp(EJEMPLOS[k].curp);
      setFolio(EJEMPLOS[k].folio);
    };
    switch (ver) {
      case "consultas":
        void consultar(ej("conConsultas"));
        break;
      case "bloqueo":
        void consultar(ej("conBloqueo"));
        break;
      case "vacio":
        void consultar(ej("vacio"));
        break;
      case "detalle":
        void consultar(ej("conBloqueo")).then(() => {
          setAbierta("__primera__");
          ir("detalle", "replace");
        });
        break;
      case "incorrecta":
        llenar("conBloqueo");
        setFolio("JUV26-00999");
        setError("IDENTIFICACION");
        break;
      case "error":
        llenar("conBloqueo");
        setError("CONEXION");
        break;
      case "cargando":
        llenar("conBloqueo");
        setEnviando(true);
        break;
      case "salida":
      case "expiro":
        setAviso(ver);
        break;
    }
  }, [ver, consultar, ir]);

  // 10 minutos sin uso borran todo; también al salir de la página
  const hayDatos = !!resultado || !!curp || !!folio || !!borrador;
  useEffect(() => {
    if (!hayDatos) return;
    let t = setTimeout(() => borrar("expiro"), INACTIVIDAD_MS);
    const reiniciar = () => {
      clearTimeout(t);
      t = setTimeout(() => borrar("expiro"), INACTIVIDAD_MS);
    };
    const eventos = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    for (const e of eventos) window.addEventListener(e, reiniciar, { passive: true });
    return () => {
      clearTimeout(t);
      for (const e of eventos) window.removeEventListener(e, reiniciar);
    };
  }, [hayDatos, borrar]);

  useEffect(() => {
    // si el navegador guarda la página para "Atrás" (bfcache), vuelve sin datos
    const alSalir = () => borrar(null, false);
    window.addEventListener("pagehide", alSalir);
    return () => window.removeEventListener("pagehide", alSalir);
  }, [borrar]);

  const abrirDetalle = (k: string) => {
    setAbierta(k);
    setBorrador((b) => (b && b.clave === k ? b : null));
    ir("detalle");
  };
  const denunciar = () => {
    if (!consulta) return;
    setBorrador((b) => (b && b.clave === consulta.clave ? b : borradorNuevo(consulta.clave)));
    setEnvio("listo");
    ir("denuncia");
  };
  const volverAConsultas = () => {
    const delta = nDetalle.current - 1 - pos.current;
    if (!ver && delta < 0 && nDetalle.current >= 1) window.history.go(delta);
    else ir("consultas", "replace");
  };

  const enDenuncia = vista === "denuncia" || vista === "revision" || vista === "acuse";
  const clave = consulta && (vista === "detalle" || enDenuncia) ? `${vista}-${consulta.clave}` : vista;
  const salir = () => borrar("salida");

  let pantalla: React.ReactNode;
  if (vista === "identificate" || !resultado) {
    pantalla = (
      <Identificate
        ref={tituloRef}
        curp={curp}
        folio={folio}
        onCurp={(v) => {
          setCurp(v);
          setError(null);
        }}
        onFolio={(v) => {
          setFolio(v);
          setError(null);
        }}
        onConsultar={() => consultar({ curp, folio }, captcha)}
        onEjemplo={(k) => {
          setCurp(EJEMPLOS[k].curp);
          setFolio(EJEMPLOS[k].folio);
          setError(null);
        }}
        enviando={enviando}
        error={error}
        aviso={aviso}
        conEjemplos={ES_SIMULADO}
        captcha={{
          listo: captchaListo(captcha),
          onVacio: () => {
            setCaptchaError("VACIO");
            captchaRef.current?.enfocar();
          },
          nodo: (
            <Captcha
              key={captchaSerie}
              ref={captchaRef}
              purpose="tracker"
              value={captcha}
              onChange={(v) => {
                if (v && v.id === captcha?.id) setCaptchaError(null);
                setCaptcha(v);
                if (v) setCaptchaTipo(v.kind);
              }}
              disabled={enviando}
              verificando={enviando}
              tipoInicial={captchaTipo}
              error={captchaError === "VACIO" ? (captchaTipo === "imagen" ? TC.vacioImagen : TC.vacioTexto) : captchaError ? textoFalloCaptcha(captchaError, captchaTipo) : null}
              claseEntrada={ENTRADA}
              claseEtiqueta="text-[15px]"
              rotulo={
                <span className="inline-flex shrink-0 items-center gap-1.5 text-sm text-muted-foreground">
                  <Info className="size-4 text-signal-ink" aria-hidden="true" />
                  {T.captchaDemo}
                </span>
              }
            />
          ),
        }}
      />
    );
  } else if (consulta && vista === "acuse" && hecha) {
    pantalla = (
      <AcuseDenunciaVista
        ref={tituloRef}
        consulta={consulta}
        curpMascara={resultado.curpMascara}
        borrador={hecha.borrador}
        acuse={hecha.acuse}
        onVolver={volverAConsultas}
        onSalir={salir}
      />
    );
  } else if (consulta && vista === "revision" && borrador) {
    pantalla = (
      <RevisarDenuncia
        ref={tituloRef}
        consulta={consulta}
        curpMascara={resultado.curpMascara}
        borrador={borrador}
        enviando={envio === "enviando"}
        error={envio === "error"}
        onEnviar={enviarDenuncia}
        onCorregir={() => retroceder("denuncia")}
        onSalir={salir}
      />
    );
  } else if (consulta && vista === "denuncia" && borrador) {
    pantalla = (
      <FormularioDenuncia
        ref={tituloRef}
        consulta={consulta}
        curpMascara={resultado.curpMascara}
        borrador={borrador}
        onCambio={setBorrador}
        onRevisar={() => ir("revision")}
        onAtras={() => retroceder("detalle")}
        onSalir={salir}
      />
    );
  } else if (consulta && (vista === "detalle" || enDenuncia)) {
    pantalla = (
      <DetalleConsulta
        ref={tituloRef}
        consulta={consulta}
        curpMascara={resultado.curpMascara}
        acuse={hecha?.acuse ?? null}
        conBorrador={borrador?.clave === consulta.clave}
        onAtras={() => retroceder("consultas")}
        onSalir={salir}
        onDenunciar={denunciar}
        onVerAcuse={() => ir("acuse")}
      />
    );
  } else {
    pantalla = (
      <TusConsultas
        ref={tituloRef}
        consultas={resultado.consultas}
        curpMascara={resultado.curpMascara}
        denunciadas={clavesDenunciadas}
        onAbrir={abrirDetalle}
        onSalir={salir}
      />
    );
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={clave}
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
        transition={{ duration: reduce ? 0.01 : dur.base, ease: ease.out }}
      >
        {pantalla}
      </motion.div>
    </AnimatePresence>
  );
}
