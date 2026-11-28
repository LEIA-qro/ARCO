"use client";
/**
 * consulta-g · Demo · Entrar y verificar (ui).
 *
 * UNA escena continua con las pantallas reales del producto, de la entrada al cierre:
 *
 *   0 · la pantalla de acceso real (`LoginReal`, la de solucion-a, sin CAPTCHA), plano completo
 *   1 · breve: la cámara va al formulario, usuario y contraseña, «Continuar», código, «Verificando…»
 *       y el login se disuelve en el panel, como al entrar en el producto (≈7.5 s de login en total)
 *   2 · ya dentro, `/panel/verificar/` con su shell: colapsa la barra y la cámara va al formulario
 *   3 · captura folio, CURP y cuenta
 *   4 · «Verificar»: salen las dos consultas y llegan los dos «sí» firmados
 *   5 · consulta a la Secretaría de Finanzas, fuera del trámite: bloqueada por política
 *   6 · corte a `/mis-datos/`: la persona ve las tres consultas (dos atendidas, una bloqueada)
 *
 * La página del panel es una captura de la app en una ventana de 1280×720 (escala 1.5), montada con
 * el arnés `panel-real`. Todo lo que se lee dentro de las páginas es del producto. Del pitch son solo
 * el cursor, el rótulo de simulación y dos notas al margen (qué se le pregunta a Finanzas y de quién
 * es la última pantalla).
 *
 * No se abre el comprobante: en simulación dice «Firma: simulada: sin firma real» y el paso no cabía
 * en el minuto. El arnés lo sigue sabiendo montar (`Comprobante` en `panel-real/verificar.tsx`).
 *
 * Lo que NO es la página tal cual: la página real solo pregunta a Registro Civil y a CEA y no tiene
 * control para preguntar a Finanzas. El intento se muestra como una tercera fila del resultado real,
 * con el mismo desenlace «bloqueado» que el producto pinta cuando un custodio rechaza por política
 * (ver `panel-real/verificar.tsx`). Arnés y límites: `panel-real/arnes.tsx` y el README del pitch.
 */
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import type { Field } from "@/components/panel/verificar/use-verify";
import { useDiscreto, useEscena, useValor } from "../../motor/contexto";
import { clamp01, mezcla } from "../../motor/curvas";
import { LIENZO, ZONA, type Region } from "../../lienzo";
import { Camara, CursorFantasma, Rotulo, entreRegiones, escrito, type Parada } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { CODIGO_PRUEBA, HALO_MAPA, LoginReal, USUARIO_PRUEBA, type FaseAcceso, type FocoAcceso, type PuntosAcceso } from "../acceso-real";
import { ALTO_MIS_DATOS, ANILLO, CuerpoMisDatos, CuerpoVerificar, PaginaReal, SEL_VERIFICAR, SESION_FUNCIONARIA, TRAMITE, controladorGuion, useConsultasDeLaPersona, usePuntos, type CajaPunto } from "../panel-real";
import { Capa } from "./comun";

const BEATS = [
  { dur: 0.8, hold: 1.5 }, //  0 · el acceso real, plano completo («entramos a ARCO»)
  { dur: 5.2 }, //             1 · usuario, contraseña, código y entra: el login se disuelve en el panel (encadena)
  { dur: 2.6 }, //             2 · ya dentro: colapsa la barra; la cámara va al formulario (encadena)
  { dur: 4.6, hold: 3 }, //    3 · teclea folio, CURP y cuenta
  { dur: 3.2, hold: 9 }, //    4 · «Verificar»; llegan los dos sí
  { dur: 3.0, hold: 15 }, //   5 · plano completo; Finanzas: bloqueada
  { dur: 1.4, hold: 5.5 }, //  6 · /mis-datos/: quedó registrado
] as const;
/** índice de cada beat */
const B = { acceso: 0, entra: 1, dentro: 2, teclea: 3, verifica: 4, finanzas: 5, misDatos: 6 } as const;

// ---------------------------------------------------------------- el acceso (beats 0 y 1)

