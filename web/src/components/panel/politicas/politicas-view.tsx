"use client";
/**
 * Políticas firmadas, todo de `CONFIG_FIRMADA` y `QUORUM` (nada escrito a mano). Dos variantes:
 * - DPO: las políticas donde su dependencia pregunta o responde; las firmas solo como estado;
 * - Firmante: todas, con su firma resaltada en cada grupo de quórum y, si falta su firma, el comando
 *   para firmar (la web no tiene llaves: se firma fuera de ella).
 * Vencida la versión, el nodo rechaza toda consulta (`CONFIG_EXPIRED` en `node/app.py`) hasta que se
 * firme otra; entonces nada de lo firmado se pinta en verde.
 */
import { useEffect, useRef, useState } from "react";
import { Check, CircleDashed, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CONFIG_FIRMADA, QUORUM, QUORUM_MINIMO, firmantesDeConfig, politicasDe, type PoliticaFirmada } from "@/lib/arco/config-firmada";
import { nodeLabel, predicateLabel } from "@/lib/arco/labels";
import type { FirmanteId } from "@/lib/permisos/tipos";
import { FIRMANTE_LABELS, useSesion } from "@/lib/sesion/sesion";
import { cn } from "@/lib/utils";
import { Desfase } from "../shell/desfase";

const CAMPOS: Record<PoliticaFirmada["subject_fields"][number], string> = { curp: "CURP", cuenta_cea: "número de cuenta CEA" };

const Y = new Intl.ListFormat("es", { type: "conjunction" });

const fecha = (s: number) => new Date(s * 1000).toLocaleDateString("es-MX", { day: "numeric", month: "short", year: "numeric" });

function pregunta(p: PoliticaFirmada): string {
  return p.predicates
    .map((x) => {
      const prm = x.params as { min?: number; max?: number; municipios?: string[] };
      if (x.name === "edad_en_rango" && prm.min !== undefined) return `${predicateLabel(x.name)}: de ${prm.min} a ${prm.max} años`;
      if (x.name === "cuenta_activa_en_municipio" && prm.municipios) return `${predicateLabel(x.name)}: ${prm.municipios.length} municipios de Querétaro`;
      return predicateLabel(x.name);
    })
    .join(" · ");
}

function Vigencia({ vencida }: { vencida: boolean }) {
  return (
    <div className="space-y-1">
      <p className="text-[15px]">
        <span className="font-semibold">Configuración v{CONFIG_FIRMADA.version}</span>
        <span className="text-muted-foreground">
          {" "}
          · emitida el {fecha(CONFIG_FIRMADA.issued_at)} ·{" "}
        </span>
        {vencida ? <span className="font-medium text-blocked">venció el {fecha(CONFIG_FIRMADA.expires_at)}</span> : <span className="text-muted-foreground">vence el {fecha(CONFIG_FIRMADA.expires_at)}</span>}
      </p>
      {vencida && <p className="text-[15px] font-medium text-blocked">Venció: las consultas se bloquean hasta firmar una nueva versión.</p>}
    </div>
  );
}

function Quorum({ p, yo, vencida }: { p: PoliticaFirmada; yo: FirmanteId | null; vencida: boolean }) {
  const grupo = QUORUM[p.custodian];
  const firmaron = firmantesDeConfig();
  if (!grupo) return <p className="text-[15px] font-medium text-blocked">{nodeLabel(p.custodian)} no tiene grupo de firmantes: la política se rechaza.</p>;
  const n = grupo.filter((f) => firmaron.includes(f)).length;
  const enGrupo = yo !== null && grupo.includes(yo);
  const mia = enGrupo ? firmaron.includes(yo) : null;
  return (
    <div className="space-y-2">
      <p className="text-[15px] font-semibold">
        {n >= QUORUM_MINIMO ? (
          <span className={vencida ? undefined : "text-ok"}>
            Quórum alcanzado ({n} de {grupo.length})
          </span>
        ) : (
          <span className="text-blocked">
            Sin quórum ({n} de {grupo.length}; mínimo {QUORUM_MINIMO})
          </span>
        )}
      </p>
      <ul className="flex flex-wrap gap-1.5">
        {grupo.map((f) => {
          const ok = firmaron.includes(f);
          return (
            <li
              key={f}
              className={cn(
                "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-sm",
                ok ? (vencida ? "text-foreground" : "border-ok/40 text-ok") : "border-dashed text-muted-foreground",
                // La propia se marca con peso y borde del mismo color de su estado (verde = firmada), sin
                // anillo: el anillo se confundía con el foco y tapaba el verde.
                f === yo && "border-current font-semibold",
              )}
            >
              {ok ? <Check className="size-3.5" /> : <CircleDashed className="size-3.5" />}
              {FIRMANTE_LABELS[f]}
              {!ok && " · pendiente"}
            </li>
          );
        })}
      </ul>
      {mia !== null && <p className={cn("text-sm font-medium", mia ? !vencida && "text-ok" : "text-signal-ink")}>Tú: {mia ? "firmada" : "pendiente"}</p>}
      {yo && !enGrupo && <p className="text-sm text-muted-foreground">Tú: no eres de este grupo</p>}
    </div>
  );
}

