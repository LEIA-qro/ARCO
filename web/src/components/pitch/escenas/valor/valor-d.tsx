"use client";
/**
 * valor-d · Zip en abanico (ui).
 *
 * Arriba, el `EvidencePanel` REAL en su vista de trabajo (sin `compact`, sin archivos aún): el cursor oprime
 * «Generar paquete de evidencia» y aparece el botón real del zip, `evidencia_sejuve_AAAA-MM-DD.zip`. Del
 * botón salen fichas grandes, una por archivo real del paquete (`ARCHIVOS`), con el control del Anexo A
 * que respalda (BLUEPRINT §4; solo los que la tabla nombra). `pentest_report.html` sale tenue: «no incluido».
 * Al final se abre una sola ficha: `chain_verification.json` lleva adentro la ruptura (`"ok": false`,
 * `"breakAt": 24`). La idea original ponía la entrada borrada en `incidentes.json`; ahí van los intentos
 * bloqueados (el de Finanzas), y la ruptura vive en `chain_verification.json`.
 */
import { motion } from "motion/react";
import { useMemo, type ReactNode } from "react";
import { ARCHIVOS, EvidencePanel } from "@/components/panel/evidencia/evidence";
import { useDiscreto, useEscena, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { CursorFantasma, PuertoUI, Rotulo, type Parada } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { CADENA_ROTA, CONTROL, LEY, armarPaquete, controladorEvidencia } from "./paquete";

const BEATS = [
  { dur: 0.9, hold: 1 }, //  0 · el panel con su botón
  { dur: 1.4 }, //           1 · clic: aparece el zip (encadena)
  { dur: 2.2, hold: 1 }, //  2 · las fichas salen del zip
  { dur: 1.2, hold: 2 }, //  3 · chain_verification.json se abre: la ruptura va adentro
] as const;

const CLIC = 0.6;
const PUERTO = { x: 340, y: 110, ancho: 1240, alto: 150, escala: 2 } as const;
/** de dónde salen las fichas: el botón del zip (centro aproximado en el lienzo) */
const ORIGEN = { x: 1250, y: 186 } as const;

const FICHA = { w: 540, h: 140, gap: 36, y0: 360, dy: 176 } as const;
const X0 = (1920 - (3 * FICHA.w + 2 * FICHA.gap)) / 2;
function lugar(i: number) {
  const fila = Math.floor(i / 3);
  const col = i % 3;
  const enFila = fila === 2 ? 1 : 3;
  const x = enFila === 1 ? (1920 - FICHA.w) / 2 : X0 + col * (FICHA.w + FICHA.gap);
  return { x, y: FICHA.y0 + fila * FICHA.dy };
}
const ABIERTA = ARCHIVOS.indexOf("chain_verification.json");

function fase(c: Cuadro): string {
  if (c.p(1) <= 0) return "listo|0";
  const s = c.en(1);
  return s >= CLIC + 0.2 ? "hecho|0" : `listo|${s >= CLIC ? 1 : 0}`;
}

const BOTON = '[data-puerto="evidencia-d"] button';
const RUTA: Parada[] = [
  { x: 760, y: 1140, t: 0 },
  { ancla: BOTON, dx: 70, dy: 10, t: CLIC - 0.1 },
  { ancla: BOTON, dx: 70, dy: 10, t: CLIC, clic: true },
  { ancla: BOTON, dx: 70, dy: 10, t: CLIC + 0.35 },
  { x: 300, y: 1160, t: 1.4 },
];

function Panel() {
  const { reloj } = useEscena();
  const paquete = useMemo(() => armarPaquete(reloj.cuadro.ahora), [reloj]);
  const k = useDiscreto(fase);
  const c = useMemo(() => {
    const [f, o] = k.split("|");
    // vista de trabajo: el paquete sale directo; los archivos van como fichas en el lienzo
    return { ...controladorEvidencia(f as "listo" | "hecho", o === "1", paquete), files: null };
  }, [k, paquete]);
  return <EvidencePanel c={c} />;
}

function Ficha({ i }: { i: number }) {
  const nombre = ARCHIVOS[i];
  const incluido = nombre !== "pentest_report.html";
  const { x, y } = lugar(i);
  const t0 = 0.1 + i * 0.16;
  const vuelo = (c: Cuadro) => c.rampa(2, t0, t0 + 0.8, "out");
  // en el beat 3 todas se apagan; la de la cadena la sustituye la ficha abierta
  const o = useValor((c) => (c.p(2) > 0 && c.en(2) >= t0 ? 1 : 0) * (incluido ? 1 : 0.45) * (1 - (i === ABIERTA ? 1 : 0.8) * c.rampa(3, 0, 0.5, "lineal")));
  const dx = useValor((c) => mezcla(ORIGEN.x - x - FICHA.w / 2, 0, vuelo(c)));
  const dy = useValor((c) => mezcla(ORIGEN.y - y - FICHA.h / 2, 0, vuelo(c)));
  const s = useValor((c) => mezcla(0.2, 1, vuelo(c)));
  return (
    <motion.div className="absolute origin-top-left" style={{ left: x, top: y, x: dx, y: dy, opacity: o, scale: s }}>
      <Cuerpo nombre={nombre} control={incluido ? (CONTROL[nombre] ?? LEY[nombre]) : "no incluido"} />
    </motion.div>
  );
}

function Cuerpo({ nombre, control, children }: { nombre: string; control?: string; children?: ReactNode }) {
  return (
    <div className="rounded-[24px] border-2 border-border bg-card px-8 py-7" style={{ width: FICHA.w }}>
      <p className="font-mono text-[32px] leading-none font-medium whitespace-nowrap">{nombre}</p>
      <p className="mt-5 text-[28px] leading-none text-muted-foreground">{control ?? "\u00a0"}</p>
      {children}
    </div>
  );
}

/** la ficha de la cadena, abierta: sale de su lugar en la rejilla y crece al centro */
const GRANDE = 1.6;
function Abierta() {
  const { x, y } = lugar(ABIERTA);
  const destino = { x: (1920 - FICHA.w * GRANDE) / 2, y: 300 };
  const k = (c: Cuadro) => c.rampa(3, 0, 0.8, "inOut");
  const o = useValor((c) => (c.p(3) > 0 ? 1 : 0));
  const dx = useValor((c) => mezcla(x, destino.x, k(c)));
  const dy = useValor((c) => mezcla(y, destino.y, k(c)));
  const s = useValor((c) => mezcla(1, GRANDE, k(c)));
  const dentro = useValor((c) => c.rampa(3, 0.6, 1.2));
  return (
    <motion.div className="absolute top-0 left-0 origin-top-left" style={{ x: dx, y: dy, scale: s, opacity: o }}>
      <Cuerpo nombre={ARCHIVOS[ABIERTA]} control={CONTROL[ARCHIVOS[ABIERTA]]}>
        <motion.pre className="mt-6 font-mono text-[28px] leading-snug text-foreground" style={{ opacity: dentro }}>
          {`"ok": ${CADENA_ROTA.ok},\n"breakAt": ${CADENA_ROTA.breakAt},`}
        </motion.pre>
      </Cuerpo>
    </motion.div>
  );
}

function ValorD() {
  const entra = useValor((c) => c.rampa(0, 0, 0.8));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-0" style={{ opacity: entra }}>
        <PuertoUI nombre="evidencia-d" {...PUERTO} claseContenido="px-3 py-4">
          <Panel />
        </PuertoUI>
      </motion.div>
      {ARCHIVOS.map((_, i) => (
        <Ficha key={i} i={i} />
      ))}
      <Abierta />
      <CursorFantasma ruta={RUTA} tiempo={(c) => c.en(1)} />
      <Rotulo />
    </div>
  );
}

export const valorD: Escena = {
  id: "valor-d",
  momento: "valor",
  nombre: "Zip en abanico",
  tipo: "ui",
  beats: BEATS,
  Componente: ValorD,
  notas: [
    "Cada consulta deja evidencia para controles de ISO 27001…",
    "(clic) …exportable con un clic.",
    "Bitácora, verificación de la cadena, conciliación, políticas firmadas, incidentes.",
    "Y adentro va la ruptura que acabamos de provocar: el paquete no esconde nada.",
  ],
};
