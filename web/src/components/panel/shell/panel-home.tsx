"use client";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { usePanelState } from "../lib/panel-state";
import { ROLES } from "../lib/roles";

/** `/panel` lleva a la casa del rol de la sesión. */
export function PanelHome() {
  const s = usePanelState();
  const router = useRouter();
  useEffect(() => {
    if (s.hydrated) router.replace(ROLES[s.role].home);
  }, [s.hydrated, s.role, router]);
  return <p className="px-8 py-10 text-muted-foreground">Abriendo tu vista…</p>;
}
