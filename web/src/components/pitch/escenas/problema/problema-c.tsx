"use client";
/**
 * problema-c · Torre de hojas en el mapa (mundo).
 *
 * El mapa compartido (MapaPitch) con el estado completo, apagado al 25 %, y el 12.6 en el cielo. Sobre
 * el centro del estado, una torre de 12 hojas y una a medias. La cámara del mapa baja a la zona de las sedes
 * (su propio guion: 1.4 → 3.8 s) y la torre la acompaña; luego se reparte en cuatro pilas grises, una
 * por sede de la demo (SEJUVE, Registro Civil, CEA, Finanzas). Al final, «Copiar para verificar.».
 *
 * El mapa no se toca: la torre y las pilas son una capa encima, colocada en puntos medidos en captura
 * (la maqueta neon se pinta en canvas y no expone dónde quedan sus sedes). Las pilas son copias
 * ilustrativas, no un conteo por dependencia.
 */
import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import { useEscena, useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA } from "../../lienzo";
import { Cifra, Fuente, MapaPitch } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { CIFRA, FUENTE_ENCIG } from "./comun";

const BEATS = [
  { dur: 1.4, hold: 3 }, //   0 · mundo al 25 %, 12.6 en el cielo, la torre al centro del estado
  { dur: 2.8, hold: 1.5 }, // 1 · la cámara baja a la zona de las sedes
  { dur: 1.6, hold: 3 }, //   2 · la torre se reparte en cuatro pilas grises
  { dur: 1.2, hold: 3 }, //   3 · copiar para verificar
] as const;

/** guion del mapa: estado completo (0.7) → zoom a la zona (1.4 → 3.8) → quieto antes de la primera consulta */
const M = { estado: 0.7, zona: 4.2 } as const;
const instanteMapa = (c: Cuadro) => mezcla(M.estado, M.zona, c.rampa(1, 0, 2.8, "lineal"));

const N = Math.ceil(CIFRA.qro); // 13 losas: 12 enteras y una al 60 %
const PARCIAL = CIFRA.qro - Math.floor(CIFRA.qro);
const LOSA = { w: 132, h: 30, paso: 15 } as const;
const PILA = { escala: 0.8, paso: 14 } as const;

interface Punto {
  x: number;
  y: number;
}

/**
 * Dónde va la torre y cada pila, en px del lienzo (capturas de la maqueta neon con esta `zona` y
 * `ESCALA_MAPA`; el mapa no expone dónde quedan sus sedes en pantalla, así que si cambia su cámara o
 * su escala hay que medir otra vez):
 * - `torre`: en el estado (instante 0.7), al centro de las cuatro sedes, sobre sedes discretas (SEGOB,
 *   SEMUJERES) y sin tapar el rótulo de Registro Civil.
 * - `sedes`: en la zona (instante 4.2), el centro de arriba del rótulo de cada sede (SEJUVE, Registro
 *   Civil, CEA, Finanzas): la pila se asienta encima sin taparlo.
 */
const TORRE: Punto = { x: 960, y: 585 };
const SEDES: readonly Punto[] = [
  { x: 686, y: 704 },
  { x: 1041, y: 533 },
  { x: 1233, y: 421 },
  { x: 876, y: 819 },
];
/** la torre, al terminar de bajar la cámara: entre las cuatro sedes, sobre sedes discretas (SEGOB, SEMUJERES) */
const CENTRO: Punto = { x: 905, y: 600 };

