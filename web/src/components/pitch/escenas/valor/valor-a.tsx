"use client";
/**
 * valor-a · Paquete real y una cifra (híbrida).
 *
 * El `EvidencePanel` REAL del panel (modo escenario, `compact`) en un PuertoUI, con un controlador
 * guionizado (`paquete.ts`): el cursor oprime «Generar paquete de evidencia», pasan los tres pasos reales
 * (punto de control → «Verificar la cadena: ruptura en seq 24» → SHA-256) y sale la lista real de
 * archivos con `pentest_report.html` «no incluido». Al lado, una sola línea: el fundamento que trae la
 * política firmada (arts. 16 fr. II, 63, 64 fr. II). Luego el panel se apaga y queda «USD 2.76 M».
 *
 * La cifra va en la capa del lienzo, fuera del componente: ARCO no la midió. Nunca «ahorramos».
 * No se llama a `download()`.
 */
import { motion } from "motion/react";
import { useMemo } from "react";
import { EvidencePanel } from "@/components/panel/evidencia/evidence";
import type { EvidenceController } from "@/components/panel/evidencia/evidence";
import { useDiscreto, useEscena, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Cifra, CursorFantasma, Fuente, PuertoUI, Rotulo, type Parada } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { FUENTE_IBM, FUNDAMENTO, armarPaquete, controladorEvidencia } from "./paquete";

const BEATS = [
  { dur: 1.0, hold: 1 }, //  0 · entra el panel con su botón
  { dur: 3.4 }, //           1 · el cursor oprime; pasan los tres pasos (encadena)
  { dur: 1.4, hold: 1 }, //  2 · el paquete: archivos y fundamento
  { dur: 1.6, hold: 2 }, //  3 · el panel se apaga; USD 2.76 M
] as const;

// segundos dentro del beat 1 (los mismos 700/800/400 ms que el panel real con ritmo de escenario)
const CLIC = 0.75;
const T = { punto: CLIC + 0.18, cadena: CLIC + 0.88, empacando: CLIC + 1.68, hecho: CLIC + 2.08 } as const;

const PUERTO = { x: ZONA.margen, y: 120, ancho: 1060, alto: 840, escala: 2 } as const;
/** el panel empieza centrado y se corre a la izquierda cuando entra el fundamento */
const CORRE = (ZONA.ancho - PUERTO.ancho) / 2 - PUERTO.x;
/** cuánto sube el contenido del panel (px nativos) para que se vea la lista entera, hasta pentest */
const SUBE = 300;

function fase(c: Cuadro): string {
  if (c.p(2) > 0) return "hecho|0";
  if (c.p(1) <= 0) return "listo|0";
  const s = c.en(1);
  const oprimido = s >= CLIC && s < T.punto ? 1 : 0;
  const f = s >= T.hecho ? "hecho" : s >= T.empacando ? "empacando" : s >= T.cadena ? "cadena" : s >= T.punto ? "punto" : "listo";
  return `${f}|${oprimido}`;
}

const BOTON = '[data-puerto="evidencia"] button';
const RUTA: Parada[] = [
  { x: 700, y: 1140, t: 0 },
  { ancla: BOTON, dx: 70, dy: 10, t: CLIC - 0.1 },
  { ancla: BOTON, dx: 70, dy: 10, t: CLIC, clic: true },
  { ancla: BOTON, dx: 70, dy: 10, t: CLIC + 0.5 },
  { x: 1300, y: 1160, t: CLIC + 1.4 },
];

function Panel() {
  const { reloj } = useEscena();
  const paquete = useMemo(() => armarPaquete(reloj.cuadro.ahora), [reloj]);
  const k = useDiscreto(fase);
  const c = useMemo(() => {
    const [f, o] = k.split("|");
    return controladorEvidencia(f as EvidenceController["phase"], o === "1", paquete);
  }, [k, paquete]);
  const y = useValor((q) => -SUBE * q.rampa(2, 0, 1.0, "inOut"));
  return (
    <motion.div style={{ y }}>
      <EvidencePanel c={c} compact />
    </motion.div>
  );
}

function ValorA() {
  const entra = useValor((c) => c.rampa(0, 0, 0.8));
  const entraY = useValor((c) => mezcla(30, 0, c.rampa(0, 0, 0.8)));
  const corre = useValor((c) => CORRE * (1 - c.rampa(2, 0, 1.0, "inOut")));
  // el panel se queda tenue detrás de la cifra
  const apaga = useValor((c) => 1 - 0.95 * c.rampa(3, 0, 0.7, "inOut"));
  const ley = useValor((c) => c.rampa(2, 0.5, 1.3) * (1 - c.rampa(3, 0, 0.5, "lineal")));
  const leyY = useValor((c) => mezcla(20, 0, c.rampa(2, 0.5, 1.3)));
  const cifra = useValor((c) => c.rampa(3, 0.3, 1.0));
  const cifraS = useValor((c) => mezcla(0.94, 1, c.rampa(3, 0.3, 1.2)));
  const rotulo = useValor((c) => 1 - c.rampa(3, 0, 0.5, "lineal"));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-0" style={{ opacity: entra, y: entraY, x: corre }}>
        <motion.div className="absolute inset-0" style={{ opacity: apaga }}>
          <PuertoUI nombre="evidencia" {...PUERTO} className="[mask-image:linear-gradient(to_bottom,transparent,black_40px,black_calc(100%-40px),transparent)]" claseContenido="px-7 py-8">
            <Panel />
          </PuertoUI>
        </motion.div>
      </motion.div>

      <motion.div className="absolute" style={{ left: 1240, top: 400, width: 584, opacity: ley, y: leyY }}>
        <p className="text-[44px] leading-tight font-semibold tracking-tight text-balance">Cada consulta lleva su fundamento</p>
        <p className="mt-6 font-mono text-[30px] leading-snug text-muted-foreground">{FUNDAMENTO}</p>
      </motion.div>

      <motion.div className="absolute inset-x-0 top-[330px] flex flex-col items-center" style={{ opacity: cifra, scale: cifraS }}>
        <p className="text-[220px] leading-none font-semibold tracking-[-0.04em]">
          <Cifra valor={2.76} prefijo="USD " sufijo=" M" progreso={(c) => c.rampa(3, 0.3, 1.5)} />
        </p>
        <p className="mt-10 text-[48px] text-muted-foreground">por brecha de datos en Latinoamérica</p>
      </motion.div>
      <motion.div style={{ opacity: cifra }}>
        <Fuente esquina="abajo-derecha">{FUENTE_IBM}</Fuente>
      </motion.div>

      <CursorFantasma ruta={RUTA} tiempo={(c) => c.en(1)} />
      <motion.div style={{ opacity: rotulo }}>
        <Rotulo />
      </motion.div>
    </div>
  );
}

export const valorA: Escena = {
  id: "valor-a",
  momento: "valor",
  nombre: "Paquete real y una cifra",
  tipo: "hibrida",
  beats: BEATS,
  Componente: ValorA,
  notas: [
    "ARCO destraba la coordinación entre dependencias porque nadie cede su base ni su padrón.",
    "(clic) La evidencia se exporta con un clic, y trae adentro la ruptura que acabamos de ver.",
    "Cada consulta aplica por diseño la ley estatal y deja evidencia para controles de ISO 27001.",
    "Cero licencias, cero nube, y mitigación de riesgo frente a brechas que en Latinoamérica cuestan casi 3 millones de dólares.",
  ],
};
