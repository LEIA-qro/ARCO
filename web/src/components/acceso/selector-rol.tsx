"use client";
/**
 * Selector de rol del Modo demo: los 8 roles de la matriz sobre RadioGroup de Base UI. Una sola
 * regla para todos los roles (`accionSelector` en `eleccion-demo.ts`): clic, toque, flechas y
 * `1`–`8` solo SELECCIONAN (se lee la descripción y, si aplica, se elige dependencia o firmante);
 * se ENTRA con el botón Entrar, con `Enter` o con doble clic en la fila.
 */
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { ArrowRightIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "cn";
import { Kbd } from "@/components/ui/kbd";
import { Spinner } from "@/components/ui/spinner";
import { nodeLabel } from "@/lib/arco/labels";
import { FIRMANTE_IDS, FIRMANTE_LABELS } from "@/lib/sesion/sesion";
import { accionSelector, eleccionDemo, elegirDemo } from "./eleccion-demo";
import { ROLE_IDS, ROLE_LIST, ROLES, type RoleId } from "./roles";

/** El rol pide elegir dependencia o firmante antes de entrar. */
function pideEleccion(rol: RoleId): boolean {
  const d = ROLES[rol].dependencias;
  return d === "firmante" || (Array.isArray(d) && d.length > 1);
}

function lugarFijo(rol: RoleId): string | null {
  const d = ROLES[rol].dependencias;
  return Array.isArray(d) && d.length === 1 ? nodeLabel(d[0]) : null;
}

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
  const [, refrescar] = useState(0);
  // atajos 1–8 para el presentador (no cuando escribe en un campo)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (deshabilitado || enviando) return;
      const el = e.target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable)
      )
        return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const i = Number(e.key) - 1;
      if (i >= 0 && i < ROLE_IDS.length) {
        e.preventDefault();
        onCambio(ROLE_IDS[i]);
        document
          .querySelector<HTMLElement>(`[data-rol="${ROLE_IDS[i]}"]`)
          ?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deshabilitado, enviando, onCambio]);

  return (
    <div>
      <RadioGroup
        value={valor}
        onValueChange={(v) => onCambio(v as RoleId)}
        disabled={deshabilitado || !!enviando}
        aria-label="Rol de la sesión de demostración"
        className="flex flex-col"
        onKeyDown={(e) => {
          if (accionSelector("enter") === "entrar" && e.key === "Enter") {
            e.preventDefault();
            onEntrar(valor);
          }
        }}
      >
        {ROLE_LIST.map((r, i) => {
          const lugar = lugarFijo(r.id);
          const activo = r.id === valor;
          return (
            <Radio.Root
              key={r.id}
              value={r.id}
              data-rol={r.id}
              onDoubleClick={() => {
                if (accionSelector("dobleclic") === "entrar") onEntrar(r.id);
              }}
              className={cn(
                "group/rol relative grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-start gap-x-3.5 border-t border-border py-2 pr-2 pl-4 text-left outline-none transition-colors last:border-b",
                "hover:bg-muted/70 focus-visible:z-10 focus-visible:ring-3 focus-visible:ring-ring/50",
                "data-checked:bg-muted",
                "data-disabled:cursor-default data-disabled:opacity-60",
              )}
            >
              <Kbd
                className={cn(
                  "mt-0.5 h-6 min-w-6 tabular",
                  activo && "bg-background text-foreground ring-1 ring-border",
                )}
              >
                {i + 1}
              </Kbd>
              <span className="flex min-w-0 flex-col">
                <span className="flex flex-wrap items-baseline gap-x-2.5">
                  <span className="text-[1.05rem] leading-snug font-semibold text-foreground">
                    {r.nombre}
                  </span>
                  {lugar && (
                    <span className="text-sm text-muted-foreground">
                      {lugar}
                    </span>
                  )}
                </span>
                {/* solo la fila elegida dice su alcance: 8 roles caben sin bajar */}
                {activo && (
                  <span className="mt-0.5 text-sm leading-snug text-muted-foreground">
                    {r.nuncaVe}
                  </span>
                )}
              </span>
              <span
                className="mt-0.5 flex size-6 items-center justify-center text-muted-foreground"
                aria-hidden="true"
              >
                {enviando === r.id ? (
                  <Spinner className="size-4" />
                ) : (
                  <ArrowRightIcon
                    className={cn(
                      "size-4 opacity-0 transition-opacity group-hover/rol:opacity-100",
                      activo && "opacity-100 text-foreground",
                    )}
                  />
                )}
              </span>
            </Radio.Root>
          );
        })}
      </RadioGroup>
      {pideEleccion(valor) && (
        <Eleccion
          rol={valor}
          deshabilitado={deshabilitado || !!enviando}
          onCambio={() => refrescar((n) => n + 1)}
        />
      )}
    </div>
  );
}

/** Con quién entra el rol elegido: dependencia (DPO, Admin) o firmante. */
function Eleccion({
  rol,
  deshabilitado,
  onCambio,
}: {
  rol: RoleId;
  deshabilitado?: boolean;
  onCambio: () => void;
}) {
  const d = ROLES[rol].dependencias;
  const actual = eleccionDemo(rol);
  const opciones =
    d === "firmante"
      ? FIRMANTE_IDS.map((f) => ({
          id: f,
          texto: FIRMANTE_LABELS[f],
          on: actual.firmante === f,
        }))
      : Array.isArray(d)
        ? d.map((n) => ({
            id: n,
            texto: nodeLabel(n),
            on: actual.dependencia === n,
          }))
        : [];
  return (
    <div
      role="group"
      aria-label={d === "firmante" ? "Firmante" : "Dependencia"}
      className="mt-3 flex flex-wrap gap-1.5"
    >
      {opciones.map((o) => (
        <button
          key={o.id}
          type="button"
          aria-pressed={o.on}
          disabled={deshabilitado}
          onClick={() => {
            elegirDemo(
              rol,
              d === "firmante"
                ? { firmante: o.id as (typeof FIRMANTE_IDS)[number] }
                : {
                    dependencia: o.id as Exclude<
                      typeof actual.dependencia,
                      null
                    >,
                  },
            );
            onCambio();
          }}
          className={cn(
            "h-8 rounded-md border border-border px-2.5 text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60",
            o.on && "border-foreground bg-muted font-medium text-foreground",
          )}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
}
