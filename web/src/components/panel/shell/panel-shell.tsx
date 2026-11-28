"use client";
/**
 * Marco del panel del funcionario. El menú sale de la matriz (`menuDe` + `menuDemo`), el título de
 * `VISTAS`, la identidad de la sesión (`IdentidadChip`, en el encabezado) y la guarda de cada vista
 * (`GuardaVista`).
 *
 * Barra lateral (riel): expandida o colapsada a iconos con el botón del encabezado o ⌘B; se
 * recuerda por navegador (localStorage). El escenario y la red en vivo la colapsan sin recordarlo,
 * para proyectar. Colapsada: nombre en tooltip, punto de pendientes sobre el icono, separador en vez
 * de título de grupo. En pantallas angostas es un cajón que se cierra al navegar. Flechas ↑ ↓,
 * Inicio y Fin recorren el menú.
 */
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { ArcoGlyph } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/kbd";
import { Toaster } from "@/components/ui/sonner";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from "@/components/ui/sidebar";
import { menuDe, menuDemo, normalizarRuta, vistaDe } from "@/lib/permisos/derivar";
import type { RolId, Vista } from "@/lib/permisos/tipos";
import { useSesion } from "@/lib/sesion/sesion";
import { cn } from "@/lib/utils";
import { useAlertWatcher } from "../lib/alerts";
import { avisarCambioDeBusqueda, usePanelHubStatus } from "../lib/hooks";
import { usePanelState, type AlertItem } from "../lib/panel-state";
import { getPanelStore } from "../lib/source";
import { CommandPalette } from "./command-palette";
import { GuardaVista } from "./guarda";
import { IdentidadChip } from "./identidad";

const BARRA_KEY = "arco.panel.barra";
const ESCENA = new Set(["/panel/demo", "/panel/red"]);

function leerBarra(): boolean {
  try {
    return localStorage.getItem(BARRA_KEY) !== "colapsada";
  } catch {
    return true;
  }
}

/**
 * Pendientes que cuenta el menú, según el rol: el admin solo ve incidentes técnicos; el supervisor,
 * alertas de consultas. DPO y admin, como en Incidentes, solo los de su dependencia.
 */
export function pendientesDe(rol: RolId, alerts: AlertItem[], dep: string | null = null): number {
  const deSuNodo = (rol === "dpo" || rol === "admin") && dep;
  const abiertas = alerts.filter((a) => !a.attended && (!deSuNodo || a.node === dep || a.peer === dep));
  if (rol === "admin") return abiertas.filter((a) => a.type === "incidente").length;
  if (rol === "supervisor") return abiertas.filter((a) => a.type === "alerta").length;
  return abiertas.length;
}

/**
 * `barra`: fija la barra lateral (true expandida, false colapsada) sin leer ni guardar la preferencia
 * del navegador. Para montar el panel dentro de otra cosa (el pitch). Sin ella, todo sigue igual.
 */
/**
 * `incrustado`: el shell va dentro de otra página (el lienzo del pitch), no es la página. Sin ⌘K ni su
 * paleta (se abriría fuera del lienzo), sin avisos flotantes y sin pre-cargar las rutas del menú (cero
 * peticiones). Por omisión, el shell del producto tal cual.
 */
