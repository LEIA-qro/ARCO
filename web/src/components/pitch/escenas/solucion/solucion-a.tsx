"use client";
/**
 * solucion-a · Terminal que da el Sí (híbrida).
 *
 * Abre con la pantalla de acceso REAL de ARCO (`LoginReal`: el mapa con una consulta en curso a la
 * izquierda, «Entrar a ARCO» a la derecha, sin CAPTCHA): el cursor entra, escribe una cuenta de
 * prueba de SEJUVE y su contraseña, y se queda sobre «Continuar». El clic del presentador ES el clic
 * en «Continuar»: el login se va y solo queda el lockup, que ya estaba en su esquina. Una tarjeta sin
 * marca entra por abajo a una terminal; la pantalla dice «aprobado» en marino (el lado del banco, no
 * el verde de la firma). La pantalla crece y se vuelve el comprobante «Sí» firmado de la página de
 * inicio 3 (reimplementado a escala de lienzo en `comun.tsx`). Al final todo se va menos el «Sí», que
 * se encoge, y queda la frase con el número honesto: 0 documentos copiados.
 */
import { motion } from "motion/react";
import { ArcoLockup } from "@/components/brand/logo";
import { useDiscreto, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { CREDITO_MAPA, CursorFantasma, Fuente, Rotulo, escrito, type Parada } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { ANCLA_ACCESO, LoginReal, type FocoAcceso } from "../acceso-real";
import { Aprobado, Comprobante, MARINO, SiGigante, Tarjeta, Terminal } from "./comun";

const BEATS = [
  { dur: 4.0, hold: 0.6 }, // 0 · login real: usuario, contraseña, cursor sobre «Continuar»
  { dur: 2.9, hold: 3 }, //   1 · clic en «Continuar»; el login se va; tarjeta → terminal → aprobado
  { dur: 1.4, hold: 8 }, //   2 · la pantalla se vuelve el comprobante Sí
  { dur: 1.1, hold: 2.5 }, // 3 · el Sí se encoge; 0 documentos copiados
] as const;

// ------------------------------------------------------------------ login (beat 0 y el clic del beat 1)

/** la página real a 960×540 px CSS (columna de 28 rem) agrandada ×2: texto de 14 px → 28 px */
const ESCALA = 2;
const COLUMNA_REM = 28;
/** `md:px-10` de la página; a la derecha 48 px (96 del lienzo) para que el formulario acabe en la zona segura */
const RELLENO = "pl-10 pr-12";

/** cuenta de prueba (la de los estados de revisión de `acceso/formulario.tsx`); la contraseña no se lee nunca */
const USUARIO = "sejuve_op01";
const CONTRASENA = "x".repeat(12);
const CPS = 16;

/** segundos del beat 0 */
const G = { entra: 0.4, usuario: 1.0, tecleaUsuario: 1.12, contrasena: 2.3, tecleaContrasena: 2.42, boton: 3.8 } as const;
/** segundos del beat 1 */
const CLIC = 0.15;
const SALE = [0.45, 0.95] as const;
/** cuánto se recorre lo que ya hacía el beat 1 (terminal, tarjeta, aprobado) para dejar salir al login */
const D = 0.5;

/** tiempo del cursor: el beat 0 y, pegado, el beat 1 */
const mano = (c: Cuadro) => c.en(0) + c.en(1);
const RUTA: readonly Parada[] = [
  { x: 1990, y: 930, t: G.entra },
  { ancla: ANCLA_ACCESO.usuario, dx: 120, dy: 14, t: G.usuario, clic: true },
  { ancla: ANCLA_ACCESO.usuario, dx: 120, dy: 14, t: G.contrasena - 0.45 },
  { ancla: ANCLA_ACCESO.contrasena, dx: 120, dy: 14, t: G.contrasena, clic: true },
  { ancla: ANCLA_ACCESO.contrasena, dx: 120, dy: 14, t: G.boton - 0.55 },
  { ancla: ANCLA_ACCESO.continuar, dx: 130, dy: -6, t: G.boton },
  { ancla: ANCLA_ACCESO.continuar, dx: 130, dy: -6, t: BEATS[0].dur + CLIC, clic: true },
];

/** el mapa del login: SEJUVE pregunta a Registro Civil y vuelve el sí firmado mientras se escribe */
const MAPA = [4.9, 8.7] as const;

/** sobre el mapa los edificios pasan por detrás del rótulo: un halo oscuro lo mantiene legible (como en `MapaAcceso`) */
const HALO = "[text-shadow:0_0_4px_rgb(0_0_0/0.9),0_0_16px_rgb(0_0_0/0.9)]";

/** el lockup del login, en la esquina de la zona segura: se queda ahí toda la escena */
const LOCKUP = "absolute top-[96px] left-[96px] h-[128px] w-auto";

function Acceso() {
  const usuario = useDiscreto((c) => escrito(USUARIO, c.en(0) - G.tecleaUsuario, CPS));
  const contrasena = useDiscreto((c) => escrito(CONTRASENA, c.en(0) - G.tecleaContrasena, CPS));
  const foco = useDiscreto<FocoAcceso>((c) => (c.en(1) >= CLIC ? null : c.en(0) >= G.contrasena ? "contrasena" : c.en(0) >= G.usuario ? "usuario" : null));
  return (
    <LoginReal
      escala={ESCALA}
      columnaRem={COLUMNA_REM}
      relleno={RELLENO}
      fondoMapa={null}
      instante={(c) => mezcla(MAPA[0], MAPA[1], c.rampa(0, 0, BEATS[0].dur, "lineal"))}
      sobreMapa={null}
      usuario={usuario}
      contrasena={contrasena}
      foco={foco}
    />
  );
}

// ------------------------------------------------------------------ analogía y comprobante

// geometría (px del lienzo)
const TERM = { x: 700, y: 110, w: 520, h: 700 } as const;
const PANT = { x: TERM.x + 45, y: TERM.y + 45, w: 440, h: 300 } as const; // pantalla (dentro del borde de 5 px)
const COMP = { x: 440, y: 300, w: 1040, h: 480 } as const;

// el «Sí» del comprobante (abajo a la derecha) y adónde va al encogerse
const SI = { cx: COMP.x + COMP.w - 56 - 100, cy: COMP.y + COMP.h - 60 - 96 } as const;
const SI_FIN = { cx: 960, cy: 410, s: 0.72 } as const;

const aCaja = (c: Cuadro) => c.rampa(2, 0.2, 1.1, "inOut");

function SolucionA() {
  // login: entra, y se va con el clic en «Continuar» (solo opacidad: las anclas del cursor no se mueven)
  const login = useValor((c) => c.rampa(0, 0, 0.5, "lineal") * (1 - c.rampa(1, SALE[0], SALE[1], "inOut")));
  // sobre el mapa (oscuro en los dos temas) el lockup y el rótulo van claros; al irse el login, los del tema
  const sobreMapa = useValor((c) => 1 - c.rampa(1, SALE[0], SALE[1], "inOut"));
  const sobreFondo = useValor((c) => c.rampa(1, SALE[0], SALE[1], "inOut"));
  const entrada = useValor((c) => c.rampa(0, 0, 0.5, "lineal"));

  // terminal y tarjeta
  const to = useValor((c) => c.rampa(1, D + 0.2, D + 0.8) * (1 - c.rampa(2, 0, 0.5, "lineal")));
  const ty = useValor((c) => mezcla(40, 0, c.rampa(1, D + 0.2, D + 0.9)));
  const tarjetaY = useValor((c) => mezcla(420, 0, c.rampa(1, D + 0.5, D + 1.4, "inOut")));
  const tarjetaO = useValor((c) => c.rampa(1, D + 0.5, D + 0.8, "lineal") * (1 - c.rampa(2, 0, 0.4, "lineal")));
  const aprobado = useValor((c) => c.rampa(1, D + 1.5, D + 2.1) * (1 - c.rampa(2, 0, 0.25, "lineal")));
  const aprobadoS = useValor((c) => mezcla(0.88, 1, c.rampa(1, D + 1.5, D + 2.1)));

  // la pantalla crece hasta el tamaño del comprobante (placa vacía) y entra el contenido
  const placaO = useValor((c) => (c.p(2) > 0 ? 1 : 0) * (1 - c.rampa(2, 1.0, 1.3, "lineal")));
  const placaSx = useValor((c) => mezcla(PANT.w / COMP.w, 1, aCaja(c)));
  const placaSy = useValor((c) => mezcla(PANT.h / COMP.h, 1, aCaja(c)));
  const placaX = useValor((c) => mezcla(PANT.x + PANT.w / 2 - (COMP.x + COMP.w / 2), 0, aCaja(c)));
  const placaY = useValor((c) => mezcla(PANT.y + PANT.h / 2 - (COMP.y + COMP.h / 2), 0, aCaja(c)));
  const compO = useValor((c) => c.rampa(2, 0.95, 1.4, "lineal"));
  const resto = useValor((c) => 1 - c.rampa(3, 0, 0.45, "lineal"));
  const siO = useValor((c) => c.rampa(2, 1.0, 1.4, "lineal"));
  const siS = useValor((c) => mezcla(1.25, 1, c.rampa(2, 1.0, 1.4, "out")) * mezcla(1, SI_FIN.s, c.rampa(3, 0.15, 1.0, "inOut")));
  const siX = useValor((c) => mezcla(0, SI_FIN.cx - SI.cx, c.rampa(3, 0.15, 1.0, "inOut")));
  const siY = useValor((c) => mezcla(0, SI_FIN.cy - SI.cy, c.rampa(3, 0.15, 1.0, "inOut")));
  const frase = useValor((c) => c.rampa(3, 0.55, 1.1));
  const fraseY = useValor((c) => mezcla(24, 0, c.rampa(3, 0.55, 1.1)));

  return (
    <div className="absolute inset-0 bg-background">
      {/* la pantalla de acceso real */}
      <motion.div className="absolute inset-0" style={{ opacity: login }}>
        <Acceso />
        <Fuente esquina="abajo-derecha">{CREDITO_MAPA}</Fuente>
      </motion.div>
      <CursorFantasma ruta={RUTA} tiempo={mano} visible={(c) => 1 - c.rampa(1, SALE[0], SALE[0] + 0.25, "lineal")} />

      {/* el lockup no se mueve: claro sobre el mapa, y el del tema cuando el login se va */}
      <motion.div style={{ opacity: entrada }}>
        <motion.div style={{ opacity: sobreMapa }}>
          <ArcoLockup className={`${LOCKUP} text-white`} />
        </motion.div>
        <motion.div style={{ opacity: sobreFondo }}>
          <ArcoLockup className={`${LOCKUP} ${MARINO}`} />
        </motion.div>
      </motion.div>

      {/* la tarjeta va DETRÁS de la terminal: entra por la ranura de abajo */}
      <motion.div className="absolute" style={{ left: 960 - 95, top: TERM.y + TERM.h - 120, y: tarjetaY, opacity: tarjetaO }}>
        <div className="origin-top-left translate-x-[190px] rotate-90 text-foreground/70">
          <Tarjeta ancho={300} />
        </div>
      </motion.div>
      <motion.div className="absolute" style={{ left: TERM.x, top: TERM.y, opacity: to, y: ty }}>
        <Terminal
          pantalla={
            <motion.div className="h-full" style={{ opacity: aprobado, scale: aprobadoS }}>
              <Aprobado />
            </motion.div>
          }
        />
      </motion.div>

      {/* la pantalla crece y se vuelve el comprobante */}
      <motion.div
        className="absolute rounded-[40px] bg-muted"
        style={{ left: COMP.x, top: COMP.y, width: COMP.w, height: COMP.h, opacity: placaO, scaleX: placaSx, scaleY: placaSy, x: placaX, y: placaY }}
      />
      <motion.div className="absolute" style={{ left: COMP.x, top: COMP.y, opacity: compO }}>
        <Comprobante resto={resto} si={<span className="invisible block text-[240px] leading-[0.8]">Sí</span>} />
      </motion.div>
      <motion.div className="absolute grid h-[192px] w-[200px] place-items-center" style={{ left: SI.cx - 100, top: SI.cy - 96, opacity: siO, scale: siS, x: siX, y: siY }}>
        <SiGigante />
      </motion.div>

      <motion.p className="absolute inset-x-0 top-[540px] text-center text-[72px] leading-none font-semibold tracking-tight" style={{ opacity: frase, y: fraseY }}>
        0 documentos copiados
      </motion.p>

      <motion.div style={{ opacity: entrada }}>
        <motion.div style={{ opacity: sobreMapa }}>
          <Rotulo className={`text-white/75 ${HALO}`} />
        </motion.div>
        <motion.div style={{ opacity: sobreFondo }}>
          <Rotulo />
        </motion.div>
      </motion.div>
    </div>
  );
}

export const solucionA: Escena = {
  id: "solucion-a",
  momento: "solucion",
  nombre: "Terminal que da el Sí",
  tipo: "hibrida",
  beats: BEATS,
  Componente: SolucionA,
  notas: [
    "Les presentamos ARCO: Arquitectura de Resguardo y Consulta Oficial.",
    "(el clic es el de «Continuar») Funciona como una terminal bancaria: el comercio nunca se queda con tu cuenta, solo recibe un «aprobado» del banco.",
    "Con ARCO, cuando SEJUVE necesita validar que un joven tiene entre 18 y 29 años y vive en Querétaro, no pide documentos: consulta a la dependencia dueña del dato, con un fundamento legal registrado, y recibe solo un «sí» firmado.",
    "El documento nunca sale de su dueño.",
  ],
};
