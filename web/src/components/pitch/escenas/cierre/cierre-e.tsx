"use client";
/**
 * cierre-e · Portal ciudadano (ui).
 *
 * La lista REAL del portal ciudadano (`TusConsultas` de components/mis-datos) en un PuertoUI, con el
 * ejemplo de prueba «con un intento bloqueado» de `lib/rastreador/simulado.ts` (CURP XX…). La fila
 * más reciente es la de Finanzas: «Se bloqueó: no tenía permiso. No se entregó nada.» Se resalta esa
 * fila, y al lado vuelve el contador del gancho con su valor real. Luego el sello.
 *
 * Los registros se copian aquí (los mismos tres del ejemplo) porque el simulado del portal es
 * asíncrono y con latencia; `proyectar` y `ordenarConsultas` son los del producto.
 */
import { motion } from "motion/react";
import { useEffect, useRef } from "react";
import { TusConsultas } from "@/components/mis-datos/tus-consultas";
import { proyectar } from "@/lib/rastreador/simulado";
import { curpVisible, ordenarConsultas } from "@/lib/rastreador/textos";
import { MOCK_APPLICANTS } from "@/lib/arco/mock";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { useLienzo } from "../../lienzo";
import { Contador, Fuente, PuertoUI, Rotulo } from "../../piezas";
import type { Escena } from "../../tipos";
import { FUENTE_FORTINET, PieContador, SelloFinal, TASA, segundosPitch } from "./comun";

const BEATS = [
  { dur: 1.2, hold: 1.5 }, // 0 · se abre el portal; vuelve el contador
  { dur: 1.0, hold: 2 }, //   1 · se resalta la fila del bloqueo
  { dur: 1.6, hold: 4 }, //   2 · sello
] as const;

type Registro = Parameters<typeof proyectar>[0];
const BASE = { requester: "sejuve", purpose_code: "SEJUVE-JUVENTUDES-2026", officer_ref: "sejuve:op:0142" } as const;
const LEY = "LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II";
const REGISTROS: Registro[] = [
  { ...BASE, custodian: "registro_civil", predicate: "edad_en_rango", tx_id: "4f2a9c1b7e0d4a6f9b3c2d1e0f8a7b6c", ts: "2026-11-27T10:42:00-06:00", subject_pseudonym: "rc:5d0c8e2a91f4", legal_basis: LEY, decision: "allow" },
  { ...BASE, custodian: "cea", predicate: "cuenta_activa_en_municipio", tx_id: "a81d03e6c2b94f57a0e1d9c8b7f6e5d4", ts: "2026-11-27T10:43:00-06:00", subject_pseudonym: "cea:77b1a0c4e9d2", legal_basis: LEY, decision: "allow" },
  { ...BASE, custodian: "finanzas", predicate: "sin_adeudos", tx_id: "c3e7f9a2d4b6481e9f0a1b2c3d4e5f60", ts: "2026-11-27T11:15:00-06:00", officer_ref: "sejuve:op:0199", subject_pseudonym: "fin:0a9e3b7c2d1f", legal_basis: null, decision: "deny" },
];
const CONSULTAS = ordenarConsultas(REGISTROS.map(proyectar));
const CURP = curpVisible(MOCK_APPLICANTS.elegible.curp);
const nada = () => {};

const PUERTO = { x: 96, y: 150, ancho: 1160, alto: 830, escala: 2 } as const;

/**
 * anillo sobre la fila bloqueada: se mide una vez, en px del lienzo, cuando la pantalla real ya se
 * pintó (no es animación: el anillo solo cambia de opacidad con el reloj)
 */
function Resalte() {
  const { aLienzo, raiz } = useLienzo();
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let id = 0;
    let intentos = 0;
    const medir = () => {
      const el = ref.current;
      const fila = raiz()?.querySelector('[data-puerto="portal"] li');
      const r = fila ? aLienzo(fila) : null;
      if (!el || !r || r.w === 0) {
        if (intentos++ < 120) id = requestAnimationFrame(medir);
        return;
      }
      el.style.transform = `translate(${r.x - 10}px, ${r.y - 10}px)`;
      el.style.width = `${r.w + 20}px`;
      el.style.height = `${r.h + 20}px`;
      el.style.visibility = "visible";
    };
    medir();
    return () => cancelAnimationFrame(id);
  }, [aLienzo, raiz]);
  const o = useValor((c) => c.rampa(1, 0, 0.5) * (1 - c.rampa(2, 0, 0.3, "lineal")));
  return (
    <div ref={ref} className="pointer-events-none invisible absolute top-0 left-0">
      <motion.div className="size-full rounded-[30px] border-[5px] border-signal" style={{ opacity: o }} />
    </div>
  );
}

function CierreE() {
  const entra = useValor((c) => c.rampa(0, 0, 0.9));
  const entraY = useValor((c) => mezcla(30, 0, c.rampa(0, 0, 0.9)));
  const cont = useValor((c) => c.rampa(0, 0.4, 1.2));
  // el encabezado del portal se apaga un poco para que la fila del bloqueo mande
  const velo = useValor((c) => 0.55 * c.rampa(1, 0, 0.6));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-0" style={{ opacity: entra, y: entraY }}>
        <PuertoUI nombre="portal" {...PUERTO} className="rounded-[28px] border-2 border-border bg-background" claseContenido="px-6 pt-4">
          <TusConsultas consultas={CONSULTAS} curpMascara={CURP} onAbrir={nada} onSalir={nada} />
        </PuertoUI>
        {/* velo sobre el encabezado; abajo, el corte se funde */}
        <motion.div className="pointer-events-none absolute bg-background" style={{ left: PUERTO.x + 2, top: PUERTO.y + 2, width: PUERTO.ancho - 4, height: 250, opacity: velo }} />
        <div className="pointer-events-none absolute h-[200px] bg-gradient-to-b from-transparent to-background" style={{ left: PUERTO.x, top: PUERTO.y + PUERTO.alto - 200, width: PUERTO.ancho }} />
        <Resalte />
      </motion.div>

      <motion.div className="absolute flex flex-col items-end text-right" style={{ right: 96, top: 360, opacity: cont }}>
        <Contador tasa={TASA} desde={segundosPitch} className="text-[88px] leading-none font-semibold tracking-tight" />
        <span className="mt-4 text-[40px] leading-tight text-muted-foreground">intentos de ciberataque</span>
      </motion.div>
      <motion.div style={{ opacity: cont }}>
        <Fuente esquina="abajo-derecha">Fortinet FortiGuard Labs, México 2024</Fuente>
      </motion.div>

      <Rotulo />

      <SelloFinal beat={2} desde={{ x: 640, y: 600 }} pie={<PieContador />} fuente={<Fuente sobre="marino">{FUENTE_FORTINET}</Fuente>} />
    </div>
  );
}

export const cierreE: Escena = {
  id: "cierre-e",
  momento: "cierre",
  nombre: "Portal ciudadano",
  tipo: "ui",
  beats: BEATS,
  Componente: CierreE,
  notas: [
    "En los tres minutos de este pitch ocurrieron más de un millón y medio de intentos de ciberataque en México.",
    "Con ARCO, si intentan robar las copias de los queretanos… no van a encontrar documentos que robar. Y cada ciudadano ve quién preguntó por sus datos.",
    "ARCO: verificar sin copiar. Somos Overfitters.",
  ],
};
