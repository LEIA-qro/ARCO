"use client";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { setPanelState, setRole, usePanelState } from "../lib/panel-state";
import { ROLES, rolesForPath } from "../lib/roles";

/**
 * Lo que no te toca no aparece en el menú; si llegas por URL a una vista de otro rol, se dice
 * claro y (en modo demo) se ofrece cambiar de sesión. Nunca se muestra la vista "deshabilitada".
 */
export function RoleGuard({ pathname, children }: { pathname: string; children: React.ReactNode }) {
  const s = usePanelState();
  if (!s.hydrated) return null;
  const allowed = rolesForPath(pathname);
  if (allowed === null || pathname === "/panel") return <>{children}</>;
  if (allowed === "demo") {
    if (s.demo) return <>{children}</>;
    return (
      <Blocked title="Esta vista solo existe en modo demo">
        <Button onClick={() => setPanelState({ demo: true })}>Encender modo demo</Button>
      </Blocked>
    );
  }
  if (allowed.includes(s.role)) return <>{children}</>;
  const owner = ROLES[allowed[0]];
  return (
    <Blocked title={`Esta vista es de ${owner.nombre}`} body={`Estás como ${ROLES[s.role].nombre}. ${ROLES[s.role].noVe}`}>
      {s.demo && <Button onClick={() => setRole(owner.id)}>Cambiar a {owner.nombre}</Button>}
      <Button variant="outline" nativeButton={false} render={<Link href={ROLES[s.role].home} />}>
        Ir a tu inicio
      </Button>
    </Blocked>
  );
}

function Blocked({ title, body, children }: { title: string; body?: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-2xl px-6 py-24">
      <h2 className="text-3xl font-semibold tracking-tight">{title}</h2>
      {body && <p className="mt-3 text-lg text-muted-foreground">{body}</p>}
      <div className="mt-8 flex flex-wrap gap-3">{children}</div>
    </div>
  );
}
