"use client";
/**
 * Puente entre el reloj (fuera de React) y las escenas.
 *
 * - `<EscenaViva escena>` crea el reloj de la escena, lo arranca y monta su `Componente`.
 * - `useEscena()`: el beat actual y los mandos. Re-renderiza SOLO al cambiar de beat.
 * - `useCuadro(fn)`: `fn(cuadro)` en cada cuadro, fuera de React. Escribe el DOM por ref
 *   (`el.style.transform = …`, `el.textContent = …`). Nunca `setState` aquí.
 * - `useValor(fn)`: un `MotionValue` que el reloj actualiza en cada cuadro; se ata a `style` de un
 *   `motion.div` sin re-render.
 * - `useDiscreto(fn)`: un valor de React que cambia solo cuando `fn(cuadro)` cambia (un carácter más,
 *   una fila que llega). Para alimentar componentes reales que piden props, no por cuadro.
 */
import { useMotionValue, useReducedMotion, type MotionValue } from "motion/react";
import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Cuadro, Escena } from "../tipos";
import { marcarOrigenPitch, origenPitch, type ParametrosPitch } from "./parametros";
import { RelojPresentacion } from "./presentacion";
import { crearReloj, type Reloj } from "./reloj";

interface ContextoEscena {
  escena: Escena;
  reloj: Reloj;
  beat: number;
  /** montada en espera (pre-carga): nada debe pintarse por su cuenta hasta que se vea */
  pausada: boolean;
}

const Ctx = createContext<ContextoEscena | null>(null);

export interface PropsEscenaViva {
  escena: Escena;
  parametros: ParametrosPitch;
  /** al cambiar de beat (indicador, hash, vista de presentador) */
  alCambiarBeat?: (beat: number) => void;
  /** recibe el reloj ya creado (teclas, mandos externos) */
  alListo?: (reloj: Reloj) => void;
  /** montada pero quieta en su primer cuadro: el reloj no corre hasta que se quite (pre-carga de `/pitch/`) */
  pausada?: boolean;
  children?: ReactNode;
}

export function EscenaViva({ escena, parametros, alCambiarBeat, alListo, pausada = false, children }: PropsEscenaViva) {
  // dentro de `/pitch/` el contador global lo da el reloj compartido de la presentación, no el de la pestaña
  const presentacion = useContext(RelojPresentacion);
  const sistema = useReducedMotion();
  const reducido = Boolean(sistema) || parametros.reducido;
  const aviso = useRef(alCambiarBeat);
  aviso.current = alCambiarBeat;
  const [beat, setBeat] = useState(0);

  const reloj = useMemo(
    () =>
      crearReloj({
        beats: escena.beats,
        raf: (cb) => requestAnimationFrame(cb),
        cancelar: (id) => cancelAnimationFrame(id),
        ahora: () => performance.now(),
        pared: () => Date.now(),
        alCambiarBeat: (b) => {
          setBeat(b);
          aviso.current?.(b);
        },
        congelarEn: parametros.t,
        beat: parametros.beat ?? 0,
        auto: parametros.auto,
        reducido,
        origenPitch: presentacion ? presentacion.origen : origenPitch,
        pitchCongelado: parametros.pitch,
        alPrimerAvance: presentacion ? undefined : () => marcarOrigenPitch(Date.now()),
        presentacion: presentacion !== null,
      }),
    [escena, parametros, reducido, presentacion],
  );

  useLayoutEffect(() => {
    setBeat(reloj.beat);
    aviso.current?.(reloj.beat);
    alListo?.(reloj);
    // alListo es un callback de montaje: no se re-ejecuta si cambia su identidad
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloj]);

  useEffect(() => {
    if (pausada) return;
    // con la pestaña oculta no hay cuadros: el tiempo de la escena sigue (los beats encadenados entran
    // y la vista de presentador ve dónde va) porque un temporizador la pone al día con el reloj
    let oculta: ReturnType<typeof setInterval> | null = null;
    const visible = () => {
      if (oculta) clearInterval(oculta);
      oculta = document.hidden ? setInterval(() => reloj.alcanzar(), 250) : null;
      if (!document.hidden) reloj.alcanzar();
    };
    reloj.iniciar();
    visible();
    document.addEventListener("visibilitychange", visible);
    return () => {
      reloj.detener();
      if (oculta) clearInterval(oculta);
      document.removeEventListener("visibilitychange", visible);
    };
  }, [reloj, pausada]);

  const valor = useMemo(() => ({ escena, reloj, beat, pausada }), [escena, reloj, beat, pausada]);
  const Componente = escena.Componente;
  return (
    <Ctx.Provider value={valor}>
      <Componente />
      {children}
    </Ctx.Provider>
  );
}

