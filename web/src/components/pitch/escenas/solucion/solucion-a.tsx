"use client";
/**
 * solucion-a · El login real que entra solo (ui).
 *
 * La escena es LA PANTALLA DE ACCESO de ARCO, de principio a fin, con la proporción del producto: la
 * página a 1440×810 px agrandada ×1.333 (mapa 2/3, panel 1/3, pestañas «Acceso / Demo», lockup,
 * «Simulación» y crédito en su sitio), sin CAPTCHA (`LoginReal` en modo `fiel`).
 *
 * 0 · plano completo: el login vacío y el mapa que baja del estado a la capital.
 * 1 · la cámara se acerca al formulario (el texto del panel pasa de ~19 px a 28 px); el cursor entra,
 *     escribe la cuenta de prueba de SEJUVE y la contraseña, y se queda sobre «Continuar».
 * 2 · el clic del presentador ES el clic en «Continuar»: el formulario pasa a su paso real del código,
 *     se escriben los seis dígitos y el botón queda en «Verificando…». La cámara vuelve al plano
 *     completo y el mapa cuenta lo que dice la voz: SEJUVE pregunta a Registro Civil y a CEA y los dos
 *     sí vuelven en verde. Ahí se queda.
 *
 * La analogía de la terminal bancaria solo se dice: no hay tarjeta, terminal ni comprobante en pantalla.
 */
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { useDiscreto, useEscena, useValor } from "../../motor/contexto";
import { clamp01 } from "../../motor/curvas";
import { LIENZO, type Region } from "../../lienzo";
import { Camara, CursorFantasma, Rotulo, entreRegiones, escrito, type Parada } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { CODIGO_PRUEBA, HALO_MAPA, LoginReal, USUARIO_PRUEBA, type FaseAcceso, type FocoAcceso, type PuntosAcceso } from "../acceso-real";

const BEATS = [
  { dur: 1.0, hold: 2.5 }, //  0 · login vacío, mapa vivo
  { dur: 4.4, hold: 2.5 }, //  1 · acercamiento; usuario, contraseña, cursor sobre «Continuar»
  { dur: 4.6, hold: 10.5 }, // 2 · clic; código; «Verificando…»; plano completo y el mapa corre el flujo
] as const;

/** la página real a 1440×810 px CSS: el panel de 30 rem es 1/3 del ancho, como en la pantalla de Felipe */
const ESCALA = 1920 / 1440;

/** la contraseña no se lee nunca (el campo es `type="password"`) */
const CONTRASENA = "x".repeat(12);
const CPS = 16;
/** el código se teclea más despacio: seis dígitos que alguien copia de su teléfono */
const CPS_CODIGO = 8;

/** segundos del beat 1 */
const G = { cerca: 1.0, entra: 0.5, usuario: 1.2, tecleaUsuario: 1.32, contrasena: 2.5, tecleaContrasena: 2.62, boton: 4.1 } as const;
/** segundos del beat 2 */
const K = { clic: 0.15, sale: 0.2, paso: 0.35, listo: 0.6, teclea: 1.1, lejos: [2.4, 3.8], mapa: 3.6 } as const;
const VALIDA = K.teclea + CODIGO_PRUEBA.length / CPS_CODIGO;

/** encuadre del tecleo: ×1.5 sobre el panel (queda a la vista el tercio derecho del mapa) */
const CERCA: Region = { x: 640, y: 128, w: 1280, h: 720 };
const cerca = (c: Cuadro) => c.rampa(1, 0, G.cerca, "inOut") * (1 - c.rampa(2, K.lejos[0], K.lejos[1], "inOut"));

/**
 * El mapa (segundos de `components/mapa/guion.ts`): baja del estado a la capital al arrancar (1.4 → 4.8),
 * espera mientras se escribe, y ya de vuelta en el plano completo (una cosa se mueve a la vez) corre las dos consultas que se firman:
 * Registro Civil (sale 5.40, vuelve verde 8.01) y CEA (10.61 → 13.2). Se detiene en 14.6, antes de la de
 * Finanzas (el rechazo es del momento «bloqueo»). Usa `desde()` para seguir corriendo durante el hold.
 */
const M = { inicio: 1.4, zona: 4.8, fin: 14.6 } as const;
function instanteMapa(c: Cuadro) {
  if (c.reducido) return c.beat >= 2 ? M.fin : M.zona;
  const baja = Math.min(c.desde(0) ?? 0, M.zona - M.inicio);
  const flujo = Math.min(Math.max((c.desde(2) ?? 0) - K.mapa, 0), M.fin - M.zona);
  return M.inicio + baja + flujo;
}

