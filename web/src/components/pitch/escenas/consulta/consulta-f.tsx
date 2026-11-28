"use client";
/**
 * consulta-f · Partitura de carriles (ui).
 *
 * La partitura REAL de /panel/red (`Partitura`) a lo ancho: un carril por dependencia. Las dos puntadas
 * de la verificación bajan de SEJUVE a la vez, una al carril de Registro Civil y otra al de CEA, y
 * regresan con su sello. Es la opción que enseña el paralelo tal cual: mismo instante, dos carriles.
 *
 * Determinista pese al riesgo de la idea (la partitura corre con `Date.now()` y anima lo "vivo" con su
 * propio reloj): se le pasa `frozenAt` fijo y eventos fijos presentes desde el montaje (se pintan
 * quietos, como historial). Tres partituras idénticas apiladas (sin consulta · preguntas salidas ·
 * respuestas firmadas) se revelan por opacidad con el reloj del pitch. Los eventos son los del mock del
 * panel (`scenarioEvents("permitida")`), con semilla fija.
 */
import { useMemo } from "react";
import { Partitura } from "@/components/panel/partitura/partitura";
import { scenarioEvents, seededRandom } from "@/lib/arco/mock";
import type { HubEvent } from "@/lib/arco/types";
import { useEscena } from "../../motor/contexto";
import { ZONA } from "../../lienzo";
import { PuertoUI, Rotulo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { Capa, CeroDocumentos } from "./comun";

const BEATS = [
  { dur: 1.0, hold: 1 }, //   0 · los carriles; SEJUVE pide la verificación
  { dur: 0.9 }, //            1 · (clic) las dos preguntas bajan a la vez (encadena)
  { dur: 1.2, hold: 1 }, //   2 · regresan las dos respuestas firmadas
  { dur: 1.4, hold: 2 }, //   3 · documentos copiados: 0
] as const;

const VENTANA = 8; // s visibles
const ATRAS = 2.6; // s entre la verificación y el «ahora»

type Capa3 = { ninguna: HubEvent[]; salen: HubEvent[]; vuelven: HubEvent[] };

function eventos(ahoraMs: number): Capa3 {
  const ts = ahoraMs / 1000 - ATRAS;
  const todos = scenarioEvents("permitida", seededRandom(2026), ts);
  return {
    ninguna: todos.filter((e) => e.kind === "verify"),
    salen: todos.filter((e) => e.kind === "verify" || e.kind === "query_out"),
    vuelven: todos,
  };
}

const PUERTO = { x: ZONA.margen, y: 230, ancho: ZONA.ancho - 2 * ZONA.margen, alto: 690 } as const;
const ESCALA = 3;

function Partituras() {
  const { reloj } = useEscena();
  const ahora = useMemo(() => reloj.cuadro.ahora, [reloj]);
  const ev = useMemo(() => eventos(ahora), [ahora]);
  const capas: [keyof Capa3, (c: Cuadro) => number][] = [
    ["ninguna", (c) => c.rampa(0, 0, 0.8) * (1 - c.rampa(1, 0, 0.3, "lineal"))],
    ["salen", (c) => c.rampa(1, 0, 0.3, "lineal") * (1 - c.rampa(2, 0.3, 0.6, "lineal"))],
    ["vuelven", (c) => c.rampa(2, 0.3, 0.6, "lineal")],
  ];
  return (
    <>
      {capas.map(([k, o]) => (
        <Capa key={k} o={(c) => o(c) * (1 - 0.95 * c.rampa(3, 0, 0.5, "lineal"))}>
          <PuertoUI nombre={`partitura-${k}`} {...PUERTO} escala={ESCALA}>
            <Partitura events={ev[k]} windowS={VENTANA} frozenAt={ahora} tallies={false} className="h-full w-full" />
          </PuertoUI>
        </Capa>
      ))}
    </>
  );
}

function ConsultaF() {
  return (
    <div className="absolute inset-0 bg-background">
      <Partituras />
      <CeroDocumentos late={3} grande aparece={(q) => q.rampa(3, 0.1, 0.6)} className="absolute inset-0 flex items-baseline justify-center gap-10 pt-[440px]" />
      <Rotulo />
    </div>
  );
}

export const consultaF: Escena = {
  id: "consulta-f",
  momento: "consulta",
  nombre: "Partitura de carriles",
  tipo: "ui",
  beats: BEATS,
  Componente: ConsultaF,
  notas: [
    "La funcionaria de SEJUVE captura el folio…",
    "(clic) …la consulta viaja cifrada a Registro Civil y a la CEA, a las dos a la vez…",
    "…cumple en segundos.",
    "Documentos copiados: cero.",
  ],
};
