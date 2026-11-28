"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, ChevronsUpDown, LogOut, Search } from "lucide-react";
import { ArcoGlyph } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Kbd } from "@/components/ui/kbd";
import { Toaster } from "@/components/ui/sonner";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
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
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useAlertWatcher } from "../lib/alerts";
import { usePanelHubStatus } from "../lib/hooks";
import { hydratePanelState, setPanelState, setRole, usePanelState } from "../lib/panel-state";
import { DEMO_NAV, ROLE_ORDER, ROLES, rolesForPath, type NavEntry, type RoleId } from "../lib/roles";
import { getPanelStore } from "../lib/source";
import { CommandPalette } from "./command-palette";
import { RoleGuard } from "./role-guard";

function norm(p: string) {
  return p.replace(/\/$/, "") || "/";
}

export function PanelShell({ children }: { children: React.ReactNode }) {
  const pathname = norm(usePathname());
  const s = usePanelState();
  const [cmd, setCmd] = useState(false);
  useEffect(() => hydratePanelState(), []);
  useAlertWatcher();

  const stage = pathname === "/panel/demo" || pathname === "/panel/red";
  const [open, setOpen] = useState(!stage);
  const lastStage = useRef(stage);
  useEffect(() => {
    if (lastStage.current !== stage) setOpen(!stage);
    lastStage.current = stage;
  }, [stage]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmd((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const role = ROLES[s.role];
  const pending = s.alerts.filter((a) => !a.attended).length;

  return (
    <SidebarProvider open={open} onOpenChange={setOpen} className="min-h-svh">
      <Sidebar collapsible="icon">
        <SidebarHeader className="gap-3 px-3 pt-4 pb-2">
          <Link href={role.home} className="flex items-center gap-2.5 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <ArcoGlyph className="size-8 shrink-0 text-brand dark:text-foreground" />
            <span className="text-lg font-semibold tracking-tight group-data-[collapsible=icon]:hidden">ARCO</span>
          </Link>
          <div className="border-l-4 border-ring pl-2.5 group-data-[collapsible=icon]:hidden">
            <div className="font-mono text-[11px] tracking-wider text-muted-foreground uppercase">Nodo SEJUVE</div>
            <div className="text-sm leading-tight font-medium">{s.persona === "cliente_alterado" ? "Cliente alterado" : role.nombre}</div>
          </div>
        </SidebarHeader>
        <SidebarContent>
          <NavGroup label="Tu trabajo" items={role.nav} pathname={pathname} pending={pending} />
          {s.demo && <NavGroup label="Modo demo" items={DEMO_NAV} pathname={pathname} pending={0} />}
          <SidebarGroup className="mt-auto group-data-[collapsible=icon]:hidden">
            <p className="px-2 text-xs leading-snug text-muted-foreground">{role.noVe}</p>
          </SidebarGroup>
        </SidebarContent>
        <SidebarFooter>
          <UserMenu role={s.role} demo={s.demo} />
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="min-w-0">
        {s.demo && <DemoBanner />}
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-3 md:px-5">
          <SidebarTrigger className="-ml-1" />
          <div className="mx-1 h-5 w-px bg-border" />
          <Crumb pathname={pathname} />
          <div className="ml-auto flex items-center gap-1.5 md:gap-3">
            <Connection />
            <Button variant="outline" size="sm" onClick={() => setCmd(true)} className="hidden gap-2 text-muted-foreground sm:inline-flex">
              <Search /> Buscar o ir a… <Kbd>⌘K</Kbd>
            </Button>
            <Button variant="ghost" size="icon" className="sm:hidden" onClick={() => setCmd(true)} aria-label="Buscar">
              <Search />
            </Button>
            {(s.role === "supervisor" || s.role === "dpo") && <AlertBell count={pending} href={s.role === "dpo" ? "/panel/incidentes" : "/panel/alertas"} />}
          </div>
        </header>
        <main className="min-w-0 flex-1">
          <RoleGuard pathname={pathname}>{children}</RoleGuard>
        </main>
      </SidebarInset>
      <CommandPalette open={cmd} onOpenChange={setCmd} />
      {/* arriba a la derecha, bajo la barra: abajo vive el subtítulo del escenario */}
      <Toaster id="panel" position="top-right" offset={{ top: 100, right: 16 }} mobileOffset={{ top: 96 }} />
    </SidebarProvider>
  );
}

function NavGroup({ label, items, pathname, pending }: { label: string; items: NavEntry[]; pathname: string; pending: number }) {
  return (
    <SidebarGroup>
      <SidebarGroupLabel className="font-mono text-[11px] tracking-wider uppercase">{label}</SidebarGroupLabel>
      <SidebarGroupContent>
        <SidebarMenu>
          {items.map((n) => {
            const active = pathname === n.href;
            return (
              <SidebarMenuItem key={n.href}>
                <SidebarMenuButton isActive={active} tooltip={n.label} render={<Link href={n.href} aria-current={active ? "page" : undefined} />} className="h-9 text-[15px]">
                  <n.icon />
                  <span>{n.label}</span>
                </SidebarMenuButton>
                {n.alerts && pending > 0 && <SidebarMenuBadge className="bg-signal font-semibold text-brand">{pending}</SidebarMenuBadge>}
              </SidebarMenuItem>
            );
          })}
        </SidebarMenu>
      </SidebarGroupContent>
    </SidebarGroup>
  );
}

function UserMenu({ role, demo }: { role: RoleId; demo: boolean }) {
  const router = useRouter();
  const r = ROLES[role];
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger render={<SidebarMenuButton size="lg" className="data-popup-open:bg-sidebar-accent" />}>
            <span className="grid size-8 shrink-0 place-items-center rounded-md bg-primary font-mono text-xs font-semibold text-primary-foreground">{r.corto.slice(0, 2).toUpperCase()}</span>
            <span className="grid min-w-0 flex-1 text-left leading-tight">
              <span className="truncate text-sm font-medium">{r.nombre}</span>
              <span className="truncate font-mono text-[11px] text-muted-foreground">{{ operador: "sejuve:op:demo", supervisor: "sejuve:sup:demo", dpo: "sejuve:dpo:demo", admin: "sejuve:adm:demo" }[role]}</span>
            </span>
            <ChevronsUpDown className="ml-auto size-4" />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="w-72">
            {demo && (
              <>
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="font-mono text-[11px] tracking-wide text-signal-ink uppercase">Modo demo: sesiones preautenticadas</DropdownMenuLabel>
                  <DropdownMenuRadioGroup
                    value={role}
                    onValueChange={(v) => {
                      const id = v as RoleId;
                      setRole(id);
                      router.push(ROLES[id].home);
                    }}
                  >
                    {ROLE_ORDER.map((id) => (
                      <DropdownMenuRadioItem key={id} value={id}>
                        {ROLES[id].nombre}
                      </DropdownMenuRadioItem>
                    ))}
                  </DropdownMenuRadioGroup>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
              </>
            )}
            <DropdownMenuItem onClick={() => setPanelState({ demo: !demo })}>{demo ? "Apagar modo demo" : "Encender modo demo"}</DropdownMenuItem>
            <DropdownMenuItem render={<Link href="/acceso" />}>
              <LogOut /> Cerrar sesión
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}

function DemoBanner() {
  const src = getPanelStore().source;
  return (
    <div className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-0.5 bg-brand px-3 py-1 font-mono text-[12px] text-white md:px-5 dark:bg-secondary dark:text-foreground">
      <span className="font-semibold tracking-wide uppercase">Modo demo</span>
      <span className="opacity-80">datos sintéticos (CURP XX…) · sesiones preautenticadas</span>
      <span className="ml-auto hidden opacity-80 md:inline">{src === "hub" ? "fuente: hub en vivo" : "fuente: simulación local · ?fuente=hub para el hub"}</span>
    </div>
  );
}

const TITLES: Record<string, string> = {
  "/panel/verificar": "Verificar",
  "/panel/tramites": "Mis trámites",
  "/panel/equipo": "Equipo",
  "/panel/alertas": "Alertas",
  "/panel/bitacora": "Bitácora",
  "/panel/integridad": "Integridad",
  "/panel/incidentes": "Incidentes",
  "/panel/evidencia": "Paquete de Evidencia",
  "/panel/politicas": "Políticas",
  "/panel/nodo": "Nodo",
  "/panel/nodo/incidentes": "Incidentes técnicos",
  "/panel/demo": "Escenario",
  "/panel/red": "Red en vivo",
};

function Crumb({ pathname }: { pathname: string }) {
  const demo = rolesForPath(pathname) === "demo";
  return (
    <div className="flex min-w-0 items-baseline gap-2 truncate">
      <span className="hidden font-mono text-xs text-muted-foreground uppercase sm:inline">{demo ? "Vista de demostración" : "SEJUVE"}</span>
      <span className="hidden text-muted-foreground sm:inline">/</span>
      <span className="truncate text-[15px] font-medium">{TITLES[pathname] ?? "Panel"}</span>
    </div>
  );
}

function Dot({ ok, warn, label, detail }: { ok: boolean; warn?: boolean; label: string; detail: string }) {
  return (
    <Tooltip>
      <TooltipTrigger render={<span className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[13px]" tabIndex={0} />}>
        <span className={`size-2 rounded-full ${ok ? "bg-ok" : warn ? "bg-signal" : "bg-blocked"}`} aria-hidden />
        <span className="font-medium">{label}</span>
        <span className="hidden text-muted-foreground lg:inline">{detail}</span>
      </TooltipTrigger>
      <TooltipContent>
        {label}: {detail}
      </TooltipContent>
    </Tooltip>
  );
}

function Connection() {
  const st = usePanelHubStatus();
  const s = usePanelState();
  const mock = getPanelStore().source === "mock";
  const hubText = { abierto: "conectado", conectando: "conectando…", reconectando: "reconectando…", sin_conexion: "sin conexión" }[st.state];
  return (
    <div className="hidden items-center md:flex">
      <Dot ok={!s.mock.nodeDown} label="Nodo" detail={s.mock.nodeDown ? "sin conexión" : mock ? "simulado" : "SEJUVE"} />
      <Dot ok={st.state === "abierto"} warn={st.state === "conectando" || st.state === "reconectando"} label="Hub" detail={mock && st.state === "abierto" ? "simulado" : hubText} />
    </div>
  );
}

function AlertBell({ count, href }: { count: number; href: string }) {
  return (
    <Button variant="ghost" size="icon" nativeButton={false} render={<Link href={href} />} aria-label={`Alertas sin atender: ${count}`} className="relative">
      <Bell />
      {count > 0 && <Badge className="absolute -top-1 -right-1 h-4.5 min-w-4.5 bg-signal px-1 font-mono text-[10px] text-brand">{count}</Badge>}
    </Button>
  );
}