/** la pantalla de acceso a 1440×810 px CSS, como en solucion-a: mapa 2/3, panel 1/3 */
const ESCALA_ACCESO = 1920 / 1440;
/** la contraseña no se lee nunca (el campo es `type="password"`) */
const CONTRASENA = "x".repeat(12);
/** segundos del beat 1: todo rápido, el login no se queda en el mapa */
const A = {
  cerca: [0, 0.7],
  entra: 0.25,
  usuario: 0.7,
  tecleaUsuario: 0.8,
  contrasena: 1.5,
  tecleaContrasena: 1.6,
  boton: 2.35,
  clic: 2.6,
  sale: 2.65, // el formulario se apaga un instante: el cambio de paso es un remontaje
  paso: 2.8,
  listo: 3.0,
  codigo: 3.2,
  lejos: [3.9, 5.0], // la cámara vuelve al plano completo mientras entra el panel
  seVa: [4.35, 4.95], // el login se disuelve…
  llega: [4.25, 4.75], // …sobre el panel, que ya está debajo: sin pasar por negro
} as const;
const CPS_ACCESO = 22;
const CPS_CODIGO = 10;
const VALIDA = A.codigo + CODIGO_PRUEBA.length / CPS_CODIGO + 0.05;
/** encuadre del tecleo del acceso: ×1.5 sobre el panel del formulario */
const ACCESO_CERCA: Region = { x: 640, y: 128, w: 1280, h: 720 };
const cercaAcceso = (c: Cuadro) => c.rampa(B.entra, A.cerca[0], A.cerca[1], "inOut") * (1 - c.rampa(B.entra, A.lejos[0], A.lejos[1], "inOut"));
/** el mapa del acceso solo baja del estado a la capital (1.4 → 4.8 s de su guion); aquí no corre consultas */
const instanteMapa = (c: Cuadro) => (c.reducido ? 4.8 : 1.4 + Math.min(c.desde(B.acceso) ?? 0, 3.4));
const FUERA_ACCESO = { x: -200, y: -200 };

function Acceso() {
  const { congelado, reducido } = useEscena();
  const [puntos, setPuntos] = useState<PuntosAcceso | null>(null);
  const usuario = useDiscreto((c) => escrito(USUARIO_PRUEBA, c.en(B.entra) - A.tecleaUsuario, CPS_ACCESO));
  const contrasena = useDiscreto((c) => escrito(CONTRASENA, c.en(B.entra) - A.tecleaContrasena, CPS_ACCESO));
  const codigo = useDiscreto((c) => escrito(CODIGO_PRUEBA, c.en(B.entra) - A.codigo, CPS_CODIGO));
  const fase = useDiscreto<FaseAcceso>((c) => (c.en(B.entra) >= VALIDA ? "validando" : c.en(B.entra) >= A.paso ? "codigo" : "credenciales"));
  const foco = useDiscreto<FocoAcceso>((c) => (c.en(B.entra) >= A.clic ? null : c.en(B.entra) >= A.contrasena ? "contrasena" : c.en(B.entra) >= A.usuario ? "usuario" : null));
  const formulario = useValor((c) => clamp01(1 - c.rampa(B.entra, A.sale, A.paso, "lineal") + c.rampa(B.entra, A.paso, A.listo, "lineal")));
  const ruta = useMemo<readonly Parada[]>(() => {
    const p = puntos ?? { usuario: FUERA_ACCESO, contrasena: FUERA_ACCESO, continuar: FUERA_ACCESO };
    const u = { x: p.usuario.x + 70, y: p.usuario.y + 8 };
    const k = { x: p.contrasena.x + 70, y: p.contrasena.y + 8 };
    const b = { x: p.continuar.x + 80, y: p.continuar.y - 2 };
    return [
      { x: 1960, y: b.y + 60, t: A.entra },
      { ...u, t: A.usuario, clic: true },
      { ...u, t: A.contrasena - 0.3 },
      { ...k, t: A.contrasena, clic: true },
      { ...k, t: A.boton - 0.3 },
      { ...b, t: A.boton },
      { ...b, t: A.clic, clic: true },
    ];
  }, [puntos]);
  return (
    <Camara region={(c) => entreRegiones(LIENZO, ACCESO_CERCA, cercaAcceso(c))}>
      <LoginReal escala={ESCALA_ACCESO} fiel instante={instanteMapa} fase={fase} usuario={usuario} contrasena={contrasena} codigo={codigo} foco={foco} opacidadFormulario={formulario} quieto={congelado || reducido} alMedir={setPuntos} />
      <CursorFantasma ruta={ruta} tiempo={(c) => c.en(B.entra)} visible={(c) => (puntos ? 1 - c.rampa(B.entra, A.listo, A.listo + 0.3, "lineal") : 0)} />
    </Camara>
  );
}
const veAcceso = (c: Cuadro) => c.rampa(B.acceso, 0, 0.5, "lineal") * (1 - c.rampa(B.entra, A.seVa[0], A.seVa[1], "inOut"));

