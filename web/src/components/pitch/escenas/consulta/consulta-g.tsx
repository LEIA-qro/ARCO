"use client";
/**
 * consulta-g · Demo · Entrar y verificar (ui).
 *
 * UNA escena continua con las pantallas reales del producto, de la entrada al cierre:
 *
 *   0 · la pantalla de acceso real (`LoginReal`, la de solucion-a, sin CAPTCHA), plano completo
 *   1 · breve: la cámara va al formulario, usuario y contraseña, «Continuar», código, «Verificando…»
 *       y el login se disuelve en el panel, como al entrar en el producto (≈7.5 s de login en total)
 *   2 · ya dentro, `/panel/verificar/` con su shell y la barra abierta: la cámara va al contenido
 *   3 · captura folio, CURP y cuenta
 *   4 · «Verificar»: salen las dos consultas y llegan los dos «sí» firmados
 *   5 · consulta a la Secretaría de Finanzas, fuera del trámite: bloqueada por política
 *   6 · corte a `/mis-datos/`: así lo ve la persona. Una sola incidencia, grande: el intento bloqueado
 *       (aquí la página va más grande que en el producto y sin lo que no es la incidencia)
 *       con el perfil de la persona; el cursor despliega la tarjeta y aparece «Denunciar esta consulta»
 *   7 · clic en «Denunciar esta consulta»: el formulario real de denuncia
 *
 * La página del panel es una captura de la app en una ventana de 1280×720 (escala 1.5), montada con
 * el arnés `panel-real`. Todo lo que se lee es del producto: del pitch solo es el cursor. No hay texto
 * del pitch encima de las páginas. Verificar va sin sus ayudas de operación («Generar folio», «Datos de
 * ejemplo», la cuota): `VerifyWorkbench sinAyudas`.
 *
 * No se abre el comprobante: en simulación dice «Firma: simulada: sin firma real» y el paso no cabía
 * en el minuto. El arnés lo sigue sabiendo montar (`Comprobante` en `panel-real/verificar.tsx`).
 *
 * Lo que NO es la página tal cual: la página real solo pregunta a Registro Civil y a CEA y no tiene
 * control para preguntar a Finanzas. El intento se muestra como una tercera fila del resultado real,
 * con el mismo desenlace «bloqueado» que el producto pinta cuando un custodio rechaza por política
 * (ver `panel-real/verificar.tsx`). Arnés y límites: `panel-real/arnes.tsx` y el README del pitch.
 */
import { useCallback, useMemo, useState } from "react";
import type { Field } from "@/components/panel/verificar/use-verify";
import { useDiscreto, useEscena, useSegundoMontaje, useValor } from "../../motor/contexto";
import { clamp01 } from "../../motor/curvas";
import { LIENZO, type Region } from "../../lienzo";
import { Camara, CursorFantasma, Rotulo, entreRegiones, escrito, type Parada } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { CODIGO_PRUEBA, HALO_MAPA, LoginReal, USUARIO_PRUEBA, type FaseAcceso, type FocoAcceso, type PuntosAcceso } from "../acceso-real";
import { ALTO_MIS_DATOS, ANILLO, CuerpoDenuncia, CuerpoIncidencia, CuerpoVerificar, ESCALA_INCIDENCIA, INCIDENCIA_ABIERTA, PaginaReal, SEL_MIS_DATOS, SEL_VERIFICAR, SESION_FUNCIONARIA, SOLO_FORMULARIO, SOLO_INCIDENCIA, TRAMITE, controladorGuion, useConsultasDeLaPersona, usePuntos, type CajaPunto } from "../panel-real";
import { CIERRE, estadoCierre, tiempoCierre } from "./cierre";
import { Capa } from "./comun";

