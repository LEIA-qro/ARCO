"use client";
/**
 * Ataques (R6): los ataques guionizados que se lanzan desde la web. Por fila: qué se espera, el
 * veredicto (detenido o no), qué pasó de verdad (leído de la respuesta y de la bitácora) y la
 * entrada que lo registró. Solo el primero existe con el hub, y ahí el nodo exige una sesión de
 * operador (desfase ataque-rol). Los resultados viven en `./resultados`: siguen al volver a la vista.
 */
import Link from "next/link";
import { useRef } from "react";
import { Check, Play, RotateCcw, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { newFolio } from "@/lib/arco/client";
import { nodeLabel, reasonLabel } from "@/lib/arco/labels";
import { MOCK_APPLICANTS } from "@/lib/arco/mock";
import { cn } from "@/lib/utils";
import { useIntegrity } from "../integridad/integrity";
import { PURPOSE, unauthorizedPredial, VerifyFailed } from "../lib/api";
import { deletedCount, ledgerEntries, restoreLedger, tamperDelete, useLedgerVersion, type LedgerNode } from "../lib/ledger";
import { ataquesSimulados } from "../lib/scenes";
import { getPanelStore } from "../lib/source";
import { Desfase } from "../shell/desfase";
import { getUltimoTx, setResultado, setUltimoTx, useResultados, type AtaqueId, type Observado, type Registro } from "./resultados";

/** enlace a la bitácora de un nodo filtrada por `q` */
function enBitacora(node: LedgerNode, q: string, texto: string): Registro {
  return { href: `/panel/bitacora?q=${encodeURIComponent(q)}${node !== "sejuve" ? `&nodo=${node}` : ""}`, donde: `Bitácora de ${nodeLabel(node)}`, texto };
}

const A_INTEGRIDAD: Registro = { href: "/panel/integridad", donde: `Integridad de ${nodeLabel("sejuve")}` };

const ATAQUES: { id: AtaqueId; titulo: string; esperado: string; soloSimulacion: boolean }[] = [
  { id: "predial", titulo: "Propósito no autorizado", esperado: "SEJUVE pregunta a la Secretaría de Finanzas sin política: la Secretaría la rechaza y las dos bitácoras lo registran.", soloSimulacion: false },
  { id: "rafaga", titulo: "Ráfaga de consultas", esperado: "24 consultas en un segundo: las que pasan del límite se detienen en SEJUVE.", soloSimulacion: true },
  { id: "firma", titulo: "Firma inválida en Registro Civil", esperado: "Registro Civil rechaza la consulta y registra un incidente.", soloSimulacion: true },
  { id: "borrado", titulo: "Borrar una entrada de la bitácora", esperado: "Se borra una entrada directo en la base de SEJUVE: la revisión de la cadena lo detecta.", soloSimulacion: true },
];

const nowS = () => Math.floor(Date.now() / 1000);
/** el almacén entrega los eventos en lotes: se espera a que la bitácora simulada los lea */
const asentar = () => new Promise((r) => setTimeout(r, 300));

/** tx_id de la entrada más reciente que tenga uno. */
function ultimaTx(node: LedgerNode): string | null {
  for (const e of [...ledgerEntries(node)].reverse()) if ("tx_id" in e && e.tx_id) return e.tx_id;
  return null;
}

function textoDeFallo(e: unknown): string {
  if (!(e instanceof VerifyFailed)) return String(e);
  const f = e.failure;
  if (f.kind === "sin_conexion") return "sin conexión con el nodo";
  if (f.kind === "politica_local" || f.kind === "vencida") return reasonLabel(f.code);
  if (f.kind === "limite") return reasonLabel("RATE_LIMIT");
  if (f.kind === "error") return f.message;
  return "la petición no es válida";
}

export function AtaquesView() {
  const hub = getPanelStore().source === "hub";
  useLedgerVersion();
  const integ = useIntegrity("sejuve");
  const integRef = useRef(integ);
  integRef.current = integ;
  const estado = useResultados();
  // entradas borradas que siguen sin restaurar (de este ataque, de Integridad o del escenario)
  const borradas = hub ? 0 : deletedCount("sejuve");

  const lanzar = async (id: AtaqueId) => {
    setResultado(id, { fase: "corriendo" });
    try {
      setResultado(id, { fase: "hecho", obs: await correr(id) });
    } catch (e) {
      setResultado(id, { fase: "error", texto: textoDeFallo(e) });
    }
  };

  const restaurar = async () => {
    restoreLedger("sejuve");
    const r = await integRef.current.run(true);
    setResultado("borrado", {
      fase: "restaurado",
      texto: r.ok ? `La base de demo vuelve a estar completa. Cadena íntegra: ${r.first}–${r.last}.` : `La base de demo se restauró, pero la cadena sigue rota en seq ${r.breakAt}.`,
    });
  };

  async function correr(id: AtaqueId): Promise<Observado> {
    if (id === "predial") {
      const r = await unauthorizedPredial({ folio: newFolio(), purpose_code: PURPOSE, curp: MOCK_APPLICANTS.elegible.curp });
      setUltimoTx(r.tx_id);
      const ok = r.code !== "ALLOW";
      const tx = `tx ${r.tx_id.slice(0, 12)}…`;
      // con el hub, la web solo lee la bitácora de SEJUVE
      const registros = [enBitacora("sejuve", r.tx_id, tx), ...(hub ? [] : [enBitacora("finanzas", r.tx_id, tx)])];
      return { ok, texto: ok ? `Rechazada: ${reasonLabel(r.code)}.` : "La Secretaría de Finanzas contestó: el ataque no se bloqueó.", registros };
    }
    if (id === "rafaga") {
      const t0 = nowS();
      const r = await ataquesSimulados.rafaga();
      await asentar();
      const detenidas = ledgerEntries("sejuve").filter((e) => e.ts >= t0 && e.decision === "deny" && "reason" in e && e.reason === "RATE_LIMIT").length;
      return {
        ok: detenidas > 0,
        texto: detenidas ? `${detenidas} detenidas en SEJUVE: ${reasonLabel("RATE_LIMIT").toLowerCase()}.` : "Ninguna se detuvo.",
        registros: r.tx_id ? [enBitacora("sejuve", r.tx_id, `tx ${r.tx_id.slice(0, 12)}…`)] : [],
      };
    }
    if (id === "firma") {
      const t0 = nowS();
      await ataquesSimulados.firma();
      await asentar();
      const e = ledgerEntries("registro_civil")
        .filter((x) => x.ts >= t0 && x.decision === "incident" && "reason" in x && x.reason === "BAD_SIGNATURE")
        .pop();
      return {
        ok: Boolean(e),
        texto: e ? `Rechazada: ${reasonLabel("BAD_SIGNATURE").toLowerCase()}. Incidente en Registro Civil.` : "Registro Civil no registró nada.",
        registros: e ? [enBitacora("registro_civil", e.hash, `seq ${e.seq}`)] : [],
      };
    }
    // borrado: la última transacción de SEJUVE (la del ataque anterior, si lo hubo)
    const tx = getUltimoTx() ?? ultimaTx("sejuve");
    if (!tx) return { ok: false, texto: "La bitácora de SEJUVE está vacía: no hay qué borrar.", registros: [] };
    const seq = tamperDelete("sejuve", tx);
    setUltimoTx(null);
    if (seq === null) return { ok: false, texto: "Esa entrada ya no estaba.", registros: [] };
    const r = await integRef.current.run(true);
    // mismas palabras que Integridad ("Falta la entrada N"); la revisión se detiene en la primera
    // ruptura, que puede ser de un borrado anterior
    const falta = r.missing.length ? `falta la entrada ${r.missing.join(", ")}` : `ruptura en seq ${r.breakAt}`;
    return {
      ok: !r.ok,
      texto: r.ok
        ? `Se borró seq ${seq} y la cadena no lo detectó.`
        : r.missing.includes(seq)
          ? `Se borró seq ${seq}. La revisión de la cadena lo detecta: ${falta}.`
          : `Se borró seq ${seq}. La cadena ya estaba rota antes: ${falta}.`,
      // la entrada ya no está en la bitácora: donde se ve el hueco es Integridad
      registros: [A_INTEGRIDAD],
    };
  }

  return (
    <div className="px-5 py-6 md:px-8 md:py-8">
      <ol className="max-w-4xl divide-y rounded-lg border">
        {ATAQUES.map((a) => {
          const e = estado[a.id];
          const bloqueado = a.soloSimulacion && hub;
          const borrado = a.id === "borrado";
          const lanzado = e.fase === "hecho";
          return (
            <li key={a.id} className="grid gap-x-6 gap-y-3 px-5 py-4 md:grid-cols-[1fr_auto]">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h2 className="text-[17px] font-semibold tracking-tight">{a.titulo}</h2>
                  {lanzado && <Veredicto ok={e.obs.ok} borrado={borrado} />}
                </div>
                <p className="text-[15px] text-muted-foreground">
                  <span className="font-medium text-foreground">Esperado:</span> {a.esperado}
                </p>
                {lanzado && (
                  <p role="status" className="text-[15px]">
                    <span className="font-medium">Observado:</span> {e.obs.texto}
                    <Enlaces registros={e.obs.registros} />
                  </p>
                )}
                {e.fase === "restaurado" && (
                  <p role="status" className="text-[15px]">
                    <span className="font-medium">Restaurada:</span> {e.texto}
                    <Enlaces registros={[A_INTEGRIDAD]} />
                  </p>
                )}
                {e.fase === "error" && (
                  <p role="status" className="text-[15px]">
                    <span className="font-medium">No se pudo lanzar:</span> {e.texto}
                  </p>
                )}
                {a.id === "predial" && hub && <Desfase id="ataque-rol" className="mt-2" />}
                {bloqueado && <p className="text-sm text-muted-foreground">Solo existe en la simulación.</p>}
              </div>
              <div className="flex flex-col gap-2 md:pt-0.5">
                {/* sigue enfocable mientras corre: un botón disabled suelta el foco al body */}
                <Button
                  variant="outline"
                  // el borrado altera la base de demo: borde punteado e ícono de borrar, no el de lanzar
                  className={cn("w-full md:w-auto md:min-w-34", borrado && "border-dashed border-foreground/40")}
                  disabled={bloqueado || e.fase === "corriendo"}
                  focusableWhenDisabled={!bloqueado}
                  aria-busy={e.fase === "corriendo"}
                  onClick={() => void lanzar(a.id)}
                >
                  {e.fase === "corriendo" ? <Spinner /> : borrado ? <Trash2 /> : <Play />} {borrado ? (lanzado ? "Borrar otra" : "Borrar") : lanzado ? "Lanzar otra vez" : "Lanzar"}
                </Button>
                {borrado && borradas > 0 && e.fase !== "corriendo" && (
                  <Button variant="ghost" className="w-full md:w-auto md:min-w-34" onClick={() => void restaurar()}>
                    <RotateCcw /> Restaurar
                  </Button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      <p className="mt-5 max-w-4xl text-[15px] text-muted-foreground">Repetición, nodo renegado y enumeración se prueban fuera de la web.</p>
    </div>
  );
}

/**
 * Chip con el veredicto de la fila: se distingue por ícono y texto, no solo por color. El borrado
 * no se detiene (la entrada sí se borra): lo que cuenta es que la cadena lo detecte.
 */
function Veredicto({ ok, borrado }: { ok: boolean; borrado: boolean }) {
  const texto = borrado ? (ok ? "Detectado" : "No se detectó") : ok ? "Detenido" : "No se detuvo";
  return (
    <Badge className={cn("h-6 gap-1 px-2.5 text-[13px]", ok ? "bg-ok/12 text-ok" : "bg-blocked/12 text-blocked")}>
      {ok ? <Check aria-hidden /> : <X aria-hidden />}
      {texto}
    </Badge>
  );
}

function Enlaces({ registros }: { registros: Registro[] }) {
  return registros.map((g, i) => (
    <span key={g.href}>
      {i > 0 ? " · " : " "}
      <Link href={g.href} className="font-medium whitespace-nowrap underline underline-offset-4">
        {g.donde}
        {g.texto && (
          <>
            {" · "}
            <span className="font-mono text-sm">{g.texto}</span>
          </>
        )}
      </Link>
    </span>
  ));
}
