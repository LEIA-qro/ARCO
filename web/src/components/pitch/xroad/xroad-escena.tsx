"use client";
/**
 * Lámina escondida «¿Y X-Road?» (`/pitch/xroad/`). No está en la secuencia ni en el laboratorio: se abre
 * a mano si el jurado pregunta por qué no usar la plataforma de interoperabilidad que el estado ya opera.
 *
 * Dos capas: abajo X-Road (el camino: servidores de seguridad y un mensaje cifrado y firmado entre
 * instituciones); arriba ARCO (qué viaja: la pregunta de sí o no con su finalidad, el sí o no firmado,
 * las bitácoras, la evidencia y el rastreador ciudadano).
 *
 * REGLA DE VERDAD: no hemos probado ARCO sobre X-Road. Aquí solo se dice que ARCO «va encima» y que se
 * «complementan»; nunca «compatible», «integrado» ni «ya funciona con X-Road». Sin logos, sin nombres
 * de proveedores y sin cifras.
 *
 * Lo de la capa ARCO está en el código: pregunta con `purpose_code` contra la política firmada
 * (`node/policy.py`), respuesta JWS EdDSA (`common/jws.py`), bitácora en las dos puntas
 * (`common/audit.py`), paquete de evidencia (`evidence/export.py`), «¿Quién consultó mis datos?» (`/mis-datos`).
 */
import { ClipboardList, FileArchive, Lock, Server, UserSearch } from "lucide-react";
import { motion } from "motion/react";
import { useValor } from "../motor/contexto";
import { mezcla } from "../motor/curvas";
import type { Cuadro, Escena } from "../tipos";
import { ConectorArco } from "../escenas/conector";
import { DEPENDENCIA } from "../escenas/piloto/dependencias";

/** una sola entrada corta; después, quieta */
const BEATS = [{ dur: 3, hold: 30 }] as const;

/* ---------- geometría (px del lienzo) ---------- */

/** centro de cada columna: SEJUVE a la izquierda, Registro Civil a la derecha */
const COL = { s: 300, d: 1620 };
const NOMBRE_Y = 244;
const ARCO = { y: 312, h: 352 };
const XR = { y: 712, h: 168 };
const CON = { d: 112, y: 497 };
const IDA_Y = 474;
const VUELTA_Y = 520;
const FLECHA = { x0: COL.s + CON.d / 2 + 24, x1: COL.d - CON.d / 2 - 24 };
const SERV = { w: 360, h: 104, y: 748 };
const TUBO = { x0: COL.s + SERV.w / 2, x1: COL.d - SERV.w / 2, y: 778, h: 44 };
const REMATE_Y = 920;

const r = (t0: number, t1: number) => (c: Cuadro) => c.rampa(0, t0, t1);
const GlifoSejuve = DEPENDENCIA.SEJUVE.Glifo;
const GlifoRC = DEPENDENCIA["Registro Civil"].Glifo;

function Nombre({ x, Glifo, texto }: { x: number; Glifo: typeof GlifoSejuve; texto: string }) {
  return (
    <div className="absolute flex -translate-x-1/2 items-center gap-4 whitespace-nowrap" style={{ left: x, top: NOMBRE_Y }}>
      <Glifo className="size-11 text-muted-foreground" strokeWidth={1.7} aria-hidden="true" />
      <span className="text-[44px] leading-none font-semibold tracking-tight">{texto}</span>
    </div>
  );
}

function Servidor({ x }: { x: number }) {
  return (
    <div
      className="absolute flex items-center gap-5 rounded-[20px] border-[3px] border-foreground/45 bg-card px-7"
      style={{ left: x - SERV.w / 2, top: SERV.y, width: SERV.w, height: SERV.h }}
    >
      <Server className="size-10 shrink-0 text-muted-foreground" strokeWidth={1.7} aria-hidden="true" />
      <p className="text-[28px] leading-[1.1] font-medium">
        Servidor
        <br />
        de seguridad
      </p>
    </div>
  );
}

function Bitacora({ x }: { x: number }) {
  return (
    <div className="absolute flex -translate-x-1/2 items-center gap-3" style={{ left: x, top: 578 }}>
      <ClipboardList className="size-8 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
      <span className="text-[30px] leading-none font-medium tracking-tight">Bitácora</span>
    </div>
  );
}