const BEATS = [
  { dur: 0.8 }, //             0 · el acceso real, plano completo (encadena: un solo clic entra a la demo)
  { dur: 5.2, delay: 0.7 }, // 1 · usuario, contraseña, código y entra: el login se disuelve en el panel (encadena)
  { dur: 2.6 }, //             2 · ya dentro: el panel completo; la cámara va al contenido (encadena)
  { dur: 4.6, hold: 3 }, //    3 · teclea folio, CURP y cuenta
  { dur: 3.2, hold: 9 }, //    4 · «Verificar»; llegan los dos sí
  { dur: 3.0, hold: 15 }, //   5 · plano completo; Finanzas: bloqueada
  { dur: 2.6 }, //             6 · /mis-datos/: quién consultó (una incidencia); la tarjeta se despliega (encadena)
  { dur: 1.2, delay: 1.6 }, // 7 · clic en «Denunciar esta consulta»: el formulario real de denuncia (encadena)
  // 8 · el formulario, quieto. Existe para absorber un clic adelantado de quien presenta: si da clic
  //     mientras el cursor todavía no llega al botón, el motor pasa aquí (sigue en la escena) y completa
  //     el clic y el cruce en orden, en vez de saltar a la escena siguiente sin haber mostrado la denuncia.
  { dur: 0.1, hold: 1.4 },
] as const;
/** índice de cada beat */
const B = { acceso: 0, entra: 1, dentro: 2, teclea: 3, verifica: 4, finanzas: 5, misDatos: 6, denuncia: 7, formulario: 8 } as const;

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
  camForm: [1.2, 2.6], // 2 · del plano completo al contenido
  folio: 0.55, // 3 · empieza a escribir cada campo
  curp: 2.1,
  cuenta: 3.45,
  clic: 0.35, // 4 · «Verificar»
  rc: 1.6, //        llega cada sí
  cea: 1.95,
  camTodo: [0, 1.0], // 5 · plano completo
  sale: 0.9, //         sale la consulta a Finanzas
  bloqueo: 2.3, //      Finanzas la rechaza
  corte: [0, 0.7], // 6 · cruce a /mis-datos/
} as const;
const CPS = 18;

// ---------------------------------------------------------------- estado de la página (discreto)

