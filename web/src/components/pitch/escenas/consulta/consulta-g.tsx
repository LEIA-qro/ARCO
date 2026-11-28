"use client";
/**
 * consulta-g · Demo única · Verificar completo (ui).
 *
 * La PÁGINA real `/panel/verificar/` a pantalla completa, como una captura de la app en una ventana
 * de 1280×720 (escala 1.5): shell real del panel (barra lateral, encabezado, chip de identidad) con
 * la sesión de la operadora de SEJUVE, y adentro la vista real, actuada de corrido:
 *
 *   0 · ya dentro (la escena anterior es el login): colapsa la barra con su botón y la cámara va al formulario
 *   1 · captura folio, CURP y cuenta
 *   2 · «Verificar»: salen las dos consultas y llegan los dos «sí» firmados
 *   3 · abre el comprobante de Registro Civil
 *   4 · lo cierra; plano completo
 *   5 · consulta a la Secretaría de Finanzas, fuera del trámite: bloqueada por política
 *   6 · corte a `/mis-datos/`: la persona ve las tres consultas (dos atendidas, una bloqueada)
 *
 * Todo lo que se lee dentro de la página es del producto. Del pitch son solo el cursor, el rótulo de
 * simulación y dos notas al margen (qué se le pregunta a Finanzas y de quién es la última pantalla).
 *
 * Lo que NO es la página tal cual: la página real solo pregunta a Registro Civil y a CEA y no tiene
 * control para preguntar a Finanzas. El intento se muestra como una tercera fila del resultado real,
 * con el mismo desenlace «bloqueado» que el producto pinta cuando un custodio rechaza por política
 * (ver `panel-real/verificar.tsx`). Arnés y límites: `panel-real/arnes.tsx` y el README del pitch.
 */