function XroadEscena() {
  const titulo = useValor(r(0, 0.5));
  const tituloY = useValor((c) => mezcla(16, 0, c.rampa(0, 0, 0.6)));
  const nombres = useValor(r(0.2, 0.7));
  // capa de abajo: el camino
  const camino = useValor(r(0.4, 1.0));
  const caminoY = useValor((c) => mezcla(20, 0, c.rampa(0, 0.4, 1.0)));
  const tubo = useValor((c) => c.rampa(0, 0.8, 1.3, "inOut"));
  const tuboTexto = useValor(r(1.1, 1.5));
  // capa de arriba: qué viaja
  const capa = useValor(r(1.3, 1.8));
  const capaY = useValor((c) => mezcla(-20, 0, c.rampa(0, 1.3, 1.8)));
  const conectores = useValor(r(1.5, 1.9));
  const conectoresS = useValor((c) => mezcla(0.82, 1, c.rampa(0, 1.5, 1.95)));
  const ida = useValor((c) => c.rampa(0, 1.7, 2.1, "inOut"));
  const idaPunta = useValor((c) => c.rampa(0, 2.0, 2.12, "lineal"));
  const idaTexto = useValor(r(1.8, 2.2));
  const vuelta = useValor((c) => c.rampa(0, 1.95, 2.35, "inOut"));
  const vueltaPunta = useValor((c) => c.rampa(0, 2.25, 2.37, "lineal"));
  const vueltaTexto = useValor(r(2.05, 2.45));
  const resto = useValor(r(2.2, 2.6));
  const remate = useValor(r(2.5, 3.0));
  const remateY = useValor((c) => mezcla(14, 0, c.rampa(0, 2.5, 3.0)));

  const ancho = FLECHA.x1 - FLECHA.x0;

  return (
    <div className="absolute inset-0 bg-background text-foreground">
      <motion.div className="absolute" style={{ left: 96, top: 96, opacity: titulo, y: tituloY }}>
        <h1 className="text-[64px] leading-none font-semibold tracking-[-0.025em]">¿Y X-Road?</h1>
        <p className="mt-[18px] text-[34px] leading-none text-muted-foreground">
          ARCO va encima: X-Road es el camino; <span className="font-semibold text-foreground">ARCO decide qué viaja.</span>
        </p>
      </motion.div>

      <motion.div className="absolute inset-0" style={{ opacity: nombres }}>
        <Nombre x={COL.s} Glifo={GlifoSejuve} texto="SEJUVE" />
        <Nombre x={COL.d} Glifo={GlifoRC} texto="Registro Civil" />
      </motion.div>

      {/* ---------- abajo: X-Road, el camino ---------- */}
      <motion.div className="absolute inset-0" style={{ opacity: camino, y: caminoY }}>
        <div className="absolute rounded-[32px] border-[3px] border-foreground/25 bg-muted/50" style={{ left: 96, top: XR.y, width: 1728, height: XR.h }} />
        <p className="absolute w-full text-center text-[30px] leading-none font-semibold tracking-tight text-muted-foreground" style={{ top: XR.y + 18 }}>
          X-Road · el camino
        </p>
        <Servidor x={COL.s} />
        <Servidor x={COL.d} />
        <motion.div
          className="absolute origin-left rounded-full border-[3px] border-foreground/40 bg-card"
          style={{ left: TUBO.x0, top: TUBO.y, width: TUBO.x1 - TUBO.x0, height: TUBO.h, scaleX: tubo }}
        />
        <motion.div className="absolute flex -translate-x-1/2 items-center gap-3" style={{ left: 960, top: TUBO.y + 4, opacity: tuboTexto }}>
          <Lock className="size-8 text-muted-foreground" strokeWidth={2} aria-hidden="true" />
        </motion.div>
        <motion.p className="absolute w-full text-center text-[28px] leading-none text-muted-foreground" style={{ top: TUBO.y + TUBO.h + 14, opacity: tuboTexto }}>
          mensaje cifrado y firmado entre instituciones
        </motion.p>
      </motion.div>

      {/* ---------- arriba: ARCO, qué viaja ---------- */}
      <motion.div className="absolute inset-0" style={{ opacity: capa, y: capaY }}>
        <div className="absolute rounded-[32px] border-[3px] border-signal/45 bg-signal/[0.07]" style={{ left: 96, top: ARCO.y, width: 1728, height: ARCO.h }} />
        <p className="absolute w-full text-center text-[30px] leading-none font-semibold tracking-tight text-signal" style={{ top: ARCO.y + 20 }}>
          ARCO · qué viaja
        </p>
        {/* va encima: cada conector se apoya en el servidor de su institución */}
        <svg className="absolute inset-0" width={1920} height={1080} viewBox="0 0 1920 1080" aria-hidden="true">
          {[COL.s, COL.d].map((x) => (
            <path key={x} d={`M${x} ${ARCO.y + ARCO.h + 6}L${x} ${SERV.y - 6}`} className="fill-none stroke-signal/70" strokeWidth={3} strokeDasharray="2 10" strokeLinecap="round" />
          ))}
        </svg>
      </motion.div>

      {[COL.s, COL.d].map((x) => (
        <motion.div key={x} className="absolute" style={{ left: x - CON.d / 2, top: CON.y - CON.d / 2, opacity: conectores, scale: conectoresS }}>
          <ConectorArco diametro={CON.d} />
        </motion.div>
      ))}

      {/* la pregunta va; el sí o no firmado vuelve */}
      <motion.div className="absolute h-[4px] origin-left rounded-full bg-signal" style={{ left: FLECHA.x0, top: IDA_Y - 2, width: ancho - 10, scaleX: ida }} />
      <motion.svg className="absolute" width={22} height={26} viewBox="0 0 22 26" style={{ left: FLECHA.x1 - 20, top: IDA_Y - 13, opacity: idaPunta }} aria-hidden="true">
        <path d="M0 0L22 13L0 26Z" className="fill-signal" />
      </motion.svg>
      <motion.div className="absolute h-[4px] origin-right rounded-full bg-ok" style={{ left: FLECHA.x0 + 10, top: VUELTA_Y - 2, width: ancho - 10, scaleX: vuelta }} />
      <motion.svg className="absolute" width={22} height={26} viewBox="0 0 22 26" style={{ left: FLECHA.x0 - 2, top: VUELTA_Y - 13, opacity: vueltaPunta }} aria-hidden="true">
        <path d="M22 0L0 13L22 26Z" className="fill-ok" />
      </motion.svg>

      <motion.div className="absolute text-center" style={{ left: FLECHA.x0, width: ancho, top: 380, opacity: idaTexto }}>
        <p className="text-[34px] leading-none font-semibold tracking-tight">Una pregunta de sí o no</p>
        <p className="mt-[10px] text-[28px] leading-none text-muted-foreground">de una lista fija, con su finalidad en una política firmada</p>
      </motion.div>
      <motion.p className="absolute text-center text-[34px] leading-none font-semibold tracking-tight text-ok" style={{ left: FLECHA.x0, width: ancho, top: 546, opacity: vueltaTexto }}>
        Solo un sí o no, firmado
      </motion.p>

      <motion.div className="absolute inset-0" style={{ opacity: resto }}>
        <Bitacora x={COL.s} />
        <Bitacora x={COL.d} />
        <div className="absolute flex w-full justify-center gap-16" style={{ top: 604 }}>
          <span className="flex items-center gap-3 text-[28px] leading-none">
            <FileArchive className="size-8 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
            Paquete de evidencia
          </span>
          <span className="flex items-center gap-3 text-[28px] leading-none">
            <UserSearch className="size-8 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />
            El ciudadano ve quién consultó
          </span>
        </div>
      </motion.div>

      <motion.p className="absolute text-[40px] leading-none font-semibold tracking-[-0.015em]" style={{ left: 96, top: REMATE_Y, opacity: remate, y: remateY }}>
        Sin ARCO, por un camino seguro todavía puede viajar <span className="underline decoration-foreground/40 decoration-[3px] underline-offset-[10px]">el acta completa.</span>
      </motion.p>
    </div>
  );
}

/** no se registra: vive solo en `/pitch/xroad/` */
export const xroadEscena: Escena = {
  id: "xroad",
  momento: "ficha",
  nombre: "¿Y X-Road?",
  tipo: "datos",
  beats: BEATS,
  Componente: XroadEscena,
  notas: ["Preguntas: ¿por qué no X-Road? ARCO va encima; X-Road es el camino, ARCO decide qué viaja."],
};