export function PanelShell({ children, barra, incrustado = false }: { children: React.ReactNode; barra?: boolean; incrustado?: boolean }) {
  const pathname = normalizarRuta(usePathname());
  const sesion = useSesion();
  const s = usePanelState();
  const [cmd, setCmd] = useState(false);
  useAlertWatcher();

  // expandida/colapsada: lo que eligió la persona, salvo en el escenario (siempre colapsada)
  const escena = ESCENA.has(pathname);
  const [open, setOpenState] = useState(!escena);
  const elegida = useRef<boolean | null>(null);
  useEffect(() => {
    if (barra !== undefined) return;
    if (elegida.current === null) elegida.current = leerBarra();
    setOpenState(escena ? false : elegida.current);
  }, [escena, barra]);
  const setOpen = useCallback(
    (v: boolean) => {
      if (barra !== undefined) return;
      setOpenState(v);
      if (escena) return;
      elegida.current = v;
      try {
        localStorage.setItem(BARRA_KEY, v ? "expandida" : "colapsada");
      } catch {
        /* sin almacenamiento: dura lo que la pestaña */
      }
    },
    [escena, barra],
  );

  useEffect(() => {
    if (incrustado) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmd((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [incrustado]);

  const menu = sesion ? menuDe(sesion.rol) : [];
  const demo = sesion ? menuDemo(sesion) : [];
  const pending = sesion ? pendientesDe(sesion.rol, s.alerts, sesion.dependencia) : 0;
  const titulo = vistaDe(pathname)?.titulo ?? "Panel";

  return (
    <SidebarProvider open={barra ?? open} onOpenChange={setOpen} className="min-h-svh">
      <a
        href="#contenido"
        className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:top-3 focus-visible:left-3 focus-visible:z-50 focus-visible:rounded-md focus-visible:bg-background focus-visible:px-3 focus-visible:py-2 focus-visible:text-sm focus-visible:font-medium focus-visible:ring-2 focus-visible:ring-ring"
      >
        Saltar al contenido
      </a>
      <Sidebar collapsible="icon">
        <SidebarHeader className="h-14 justify-center px-3 py-0">
          <Link
            href="/"
            prefetch={incrustado ? false : undefined}
            aria-label="ARCO, ir a la página de inicio"
            className="flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring group-data-[collapsible=icon]:justify-center"
          >
            <ArcoGlyph className="size-7 shrink-0 text-brand dark:text-foreground" />
            <span className="text-lg font-semibold tracking-tight group-data-[collapsible=icon]:hidden">ARCO</span>
          </Link>
        </SidebarHeader>
        <MenuNav>
          {menu.length > 0 && <NavGroup items={menu} pathname={pathname} pending={pending} incrustado={incrustado} />}
          {demo.length > 0 && (
            <>
              {menu.length > 0 && <SidebarSeparator className="hidden group-data-[collapsible=icon]:block" />}
              <NavGroup label="Demo" items={demo} pathname={pathname} pending={0} incrustado={incrustado} />
            </>
          )}
        </MenuNav>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="min-w-0">
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3 md:px-5">
          <SidebarTrigger className="-ml-1" title={(barra ?? open) ? "Colapsar la barra (⌘B)" : "Expandir la barra (⌘B)"} />
          <div className="mx-1 h-5 w-px bg-border" />
          <h1 className="min-w-0 shrink-0 truncate text-lg font-semibold tracking-tight">{titulo}</h1>
          <div className="ml-auto flex min-w-0 items-center gap-1.5 md:gap-3">
            <Connection />
            <Button variant="outline" size="sm" onClick={() => setCmd(true)} className="hidden gap-2 text-muted-foreground lg:inline-flex">
              <Search /> Buscar <Kbd>⌘K</Kbd>
            </Button>
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setCmd(true)} aria-label="Buscar">
              <Search />
            </Button>
            <IdentidadChip />
          </div>
        </header>
        {/* SidebarInset ya es el <main> */}
        <div id="contenido" tabIndex={-1} className="min-w-0 flex-1 outline-none">
          <GuardaVista pathname={pathname}>{children}</GuardaVista>
        </div>
      </SidebarInset>
      {!incrustado && <CommandPalette open={cmd} onOpenChange={setCmd} />}
      {/* useSearchParams en un export estático necesita su Suspense; solo este nodo se pinta en el cliente */}
      <Suspense fallback={null}>
        <SincronizaBusqueda />
      </Suspense>
      {/* abajo a la derecha, lejos de los botones de las filas; en el escenario arriba, porque abajo vive su subtítulo */}
      {incrustado ? null : pathname === "/panel/demo" ? (
        <Toaster id="panel" position="top-right" offset={{ top: 100, right: 16 }} mobileOffset={{ top: 96 }} closeButton />
      ) : (
        <Toaster id="panel" position="bottom-right" closeButton />
      )}
    </SidebarProvider>
  );
}

/** Avisa a `useQueryParam` cuando cambia la búsqueda de la URL sin cambiar de ruta (p. ej. ⌘K a otra tx en la misma vista). */
function SincronizaBusqueda() {
  const busqueda = useSearchParams().toString();
  useEffect(() => {
    avisarCambioDeBusqueda();
  }, [busqueda]);
  return null;
}

/** Contenido del menú con navegación por flechas; en el cajón móvil, se cierra al cambiar de ruta. */
function MenuNav({ children }: { children: React.ReactNode }) {
  const { isMobile, setOpenMobile } = useSidebar();
  const pathname = usePathname();
  // el cajón monta este contenido al abrirse: solo se cierra si la ruta cambia después
  const ruta = useRef(pathname);
  useEffect(() => {
    if (ruta.current === pathname) return;
    ruta.current = pathname;
    if (isMobile) setOpenMobile(false);
  }, [pathname, isMobile, setOpenMobile]);
  return (
    <SidebarContent
      onKeyDown={(e: React.KeyboardEvent<HTMLElement>) => {
        if (e.altKey || e.metaKey || e.ctrlKey || !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) return;
        const items = Array.from(e.currentTarget.querySelectorAll<HTMLElement>("a[href]"));
        const at = items.indexOf(e.target as HTMLElement);
        if (at < 0) return;
        e.preventDefault();
        const last = items.length - 1;
        const next = { Home: 0, End: last, ArrowDown: at === last ? 0 : at + 1, ArrowUp: at === 0 ? last : at - 1 }[e.key]!;
        items[next]?.focus();
      }}
    >
      <nav aria-label="Menú del panel" className="flex flex-col">
        {children}
      </nav>
    </SidebarContent>
  );
}

function NavGroup({ label, items, pathname, pending, incrustado = false }: { label?: string; items: Vista[]; pathname: string; pending: number; incrustado?: boolean }) {
  return (
    <SidebarGroup>
      {label && <SidebarGroupLabel className="text-xs">{label}</SidebarGroupLabel>}
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((v) => {
            const active = pathname === v.ruta || pathname.startsWith(`${v.ruta}/`);
            const cuenta = v.recurso === "O5" ? pending : 0;
            return (
              <SidebarMenuItem key={v.ruta}>
                <SidebarMenuButton
                  isActive={active}
                  tooltip={cuenta > 0 ? `${v.titulo} · ${cuenta} sin atender` : v.titulo}
                  render={<Link href={v.ruta} prefetch={incrustado ? false : undefined} aria-current={active ? "page" : undefined} />}
                  className={cn(
                    "relative h-9 text-[15px]",
                    // indicador del activo: barra a la izquierda, también colapsada
                    "data-active:before:absolute data-active:before:inset-y-1.5 data-active:before:left-0 data-active:before:w-[3px] data-active:before:rounded-r-[3px] data-active:before:bg-sidebar-primary",
                  )}
                >
                  <span className="relative grid shrink-0 place-items-center">
                    <v.icono />
                    {cuenta > 0 && <span className="absolute -top-1 -right-1 hidden size-2 rounded-full bg-signal ring-2 ring-sidebar group-data-[collapsible=icon]:block" aria-hidden />}
                  </span>
                  <span>{v.titulo}</span>
                </SidebarMenuButton>
                {cuenta > 0 && (
                  <SidebarMenuBadge className="bg-signal font-semibold text-signal-foreground peer-hover/menu-button:text-signal-foreground peer-data-active/menu-button:text-signal-foreground" aria-label={`${cuenta} sin atender`}>
                    {cuenta}
                  </SidebarMenuBadge>
                )}
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

/** Punto de estado: el detalle solo aparece cuando algo no está bien. */
function Dot({ ok, warn, label, detail }: { ok: boolean; warn?: boolean; label: string; detail: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[13px]">
      <span className={`size-2 rounded-full ${ok ? "bg-ok" : warn ? "bg-signal" : "bg-blocked"}`} aria-hidden />
      <span className="font-medium">{label}</span>
      {!ok && <span className="text-muted-foreground">{detail}</span>}
    </span>
  );
}

function Connection() {
  const st = usePanelHubStatus();
  const s = usePanelState();
  // la fuente (hub o simulación) solo se conoce en el cliente: nada que pintar hasta montar
  const [montado, setMontado] = useState(false);
  useEffect(() => setMontado(true), []);
  const mock = getPanelStore().source === "mock";
  const hubText = { abierto: "conectado", conectando: "conectando…", reconectando: "reconectando…", sin_conexion: "sin conexión" }[st.state];
  // en la simulación el hub siempre está "abierto": solo se dice algo si se cae el nodo
  if (!montado || (mock && !s.mock.nodeDown)) return null;
  return (
    <div className="hidden items-center md:flex">
      <Dot ok={!s.mock.nodeDown} label="Nodo" detail="sin conexión" />
      {!mock && <Dot ok={st.state === "abierto"} warn={st.state === "conectando" || st.state === "reconectando"} label="Hub" detail={hubText} />}
    </div>
  );
}
