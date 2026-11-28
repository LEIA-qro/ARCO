"use client";
/**
 * ficha-a · Cómo está hecho (datos).
 *
 * La pantalla de después del cierre: se queda durante las preguntas del jurado. Arriba, la arquitectura
 * en un plano (el lenguaje de `que-es-c` y `piloto-h`: recinto, conector sobre su frontera, la calle);
 * abajo, el stack con sus logos y la criptografía en texto corto. Entra con un fundido y una revelación
 * corta del plano, y después no se mueve: es para hablar encima.
 *
 * Cada renglón está contrastado con el código (28-nov):
 * - Un nodo por dependencia (`node/app.py`, FastAPI) que lee su base en `mode=ro` (`node/predicates.py`).
 * - SEJUVE pregunta un predicado de sí o no con su `purpose_code`; el nodo dueño lo autoriza contra la
 *   política de la configuración global firmada (`node/policy.py`, `registry/trust.py`, quórum 2 de 3).
 * - La respuesta (sí, no o rechazo) va como JWS EdDSA (`common/jws.py`) dentro del sobre híbrido
 *   X25519 + ML-KEM-768 → HKDF-SHA256 → AES-256-GCM (`common/crypto.py`); la pregunta también va firmada.
 *   Los nodos hablan por mTLS (`node/peers.py`, `pki/tls.py`).
 * - Las dos bitácoras: SHA-256 encadenado y cada entrada firmada con Ed25519 (`common/audit.py`;
 *   `direction: out` en `node/client.py`, `in` en `node/app.py`).
 * - El hub (`hub/app.py`) sirve la web, pasa la API de la pantalla de SEJUVE a su nodo y retransmite los
 *   eventos de los nodos (solo metadatos: `HubEvent`, sin valores ni CURP). No decide ni consulta.
 * - Rust: `arco_core` (sobre y JWS; `common/native.py` cae a Python si no está instalado). TOTP con
 *   `pyotp` y contraseña Argon2 (`node/auth.py`); ALTCHA en el nodo (`node/captcha.py`).
 * - Despliegue: EC2 con Docker y Caddy (`common/relay.py`, `doc/qa/captcha-modelo-amenaza.md`).
 *
 * Logos: `./logos.ts` (de simple-icons, `scripts/pitch-logos.mjs`), en el color del texto. AWS no está en
 * simple-icons: va como palabra. El glifo de SEJUVE es el de `../piloto/dependencias`.
 */
import { motion, type MotionValue } from "motion/react";
import type { ReactNode } from "react";
import { cn } from "cn";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import type { Cuadro, Escena } from "../../tipos";
import { ConectorArco } from "../conector";
import { DEPENDENCIA } from "../piloto/dependencias";
import { LOGOS, type ClaveLogo } from "./logos";

/** una sola entrada; después espera quieta (en el laboratorio con `?auto=1`, 30 s) */
const BEATS = [{ dur: 2.4, hold: 30 }] as const;

/* ---------- el plano (px del lienzo) ---------- */

const REC = { y: 200, w: 470, h: 270 };
const SEJUVE = { x: 96 };
const DUENA = { x: 1824 - REC.w };
/** el conector, centrado sobre la frontera que da a la calle */
const CON = { d: 128, y: REC.y + 160 };
const X_CON_S = SEJUVE.x + REC.w;
const X_CON_D = DUENA.x;
/** la calle: de conector a conector */
const CALLE = { x0: X_CON_S + CON.d / 2 + 18, x1: X_CON_D - CON.d / 2 - 18, ida: CON.y - 26, vuelta: CON.y + 26 };
/** el sistema de la dependencia, dentro de su recinto */
const SISTEMA = { x: DUENA.x + 286, y: REC.y + 118, w: 150, h: 126 };
const FILAS = [0.82, 0.58, 0.9, 0.66];
const FILA_LEIDA = 1;
const HUB = { x: 960 - 380, y: 512, w: 760, h: 122 };
const BITACORA_Y = REC.y + REC.h + 26;

/* ---------- abajo ---------- */

const LINEA = 668;
const STACK_Y = 698;
const LOGO = 52;
const SEG_Y = 884;
const SEG_PASO = 36;

/* ---------- la entrada (beat 0) ---------- */

