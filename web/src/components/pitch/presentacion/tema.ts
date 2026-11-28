"use client";
import { useLayoutEffect } from "react";

/** El pitch va en oscuro por omisión; `?tema=claro` para el proyector que lava los negros. */
export function useTemaPitch() {
  useLayoutEffect(() => {
    const html = document.documentElement;
    const q = new URLSearchParams(window.location.search).get("tema");
    html.classList.toggle("dark", q ? q === "oscuro" : true);
    return () => {
      const q2 = new URLSearchParams(window.location.search).get("tema");
      html.classList.toggle("dark", q2 ? q2 === "oscuro" : matchMedia("(prefers-color-scheme: dark)").matches);
    };
  }, []);
}
