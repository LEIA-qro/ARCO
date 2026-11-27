"use client";
/**
 * Selector de rol del Modo demo: 4 filas sobre RadioGroup de Base UI (el `radio-group` de shadcn no
 * está instalado; ver reporte). Flechas mueven, `1`–`4` seleccionan, `Enter` entra, clic entra
 * directo. El panel puede reutilizarlo en su franja de Modo demo ("Cambiar rol").
 */
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { ArrowRightIcon } from "lucide-react";
import { useEffect } from "react";
import { cn } from "cn";
import { Kbd } from "@/components/ui/kbd";
import { Spinner } from "@/components/ui/spinner";
import { ROLE_IDS, ROLE_LIST, type RoleId } from "./roles";

export function SelectorRol({
  valor,
  onCambio,
  onEntrar,
  enviando,
  deshabilitado,
}: {
  valor: RoleId;
  onCambio: (r: RoleId) => void;
  onEntrar: (r: RoleId) => void;
  enviando: RoleId | null;
  deshabilitado?: boolean;
}) {
  // atajos 1–4 para el presentador (no cuando escribe en un campo)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (deshabilitado || enviando) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const i = Number(e.key) - 1;
      if (i >= 0 && i < ROLE_IDS.length) {
        e.preventDefault();
        onCambio(ROLE_IDS[i]);
        document.querySelector<HTMLElement>(`[data-rol="${ROLE_IDS[i]}"]`)?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deshabilitado, enviando, onCambio]);

  return (
    <RadioGroup
      value={valor}
      onValueChange={(v) => onCambio(v as RoleId)}
      disabled={deshabilitado || !!enviando}
      aria-label="Rol de la sesión de demostración"
      className="flex flex-col"
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onEntrar(valor);
        }
      }}
    >
      {ROLE_LIST.map((r, i) => {
        const activo = r.id === valor;
        return (
          <Radio.Root
            key={r.id}
            value={r.id}
            data-rol={r.id}
            onClick={(e) => {
              // clic con puntero entra directo; la barra espaciadora solo selecciona
              if (e.detail > 0) onEntrar(r.id);
            }}
            className={cn(
              "group/rol relative grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3.5 border-t border-border py-2.5 pr-2 pl-4 text-left outline-none transition-colors last:border-b",
              "before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-transparent before:transition-colors",
              "hover:bg-muted/70 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50",
              "data-checked:bg-muted data-checked:before:bg-brand dark:data-checked:before:bg-brand-3",
              "data-disabled:cursor-default data-disabled:opacity-60",
            )}
          >
            <Kbd className={cn("mt-0.5 h-6 min-w-6 font-mono", activo && "bg-background text-foreground ring-1 ring-border")}>{i + 1}</Kbd>
            <span className="flex min-w-0 flex-col">
              <span className="flex flex-wrap items-baseline gap-x-2.5">
                <span className="text-[1.05rem] leading-snug font-semibold text-foreground">{r.nombre}</span>
                <span className="font-mono text-xs text-muted-foreground">{r.dependencia}</span>
              </span>
              <span className="mt-0.5 text-sm leading-snug text-muted-foreground">
                {r.alcance} <span className="font-mono text-[0.7rem] whitespace-nowrap text-muted-foreground/80">→ {r.aterrizaje}</span>
              </span>
            </span>
            <span className="mt-0.5 flex size-6 items-center justify-center text-muted-foreground" aria-hidden="true">
              {enviando === r.id ? <Spinner className="size-4" /> : <ArrowRightIcon className={cn("size-4 opacity-0 transition-opacity group-hover/rol:opacity-100", activo && "opacity-100 text-foreground")} />}
            </span>
          </Radio.Root>
        );
      })}
    </RadioGroup>
  );
}
