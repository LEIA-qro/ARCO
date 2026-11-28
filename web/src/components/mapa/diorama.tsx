"use client";
/**
 * El diorama de Querétaro del inicio y del pitch, pintado con la maqueta neon de Acceso (neon/): la
 * misma ciudad, cámara, arcos, pines y rótulos, gobernados por el guion de consultas (guion.ts).
 *
 * El guion no cambió: estado completo → la cámara baja a la zona de las sedes (la ciudad se levanta) →
 * SEJUVE pregunta a Registro Civil y a CEA (vuelve la respuesta firmada, verde) y a Finanzas, que recibe
 * la consulta y la rechaza por política (rojo, solo ahí) → resumen con el resultado en cada pin → abre al
 * estado. Un instante `tc` del guion muestra el mismo momento narrativo que el mapa anterior, así que
 * `MOMENTOS`, `T_QUIETO` y los segundos que usan el inicio y el pitch siguen valiendo.
 *
 * Rendimiento: React solo monta las capas y se entera de la fase del guion (pocas veces por consulta);
 * el cuadro a cuadro lo lleva el motor (motor.ts) fuera de React y el pintor no repinta si el instante y
 * la inclinación no cambiaron. Se pausa con la pestaña oculta, fuera de pantalla o sin tamaño. Los
 * edificios van en WebGL2 con un tope de contextos por página (neon/vuelo/contextos.ts); sin contexto,
 * la ciudad se dibuja en 2D. Al desmontar se libera el contexto.
 *
 * Parámetros de revisión: `?t=<s>` congela un instante (salvo que la prop `instante` diga otra cosa).
 */
import { useReducedMotion } from "motion/react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "cn";
import type { Caja2 } from "./camara";
import type { ConductorScroll } from "./conductor";
import { poppins } from "./etiquetas";
import { T_QUIETO } from "./guion";
import { crearMotor } from "./motor";
import { crearGuionNeon } from "./neon/vuelo/escena-guion";
import { faseGuion } from "./neon/vuelo/guion-neon";
import estilo from "./neon/escenario.module.css";

/** `?t=<s>` congela la coreografía en ese segundo del guion (revisión: la captura no puede esperar) */
function useInstante() {
  const [t, setT] = useState<number | null>(null);
  useLayoutEffect(() => {
    const crudo = new URLSearchParams(window.location.search).get("t");
    const v = crudo === null || crudo.trim() === "" ? NaN : Number(crudo);
    if (Number.isFinite(v) && v >= 0) setT(v);
  }, []);
  return t;
}

type Medidas = { __arcoReloj?: number; __arcoRenders?: number; __arcoPintados?: number };

export interface PropsDiorama {
  /**
   * Zona segura en px del display: lo que queda libre de texto encima. Los encuadres de la cámara y
   * los rótulos se calculan dentro de ella; el plano sigue a sangre por fuera.
   */
  zonaSegura: (raiz: HTMLElement, w: number, h: number) => Caja2;
  /** sin animación (además de `prefers-reduced-motion`): un encuadre fijo */
  quieto?: boolean;
  /**
   * Reloj guiado (inicio): el scroll gobierna el guion en lugar del tiempo real. Quieto, el encuadre
   * fijo es el ancla de la sección más cercana. Sin conductor: el ciclo por tiempo, y quieto, el resumen.
   */
  conductor?: ConductorScroll;
  /** nombres de los municipios en el plano general (apagados por omisión; se desvanecen al acercarse) */
  nombres?: boolean;
  /**
   * Plano general limpio (inicio): en el estado completo solo se ve el mapa, sin pines, rótulos ni
   * nombres de municipio; pines y rótulos aparecen cuando la cámara se acerca. Gana sobre `nombres`.
   */
  planoLimpio?: boolean;
  /**
   * Acercamiento del estado en el plano general, según el tamaño del display: 1 = el de siempre (deja
   * aire alrededor), hasta 1.22 lo agranda sin sacarlo de la zona segura. Las tomas de cerca no cambian.
   */
  planoGeneral?: (w: number, h: number) => number;
  /**
   * Instante del guion fijado desde fuera (el pitch lo usa al congelar o con movimiento reducido).
   * Un número congela ahí y gana sobre `?t=`; `null` = no leer `?t=` (el pitch usa `?t=` para sus
   * propios segundos). Sin la prop, manda `?t=` como siempre.
   */
  instante?: number | null;
  /** entre la maqueta (atlas y edificios) y los arcos, pines y rótulos (bruma, degradados de contraste) */
  fondo?: ReactNode;
  /** encima de todo (logo, créditos) */
  children?: ReactNode;
  className?: string;
}