// ---------------------------------------------------------------- el panel (beats 2 a 5)

// segundos dentro de cada beat
const T = {
  barra: 1.0, // 2 · clic en el botón de la barra
  camForm: [1.35, 2.6],
  folio: 0.55, // 3 · empieza a escribir cada campo
  curp: 2.1,
  cuenta: 3.45,
  clic: 0.35, // 4 · «Verificar»
  rc: 1.6, //        llega cada sí
  cea: 1.95,
  camRes: [0.55, 1.9],
  camTodo: [0, 1.0], // 5 · plano completo
  sale: 0.9, //         sale la consulta a Finanzas
  bloqueo: 2.3, //      Finanzas la rechaza
  corte: [0, 0.7], // 6 · cruce a /mis-datos/
} as const;
const CPS = 18;

// ---------------------------------------------------------------- estado de la página (discreto)

interface Estado {
  barra: boolean;
  folio: number;
  curp: number;
  cuenta: number;
  foco: Field | null;
  oprimido: boolean;
  enviada: boolean;
  rc: boolean;
  cea: boolean;
  finanzas: "consultando" | "bloqueada" | null;
}

function estado(c: Cuadro): Estado {
  const s1 = c.en(B.teclea);
  const folio = escrito(TRAMITE.folio, s1 - T.folio, CPS).length;
  const curp = escrito(TRAMITE.curp, s1 - T.curp, CPS).length;
  const cuenta = escrito(TRAMITE.cuenta, s1 - T.cuenta, CPS).length;
  const s2 = c.en(B.verifica);
  const enviada = c.p(B.verifica) > 0 && s2 >= T.clic;
  const foco: Field | null = enviada || s1 < T.folio - 0.1 ? null : s1 < T.curp - 0.1 ? "folio" : s1 < T.cuenta - 0.1 ? "curp" : cuenta < TRAMITE.cuenta.length || s1 < T.cuenta + 0.9 ? "cuenta" : null;
  const s5 = c.en(B.finanzas);
  return {
    barra: !(c.p(B.dentro) > 0 && c.en(B.dentro) >= T.barra),
    folio,
    curp,
    cuenta,
    foco,
    oprimido: enviada && s2 < T.clic + 0.18,
    enviada,
    rc: enviada && s2 >= T.rc,
    cea: enviada && s2 >= T.cea,
    finanzas: c.p(B.finanzas) > 0 && s5 >= T.bloqueo ? "bloqueada" : c.p(B.finanzas) > 0 && s5 >= T.sale ? "consultando" : null,
  };
}
const clave = (c: Cuadro) => JSON.stringify(estado(c));

// ---------------------------------------------------------------- cámara (px del lienzo)

// La página a escala 1.5: barra colapsada 72 px, encabezado 84 px, formulario 120–744, resultado
// 816–1872. Los encuadres cortan en bordes de la app (bajo el encabezado, junto a la barra), nunca a
// media palabra. Lo que sobra a la derecha o abajo del lienzo es el mismo fondo de la página.
const FORMULARIO: Region = { x: 0, y: 84, w: 1476, h: 830.25 }; //   ×1.30: lo que se teclea queda en 31 px
const RESULTADO: Region = { x: 74, y: 84, w: 1846, h: 1038.375 }; // ×1.04: formulario y resultado enteros
const MIS_DATOS: Region = { x: 71, y: 98, w: 1778, h: 1000.125 }; // ×1.08: la lista entera dentro del margen

