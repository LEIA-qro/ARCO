"use client";
import { useEffect, useState } from "react";
import { ArcoGlyph } from "@/components/brand/logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

// Pantalla provisional: hace lo mismo que el antiguo ui/index.html (probar el flujo de punta
// a punta contra el hub). El diseño real del panel y del visualizador viene después.

type HubEvent = { ts: number; node: string; kind: string; peer?: string; reason?: string; decision?: string; iso?: string[] };

const CASES = [
  { label: "Solicitante elegible", curp: "XXAA050312HQTXXXA1", cuenta: "100200300" },
  { label: "Fuera de rango de edad", curp: "XXAB900101MQTXXXA2", cuenta: "100200301" },
  { label: "No encontrado", curp: "XXAC060606HQTXXXA3", cuenta: "100200999" },
];

const folio = () =>
  "SEJ-2026-" + [...crypto.getRandomValues(new Uint8Array(6))].map(b => b.toString(16).padStart(2, "0")).join("");

export default function Home() {
  const [out, setOut] = useState("Resultado…");
  const [events, setEvents] = useState<HubEvent[]>([]);

  useEffect(() => {
    const es = new EventSource("/events");
    es.onmessage = e => setEvents(prev => [JSON.parse(e.data) as HubEvent, ...prev].slice(0, 200));
    return () => es.close();
  }, []);

  async function call(path: string, body: unknown) {
    try {
      const r = await fetch("/api/officer/" + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      setOut(JSON.stringify(await r.json(), null, 2));
    } catch (e) {
      setOut("No se pudo contactar al hub: " + String(e));
    }
  }

  return (
    <main className="mx-auto grid max-w-4xl gap-6 p-6">
      <header className="flex flex-wrap items-center gap-3">
        <ArcoGlyph className="size-10 text-brand dark:text-foreground" />
        <h1 className="text-2xl font-semibold">ARCO</h1>
        <Badge variant="outline">Modo demo · Vista de demostración: solo metadatos</Badge>
      </header>

      <div className="flex flex-wrap gap-2">
        {CASES.map(c => (
          <Button key={c.curp} variant="secondary" onClick={() => call("verify", { folio: folio(), curp: c.curp, cuenta_cea: c.cuenta })}>
            {c.label}
          </Button>
        ))}
        <Button variant="destructive" onClick={() => call("demo/unauthorized", { folio: folio(), curp: CASES[0].curp })}>
          Ataque: SEJUVE pregunta predial a Finanzas
        </Button>
      </div>

      <pre className="overflow-x-auto rounded-lg bg-muted p-4 font-mono text-sm">{out}</pre>

      <section className="grid gap-2">
        <h2 className="text-lg font-semibold">Eventos</h2>
        <ul className="grid gap-1 font-mono text-sm">
          {events.map((ev, i) => {
            const bad = ev.decision === "deny" || ev.kind === "incident";
            const good = ev.decision === "allow" || ev.kind === "query_in";
            return (
              <li key={events.length - i} className={bad ? "text-blocked" : good ? "text-ok" : undefined}>
                {new Date(ev.ts * 1000).toLocaleTimeString()} · {ev.node} · {ev.kind}
                {ev.peer ? ` → ${ev.peer}` : ""}
                {ev.reason ? ` · ${ev.reason}` : ""}
                {ev.iso?.length ? ` · ${ev.iso.join(" ")}` : ""}
              </li>
            );
          })}
        </ul>
      </section>
    </main>
  );
}
