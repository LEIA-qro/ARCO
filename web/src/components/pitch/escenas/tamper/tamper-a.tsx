"use client";
/**
 * tamper-a · Cinta de integridad real (ui).
 *
 * El panel de integridad de SEJUVE (la vista compacta de `IntegrityPanel`: botón «Verificar cadena»,
 * barra, cinta de eslabones, resultado y conciliación) con los primitivos reales del producto (`Button`,
 * `Progress`, `Table`, `reasonLabel`, `nodeLabel`) en un PuertoUI, y la cinta local `Cinta` (copia fiel
 * de `ChainRibbon`, que no se puede montar con estado fijo: lee el almacén global del panel).
 *
 * Lo que es cierto y se cuida: la entrada del rechazo (seq 22) se borra cuando YA es intermedia (llega
 * otra consulta normal, 23–24, en el beat 0); por eso la cadena se rompe en la 23. Se detecta al correr
 * la verificación, no sola. La conciliación sale de comparar con la bitácora de Finanzas. Todo se
 * recorre de verdad sobre `bitacora.ts` (SHA-256 real).
 */
import { motion } from "motion/react";
import { useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { nodeLabel, reasonLabel } from "@/lib/arco/labels";
import { useDiscreto, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { CursorFantasma, PuertoUI, Rotulo, type Parada } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { SEQ, conciliar, sinEntrada, verificar } from "./bitacora";
import { Cinta } from "./cinta";

const BEATS = [
  { dur: 1.6, hold: 1 }, //   0 · el panel; llega otra consulta (23, 24)
  { dur: 1.6, hold: 0.8 }, // 1 · el cursor borra la 22
  { dur: 2.2 }, //            2 · «Verificar cadena» y el barrido (encadena)
  { dur: 0.9, hold: 1.5 }, // 3 · la 23 se parte: «Ruptura en seq 23»
  { dur: 1.0, hold: 1.5 }, // 4 · conciliación con Finanzas; pausa para leer
] as const;

const ESCALA = 1.75;
const PUERTO = { x: ZONA.margen, y: 150, ancho: ZONA.ancho - 2 * ZONA.margen, alto: 830 } as const;
const SEQS = Array.from({ length: 11 }, (_, i) => SEQ.ultima - 10 + i);
const PASO = 88; // px nativos del panel (×1.75 en el lienzo)

// el resultado y la conciliación se calculan de verdad sobre la bitácora sin la 22
const BORRADA = sinEntrada(SEQ.rechazo);
const R = verificar(BORRADA);
const RECON = conciliar(BORRADA);

const CLIC_BORRA = 0.7;
const CLIC_VERIFICA = 0.55;
const D1 = BEATS[1].dur;
const tCursor = (c: Cuadro) => c.en(1) + c.en(2);
const RUTA: Parada[] = [
  { x: 1500, y: 1160, t: 0 },
  { ancla: `[data-cinta="sejuve"] [data-eslabon="${SEQ.rechazo}"]`, dx: 10, dy: 4, t: 0.6 },
  { ancla: `[data-cinta="sejuve"] [data-eslabon="${SEQ.rechazo}"]`, dx: 10, dy: 4, t: CLIC_BORRA, clic: true },
  { ancla: `[data-cinta="sejuve"] [data-eslabon="${SEQ.rechazo}"]`, dx: 10, dy: 4, t: D1 },
  { ancla: '[data-puerto="integridad"] button', dx: 60, dy: 6, t: D1 + 0.45 },
  { ancla: '[data-puerto="integridad"] button', dx: 60, dy: 6, t: D1 + CLIC_VERIFICA, clic: true },
  { ancla: '[data-puerto="integridad"] button', dx: 60, dy: 6, t: D1 + 1.0 },
  { x: 700, y: 1180, t: D1 + 1.8 },
];

const llega = (seq: number, c: Cuadro) => (seq === SEQ.despues ? c.rampa(0, 0.7, 1.1) : seq === SEQ.ultima ? c.rampa(0, 1.0, 1.4) : 1);
const borra = (c: Cuadro) => c.rampa(1, CLIC_BORRA + 0.05, CLIC_BORRA + 0.55, "inOut");
// el barrido se detiene en la rota: su borde derecho llega al final del eslabón 23
const iRota = SEQS.indexOf(SEQ.despues);
const TOPE = (iRota + 1) / (SEQS.length + 2);
const barrido = (c: Cuadro) => (c.p(3) > 0 || c.p(2) === 0 ? -1 : TOPE * c.rampa(2, CLIC_VERIFICA + 0.25, 2.2, "lineal"));
const rompe = (c: Cuadro) => c.rampa(3, 0, 0.45);

/** estado del panel como texto: cambia solo cuando el guion lo dice */
function clave(c: Cuadro): string {
  const s2 = c.en(2);
  const corre = c.p(2) > 0 && s2 >= CLIC_VERIFICA + 0.2 && c.p(3) === 0;
  const oprimido = c.p(2) > 0 && s2 >= CLIC_VERIFICA && s2 < CLIC_VERIFICA + 0.18;
  const avance = corre ? Math.round(c.rampa(2, CLIC_VERIFICA + 0.25, 2.2, "lineal") * 14) : 0;
  const res = c.p(3) > 0 ? 1 : 0;
  const recon = c.p(4) > 0 ? 1 : 0;
  return [corre ? 1 : 0, oprimido ? 1 : 0, avance, res, recon].join("|");
}

function Panel() {
  const k = useDiscreto(clave);
  const [corre, oprimido, avance, res, recon] = useMemo(() => k.split("|").map(Number), [k]);
  const resO = useValor((c) => c.rampa(3, 0.2, 0.7));
  const resY = useValor((c) => mezcla(10, 0, c.rampa(3, 0.2, 0.7)));
  const recO = useValor((c) => c.rampa(4, 0, 0.6));
  const recY = useValor((c) => mezcla(10, 0, c.rampa(4, 0, 0.6)));
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-5">
        <Button size="lg" className={`h-12 px-6 text-base font-semibold ${oprimido ? "translate-y-px ring-3 ring-ring/50" : ""}`} disabled={!!corre}>
          Verificar cadena
        </Button>
        {!!corre && <Progress value={Math.round((avance / 14) * 100)} className="w-48" aria-label="Recorriendo la cadena" />}
        {!!corre && <span className="font-mono text-base text-muted-foreground">recorriendo seq 1 → {SEQ.ultima}</span>}
      </div>

      <section aria-label="Cadena de SEJUVE">
        <h3 className="mb-2 text-base font-semibold">Bitácora de {nodeLabel("sejuve")}</h3>
        <div className="relative" style={{ height: 96 }}>
          <Cinta nombre="sejuve" seqs={SEQS} x={0} y={0} paso={PASO} letra={16} bloqueo={[SEQ.rechazo]} etiquetas={[SEQ.rechazo, SEQ.despues, SEQ.ultima]} aparece={llega} borrada={SEQ.rechazo} borra={borra} rota={SEQ.despues} rompe={rompe} barrido={barrido} />
        </div>
      </section>

      {!!res && (
        <motion.div style={{ opacity: resO, y: resY }} role="status">
          <p className="text-[40px] leading-tight font-semibold tracking-tight">Ruptura en seq {R.breakAt}</p>
          <p className="mt-1 text-base">
            Falta la entrada {R.missing.join(", ")}: el hash de la {R.breakAt} no coincide con el de la anterior.
          </p>
        </motion.div>
      )}

      {!!recon && (
        <motion.section style={{ opacity: recO, y: recY }} aria-label="Conciliación">
          <Table className="text-base">
            <TableHeader>
              <TableRow>
                <TableHead className="text-base">Quién la registra</TableHead>
                <TableHead className="text-base">Qué registró</TableHead>
                <TableHead className="text-base">En {nodeLabel("sejuve")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {RECON.map((x) => (
                <TableRow key={x.tx_id}>
                  <TableCell className="font-medium">{nodeLabel(x.has)}</TableCell>
                  <TableCell>{x.decision === "deny" ? `Bloqueó: ${reasonLabel(x.reason)}` : "Respondió"}</TableCell>
                  <TableCell className="font-semibold">Ya no la tiene</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </motion.section>
      )}
    </div>
  );
}

function TamperA() {
  const entra = useValor((c) => c.rampa(0, 0, 0.5));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-0" style={{ opacity: entra }}>
        <PuertoUI nombre="integridad" {...PUERTO} escala={ESCALA} claseContenido="py-2">
          <Panel />
        </PuertoUI>
      </motion.div>
      <CursorFantasma ruta={RUTA} tiempo={tCursor} />
      <Rotulo />
    </div>
  );
}

export const tamperA: Escena = {
  id: "tamper-a",
  momento: "tamper",
  nombre: "Cinta de integridad real",
  tipo: "ui",
  beats: BEATS,
  Componente: TamperA,
  notas: [
    "¿Y si alguien intenta borrar ese registro?",
    "(clic) Lo borra directo en la base. El mapa ni se entera: borrar no avisa a nadie.",
    "(verificar) …",
    "La cadena se rompe…",
    "…la bitácora de Finanzas no coincide, y en cuanto se verifica, lo detectamos. (1.5 s de silencio)",
  ],
};