function useCtx(): ContextoEscena {
  const c = useContext(Ctx);
  if (!c) throw new Error("useEscena/useCuadro van dentro de <EscenaViva> (el laboratorio o el pitch la montan)");
  return c;
}

/** Beat actual y mandos de la escena. Re-renderiza solo al cambiar de beat. */
export function useEscena() {
  const { escena, reloj, beat, pausada } = useCtx();
  return {
    escena,
    beat,
    /** pre-cargada e invisible: lo que pinta con reloj propio (el mapa) se queda en un cuadro fijo */
    pausada,
    n: escena.beats.length,
    congelado: reloj.congelado,
    reducido: reloj.cuadro.reducido,
    /** el cuadro actual (no lo guardes: léelo cuando lo necesites) */
    cuadro: reloj.cuadro,
    reloj,
  };
}

/** `fn(cuadro)` en cada cuadro, fuera de React (y una vez al montar). */
export function useCuadro(fn: (c: Cuadro) => void) {
  const { reloj } = useCtx();
  const ref = useRef(fn);
  ref.current = fn;
  useLayoutEffect(() => reloj.suscribir((c) => ref.current(c)), [reloj]);
}

/** MotionValue que sigue a `fn(cuadro)`: para `style={{ x, opacity }}` de un motion.* sin re-render. */
export function useValor(fn: (c: Cuadro) => number): MotionValue<number> {
  const { reloj } = useCtx();
  const mv = useMotionValue(fn(reloj.cuadro));
  useCuadro((c) => mv.set(fn(c)));
  return mv;
}

/**
 * Valor de React derivado del cuadro que cambia solo cuando `fn` devuelve algo distinto (por `igual`,
 * por omisión `Object.is`). Para el estado guionizado de las pantallas reales (PuertoUI).
 */
export function useDiscreto<T>(fn: (c: Cuadro) => T, igual: (a: T, b: T) => boolean = Object.is): T {
  const { reloj } = useCtx();
  const [v, setV] = useState<T>(() => fn(reloj.cuadro));
  const ultimo = useRef(v);
  useCuadro((c) => {
    const x = fn(c);
    if (!igual(ultimo.current, x)) {
      ultimo.current = x;
      setV(x);
    }
  });
  return v;
}

/**
 * Para escenas pesadas: `false` mientras la escena está pre-cargada (en espera) y todavía no pasa un
 * momento ocioso después de montarse; `true` en cuanto se ve o pasado ese momento. Lo que se monta
 * detrás de esta bandera (p. ej. el login con su mapa WebGL de la demo) va en una SEGUNDA tarea, no en
 * la misma tarea larga que el resto de la escena. Si la escena se muestra antes, se monta en el mismo
 * render en que aparece (nunca se ve un cuadro sin ella).
 */
export function useSegundoMontaje(): boolean {
  const { pausada } = useCtx();
  const [ocioso, setOcioso] = useState(!pausada);
  useEffect(() => {
    if (ocioso || !pausada) return;
    if (typeof requestIdleCallback === "function") {
      const id = requestIdleCallback(() => setOcioso(true), { timeout: 600 });
      return () => cancelIdleCallback(id);
    }
    const id = setTimeout(() => setOcioso(true), 60);
    return () => clearTimeout(id);
  }, [ocioso, pausada]);
  return ocioso || !pausada;
}
