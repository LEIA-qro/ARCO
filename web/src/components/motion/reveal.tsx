"use client";
import { motion, useReducedMotion } from "motion/react";
import { fadeUp, stagger } from "@/lib/motion";

/** Aparece al entrar en pantalla. El contenido es visible sin JS y con movimiento reducido. */
export function Reveal({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const reduce = useReducedMotion();
  if (reduce) return <div className={className}>{children}</div>;
  return (
    <motion.div className={className} variants={fadeUp} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-10% 0px" }} transition={{ delay }}>
      {children}
    </motion.div>
  );
}

/** Contenedor que escalona a sus hijos <RevealItem>. */
export function RevealGroup({ children, className, each = 0.06 }: { children: React.ReactNode; className?: string; each?: number }) {
  return (
    <motion.div className={className} variants={stagger(each)} initial="hidden" whileInView="show" viewport={{ once: true, margin: "-10% 0px" }}>
      {children}
    </motion.div>
  );
}

export function RevealItem({ children, className }: { children: React.ReactNode; className?: string }) {
  return <motion.div className={className} variants={fadeUp}>{children}</motion.div>;
}
