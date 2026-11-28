"use client";
/**
 * Portal ciudadano: identifícate → tus consultas → detalle (con qué puedes hacer).
 * Los pasos viven en estado de React: nada del dato va a la URL ni al historial, y nada se guarda
 * en el navegador. La CURP completa solo existe mientras la persona la escribe; al recibir la
 * respuesta se descarta y queda solo enmascarada. Todo se borra con "Salir", al cerrar la pestaña
 * y tras 10 minutos sin uso.
 *
 * Para revisión, `?ver=` abre un estado con los datos de ejemplo (nunca lleva una CURP):
 * consultas · bloqueo · vacio · detalle · incorrecta · error · cargando · salida · expiro.
 */
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { dur, ease } from "@/lib/motion";
import { ES_SIMULADO, crearCliente } from "@/lib/rastreador/cliente";
import { EJEMPLOS, type Ejemplo } from "@/lib/rastreador/simulado";
import { curpVisible, normalizarCurp } from "@/lib/rastreador/textos";
import { ErrorRastreador, type CodigoError, type ConsultaCiudadana } from "@/lib/rastreador/tipos";
import { DetalleConsulta } from "./detalle-consulta";
import { Identificate, type AvisoInicio } from "./identificate";
import { TusConsultas } from "./tus-consultas";

const INACTIVIDAD_MS = 10 * 60_000;

type Vista = "identificate" | "consultas" | "detalle";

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

export function Portal() {
  const reduce = useReducedMotion();
  const [vista, setVista] = useState<Vista>("identificate");
  const [curp, setCurp] = useState("");
  const [folio, setFolio] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<CodigoError | null>(null);
  const [aviso, setAviso] = useState<AvisoInicio>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [ver, setVer] = useState<Ver | null>(null);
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

  const buscar = useMemo(() => crearCliente({ fallar: ver === "error", latenciaMs: ver ? 0 : 700 }), [ver]);

  /** Borra todo lo de la persona y vuelve al inicio. */
  const borrar = useCallback((motivo: AvisoInicio) => {
    vigente.current++;
    setCurp("");
    setFolio("");
    setResultado(null);
    setAbierta(null);
    setError(null);
    setEnviando(false);
    setAviso(motivo);
    moverFoco.current = true;
    setVista("identificate");
  }, []);

  const consultar = useCallback(
    async (id: { curp: string; folio: string }) => {
      const turno = ++vigente.current;
      setEnviando(true);
      setError(null);
      setAviso(null);
      try {
        const consultas = await buscar(id);
        if (turno !== vigente.current) return;
        setResultado({ curpMascara: curpVisible(normalizarCurp(id.curp)), consultas });
        // la CURP completa ya no hace falta
        setCurp("");
        setFolio("");
        moverFoco.current = true;
        setVista("consultas");
      } catch (e) {
        if (turno !== vigente.current) return;
        setError(e instanceof ErrorRastreador ? e.codigo : "CONEXION");
      } finally {
        if (turno === vigente.current) setEnviando(false);
      }
    },
    [buscar],
  );

  // estado de revisión pedido por URL (solo en el cliente: el sitio es estático)
  useLayoutEffect(() => {
    setVer(leerVer(window.location.search));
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
          setVista("detalle");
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
  }, [ver, consultar]);

  // 10 minutos sin uso borran todo; también al salir de la página
  const hayDatos = !!resultado || !!curp || !!folio;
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
    const alSalir = () => borrar(null);
    window.addEventListener("pagehide", alSalir);
    return () => window.removeEventListener("pagehide", alSalir);
  }, [borrar]);

  const consulta =
    resultado && abierta ? (abierta === "__primera__" ? resultado.consultas[0] : resultado.consultas.find((c) => c.clave === abierta)) : undefined;
  const clave = vista === "detalle" && consulta ? `detalle-${consulta.clave}` : vista;

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.div
        key={clave}
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        exit={reduce ? { opacity: 0 } : { opacity: 0, y: -6 }}
        transition={{ duration: reduce ? 0.01 : dur.base, ease: ease.out }}
      >
        {vista === "identificate" || !resultado ? (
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
            onConsultar={() => consultar({ curp, folio })}
            onEjemplo={(k) => {
              setCurp(EJEMPLOS[k].curp);
              setFolio(EJEMPLOS[k].folio);
              setError(null);
            }}
            enviando={enviando}
            error={error}
            aviso={aviso}
            conEjemplos={ES_SIMULADO}
          />
        ) : vista === "detalle" && consulta ? (
          <DetalleConsulta
            ref={tituloRef}
            consulta={consulta}
            curpMascara={resultado.curpMascara}
            onAtras={() => {
              moverFoco.current = true;
              setVista("consultas");
            }}
            onSalir={() => borrar("salida")}
          />
        ) : (
          <TusConsultas
            ref={tituloRef}
            consultas={resultado.consultas}
            curpMascara={resultado.curpMascara}
            onAbrir={(k) => {
              setAbierta(k);
              moverFoco.current = true;
              setVista("detalle");
            }}
            onSalir={() => borrar("salida")}
          />
        )}
      </motion.div>
    </AnimatePresence>
  );
}