function encuadre(c: Cuadro): Region {
  let r = entreRegiones(LIENZO, FORMULARIO, c.rampa(B.dentro, T.camForm[0], T.camForm[1], "inOut"));
  r = entreRegiones(r, RESULTADO, c.rampa(B.verifica, T.camRes[0], T.camRes[1], "inOut"));
  // el bloqueo se ve en el plano completo: la pantalla entera, con su encabezado y la sesión
  return entreRegiones(r, LIENZO, c.rampa(B.finanzas, T.camTodo[0], T.camTodo[1], "inOut"));
}

// ---------------------------------------------------------------- cursor

/** el cursor del panel corre sobre el tiempo de animación acumulado de los beats 2 a 4 (las esperas no cuentan) */
const tCursor = (c: Cuadro) => c.en(B.dentro) + c.en(B.teclea) + c.en(B.verifica);
const I = [0, 2.6, 7.2] as const; // dónde empieza cada uno de esos beats en ese tiempo

const FUERA = { x: 1010, y: 1190 };

function ruta(p: Partial<Record<keyof typeof SEL_VERIFICAR, CajaPunto>>): Parada[] {
  // la punta se posa dentro del control, abajo a la derecha de su centro: no tapa lo que se escribe
  const en = (k: keyof typeof SEL_VERIFICAR, fx = 0.2, dy = 8) => {
    const c = p[k];
    return c ? { x: c.x + c.w * fx, y: c.y + dy } : FUERA;
  };
  const barra = en("barra", 0.1, 4);
  const folio = en("folio");
  const curp = en("curp");
  const cuenta = en("cuenta");
  const boton = en("verificar", 0.22, 6);
  const reposo = { x: boton.x + 150, y: boton.y + 130 };
  return [
    { ...FUERA, t: 0.15 },
    { ...barra, t: T.barra - 0.15 },
    { ...barra, t: T.barra, clic: true },
    { ...barra, t: T.barra + 0.35 },
    { ...folio, t: I[1] + T.folio - 0.15 },
    { ...folio, t: I[1] + T.folio - 0.1, clic: true },
    { ...folio, t: I[1] + T.curp - 0.35 },
    { ...curp, t: I[1] + T.curp - 0.12 },
    { ...curp, t: I[1] + T.curp - 0.1, clic: true },
    { ...curp, t: I[1] + T.cuenta - 0.35 },
    { ...cuenta, t: I[1] + T.cuenta - 0.12 },
    { ...cuenta, t: I[1] + T.cuenta - 0.1, clic: true },
    { ...cuenta, t: I[1] + 4.0 },
    { ...boton, t: I[1] + 4.5 },
    { ...boton, t: I[2] + T.clic, clic: true },
    { ...boton, t: I[2] + T.clic + 0.4 },
    { ...reposo, t: I[2] + T.clic + 1.1 },
  ];
}

// ---------------------------------------------------------------- notas del pitch (no son de la app)

/** Nota al margen: letra del pitch, abajo a la izquierda sobre el rótulo. Dice lo que la página no dice. */
function Nota({ o, etiqueta, ancho = 600, children }: { o: (c: Cuadro) => number; etiqueta: string; ancho?: number; children: React.ReactNode }) {
  const v = useValor(o);
  const y = useValor((c) => mezcla(14, 0, o(c)));
  return (
    <motion.div className="pointer-events-none absolute" style={{ left: ZONA.margen, bottom: ZONA.margen + 24, width: ancho, opacity: v, y }}>
      <p className="text-[28px] leading-tight text-signal">{etiqueta}</p>
      <p className="mt-2 text-[36px] leading-[1.15] font-semibold tracking-tight text-balance">{children}</p>
    </motion.div>
  );
}

// ---------------------------------------------------------------- escena

