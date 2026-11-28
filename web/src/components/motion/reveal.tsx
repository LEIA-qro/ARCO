"use client";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { fadeUp, stagger } from "@/lib/motion";

/**
 * Decide si un bloque se anima al entrar en pantalla. El HTML del servidor sale visible
 * (sin `opacity: 0`): si el JavaScript no carga, el contenido se lee igual. Solo se anima
 * lo que al montar todavía está debajo del borde inferior de la ventana.
 */
function useRevealOnScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const reduce = useReducedMotion();
  const [animate, setAnimate] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    if (el.getBoundingClientRect().top > window.innerHeight) setAnimate(true);
  }, [reduce]);
  return { ref, animate };
}

/** Aparece al entrar en pantalla. Visible sin JS y con movimiento reducido. */
export function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const { ref, animate } = useRevealOnScroll<HTMLDivElement>();
  if (!animate) return <div ref={ref} className={className}>{children}</div>;
  return (
    <motion.div ref={ref} className={className} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-10% 0px" }} transition={{ delay }}>
      {children}
    </motion.div>
  );
}

/** Contenedor que escalona a sus hijos <RevealItem>. */
export function RevealGroup({ children, className, each = 0.06 }: { children: React.ReactNode; className?: string; each?: number }) {
  const { ref, animate } = useRevealOnScroll<HTMLDivElement>();
  return (
    <motion.div ref={ref} className={className} variants={stagger(each)} initial={false} animate={animate ? undefined : "show"} whileInView={animate ? "show" : undefined} viewport={{ once: true, margin: "-10% 0px" }}>
      {children}
    </motion.div>
  );
}

/** Hijo de <RevealGroup>. Fuera de un grupo se queda visible. */
export function RevealItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return <motion.div className={className} variants={fadeUp}>{children}</motion.div>;
}