function ProblemaC() {
  const { reloj } = useEscena();
  const losas = useRef<(HTMLDivElement | null)[]>([]);

  // la capa acompaña a la cámara del mapa con los puntos medidos (arriba); los tiempos salen del reloj
  // del pitch (mismo `?t=`, mismo cuadro).
  useEffect(() => {
    let id = 0;
    const paso = () => {
      const c = reloj.cuadro;
      const zoom = c.rampa(1, 0, 2.8, "lineal");
      const reparte = c.rampa(2, 0, 1.6, "inOut");
      // la torre: en el estado, al centro de las sedes; acompaña a la cámara hasta el centro de la zona
      const kb = Math.min(1, Math.max(0, (zoom - 0.15) / 0.75));
      const base = { x: mezcla(TORRE.x, CENTRO.x, kb), y: mezcla(TORRE.y, CENTRO.y, kb) };
      const sTorre = mezcla(0.8, 1, zoom);
      for (let i = 0; i < N; i++) {
        const el = losas.current[i];
        if (!el) continue;
        const k = i % 4;
        const nivel = Math.floor(i / 4);
        const destino = SEDES[k];
        const t0 = 0.06 * i;
        const r = Math.min(1, Math.max(0, (reparte * 1.6 - t0) / (1.6 - 0.06 * (N - 1))));
        const x0 = base.x;
        const y0 = base.y - 26 - i * LOSA.paso * sTorre;
        const x1 = destino.x;
        const y1 = destino.y - 24 - nivel * PILA.paso;
        const x = mezcla(x0, x1, r);
        const y = mezcla(y0, y1, r) - Math.sin(r * Math.PI) * 80;
        const sc = mezcla(sTorre, PILA.escala, r);
        el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) scale(${sc.toFixed(3)})`;
      }
      id = requestAnimationFrame(paso);
    };
    id = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(id);
  }, [reloj]);

  // el mundo empieza al 25 % y se enciende al bajar la cámara
  const mundo = useValor((c) => mezcla(0.25, 1, c.rampa(1, 0.2, 1.6, "lineal")));
  const cifra = useValor((c) => c.rampa(0, 0, 0.7) * (1 - c.rampa(1, 1.4, 2.2, "lineal")));
  const cifraY = useValor((c) => mezcla(24, 0, c.rampa(0, 0, 0.8)));
  const torre = useValor((c) => c.rampa(0, 0.3, 1.2));
  const grisPilas = useValor((c) => c.rampa(2, 0.6, 1.6, "lineal"));
  const lema = useValor((c) => c.rampa(3, 0, 1.0));
  const lemaY = useValor((c) => mezcla(20, 0, c.rampa(3, 0, 1.0)));
  const fuente = useValor((c) => c.rampa(0, 0.4, 1.0) * (1 - c.rampa(1, 1.4, 2.2, "lineal")));

  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute inset-0" style={{ opacity: mundo }}>
        <MapaPitch
          instante={instanteMapa}
          zona={(w, h) => ({ x0: ZONA.margen, x1: w - ZONA.margen, y0: 340, y1: h - ZONA.margen })}
          fondo={<div className="pointer-events-none absolute inset-x-0 top-0 h-[42%] bg-gradient-to-b from-background via-background/85 to-transparent" />}
        />
      </motion.div>

      {/* la torre (y luego las pilas): capa encima del mapa, colocada por el bucle de arriba */}
      <motion.div className="pointer-events-none absolute inset-0" style={{ opacity: torre }} aria-hidden="true">
        {Array.from({ length: N }, (_, i) => (
          <div
            key={i}
            ref={(el) => {
              losas.current[i] = el;
            }}
            className="absolute top-0 left-0 will-change-transform"
          >
            <Losa parcial={i === N - 1} gris={grisPilas} />
          </div>
        ))}
      </motion.div>

      <motion.div className="absolute" style={{ left: ZONA.margen, top: 110, opacity: cifra, y: cifraY }}>
        <p className="flex items-baseline gap-8">
          <span className="text-[200px] leading-none font-semibold tracking-[-0.045em]">
            <Cifra valor={CIFRA.qro} progreso={(c) => c.rampa(0, 0, 1.2)} />
          </span>
          <span className="text-[48px] leading-tight text-muted-foreground">
            trámites por persona al año
            <br />
            <span className="font-semibold text-foreground">1.er lugar nacional</span>
          </span>
        </p>
      </motion.div>

      <motion.p className="absolute text-[112px] leading-none font-semibold tracking-[-0.03em]" style={{ left: ZONA.margen, top: 140, opacity: lema, y: lemaY }}>
        Copiar para verificar.
      </motion.p>

      <motion.div style={{ opacity: fuente }}>
        <Fuente>{FUENTE_ENCIG}</Fuente>
      </motion.div>
    </div>
  );
}

/** una hoja vista en perspectiva (losa); la parcial mide el 60 % */
function Losa({ parcial, gris }: { parcial: boolean; gris: ReturnType<typeof useValor> }) {
  const w = parcial ? LOSA.w * PARCIAL : LOSA.w;
  return (
    <div className="relative" style={{ width: LOSA.w, height: LOSA.h }}>
      <div className="absolute top-0 left-0 h-full -skew-x-[38deg] rounded-[3px] border-2 border-background bg-foreground" style={{ width: w }} />
      <motion.div className="absolute top-0 left-0 h-full -skew-x-[38deg] rounded-[3px] border-2 border-background bg-muted-foreground" style={{ width: w, opacity: gris }} />
    </div>
  );
}

export const problemaC: Escena = {
  id: "problema-c",
  momento: "problema",
  nombre: "Torre de hojas en el mapa",
  tipo: "mundo",
  beats: BEATS,
  Componente: ProblemaC,
  notas: [
    "Querétaro es primer lugar nacional: 12.6 trámites por persona al año.",
    "Pero hoy cada trámite pide los mismos documentos…",
    "…viajan por correo y se quedan en carpetas de cuatro dependencias. Copias vulnerables, trámites lentos y miedo legal a compartir datos.",
    "No son tres problemas: es un solo fallo de arquitectura. Copiar para verificar.",
  ],
};
