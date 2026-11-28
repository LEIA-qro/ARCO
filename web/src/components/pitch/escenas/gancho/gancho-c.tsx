"use client";
/**
 * gancho-c · Login completo en penumbra (híbrida).
 *
 * La pantalla de acceso tal como es (el mapa a la izquierda con el lockup, el formulario «Entrar a
 * ARCO» a la derecha) apagada detrás del contador. El contador corre 5 s, se fija la marca y el
 * login se queda quieto de fondo mientras habla el presentador.
 *
 * Piezas reales: el mapa es el `Diorama` compartido vía `MapaPitch` (no `MapaAcceso`, que corre con su
 * propio reloj); el formulario es `FormularioAcceso` montado en un `PuertoUI` con un servicio que no
 * hace nada (nadie hace `fetch`). La columna se arma como en `acceso/pantalla.tsx` (30rem, borde
 * izquierdo, centrado vertical). Se omite la pestaña «Modo demo» y el indicador del hub: dependen de
 * la red.
 */
import { motion } from "motion/react";
import { ArcoLockup } from "@/components/brand/logo";
import { FormularioAcceso } from "@/components/acceso/formulario";
import type { AccesoServicio } from "@/components/acceso/servicio";
import { ATRIBUCION, MOMENTOS } from "@/components/mapa";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Contador, Fuente, MapaPitch, PuertoUI, Rotulo } from "../../piezas";
import type { Escena } from "../../tipos";
import { A_LOS_5, FUENTE, MARCA_S, TASA, desdeClic } from "./comun";

const BEATS = [
  { dur: 0.8, hold: 0.6 }, // 0 · el login se apaga y aparece el 0
  { dur: MARCA_S }, //        1 · corre el contador (encadena a los 5 s)
  { dur: 0.7, hold: 14 }, //  2 · marca de los 5 s; el login queda de fondo mientras habla
] as const;

/** columna del formulario: 30rem del panel a escala 1.75 = 840 px del lienzo */
const ESCALA = 1.75;
const COLUMNA = 30 * 16 * ESCALA;
const MAPA_W = ZONA.ancho - COLUMNA;

/** un servicio que nunca contesta: el formulario no se envía en el pitch */
const nunca = <T,>() => new Promise<T>(() => {});
const SERVICIO: AccesoServicio = { config: nunca, health: nunca, login: nunca, demo: nunca };
const nada = () => {};

function Login() {
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-y-0 left-0 bg-card" style={{ width: MAPA_W }}>
        <MapaPitch
          instante={() => MOMENTOS.estado}
          ancho={MAPA_W}
          atribucion={false}
          zona={(w, h) => ({ x0: 80, x1: w - 80, y0: 300, y1: h - 90 })}
          fondo={<div className="pointer-events-none absolute inset-x-0 top-0 h-[42%] bg-gradient-to-b from-card via-card/60 to-transparent" />}
        >
          <ArcoLockup className="absolute top-[72px] left-[80px] h-[128px] w-auto text-foreground" />
        </MapaPitch>
      </div>
      <PuertoUI x={MAPA_W} y={0} ancho={COLUMNA} alto={ZONA.alto} escala={ESCALA} nombre="acceso" className="border-l-2 border-border bg-background">
        <div className="flex h-full flex-col justify-center px-14">
          <div className="w-full max-w-sm">
            <FormularioAcceso servicio={SERVICIO} forzado={null} onSesion={nada} />
          </div>
        </div>
      </PuertoUI>
    </div>
  );
}

function GanchoC() {
  // penumbra: el login se ve un instante y se apaga cuando aparece el contador
  const penumbra = useValor((c) => mezcla(0.35, 0.82, c.rampa(0, 0, 0.8)));
  const go = useValor((c) => c.rampa(0, 0.2, 0.8));
  const marca = useValor((c) => c.rampa(2, 0, 0.5));
  const marcaY = useValor((c) => mezcla(16, 0, c.rampa(2, 0, 0.6)));

  return (
    <div className="absolute inset-0 bg-background">
      <Login />
      <motion.div className="pointer-events-none absolute inset-0 bg-background" style={{ opacity: penumbra }} />

      {/* el contador va sobre la mitad del mapa: no pisa el formulario */}
      <motion.div className="absolute top-[300px] flex flex-col items-center" style={{ left: 0, width: MAPA_W, opacity: go }}>
        <Contador tasa={TASA} desde={desdeClic} className="text-[230px] leading-none font-semibold tracking-[-0.04em]" />
        <p className="mt-10 text-[44px] text-muted-foreground">intentos de ciberataque en México</p>
      </motion.div>
      <motion.p className="absolute top-[690px] text-center font-mono text-[40px] text-foreground" style={{ left: 0, width: MAPA_W, opacity: marca, y: marcaY }}>
        <span className="text-muted-foreground">a los {MARCA_S} s · </span>
        {A_LOS_5}
      </motion.p>

      <motion.div style={{ opacity: go }}>
        <Fuente style={{ bottom: ZONA.margen + 10 }}>{FUENTE}</Fuente>
        <Rotulo />
        {/* la fuente del mapa, abajo de la columna (abajo a la izquierda van la cifra y el rótulo) */}
        <p className="absolute text-[20px] leading-snug text-muted-foreground/70" style={{ left: MAPA_W + 98, right: ZONA.margen, bottom: ZONA.margen - 48 }}>
          {ATRIBUCION}
        </p>
      </motion.div>
    </div>
  );
}

export const ganchoC: Escena = {
  id: "gancho-c",
  momento: "gancho",
  nombre: "Login completo en penumbra",
  tipo: "hibrida",
  beats: BEATS,
  Componente: GanchoC,
  notas: [
    "(en silencio; clic para arrancar el contador)",
    "(2 s de silencio mirando el contador)",
    "En los cinco segundos que llevo aquí parado, en México ocurrieron más de 50 mil intentos de ciberataque. Y aun así… ¿cuántas copias de sus documentos tiene hoy el gobierno del estado? Nadie lo sabe.",
  ],
};
