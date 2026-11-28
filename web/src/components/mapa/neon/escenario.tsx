"use client";
/**
 * El mapa de Acceso (/acceso/): la maqueta neon de Querétaro contando el flujo real de ARCO en bucle
 * (vuelo/guion-acceso.ts): SEJUVE pregunta a Registro Civil y a CEA y vuelve una respuesta firmada (sí, o
 * en vueltas alternas un "no" firmado de Registro Civil); a la Secretaría de Finanzas la consulta llega y
 * no entra: la cola se tiñe de rojo, la cámara se sacude apenas y el rojo regresa por la misma cola, sin
 * respuesta ni palabras; destello en las dos sedes (sus bitácoras). Las otras 13 sedes, discretas.
 *
 * - `?t=<s>` congela ese segundo del reloj (mismo `t`, mismo cuadro).
 * - Quieto o `prefers-reduced-motion` (salvo `?movimiento=completo`): un cuadro fijo, el resumen.
 * - `data-fase` en la raíz: la fase legible del guion (cambia pocas veces por consulta).
 * - Sin WebGL la ciudad se dibuja en 2D. Se pausa con la pestaña oculta o fuera de pantalla.
 *
 * El recorrido aleatorio por las 17 sedes (vuelo/partitura.ts, `crearVuelo`) queda sin uso aquí.
 */
import { useEffect, useRef, type ReactNode } from "react";
import type { Caja2 } from "../camara";
import { poppins } from "../etiquetas";
import { crearAccesoNeon, leerTintas } from "./vuelo/escena-acceso";
import { T_QUIETO_ACCESO } from "./vuelo/guion-acceso";
import estilo from "./escenario.module.css";

type Props = {
  zonaSegura: (r: HTMLElement, w: number, h: number) => Caja2;
  quieto: boolean;
  children: ReactNode;
  className?: string;
};

export function EscenarioNeon({ zonaSegura, quieto, children, className }: Props) {
  const raiz = useRef<HTMLDivElement>(null),
    canto = useRef<HTMLCanvasElement>(null),
    volumenes = useRef<HTMLCanvasElement>(null),
    suelo = useRef<HTMLCanvasElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const r = raiz.current,
      lienzo = canvas.current;
    if (!r || !lienzo || !suelo.current || !canto.current || !volumenes.current) return;
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const parametros = new URLSearchParams(location.search);
    const reproducir = parametros.get("movimiento") === "completo";
    const crudo = parametros.get("t");
    const instante = crudo !== null && crudo.trim() !== "" && Number.isFinite(+crudo) && +crudo >= 0 ? +crudo : null;
    let pintor: ReturnType<typeof crearAccesoNeon> = null;
    let reloj = 0,
      ultimo: number | null = null,
      raf = 0,
      visible = true,
      vivo = true,
      anterior = "";
    const estatico = () => quieto || (media.matches && !reproducir);
    function pintar(t: number) {
      // sin sacudida de cámara en quieto / movimiento reducido
      const fase = pintor!.pintar(t, { vibrar: !estatico() });
      if (fase !== anterior) {
        anterior = fase;
        r!.dataset.fase = fase;
      }
    }
    function cuadro(ahora: number) {
      if (ultimo !== null) reloj += Math.min(0.09, (ahora - ultimo) / 1000);
      ultimo = ahora;
      pintar(reloj);
      raf = requestAnimationFrame(cuadro);
    }
    function medir() {
      cancelAnimationFrame(raf);
      ultimo = null;
      if (!vivo || !visible || document.hidden || !r!.clientWidth || !r!.clientHeight) return;
      pintor ??= crearAccesoNeon(
        { canvas: lienzo!, suelo: suelo.current!, canto: canto.current!, volumenes: volumenes.current! },
        poppins.style.fontFamily,
        leerTintas(r!),
      );
      if (!pintor) return;
      const w = r!.clientWidth,
        h = r!.clientHeight,
        seguro = zonaSegura(r!, w, h);
      pintor.medir({ w, h, seguro });
      if (instante !== null) pintar(instante);
      else if (estatico()) pintar(T_QUIETO_ACCESO);
      else raf = requestAnimationFrame(cuadro);
    }
    const ro = new ResizeObserver(medir);
    ro.observe(r);
    const io = new IntersectionObserver(([entrada]) => {
      visible = entrada.isIntersecting;
      medir();
    });
    io.observe(r);
    document.addEventListener("visibilitychange", medir);
    media.addEventListener("change", medir);
    document.fonts.ready.then(() => {
      if (vivo) medir();
    });
    medir();
    return () => {
      vivo = false;
      pintor?.liberar();
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", medir);
      media.removeEventListener("change", medir);
    };
  }, [quieto, zonaSegura]);
  return (
    // `dark`: el mapa siempre es oscuro; así los tokens --ok/--blocked se leen en su valor para fondo oscuro
    <div ref={raiz} className={["dark", estilo.escena, className].filter(Boolean).join(" ")}>
      <canvas ref={canto} aria-hidden="true" />
      <canvas ref={suelo} className={estilo.suelo} aria-hidden="true" />
      <canvas ref={volumenes} aria-hidden="true" />
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
