"use client";
import { motion } from "motion/react";
import { ease } from "@/lib/motion";

/**
 * Texto que entra palabra por palabra. `progress` (0..1) lo controla desde fuera
 * (un beat del pitch); sin `progress` se anima solo al montarse.
 */
export function KineticText({ text, progress, className, each = 0.06 }: { text: string; progress?: number; className?: string; each?: number }) {
  const words = text.split(" ");
  return (
    <span className={className} aria-label={text}>
      {words.map((w, i) => {
        const controlled = progress !== undefined;
        const local = controlled ? Math.min(1, Math.max(0, (progress! * (1 + words.length * each * 2) - i * each * 2) / 1)) : 1;
        return (
          <span key={i} aria-hidden="true" className="inline-block overflow-hidden align-bottom">
            <motion.span
              className="inline-block"
              initial={controlled ? false : { y: "100%", opacity: 0 }}
              animate={controlled ? { y: `${(1 - easeOut(local)) * 100}%`, opacity: local > 0 ? 1 : 0 } : { y: 0, opacity: 1 }}
              transition={controlled ? { duration: 0 } : { duration: 0.7, ease: ease.out, delay: i * each }}
            >
              {w}
              {i < words.length - 1 ? " " : ""}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

const easeOut = (x: number) => 1 - Math.pow(1 - x, 4);