/** tiempo del cursor: el beat 1 y, pegado, el beat 2 */
const mano = (c: Cuadro) => c.en(1) + c.en(2);
const FUERA = { x: -200, y: -200 };

function SolucionA() {
  const { congelado, reducido } = useEscena();
  const [puntos, setPuntos] = useState<PuntosAcceso | null>(null);

  const usuario = useDiscreto((c) => escrito(USUARIO_PRUEBA, c.en(1) - G.tecleaUsuario, CPS));
  const contrasena = useDiscreto((c) => escrito(CONTRASENA, c.en(1) - G.tecleaContrasena, CPS));
  const codigo = useDiscreto((c) => escrito(CODIGO_PRUEBA, c.en(2) - K.teclea, CPS_CODIGO));
  const fase = useDiscreto<FaseAcceso>((c) => (c.en(2) >= VALIDA ? "validando" : c.en(2) >= K.paso ? "codigo" : "credenciales"));
  const foco = useDiscreto<FocoAcceso>((c) => (c.en(2) >= K.clic ? null : c.en(1) >= G.contrasena ? "contrasena" : c.en(1) >= G.usuario ? "usuario" : null));

  const entrada = useValor((c) => c.rampa(0, 0, 0.6, "lineal"));
  // el cambio de paso es un remontaje: el formulario se apaga un instante y vuelve ya en el paso 2
  const formulario = useValor((c) => clamp01(1 - c.rampa(2, K.sale, K.paso, "lineal") + c.rampa(2, K.paso, K.listo, "lineal")));

  // el cursor va DENTRO de la cámara, con puntos de layout (no de pantalla): el acercamiento no los mueve
  const ruta = useMemo<readonly Parada[]>(() => {
    const p = puntos ?? { usuario: FUERA, contrasena: FUERA, continuar: FUERA };
    const u = { x: p.usuario.x + 70, y: p.usuario.y + 8 };
    const k = { x: p.contrasena.x + 70, y: p.contrasena.y + 8 };
    const b = { x: p.continuar.x + 80, y: p.continuar.y - 2 };
    return [
      { x: 1960, y: b.y + 60, t: G.entra },
      { ...u, t: G.usuario, clic: true },
      { ...u, t: G.contrasena - 0.45 },
      { ...k, t: G.contrasena, clic: true },
      { ...k, t: G.boton - 0.55 },
      { ...b, t: G.boton },
      { ...b, t: BEATS[1].dur + K.clic, clic: true },
    ];
  }, [puntos]);

  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-0" style={{ opacity: entrada }}>
        <Camara region={(c) => entreRegiones(LIENZO, CERCA, cerca(c))}>
          <LoginReal
            escala={ESCALA}
            fiel
            instante={instanteMapa}
            fase={fase}
            usuario={usuario}
            contrasena={contrasena}
            codigo={codigo}
            foco={foco}
            opacidadFormulario={formulario}
            quieto={congelado || reducido}
            alMedir={setPuntos}
          />
          <CursorFantasma ruta={ruta} tiempo={mano} visible={(c) => (puntos ? 1 - c.rampa(2, K.listo, K.listo + 0.3, "lineal") : 0)} />
        </Camara>
        {/* el rótulo es del pitch, no de la página: no entra a la cámara. Va sobre el mapa, oscuro en los dos temas */}
        <Rotulo className={`text-white/75 ${HALO_MAPA}`} />
      </motion.div>
    </div>
  );
}

export const solucionA: Escena = {
  id: "solucion-a",
  momento: "solucion",
  nombre: "El login real que entra solo",
  tipo: "ui",
  beats: BEATS,
  Componente: SolucionA,
  notas: [
    "Les presentamos ARCO: Arquitectura de Resguardo y Consulta Oficial.",
    "Funciona como una terminal bancaria: el comercio nunca se queda con tu cuenta, solo recibe un «aprobado» del banco.",
    "(el clic es el de «Continuar») Con ARCO, cuando SEJUVE necesita validar que un joven tiene entre 18 y 29 años y vive en Querétaro, no pide documentos: consulta a la dependencia dueña del dato y recibe solo un «sí» firmado. El dato nunca sale de su dueño.",
  ],
};
