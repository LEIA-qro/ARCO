"use client";
/**
 * Selector de "Servidores públicos" del Modo demo (el ciudadano entra aparte, desde `pantalla.tsx`).
 * Dos piezas que se leen como una sola decisión:
 *  1. una rejilla de 2 columnas con los 7 roles de gobierno de la matriz (RadioGroup de Base UI,
 *     nombre corto visible y nombre completo como nombre accesible; el Auditor, que es externo a
 *     las dependencias, cierra la rejilla a todo lo ancho);
 *  2. una frase, "‹Rol› en ‹dependencia›" o "‹Rol› como ‹firmante›", donde el lugar es un Select en
 *     línea solo cuando el rol lo elige, texto fijo cuando no, y nada cuando el rol no tiene lugar.
 * El botón Entrar llega como `children` y queda pegado a la frase.
 *
 * Una sola regla para todos los roles (`accionSelector` en `eleccion-demo.ts`): clic, toque, flechas
 * y `1`–`7` solo SELECCIONAN; se ENTRA con el botón Entrar, con `Enter` o con doble clic en la ficha.
 */
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import {
  ClipboardCheckIcon,
  FileSearchIcon,
  RadarIcon,
  ServerIcon,
  ShieldCheckIcon,
  SignatureIcon,
  UsersIcon,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useState, type KeyboardEvent as TeclaReact, type ReactNode } from "react";
import { cn } from "cn";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { nodeLabel } from "@/lib/arco/labels";
import { FIRMANTE_IDS, FIRMANTE_LABELS } from "@/lib/sesion/sesion";
import { accionSelector, eleccionDemo, elegirDemo } from "./eleccion-demo";
import { ROLE_IDS, ROLES, type RoleId } from "./roles";

/** id de la frase: el botón Entrar la usa como descripción accesible. */
export const FRASE_ID = "demo-frase";

/** Los roles del selector, en el orden de la matriz: todos menos el ciudadano. */
export const SERVIDORES: readonly RoleId[] = ROLE_IDS.filter((id) => id !== "ciudadano");

const COLUMNAS = 2;

const ICONOS: Partial<Record<RoleId, LucideIcon>> = {
  operador: ClipboardCheckIcon,
  supervisor: UsersIcon,
  dpo: ShieldCheckIcon,
  admin: ServerIcon,
  ciberseguridad: RadarIcon,
  firmante: SignatureIcon,
  auditor: FileSearchIcon,
};

function enfocar(rol: RoleId) {
  document.querySelector<HTMLElement>(`[data-rol="${rol}"]`)?.focus();
}