const r = (t0: number, t1: number) => (c: Cuadro) => c.rampa(0, t0, t1);

const GlifoSejuve = DEPENDENCIA.SEJUVE.Glifo;

function Recinto({ x, children }: { x: number; children?: ReactNode }) {
  return (
    <div className="absolute rounded-[40px] border-[3px] border-foreground/55 bg-muted/60" style={{ left: x, top: REC.y, width: REC.w, height: REC.h }}>
      {children}
    </div>
  );
}

/** el expediente de la dependencia: renglones; el que lee el conector, marcado */
function Sistema() {
  const paso = (SISTEMA.h - 40) / (FILAS.length - 1);
  return (
    <div className="absolute rounded-[20px] border-[3px] border-border bg-card" style={{ left: SISTEMA.x, top: SISTEMA.y, width: SISTEMA.w, height: SISTEMA.h }}>
      {FILAS.map((f, i) => (
        <div key={i} className="absolute right-5 left-5 h-[14px]" style={{ top: 14 + i * paso }}>
          {i === FILA_LEIDA && <span className="absolute -inset-x-3 -inset-y-1.5 rounded-[8px] bg-signal/35" />}
          <span className="absolute top-[2px] left-0 h-[10px] rounded-full bg-muted-foreground/55" style={{ width: `${f * 100}%` }} />
        </div>
      ))}
    </div>
  );
}

/** cada consulta queda como un eslabón: el último, el de esta consulta */
function Bitacora({ x, o }: { x: number; o: MotionValue<number> }) {
  return (
    <motion.div className="absolute flex items-center gap-5" style={{ left: x, top: BITACORA_Y, opacity: o }}>
      <span className="flex items-center" aria-hidden="true">
        {[0, 1, 2, 3].map((k) => (
          <span key={k} className="flex items-center">
            {k > 0 && <span className="h-[3px] w-3 bg-muted-foreground/70" />}
            <span className={cn("size-[24px] rounded-[7px] border-[3px]", k === 3 ? "border-signal bg-signal/35" : "border-muted-foreground/70")} />
          </span>
        ))}
      </span>
      <span className="text-[32px] leading-none font-medium tracking-tight">Bitácora</span>
    </motion.div>
  );
}

function Logo({ clave }: { clave: ClaveLogo }) {
  const l = LOGOS[clave];
  return (
    <svg viewBox="0 0 24 24" width={LOGO} height={LOGO} role="img" aria-label={l.titulo} className="block shrink-0 fill-current">
      <path d={l.d} />
    </svg>
  );
}

const STACK: { logos: ClaveLogo[]; palabra?: string; nombre: string; papel: string }[] = [
  { logos: ["rust"], nombre: "Rust", papel: "núcleo criptográfico" },
  { logos: ["python", "fastapi"], nombre: "Python · FastAPI", papel: "nodos y hub" },
  { logos: ["nextjs", "react"], nombre: "Next.js · React", papel: "la web, sitio estático" },
  { logos: ["docker", "caddy"], palabra: "AWS", nombre: "Docker · Caddy · AWS", papel: "despliegue en EC2" },
];

const SEGURIDAD: { termino: string; que: string }[] = [
  { termino: "Ed25519", que: "firma cada pregunta y cada respuesta" },
  { termino: "TOTP", que: "segundo factor; contraseña con Argon2" },
  { termino: "X25519 + ML-KEM-768", que: "sobre híbrido, post-cuántico" },
  { termino: "ALTCHA", que: "CAPTCHA en el propio nodo, sin terceros" },
  { termino: "mTLS", que: "canal entre nodos" },
  { termino: "SHA-256", que: "bitácora encadenada y firmada" },
];