import { motion } from "motion/react";
import { useMemo } from "react";
import type { Field } from "@/components/panel/verificar/use-verify";
import { useDiscreto, useEscena, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { LIENZO, ZONA, type Region } from "../../lienzo";
import { Camara, CursorFantasma, Rotulo, entreRegiones, escrito, type Parada } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { ALTO_MIS_DATOS, ANILLO, Comprobante, CuerpoMisDatos, CuerpoVerificar, PaginaReal, SEL_VERIFICAR, SESION_FUNCIONARIA, TRAMITE, controladorGuion, useConsultasDeLaPersona, usePuntos, type CajaPunto } from "../panel-real";
import { Capa } from "./comun";

const BEATS = [
  { dur: 2.6 }, //             0 · entra; colapsa la barra; la cámara va al formulario (encadena)
  { dur: 4.6, hold: 3 }, //    1 · teclea folio, CURP y cuenta
  { dur: 3.2, hold: 8 }, //    2 · «Verificar»; llegan los dos sí
  { dur: 2.4, hold: 6 }, //    3 · comprobante de Registro Civil
  { dur: 1.8, hold: 1.5 }, //  4 · lo cierra; plano completo
  { dur: 3.0, hold: 15 }, //   5 · Finanzas: bloqueada
  { dur: 1.4, hold: 5.5 }, //  6 · /mis-datos/: quedó registrado
] as const;

// segundos dentro de cada beat
const T = {
  barra: 1.0, // 0 · clic en el botón de la barra
  camForm: [1.35, 2.6],
  folio: 0.55, // 1 · empieza a escribir cada campo
  curp: 2.1,
  cuenta: 3.45,
  clic: 0.35, // 2 · «Verificar»
  rc: 1.6, //        llega cada sí
  cea: 1.95,
  camRes: [0.55, 1.9],
  ver: 0.9, // 3 · «Ver comprobante»
  camComp: [1.0, 2.2],
  cerrar: 0.35, // 4 · cierra la hoja
  camTodo: [0.45, 1.8],
  sale: 0.7, // 5 · sale la consulta a Finanzas
  bloqueo: 2.1, //    Finanzas la rechaza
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
  comprobante: boolean;
  finanzas: "consultando" | "bloqueada" | null;
}

function estado(c: Cuadro): Estado {
  const s1 = c.en(1);
  const folio = escrito(TRAMITE.folio, s1 - T.folio, CPS).length;
  const curp = escrito(TRAMITE.curp, s1 - T.curp, CPS).length;
  const cuenta = escrito(TRAMITE.cuenta, s1 - T.cuenta, CPS).length;
  const s2 = c.en(2);
  const enviada = c.p(2) > 0 && s2 >= T.clic;
  const foco: Field | null = enviada || s1 < T.folio - 0.1 ? null : s1 < T.curp - 0.1 ? "folio" : s1 < T.cuenta - 0.1 ? "curp" : cuenta < TRAMITE.cuenta.length || s1 < T.cuenta + 0.9 ? "cuenta" : null;
  const s5 = c.en(5);
  return {
    barra: !(c.p(0) > 0 && c.en(0) >= T.barra),
    folio,
    curp,
    cuenta,
    foco,
    oprimido: enviada && s2 < T.clic + 0.18,
    enviada,
    rc: enviada && s2 >= T.rc,
    cea: enviada && s2 >= T.cea,
    comprobante: c.p(3) > 0 && c.en(3) >= T.ver && !(c.p(4) > 0 && c.en(4) >= T.cerrar),
    finanzas: c.p(5) > 0 && s5 >= T.bloqueo ? "bloqueada" : c.p(5) > 0 && s5 >= T.sale ? "consultando" : null,
  };
}
const clave = (c: Cuadro) => JSON.stringify(estado(c));

// ---------------------------------------------------------------- cámara (px del lienzo)

// La página a escala 1.5: barra colapsada 72 px, encabezado 84 px, formulario 120–744, resultado
// 816–1872. Los encuadres cortan en bordes de la app (bajo el encabezado, junto a la barra), nunca a
// media palabra. Lo que sobra a la derecha o abajo del lienzo es el mismo fondo de la página.
const FORMULARIO: Region = { x: 0, y: 84, w: 1476, h: 830.25 }; //   ×1.30: lo que se teclea queda en 31 px
const RESULTADO: Region = { x: 74, y: 84, w: 1846, h: 1038.375 }; // ×1.04: formulario y resultado enteros
const HOJA: Region = { x: 480, y: 0, w: 1440, h: 810 }; //           ×1.33: el comprobante, a todo lo alto
const MIS_DATOS: Region = { x: 71, y: 98, w: 1778, h: 1000.125 }; // ×1.08: la lista entera dentro del margen

function encuadre(c: Cuadro): Region {
  let r = entreRegiones(LIENZO, FORMULARIO, c.rampa(0, T.camForm[0], T.camForm[1], "inOut"));
  r = entreRegiones(r, RESULTADO, c.rampa(2, T.camRes[0], T.camRes[1], "inOut"));
  r = entreRegiones(r, HOJA, c.rampa(3, T.camComp[0], T.camComp[1], "inOut"));
  // el bloqueo se ve en el plano completo: la pantalla entera, con su encabezado y la sesión
  return entreRegiones(r, LIENZO, c.rampa(4, T.camTodo[0], T.camTodo[1], "inOut"));
}

// ---------------------------------------------------------------- cursor

/** el cursor corre sobre el tiempo de animación acumulado de los beats 0 a 4 (las esperas no cuentan) */
const tCursor = (c: Cuadro) => c.en(0) + c.en(1) + c.en(2) + c.en(3) + c.en(4);
const B = [0, 2.6, 7.2, 10.4, 12.8] as const; // dónde empieza cada beat en ese tiempo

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
  const ver = en("comprobante", 0.2, 5);
  const cerrar = en("cerrar", 0.1, 4);
  const reposo = { x: boton.x + 150, y: boton.y + 130 };
  return [
    { ...FUERA, t: 0.15 },
    { ...barra, t: T.barra - 0.15 },
    { ...barra, t: T.barra, clic: true },
    { ...barra, t: T.barra + 0.35 },
    { ...folio, t: B[1] + T.folio - 0.15 },
    { ...folio, t: B[1] + T.folio - 0.1, clic: true },
    { ...folio, t: B[1] + T.curp - 0.35 },
    { ...curp, t: B[1] + T.curp - 0.12 },
    { ...curp, t: B[1] + T.curp - 0.1, clic: true },
    { ...curp, t: B[1] + T.cuenta - 0.35 },
    { ...cuenta, t: B[1] + T.cuenta - 0.12 },
    { ...cuenta, t: B[1] + T.cuenta - 0.1, clic: true },
    { ...cuenta, t: B[1] + 4.0 },
    { ...boton, t: B[1] + 4.5 },
    { ...boton, t: B[2] + T.clic, clic: true },
    { ...boton, t: B[2] + T.clic + 0.4 },
    { ...reposo, t: B[2] + T.clic + 1.1 },
    { ...reposo, t: B[3] + 0.1 },
    { ...ver, t: B[3] + T.ver - 0.1 },
    { ...ver, t: B[3] + T.ver, clic: true },
    { ...ver, t: B[4] + 0.02 },
    { ...cerrar, t: B[4] + T.cerrar - 0.05 },
    { ...cerrar, t: B[4] + T.cerrar, clic: true },
    { ...cerrar, t: B[4] + T.cerrar + 0.3 },
    { x: cerrar.x - 260, y: cerrar.y + 420, t: B[4] + 1.5 },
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
  const puntos = usePuntos("verificar", SEL_VERIFICAR, [e.barra, e.enviada, e.rc, e.cea, e.comprobante, beat]);
  const paradas = useMemo(() => ruta(puntos), [puntos]);
  // la página del ciudadano se monta cuando se acerca su turno (y con `?t=` desde el principio si toca)
  const consultas = useConsultasDeLaPersona();
  const conMisDatos = beat >= 5;

  return (
    <div className="absolute inset-0 bg-background">
      <Capa o={(q) => q.rampa(0, 0, 0.5) * (1 - q.rampa(6, T.corte[0], T.corte[1] - 0.15, "inOut"))}>
        <Camara region={encuadre}>
          <PaginaReal
            nombre="verificar"
            ruta="/panel/verificar"
            sesion={SESION_FUNCIONARIA}
            barra={e.barra}
            quieto={congelado || reducido}
            className={e.foco ? ANILLO[e.foco] : undefined}
            flotante={(contenedor) => <Comprobante custodio="registro_civil" abierto={e.comprobante} contenedor={contenedor} />}
          >
            <CuerpoVerificar c={c} codigos={SESION_FUNCIONARIA.purpose_codes} />
          </PaginaReal>
          <CursorFantasma ruta={paradas} tiempo={tCursor} visible={(q) => 1 - q.rampa(5, 0, 0.3, "lineal")} />
        </Camara>
      </Capa>
      {conMisDatos && (
        <Capa o={(q) => q.rampa(6, T.corte[0] + 0.15, T.corte[1], "inOut")}>
          <Camara region={(q) => entreRegiones(LIENZO, MIS_DATOS, q.rampa(6, 0.2, 1.4, "inOut"))}>
            <PaginaReal nombre="mis-datos" ruta="/mis-datos" sesion={null} marco="libre" className={ALTO_MIS_DATOS}>
              <CuerpoMisDatos consultas={consultas} />
            </PaginaReal>
          </Camara>
        </Capa>
      )}
      <Nota etiqueta="Fuera del trámite" o={(q) => q.rampa(5, 0.1, 0.6) * (1 - q.rampa(6, 0, 0.4, "lineal"))}>
        A la Secretaría de Finanzas: ¿tiene adeudos con el estado?
      </Nota>
      <Nota etiqueta="Así lo ve la persona" ancho={340} o={(q) => q.rampa(6, 0.5, 1.1)}>
        Mis datos
      </Nota>
      <Rotulo />
    </div>
  );
}

export const consultaG: Escena = {
  id: "consulta-g",
  momento: "consulta",
  nombre: "Demo única · Verificar completo",
  tipo: "ui",
  beats: BEATS,
  Componente: ConsultaG,
  notas: [
    "(entra sola) Ya dentro del panel de SEJUVE…",
    "La funcionaria de SEJUVE captura el folio…",
    "(clic) …la consulta viaja cifrada a Registro Civil y a la CEA; cumple, en segundos.",
    "(clic) Documentos copiados: cero. Lo que volvió es esto: un sí, firmado.",
    "(clic, cierra el comprobante)",
    "(clic) Ahora, un funcionario curioso intenta preguntarle a Finanzas si esta persona tiene adeudos: bloqueado. SEJUVE no tiene fundamento legal para esa consulta; ningún dato salió de Finanzas…",
    "(clic) …y el intento quedó registrado en ambas bitácoras.",
  ],
};
