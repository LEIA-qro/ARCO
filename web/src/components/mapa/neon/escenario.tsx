"use client";
import { useEffect, useRef, type ReactNode } from "react";
import type { Caja2 } from "../camara";
import { poppins } from "../etiquetas";
import { crearVuelo } from "./vuelo/escena";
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
    let pintor: ReturnType<typeof crearVuelo> = null;
    let reloj = 0,
      ultimo: number | null = null,
      raf = 0,
      visible = true,
      vivo = true,
      anterior = "";
    function pintar(t: number) {
      const fase = pintor!.pintar(t, quieto || (media.matches && !reproducir));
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
      pintor ??= crearVuelo(lienzo!, suelo.current!, canto.current!, volumenes.current!, poppins.style.fontFamily, instante === null ? undefined : 2026);
      if (!pintor) return;
      const w = r!.clientWidth,
        h = r!.clientHeight,
        seguro = zonaSegura(r!, w, h);
      pintor.medir({ w, h, seguro });
      if (instante !== null) pintar(instante);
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
    <div ref={raiz} className={[estilo.escena, className].filter(Boolean).join(" ")}>
      <canvas ref={canto} aria-hidden="true" />
      <canvas ref={suelo} className={estilo.suelo} aria-hidden="true" />
      <canvas ref={volumenes} aria-hidden="true" />
      <canvas ref={canvas} aria-hidden="true" />
      {children}
    </div>
  );
}