function FichaA() {
  const titulo = useValor(r(0, 0.5));
  const tituloY = useValor((c) => mezcla(16, 0, c.rampa(0, 0, 0.6)));
  const recintos = useValor(r(0.15, 0.7));
  const conectores = useValor(r(0.5, 0.9));
  const conectoresS = useValor((c) => mezcla(0.82, 1, c.rampa(0, 0.5, 1.0)));
  const lectura = useValor((c) => c.rampa(0, 0.8, 1.1, "inOut"));
  const ida = useValor((c) => c.rampa(0, 0.9, 1.3, "inOut"));
  const idaPunta = useValor((c) => c.rampa(0, 1.2, 1.35, "lineal"));
  const idaTexto = useValor(r(1.0, 1.4));
  const vuelta = useValor((c) => c.rampa(0, 1.1, 1.5, "inOut"));
  const vueltaPunta = useValor((c) => c.rampa(0, 1.4, 1.55, "lineal"));
  const vueltaTexto = useValor(r(1.2, 1.6));
  const red = useValor(r(1.4, 1.8));
  const abajo = useValor(r(1.6, 2.2));
  const abajoY = useValor((c) => mezcla(18, 0, c.rampa(0, 1.6, 2.3)));

  const ancho = CALLE.x1 - CALLE.x0;
  // las ligas del hub: del borde inferior de cada conector a la esquina de arriba de la caja
  const liga = (xc: number, xh: number) => {
    const dx = xh - xc;
    const dy = HUB.y - CON.y;
    const n = Math.hypot(dx, dy);
    const k = CON.d / 2 + 8;
    return `M${(xc + (dx / n) * k).toFixed(1)} ${(CON.y + (dy / n) * k).toFixed(1)}L${xh} ${HUB.y}`;
  };

  return (
    <div className="absolute inset-0 bg-background text-foreground">
      <motion.h2 className="absolute text-[64px] leading-none font-semibold tracking-[-0.025em]" style={{ left: 96, top: 96, opacity: titulo, y: tituloY }}>
        Cómo está hecho
      </motion.h2>

      {/* ---------- arquitectura ---------- */}
      <motion.div className="absolute inset-0" style={{ opacity: recintos }}>
        <Recinto x={SEJUVE.x}>
          <p className="absolute top-[34px] left-[44px] text-[48px] leading-none font-semibold tracking-tight">SEJUVE</p>
          <p className="absolute top-[98px] left-[44px] text-[30px] leading-none text-muted-foreground">pregunta</p>
          <GlifoSejuve className="absolute top-[146px] left-[40px] text-muted-foreground/70" width={96} height={96} strokeWidth={1.6} aria-hidden="true" />
        </Recinto>
        <Recinto x={DUENA.x}>
          <p className="absolute top-[34px] left-[100px] text-[48px] leading-none font-semibold tracking-tight">Registro Civil</p>
          <p className="absolute top-[98px] left-[100px] text-[30px] leading-none text-muted-foreground">tiene el dato</p>
        </Recinto>
        <Sistema />
      </motion.div>

      {/* la lectura: del conector al sistema, en solo lectura */}
      <motion.div
        className="absolute h-[4px] origin-left rounded-full bg-signal/70"
        style={{ left: X_CON_D + CON.d / 2 + 8, top: CON.y - 2, width: SISTEMA.x - (X_CON_D + CON.d / 2 + 8) - 12, scaleX: lectura }}
      />
      <motion.p className="absolute text-[28px] leading-none text-muted-foreground" style={{ left: X_CON_D + CON.d / 2 + 14, top: CON.y + 18, opacity: lectura }}>
        solo lectura
      </motion.p>

      {/* la calle: la pregunta va, el sí o no firmado vuelve */}
      <motion.div className="absolute h-[4px] origin-left rounded-full bg-signal" style={{ left: CALLE.x0, top: CALLE.ida - 2, width: ancho - 10, scaleX: ida }} />
      <motion.svg className="absolute" width={22} height={26} viewBox="0 0 22 26" style={{ left: CALLE.x1 - 20, top: CALLE.ida - 13, opacity: idaPunta }} aria-hidden="true">
        <path d="M0 0L22 13L0 26Z" className="fill-signal" />
      </motion.svg>
      <motion.div className="absolute h-[4px] origin-right rounded-full bg-ok" style={{ left: CALLE.x0 + 10, top: CALLE.vuelta - 2, width: ancho - 10, scaleX: vuelta }} />
      <motion.svg className="absolute" width={22} height={26} viewBox="0 0 22 26" style={{ left: CALLE.x0 - 2, top: CALLE.vuelta - 13, opacity: vueltaPunta }} aria-hidden="true">
        <path d="M22 0L0 13L22 26Z" className="fill-ok" />
      </motion.svg>

      <motion.div className="absolute text-center" style={{ left: CALLE.x0, width: ancho, top: CALLE.ida - 108, opacity: idaTexto }}>
        <p className="text-[34px] leading-none font-semibold tracking-tight">Pregunta de sí o no</p>
        <p className="mt-[10px] text-[28px] leading-none text-muted-foreground">con su finalidad, en una política firmada</p>
      </motion.div>
      <motion.div className="absolute text-center" style={{ left: CALLE.x0, width: ancho, top: CALLE.vuelta + 30, opacity: vueltaTexto }}>
        <p className="text-[34px] leading-none font-semibold tracking-tight text-ok">Sí o no, firmado</p>
        <p className="mt-[10px] text-[28px] leading-none text-muted-foreground">por la dependencia que tiene el dato</p>
      </motion.div>

      {/* los conectores, sobre la frontera */}
      {[X_CON_S, X_CON_D].map((x) => (
        <motion.div key={x} className="absolute" style={{ left: x - CON.d / 2, top: CON.y - CON.d / 2, opacity: conectores, scale: conectoresS }}>
          <ConectorArco diametro={CON.d} />
        </motion.div>
      ))}

      {/* las bitácoras y el hub que observa */}
      <Bitacora x={SEJUVE.x + 4} o={red} />
      <Bitacora x={DUENA.x + 100} o={red} />
      <motion.svg className="absolute inset-0" width={1920} height={1080} viewBox="0 0 1920 1080" style={{ opacity: red }} aria-hidden="true">
        <path d={liga(X_CON_S, HUB.x)} className="fill-none stroke-muted-foreground/70" strokeWidth={3} strokeDasharray="2 10" strokeLinecap="round" />
        <path d={liga(X_CON_D, HUB.x + HUB.w)} className="fill-none stroke-muted-foreground/70" strokeWidth={3} strokeDasharray="2 10" strokeLinecap="round" />
      </motion.svg>
      <motion.div
        className="absolute rounded-[24px] border-[3px] border-dashed border-muted-foreground/60 px-9 pt-[22px] text-center"
        style={{ left: HUB.x, top: HUB.y, width: HUB.w, height: HUB.h, opacity: red }}
      >
        <p className="text-[32px] leading-none font-semibold tracking-tight">Hub de la demo</p>
        <p className="mt-[12px] text-[28px] leading-none text-muted-foreground">sirve la web y muestra la red: solo metadatos</p>
      </motion.div>

      {/* ---------- stack y criptografía ---------- */}
      <motion.div className="absolute inset-0" style={{ opacity: abajo, y: abajoY }}>
        <div className="absolute h-[2px] bg-border" style={{ left: 96, top: LINEA, width: 1728 }} />
        {STACK.map((s, k) => (
          <div key={s.nombre} className="absolute" style={{ left: 96 + k * 432, top: STACK_Y, width: 432 }}>
            <div className="flex items-center gap-[22px]" style={{ height: LOGO }}>
              {s.logos.map((l) => (
                <Logo key={l} clave={l} />
              ))}
              {s.palabra && <span className="text-[46px] leading-none font-semibold tracking-[-0.02em]">{s.palabra}</span>}
            </div>
            <p className="mt-[20px] text-[30px] leading-none font-semibold tracking-tight">{s.nombre}</p>
            <p className="mt-[8px] text-[28px] leading-none text-muted-foreground">{s.papel}</p>
          </div>
        ))}
        {SEGURIDAD.map((s, k) => (
          <p
            key={s.termino}
            className="absolute flex items-baseline gap-[14px] text-[28px] leading-none whitespace-nowrap"
            style={{ left: 96 + (k % 2) * 864, top: SEG_Y + Math.floor(k / 2) * SEG_PASO }}
          >
            <span className="size-[10px] shrink-0 -translate-y-[3px] rounded-full bg-signal" aria-hidden="true" />
            <span className="font-semibold">{s.termino}</span>
            <span className="text-muted-foreground">{s.que}</span>
          </p>
        ))}
      </motion.div>
    </div>
  );
}

export const fichaA: Escena = {
  id: "ficha-a",
  momento: "ficha",
  nombre: "Cómo está hecho",
  tipo: "datos",
  beats: BEATS,
  Componente: FichaA,
  notas: ["Preguntas: cómo está hecho"],
};