export function SelectorRol({
  valor,
  onCambio,
  onEntrar,
  enviando,
  deshabilitado,
  children,
}: {
  valor: RoleId;
  onCambio: (r: RoleId) => void;
  onEntrar: (r: RoleId) => void;
  enviando: RoleId | null;
  deshabilitado?: boolean;
  /** el botón Entrar */
  children?: ReactNode;
}) {
  const quieto = deshabilitado || !!enviando;

  // atajos 1–7 para el presentador (no cuando escribe en un campo)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (quieto) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const i = Number(e.key) - 1;
      if (i >= 0 && i < SERVIDORES.length) {
        e.preventDefault();
        onCambio(SERVIDORES[i]);
        enfocar(SERVIDORES[i]);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [quieto, onCambio]);

  // Las flechas las mueve la rejilla, no Base UI (que trataría ↑ y ↓ como anterior/siguiente):
  // ← y → siguen el orden 1–7, ↑ y ↓ cambian de renglón. La última ficha ocupa las dos columnas.
  function teclaRejilla(e: TeclaReact<HTMLDivElement>) {
    if (quieto) return;
    if (e.key === "Enter" && accionSelector("enter") === "entrar") {
      e.preventDefault();
      onEntrar(valor);
      return;
    }
    const paso = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: COLUMNAS, ArrowUp: -COLUMNAS }[e.key];
    if (!paso) return;
    e.preventDefault();
    e.stopPropagation();
    const actual = SERVIDORES.indexOf(valor);
    const ultimo = SERVIDORES.length - 1;
    const i = paso === COLUMNAS ? Math.min(actual + paso, ultimo) : actual + paso;
    if (i < 0 || i > ultimo || i === actual) return;
    onCambio(SERVIDORES[i]);
    enfocar(SERVIDORES[i]);
  }

  return (
    <div className="flex flex-col gap-3">
      <div onKeyDownCapture={teclaRejilla}>
        <RadioGroup
          value={valor}
          onValueChange={(v) => onCambio(v as RoleId)}
          disabled={quieto}
          aria-label="Rol"
          className="grid grid-cols-2 gap-1.5"
        >
          {SERVIDORES.map((id, i) => {
            const r = ROLES[id];
            const Icono = ICONOS[id];
            const impar = i === SERVIDORES.length - 1 && SERVIDORES.length % COLUMNAS === 1;
            return (
              <Radio.Root
                key={r.id}
                value={r.id}
                data-rol={r.id}
                aria-label={r.nombre}
                aria-keyshortcuts={String(i + 1)}
                title={r.nombre === r.corto ? undefined : r.nombre}
                onDoubleClick={() => {
                  if (accionSelector("dobleclic") === "entrar") onEntrar(r.id);
                }}
                className={cn(
                  "group/rol flex h-10 min-w-0 cursor-pointer items-center gap-2 rounded-md border border-border px-2.5 sm:pl-3 text-left text-[0.9375rem] font-medium text-foreground/85 outline-none transition-colors select-none",
                  "hover:bg-muted/70 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  "data-checked:border-foreground data-checked:bg-muted data-checked:font-semibold data-checked:text-foreground",
                  "data-disabled:cursor-default data-disabled:opacity-60",
                  impar && "col-span-2",
                )}
              >
                {Icono && (
                  <Icono
                    aria-hidden="true"
                    className="size-4 shrink-0 text-muted-foreground group-data-checked/rol:text-signal-ink"
                  />
                )}
                <span className="min-w-0 flex-1 truncate">{r.corto}</span>
                <span aria-hidden="true" className="hidden font-mono text-xs font-normal text-muted-foreground tabular sm:inline">
                  {i + 1}
                </span>
              </Radio.Root>
            );
          })}
        </RadioGroup>
      </div>

      <div className="rounded-lg bg-muted">
        <Frase rol={valor} deshabilitado={quieto} />
        {children}
      </div>
    </div>
  );
}

/** "‹Rol› en ‹dependencia›": el lugar es un Select solo cuando el rol lo elige. */
function Frase({ rol, deshabilitado }: { rol: RoleId; deshabilitado?: boolean }) {
  const [, refrescar] = useState(0);
  const d = ROLES[rol].dependencias;
  const actual = eleccionDemo(rol);

  const esFirmante = d === "firmante";
  const opciones = esFirmante
    ? FIRMANTE_IDS.map((f) => ({ value: f as string, label: FIRMANTE_LABELS[f] }))
    : Array.isArray(d)
      ? d.map((n) => ({ value: n as string, label: nodeLabel(n) }))
      : [];
  const elegido = esFirmante ? actual.firmante : actual.dependencia;

  return (
    <div
      id={FRASE_ID}
      className="flex min-h-[5.25rem] flex-wrap content-center items-center gap-x-2 gap-y-1 px-4 py-2.5 text-[1.0625rem] leading-7"
    >
      <span className="font-semibold text-foreground">{ROLES[rol].nombre}</span>
      {opciones.length > 0 && (
        <span className="inline-flex items-center gap-2 whitespace-nowrap">
          <span className="text-muted-foreground">{esFirmante ? "como" : "en"}</span>
          {opciones.length === 1 ? (
            <span className="font-semibold text-foreground">{opciones[0].label}</span>
          ) : (
            <Select
              items={opciones}
              value={elegido}
              disabled={deshabilitado}
              onValueChange={(v) => {
                if (!v) return;
                elegirDemo(
                  rol,
                  esFirmante
                    ? { firmante: v as (typeof FIRMANTE_IDS)[number] }
                    : { dependencia: v as Exclude<typeof actual.dependencia, null> },
                );
                refrescar((n) => n + 1);
              }}
            >
              <SelectTrigger
                aria-label={esFirmante ? "Firmante" : "Dependencia"}
                className="gap-1 border-foreground/25 bg-background pr-1.5 pl-2.5 text-[1.0625rem] font-semibold text-foreground hover:border-foreground/50 dark:bg-background dark:hover:bg-background"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent align="start" alignItemWithTrigger={false} className="min-w-44">
                {opciones.map((o) => (
                  <SelectItem key={o.value} value={o.value} className="py-1.5 text-[0.9375rem]">
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </span>
      )}
    </div>
  );
}
