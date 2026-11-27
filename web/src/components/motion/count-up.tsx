"use client";
import { animate, useInView, useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { ease } from "@/lib/motion";

const fmt = new Intl.NumberFormat("es-MX");

/** Número que sube hasta `to` cuando entra en pantalla. Con `value` se controla desde fuera. */
export function CountUp({ to, value, className, duration = 1.2 }: { to: number; value?: number; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const reduce = useReducedMotion();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (value !== undefined) { el.textContent = fmt.format(Math.round(value)); return; }
    if (!inView || reduce) { el.textContent = fmt.format(to); return; }
    const c = animate(0, to, { duration, ease: ease.out, onUpdate: v => { el.textContent = fmt.format(Math.round(v)); } });
    return () => c.stop();
  }, [to, value, inView, reduce, duration]);
  return <span ref={ref} className={`tabular ${className ?? ""}`}>{fmt.format(value ?? to)}</span>;
}
