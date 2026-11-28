"use client";
/**
 * Del scroll de la página al progreso del conductor. La sección i está "en su sitio" cuando su centro
 * coincide con el centro de la ventana (la primera, arriba del todo); entre dos secciones el progreso
 * es lineal. Solo escucha el scroll (pasivo) y mide al cambiar de tamaño: nada de estado de React.
 */
import { useEffect, type RefObject } from "react";
import type { ConductorScroll } from "./conductor";

export function progresoDe(anclas: readonly number[], y: number): number {
  let p = 0;
  for (let i = 0; i < anclas.length - 1; i++) {
    if (y >= anclas[i]) p = i + Math.min(1, (y - anclas[i]) / Math.max(1, anclas[i + 1] - anclas[i]));
  }
  return p;
}

export function usarScroll(conductor: ConductorScroll, secciones: RefObject<(HTMLElement | null)[]>) {
  useEffect(() => {
    let anclas: number[] = [];
    const leer = () => conductor.progreso(progresoDe(anclas, window.scrollY), performance.now());
    const medir = () => {
      const vh = window.innerHeight;
      const tope = Math.max(0, document.documentElement.scrollHeight - vh);
      anclas = (secciones.current ?? []).map((el, i) => {
        if (!el || i === 0) return 0;
        const r = el.getBoundingClientRect();
        return Math.min(tope, Math.max(0, r.top + window.scrollY + r.height / 2 - vh / 2));
      });
      leer();
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(document.body);
    window.addEventListener("scroll", leer, { passive: true });
    return () => {
      ro.disconnect();
      window.removeEventListener("scroll", leer);
    };
  }, [conductor, secciones]);
}