function ConsultaG() {
  const { beat, congelado, reducido } = useEscena();
  const k = useDiscreto(clave);
  const e = useMemo(() => JSON.parse(k) as Estado, [k]);
  const programa = SESION_FUNCIONARIA.purpose_codes[0] ?? null;
  const c = useMemo(
    () =>
      controladorGuion(
        {
          folio: TRAMITE.folio.slice(0, e.folio),
          curp: TRAMITE.curp.slice(0, e.curp),
          cuenta: TRAMITE.cuenta.slice(0, e.cuenta),
          oprimido: e.oprimido,
          enviada: e.enviada,
          si: { registro_civil: e.rc, cea: e.cea },
          finanzas: e.finanzas,
        },
        programa,
      ),
    [e, programa],
  );
  // el layout que mueve los controles: la barra, las filas del resultado, la hoja abierta
  const puntos = usePuntos("verificar", SEL_VERIFICAR, [e.barra, e.enviada, e.rc, e.cea, beat]);
  const paradas = useMemo(() => ruta(puntos), [puntos]);
  // la página del ciudadano se monta cuando se acerca su turno (y con `?t=` desde el principio si toca)
  const consultas = useConsultasDeLaPersona();
  const conMisDatos = beat >= B.finanzas;
  // el acceso (y su mapa en WebGL) se desmonta en cuanto el panel ya está a la vista
  const conAcceso = beat <= B.dentro;

  return (
    <div className="absolute inset-0 bg-background">
      <Capa o={(q) => q.rampa(B.entra, A.llega[0], A.llega[1], "inOut") * (1 - q.rampa(B.misDatos, T.corte[0], T.corte[1] - 0.15, "inOut"))}>
        <Camara region={encuadre}>
          <PaginaReal nombre="verificar" ruta="/panel/verificar" sesion={SESION_FUNCIONARIA} barra={e.barra} quieto={congelado || reducido} className={e.foco ? ANILLO[e.foco] : undefined}>
            <CuerpoVerificar c={c} codigos={SESION_FUNCIONARIA.purpose_codes} />
          </PaginaReal>
          <CursorFantasma ruta={paradas} tiempo={tCursor} visible={(q) => 1 - q.rampa(B.finanzas, 0, 0.3, "lineal")} />
        </Camara>
      </Capa>
      {conAcceso && (
        <Capa o={veAcceso}>
          <Acceso />
        </Capa>
      )}
      {conMisDatos && (
        <Capa o={(q) => q.rampa(B.misDatos, T.corte[0] + 0.15, T.corte[1], "inOut")}>
          <Camara region={(q) => entreRegiones(LIENZO, MIS_DATOS, q.rampa(B.misDatos, 0.2, 1.4, "inOut"))}>
            <PaginaReal nombre="mis-datos" ruta="/mis-datos" sesion={null} marco="libre" className={ALTO_MIS_DATOS}>
              <CuerpoMisDatos consultas={consultas} />
            </PaginaReal>
          </Camara>
        </Capa>
      )}
      <Nota etiqueta="Fuera del trámite" o={(q) => q.rampa(B.finanzas, 0.3, 0.8) * (1 - q.rampa(B.misDatos, 0, 0.4, "lineal"))}>
        A la Secretaría de Finanzas: ¿tiene adeudos con el estado?
      </Nota>
      <Nota etiqueta="Así lo ve la persona" ancho={340} o={(q) => q.rampa(B.misDatos, 0.5, 1.1)}>
        Mis datos
      </Nota>
      {/* el rótulo es del pitch: sobre el mapa del acceso va en blanco con halo; sobre las páginas, el de siempre */}
      <Capa o={veAcceso}>
        <Rotulo className={`text-white/75 ${HALO_MAPA}`} />
      </Capa>
      <Capa o={(q) => q.rampa(B.entra, A.llega[0], A.llega[1], "inOut")}>
        <Rotulo />
      </Capa>
    </div>
  );
}

export const consultaG: Escena = {
  id: "consulta-g",
  momento: "consulta",
  nombre: "Demo · Entrar y verificar",
  tipo: "ui",
  beats: BEATS,
  Componente: ConsultaG,
  notas: [
    "Entramos a ARCO.",
    "(clic; corre solo hasta el formulario) Usuario, contraseña y código: ya dentro del panel de SEJUVE…",
    "(sigue solo)",
    "La funcionaria de SEJUVE captura el folio…",
    "(clic) …la consulta viaja cifrada a Registro Civil y a la CEA; cumple, en segundos. Documentos copiados: cero.",
    "(clic) Ahora, un funcionario curioso intenta preguntarle a Finanzas si esta persona tiene adeudos: bloqueado. SEJUVE no tiene fundamento legal para esa consulta; ningún dato salió de Finanzas…",
    "(clic) …y el intento quedó registrado en ambas bitácoras.",
  ],
};