interface Estado {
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

// La página a escala 1.5 con la barra abierta: barra 384 px, encabezado 84 px, formulario 432–1056,
// resultado 1128–1872. El encuadre corta en bordes de la app (bajo el encabezado, junto a la barra),
// nunca a media palabra, y sirve igual para teclear y para ver llegar los dos sí.
const CONTENIDO: Region = { x: 384, y: 84, w: 1536, h: 864 }; // ×1.25: lo que se teclea queda en 30 px

function encuadre(c: Cuadro): Region {
  const r = entreRegiones(LIENZO, CONTENIDO, c.rampa(B.dentro, T.camForm[0], T.camForm[1], "inOut"));
  // el bloqueo se ve en el plano completo: la pantalla entera, con su barra, su encabezado y la sesión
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
  const folio = en("folio");
  const curp = en("curp");
  const cuenta = en("cuenta");
  const boton = en("verificar", 0.22, 6);
  const reposo = { x: boton.x + 150, y: boton.y + 130 };
  return [
    { ...FUERA, t: 1.6 },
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

// ---------------------------------------------------------------- el cierre en «Mis datos» (beats 6 y 7)

// Una sola línea de tiempo (`./cierre.ts`, con su prueba): lo que se ve sale siempre en orden, pase lo
// que pase con los clics de quien presenta.
const tau = (c: Cuadro) => tiempoCierre(c.en(B.misDatos), c.en(B.denuncia));
const cierre = (c: Cuadro) => estadoCierre(tau(c));

function rutaCierre(p: Partial<Record<keyof typeof SEL_MIS_DATOS, CajaPunto>>): Parada[] {
  const entra = { x: 1700, y: 1180 };
  // sin medida todavía, el cursor se queda donde está: nunca viaja a un punto inventado a media ruta
  const fila = p.fila ? { x: p.fila.x + p.fila.w * 0.36, y: p.fila.y + 30 } : entra;
  // el botón queda justo debajo de la fila, dentro de la misma tarjeta: si aún no se midió, se calcula desde ella
  const boton = p.denunciar ? { x: p.denunciar.x + p.denunciar.w * 0.2, y: p.denunciar.y + 14 } : p.fila ? { x: p.fila.x + p.fila.w * 0.2, y: p.fila.y + p.fila.h / 2 + 70 } : entra;
  return [
    { ...entra, t: 0.8 },
    { ...fila, t: CIERRE.abre - 0.1 },
    { ...fila, t: CIERRE.abre, clic: true },
    { ...fila, t: CIERRE.dur6 },
    { ...boton, t: CIERRE.dur6 + CIERRE.denunciar - 0.05 },
    { ...boton, t: CIERRE.dur6 + CIERRE.denunciar, clic: true },
  ];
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
  // el layout que mueve los controles: las filas del resultado
  const puntos = usePuntos("verificar", SEL_VERIFICAR, [e.enviada, e.rc, e.cea, beat]);
  const paradas = useMemo(() => ruta(puntos), [puntos]);
  // la página del ciudadano se monta cuando se acerca su turno (y con `?t=` desde el principio si toca)
  const consultas = useConsultasDeLaPersona();
  const conMisDatos = beat >= B.finanzas;
  const abierta = useDiscreto((q) => cierre(q).clicTarjeta);
  // el botón es un injerto que llega después de montar la página: al llegar se vuelve a medir
  const [injertos, setInjertos] = useState(0);
  const alInjertar = useCallback(() => setInjertos((n) => n + 1), []);
  const puntosCierre = usePuntos("mis-datos", SEL_MIS_DATOS, [conMisDatos, consultas.length, abierta, beat, injertos]);
  const paradasCierre = useMemo(() => rutaCierre(puntosCierre), [puntosCierre]);
  // el acceso (y su mapa en WebGL) se desmonta en cuanto el panel ya está a la vista
  // pre-cargada, el acceso entra en una segunda tarea ociosa: el montaje no es un solo bloque largo
  const segundo = useSegundoMontaje();
  const conAcceso = beat <= B.dentro && segundo;

  return (
    <div className="absolute inset-0 bg-background">
      <Capa o={(q) => q.rampa(B.entra, A.llega[0], A.llega[1], "inOut") * (1 - q.rampa(B.misDatos, T.corte[0], T.corte[1] - 0.15, "inOut"))}>
        <Camara region={encuadre}>
          <PaginaReal nombre="verificar" ruta="/panel/verificar" sesion={SESION_FUNCIONARIA} quieto={congelado || reducido} className={e.foco ? ANILLO[e.foco] : undefined}>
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
          {/* la lista con la única incidencia y el perfil; la tarjeta se despliega en su sitio */}
          <Capa o={(q) => cierre(q).lista}>
            <PaginaReal nombre="mis-datos" ruta="/mis-datos" sesion={null} marco="libre" escala={ESCALA_INCIDENCIA} className={`${ALTO_MIS_DATOS} ${SOLO_INCIDENCIA} ${abierta ? INCIDENCIA_ABIERTA : ""}`}>
              <CuerpoIncidencia consultas={consultas} abre={(q) => cierre(q).abre} alInjertar={alInjertar} />
            </PaginaReal>
            <CursorFantasma ruta={paradasCierre} tiempo={tau} />
          </Capa>
          {/* «Denunciar esta consulta» lleva aquí en el producto: el formulario real, sin llenar */}
          <Capa o={(q) => cierre(q).formulario}>
            <PaginaReal nombre="mis-datos-denuncia" ruta="/mis-datos" sesion={null} marco="libre" escala={ESCALA_INCIDENCIA} className={`${ALTO_MIS_DATOS} ${SOLO_FORMULARIO}`}>
              <CuerpoDenuncia consultas={consultas} />
            </PaginaReal>
          </Capa>
        </Capa>
      )}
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
    "Cada usuario entra con un perfil específico para que solo vea y consulte lo que le corresponde.",
    "(sigue solo hasta el formulario)",
    "(sigue solo)",
    "En segundos se valida el trámite sin guardar documentos…",
    "(clic) …no hay nada que robar porque el dato nunca se quedó aquí.",
    "(clic) ¿Y si una cuenta comprometida o un error intenta consultar algo fuera de sus facultades? ARCO lo frena antes de que salga un solo dato y deja evidencia en ambas instituciones.",
    "(clic) Finalmente, cualquier ciudadano puede entrar a ver quién consultó su información…",
    "…y denunciar cualquier abuso al instante.",
    "(queda el formulario de denuncia; el clic pasa a la siguiente escena)",
  ],
};