function Politica({ p, yo, vencida }: { p: PoliticaFirmada; yo: FirmanteId | null; vencida: boolean }) {
  return (
    // Columnas según el ancho de la lista (container query), no de la ventana: la barra lateral se come
    // 16rem y a 1024 px las tres columnas se encimaban. 2 columnas desde 40rem, 3 desde 64rem.
    <li className="grid gap-x-8 gap-y-4 rounded-xl border p-5 @min-[40rem]:grid-cols-[minmax(0,1fr)_19rem] @min-[64rem]:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_19rem]">
      <div className="space-y-1">
        <p className="font-mono text-xs text-muted-foreground">{p.policy_id}</p>
        <h2 className="text-xl font-semibold">
          {nodeLabel(p.requester)} → {nodeLabel(p.custodian)}
        </h2>
        <p className="text-[15px] font-medium">{pregunta(p)}</p>
      </div>
      <dl className="grid grid-cols-[7rem_1fr] content-start gap-x-3 gap-y-1.5 text-[15px] @min-[64rem]:col-start-2 @min-[64rem]:row-start-1">
        <dt className="text-muted-foreground">Recibe</dt>
        <dd>Solo {p.subject_fields.map((f) => CAMPOS[f]).join(" y ")}</dd>
        <dt className="text-muted-foreground">Cuota</dt>
        <dd>{p.rate_limit.per_officer_per_hour} por funcionario por hora</dd>
        <dt className="text-muted-foreground">Fundamento</dt>
        <dd className="text-sm text-muted-foreground">{p.legal_basis}</dd>
      </dl>
      <div className="@min-[40rem]:col-start-2 @min-[40rem]:row-span-2 @min-[40rem]:row-start-1 @min-[64rem]:col-start-3 @min-[64rem]:row-span-1">
        <Quorum p={p} yo={yo} vencida={vencida} />
      </div>
    </li>
  );
}

function comandoFirma(yo: FirmanteId) {
  return `python -m registry.sign_config config/global_config.yaml global_config.firmada.yaml --signer ${yo}=${yo}.key`;
}

/** Firma de la configuración completa: la firma cubre todas las políticas de la versión. */
function TuFirma({ yo, vencida }: { yo: FirmanteId; vencida: boolean }) {
  const [copia, setCopia] = useState<"lista" | "copiado" | "fallo">("lista");
  const reloj = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(reloj.current), []);
  const firmada = firmantesDeConfig().includes(yo);
  if (firmada) return <p className={cn("text-[15px] font-medium", !vencida && "text-ok")}>Firmaste la versión {CONFIG_FIRMADA.version}.</p>;
  const cmd = comandoFirma(yo);
  const avisar = (e: "copiado" | "fallo") => {
    setCopia(e);
    clearTimeout(reloj.current);
    reloj.current = setTimeout(() => setCopia("lista"), 1600);
  };
  const copiar = () => {
    // Sin portapapeles (http por IP de la red local) o con permiso negado: se avisa, y el comando
    // completo queda a la vista para seleccionarlo a mano.
    if (!navigator.clipboard) return avisar("fallo");
    navigator.clipboard.writeText(cmd).then(
      () => avisar("copiado"),
      () => avisar("fallo"),
    );
  };
  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <p className="text-[15px] font-medium text-signal-ink">Tu firma está pendiente.</p>
        <Desfase id="firma-offline" />
      </div>
      <div className="flex max-w-3xl items-start gap-2 rounded-lg border bg-muted/40 py-1.5 pr-1.5 pl-3">
        {/* Completo y en varias líneas: lo que cambia por persona (`--signer`) va al final. */}
        <code className="min-w-0 flex-1 py-1 font-mono text-xs leading-relaxed wrap-anywhere">
          {/* Las banderas (`--signer`) no se parten en el guion; el texto seleccionado sigue siendo el comando. */}
          {cmd.split(" ").map((t, i) => (
            <span key={i}>
              {i > 0 && " "}
              {t.startsWith("--") ? <span className="whitespace-nowrap">{t}</span> : t}
            </span>
          ))}
        </code>
        <Button size="sm" variant="ghost" onClick={copiar}>
          {copia === "copiado" ? <Check /> : <Copy />}
          {copia === "copiado" ? "Copiado" : copia === "fallo" ? "No se pudo copiar" : "Copiar"}
          <span className="sr-only"> el comando</span>
        </Button>
        <span role="status" className="sr-only">
          {copia === "copiado" ? "Comando copiado." : copia === "fallo" ? "No se pudo copiar; selecciona el comando." : ""}
        </span>
      </div>
    </div>
  );
}

export function PoliticasView() {
  const sesion = useSesion();
  const yo = sesion?.rol === "firmante" ? sesion.firmante : null;
  const dep = sesion?.dependencia ?? null;
  const lista = yo ? CONFIG_FIRMADA.policies : dep ? politicasDe(dep) : [];
  const firmaron = firmantesDeConfig();
  // Quién no ha firmado: todo el que está en algún grupo de quórum y no aparece en las firmas.
  const sinFirmar = [...new Set(Object.values(QUORUM).flat())].filter((f) => !firmaron.includes(f));
  const nombres = (fs: FirmanteId[]) => Y.format(fs.map((f) => FIRMANTE_LABELS[f]));
  const vencida = CONFIG_FIRMADA.expires_at * 1000 <= Date.now();
  return (
    <div className="space-y-6 px-5 py-6 md:px-8 md:py-8">
      <section className="space-y-3">
        <Vigencia vencida={vencida} />
        {yo && (
          <p className="text-[15px] text-muted-foreground">
            Firmada por {nombres(firmaron)}.{sinFirmar.length > 0 && ` Sin firmar: ${nombres(sinFirmar)}.`}
          </p>
        )}
        {yo && <TuFirma yo={yo} vencida={vencida} />}
        <Desfase id="config-estatica" />
      </section>
      {lista.length ? (
        <ul className="@container max-w-6xl space-y-4">
          {lista.map((p) => (
            <Politica key={p.policy_id} p={p} yo={yo} vencida={vencida} />
          ))}
        </ul>
      ) : (
        dep && <p className="rounded-xl border border-dashed p-5 text-[15px] font-medium">{nodeLabel(dep)} no tiene políticas firmadas; cualquier consulta se bloquea.</p>
      )}
    </div>
  );
}