export function Diorama({ zonaSegura, quieto = false, conductor, nombres = false, planoLimpio = false, planoGeneral, instante: fijo, fondo, children, className }: PropsDiorama) {
  const reduce = useReducedMotion();
  const deUrl = useInstante();
  const instante = fijo !== undefined ? fijo : deUrl;
  const estatico = !!reduce || quieto;
  const congelado = instante ?? (estatico && !conductor ? T_QUIETO : null);
  const raiz = useRef<HTMLDivElement>(null);
  const canto = useRef<HTMLCanvasElement>(null);
  const suelo = useRef<HTMLCanvasElement>(null);
  const volumenes = useRef<HTMLCanvasElement>(null);
  const arriba = useRef<HTMLCanvasElement>(null);
  // la zona segura se lee en cada medición, sin volver a montar el motor
  const zona = useRef(zonaSegura);
  zona.current = zonaSegura;
  const general = useRef(planoGeneral);
  general.current = planoGeneral;
  // la única entrada de React: la fase del guion (cambia unas pocas veces por consulta)
  const [fase, setFase] = useState("");
  if (typeof window !== "undefined") (window as Medidas).__arcoRenders = ((window as Medidas).__arcoRenders ?? 0) + 1;

  // las capas y la maqueta viven lo que vive el display (no se rehacen al cambiar el instante)
  const pintorRef = useRef<ReturnType<typeof crearGuionNeon>>(null);
  useEffect(() => {
    return () => {
      pintorRef.current?.liberar();
      pintorRef.current = null;
    };
  }, []);

  useEffect(() => {
    const r = raiz.current;
    if (!r || !canto.current || !suelo.current || !volumenes.current || !arriba.current) return;
    const capas = { canvas: arriba.current, suelo: suelo.current, canto: canto.current, volumenes: volumenes.current };
    let faseActual = "";
    const avisar = (t: number) => {
      const f = faseGuion(t);
      if (f !== faseActual) {
        faseActual = f;
        setFase(f);
      }
    };
    // guiado y estático: un encuadre fijo por sección, sin reloj
    const porSeccion = congelado === null && estatico && !!conductor;
    const motor = crearMotor({
      pintar: (t, rx, ry) => {
        (window as Medidas).__arcoReloj = t;
        const p = pintorRef.current;
        if (!p) return;
        p.pintar(t, rx, ry);
        (window as Medidas).__arcoPintados = p.pintados;
      },
      // la fase legible (data-fase) cambia unas pocas veces por consulta, nunca por cuadro
      onFase: () => avisar(motor.reloj),
      raf: (cb) => requestAnimationFrame(cb),
      cancelar: (id) => cancelAnimationFrame(id),
      ahora: () => performance.now(),
      conductor: porSeccion ? undefined : conductor,
    });
    const fijoDeSeccion = () => motor.fijo(conductor!.anclas[conductor!.seccion] ?? T_QUIETO);
    let visible = true;
    let vivo = true;
    const quieta = () => (congelado !== null ? motor.fijo(congelado) : porSeccion ? fijoDeSeccion() : motor.iniciar());

    const medir = () => {
      const w = r.clientWidth;
      const h = r.clientHeight;
      if (!vivo || !w || !h || !visible || document.hidden) {
        motor.detener();
        return;
      }
      pintorRef.current ??= crearGuionNeon(capas, poppins.style.fontFamily);
      if (!pintorRef.current) return;
      pintorRef.current.opciones.nombres = nombres;
      pintorRef.current.opciones.planoLimpio = planoLimpio;
      pintorRef.current.opciones.acercar = general.current?.(w, h) ?? 1;
      pintorRef.current.medir({ w, h, seguro: zona.current(r, w, h) });
      quieta();
    };
    medir();
    const animado = congelado === null && !porSeccion;
    const ro = new ResizeObserver(medir);
    ro.observe(r);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      medir();
    });
    io.observe(r);
    document.fonts?.ready.then(() => vivo && medir());
    const alVisibilidad = () => (document.hidden ? motor.detener() : medir());
    document.addEventListener("visibilitychange", alVisibilidad);
    const quitarSeccion = porSeccion ? conductor!.alCambiarSeccion(fijoDeSeccion) : undefined;
    const mover = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const c = r.getBoundingClientRect();
      if (e.clientX < c.left || e.clientX > c.right || e.clientY < c.top || e.clientY > c.bottom) return;
      motor.puntero(Math.max(-1, Math.min(1, ((e.clientX - c.left) / c.width) * 2 - 1)), Math.max(-1, Math.min(1, ((e.clientY - c.top) / c.height) * 2 - 1)), performance.now());
    };
    if (animado) window.addEventListener("pointermove", mover, { passive: true });
    return () => {
      vivo = false;
      motor.detener();
      ro.disconnect();
      io.disconnect();
      quitarSeccion?.();
      document.removeEventListener("visibilitychange", alVisibilidad);
      window.removeEventListener("pointermove", mover);
    };
  }, [congelado, nombres, planoLimpio, estatico, conductor]);

  return (
    <div ref={raiz} className={cn(estilo.diorama, className)} data-fase={fase}>
      <canvas ref={canto} aria-hidden="true" />
      <canvas ref={suelo} className={estilo.suelo} aria-hidden="true" />
      <canvas ref={volumenes} aria-hidden="true" />
      {fondo}
      <canvas ref={arriba} aria-hidden="true" />
      {children}
    </div>
  );
}
