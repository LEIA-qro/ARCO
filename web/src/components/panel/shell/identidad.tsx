"use client";
/**
 * "Quién soy y dónde" (ESPEC §4.2): un solo indicador en el encabezado, "DPO · Registro Civil", con
 * la insignia Demo si la sesión es de demo. Si el escenario actúa por otro (`actuarComo`), dice el
 * actor y "(escenario)". Su menú: volver al acceso o cambiar de rol (solo en demo) y cerrar sesión.
 * "Volver al acceso" conserva la sesión demo (el acceso no redirige); "Cerrar sesión" la borra y la
 * guarda lleva a /acceso?motivo=salida.
 */
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, ChevronDown, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { nodeLabel } from "@/lib/arco/labels";
import { inicioDe } from "@/lib/permisos/derivar";
import { ROLES } from "@/lib/permisos/matriz";
import { ROL_IDS, type Dependencia, type FirmanteId, type RolId } from "@/lib/permisos/tipos";
import { FIRMANTE_IDS, FIRMANTE_LABELS, cerrarSesion, guardarSesion, sesionDemo, useActor, useActuando, useSesion, type Sesion } from "@/lib/sesion/sesion";
import { rutaCambioRol } from "@/lib/sesion/navegacion";
import { cn } from "@/lib/utils";
import { clearPanelSession } from "../lib/panel-state";
import { Desfase } from "./desfase";


/** "SEJUVE", "STI" o null: el "dónde" de una sesión. */
export function lugarDe(s: Pick<Sesion, "dependencia" | "firmante">): string | null {
  if (s.firmante) return FIRMANTE_LABELS[s.firmante];
  return s.dependencia ? nodeLabel(s.dependencia) : null;
}

/** "Operador · SEJUVE" */
export function identidadDe(s: Pick<Sesion, "rol" | "dependencia" | "firmante">): string {
  const lugar = lugarDe(s);
  return lugar ? `${ROLES[s.rol].corto} · ${lugar}` : ROLES[s.rol].corto;
}

/**
 * Entra al rol elegido en modo demo y va a su inicio. Reemplaza la entrada del historial: la vista
 * anterior era del otro rol y, con Atrás, la guarda la volvería a mandar al inicio (rebote).
 */
export function entrarComoDemo(router: { replace: (href: string) => void }, rol: RolId, dep: Dependencia | null = null, firmante?: FirmanteId) {
  guardarSesion(sesionDemo(rol, dep, firmante));
  router.replace(inicioDe(rol));
}

export function IdentidadChip() {
  const s = useSesion();
  const actor = useActor();
  const actuando = useActuando();
  const router = useRouter();
  const pathname = usePathname();
  if (!s) return null;

  const texto = actuando ? `${actor.etiqueta ?? identidadDe({ rol: actor.rol, dependencia: actor.dependencia, firmante: null })}${actor.etiqueta && actor.dependencia ? ` · ${nodeLabel(actor.dependencia)}` : ""} (escenario)` : identidadDe(s);
  const demo = s.origen === "demo";
  const escenario = pathname.replace(/\/$/, "") === "/panel/demo";
  const insignia = demo ? (escenario ? "Demo · simulación" : "Demo") : s.etiquetaDemo;

  // la guarda ve la sesión cerrada y lleva a /acceso?motivo=salida
  const salir = () => {
    clearPanelSession();
    void cerrarSesion();
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={<Button variant="outline" size="sm" className="h-8 min-w-0 max-w-[min(26rem,60vw)] shrink gap-2 px-2.5 data-popup-open:bg-muted" aria-label={`Sesión: ${texto}${insignia ? ` · ${insignia}` : ""}`} />}
      >
        {/* en móvil la palabra cede su lugar al título de la vista y queda un punto; el menú y el nombre accesible dicen la sesión completa */}
        {insignia && <span className="shrink-0 rounded-sm max-sm:hidden bg-signal px-1.5 py-px text-xs font-semibold text-signal-foreground">{insignia}</span>}
        {insignia && <span role="img" aria-label={insignia} title={insignia} className="size-2 shrink-0 rounded-full bg-signal sm:hidden" />}
        <span className={cn("min-w-0 truncate text-sm font-medium", actuando && "text-signal-ink")}>{texto}</span>
        <ChevronDown className="size-3.5 shrink-0 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="text-foreground">
            <span className="block text-sm font-medium">{ROLES[s.rol].nombre}</span>
            {lugarDe(s) && <span className="block text-xs font-normal text-muted-foreground">{lugarDe(s)}</span>}
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        {demo && (
          <>
            {!ROLES[s.rol].backend && <Desfase id="rol-sin-cuenta" className="mx-2 my-1.5 text-xs" />}
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLabel>Cambiar de rol</DropdownMenuLabel>
              <DropdownMenuItem onClick={() => router.push(rutaCambioRol(s)!)}>
                <ArrowLeft /> Ir al selector de roles
              </DropdownMenuItem>
              {ROL_IDS.map((id) => (
                <RolItem key={id} rol={id} actual={s} onElegir={(dep, f) => entrarComoDemo(router, id, dep, f)} />
              ))}
            </DropdownMenuGroup>
          </>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={salir}>
          <LogOut /> Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function RolItem({ rol, actual, onElegir }: { rol: RolId; actual: Sesion; onElegir: (dep: Dependencia | null, firmante?: FirmanteId) => void }) {
  const r = ROLES[rol];
  const marca = (on: boolean) => <span className={cn("ml-auto size-1.5 rounded-full", on ? "bg-foreground" : "bg-transparent")} aria-hidden />;
  if (Array.isArray(r.dependencias) && r.dependencias.length > 1) {
    return (
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>{r.nombre}</DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="w-52">
          {r.dependencias.map((d) => (
            <DropdownMenuItem key={d} onClick={() => onElegir(d)}>
              {nodeLabel(d)}
              {marca(actual.rol === rol && actual.dependencia === d)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    );
  }
  if (r.dependencias === "firmante") {
    return (
      <DropdownMenuSub>
        <DropdownMenuSubTrigger>{r.nombre}</DropdownMenuSubTrigger>
        <DropdownMenuSubContent className="w-52">
          {FIRMANTE_IDS.map((f) => (
            <DropdownMenuItem key={f} onClick={() => onElegir(null, f)}>
              {FIRMANTE_LABELS[f]}
              {marca(actual.rol === rol && actual.firmante === f)}
            </DropdownMenuItem>
          ))}
        </DropdownMenuSubContent>
      </DropdownMenuSub>
    );
  }
  return (
    <DropdownMenuItem onClick={() => onElegir(Array.isArray(r.dependencias) ? r.dependencias[0] : null)}>
      {r.nombre}
      {marca(actual.rol === rol)}
    </DropdownMenuItem>
  );
}
