"use client";
/**
 * problema-b · De los ataques a las copias (datos).
 *
 * Arranca en el MISMO cuadro en que termina `gancho-a`: el contador gigante de intentos de ciberataque,
 * corriendo, con su leyenda y su marca. En `/pitch/` el paso de una escena a otra es un corte (ver
 * `presentacion/secuencia.ts`, `CORTES`) y no se nota.
 *
 * 0 · la leyenda y la marca se retiran, la cifra se detiene y cada dígito se voltea como una ficha: su
 *     reverso es una hoja. Queda una fila de documentos donde estaba el número.
 * 1 · aparecen «Hoy» y las cuatro dependencias de la demo; de cada documento sale una copia hacia cada
 *     carpeta (la última tanda son los originales).
 * 2 · arriba, donde estuvo el contador y con su misma tipografía, entra el 0 de ARCO; «Copiar» se tacha.
 *
 * Es un paso de metáfora, no una equivalencia: la cifra se detiene y pierde su leyenda ANTES de
 * voltearse, las hojas son unas cuantas (una por dígito) y ninguna lleva número. En pantalla nunca hay
 * una cifra de documentos: no existe ese dato («nadie lo sabe»).
 */
import { motion } from "motion/react";
import { useRef } from "react";
import { useCuadro, useValor } from "../../motor/contexto";
import { CURVAS, clamp01, mezcla } from "../../motor/curvas";
import { lineaDeTiempo } from "../../motor/reloj";
import { ZONA } from "../../lienzo";
import { Contador, Fuente, formatoCifra, valorContador } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { A_LOS_5, FUENTE, MARCA_S, TASA } from "../gancho/comun";
import { ganchoA } from "../gancho/gancho-a";
import { Carpeta, FrenteCarpeta, Hoja } from "./comun";

const BEATS = [
  { dur: 2.6, hold: 8 }, // 0 · el contador se detiene y sus dígitos se voltean: documentos
  { dur: 2.9, hold: 5 }, // 1 · «Hoy»: una copia de cada documento a cada una de las cuatro dependencias
  { dur: 1.6, hold: 3 }, // 2 · ARCO · 0 documentos copiados, y «Copiar» se tacha
] as const;

/* ---- la cifra: idéntica a la de gancho-a (misma clase, misma caja, mismo reloj) ---- */

const CLASE_CIFRA = "text-[260px] leading-none font-semibold tracking-[-0.04em]";
const CIFRA_Y = 300;
/** avance de un dígito tabular y de la coma con esa clase, en px del lienzo (Geist 600 a 260 px, medido por CDP) */
const AVANCE = { digito: 151.85, coma: 48 } as const;
/** el espaciado negativo va DESPUÉS de cada glifo: el centro óptico queda 5.2 px a la derecha del de su caja */
const SESGO = 5.2;
/** centro vertical de las cifras (altura de mayúsculas de Geist: 338 a 522 px) */
const CENTRO_Y = 430;
/** caracteres que caben: 99,999,999 (2 h 42 min de contador) */
const CASILLAS = 10;
const MAX_HOJAS = 8;

/** segundos de contador con que arranca suelta, en el laboratorio: los que `gancho-a` lleva al terminar */
const S_SUELTA = (() => {
  const l = lineaDeTiempo(ganchoA.beats);
  return l[l.length - 1] - l[1];
})();

/** la cifra corre este rato más (el empalme no se nota) y se detiene */
const T_PARA = 0.7;
const T_VOLTEA = 0.95;
const PASO_VOLTEA = 0.09;
const DUR_VOLTEA = 0.55;
const T_ASIENTA = [1.85, 2.5] as const;

/** el 0 de ARCO entra más arriba que el contador: debajo quedan las carpetas de «Hoy» y el remate */
const CERO_Y = 180;

/* ---- las hojas ---- */

const HOJA = { ancho: 140, alto: 182 } as const;
/** paso de la fila ya asentada (sin el hueco de la coma) */
const PASO_FILA = 178;

/* ---- «Hoy»: las cuatro dependencias de la demo ---- */

const DEPENDENCIAS = ["SEJUVE", "Registro Civil", "CEA", "Secretaría de Finanzas"] as const;
const CARPETA = { ancho: 264, alto: Math.round(264 * 0.74), y: 592, paso: 328 } as const;
const carpetaX = (k: number) => ZONA.ancho / 2 + (k - 1.5) * CARPETA.paso;
const HOJA_DENTRO = 84;
const T_TANDA = 0.5;
const PASO_TANDA = 0.4;
const PASO_HOJA = 0.035;
const VUELO = 0.95;

interface Fila {
  /** centro de cada dígito en el lienzo, tal como lo pinta la cifra */
  digitos: number[];
  /** centro de cada hoja con la fila ya asentada */
  fila: number[];
}

/** dónde cae cada dígito de `txt` (centrado en el lienzo, como el contador del gancho) */
function geometria(txt: string): Fila {
  let ancho = 0;
  for (const ch of txt) ancho += ch === "," ? AVANCE.coma : AVANCE.digito;
  let x = (ZONA.ancho - ancho) / 2;
  const digitos: number[] = [];
  for (const ch of txt) {
    if (ch === ",") x += AVANCE.coma;
    else {
      digitos.push(x + AVANCE.digito / 2 + SESGO);
      x += AVANCE.digito;
    }
  }
  const n = digitos.length;
  return { digitos, fila: digitos.map((_, i) => ZONA.ancho / 2 + (i - (n - 1) / 2) * PASO_FILA) };
}

/** segundos de contador en este cuadro: el reloj compartido de `/pitch/` hasta que se detiene */
function useSegundos() {
  const fijo = useRef<number | null>(null);
  return (c: Cuadro): number => {
    const d = c.desde(0) ?? 0;
    const para = c.reducido ? 0 : T_PARA;
    // suelta (laboratorio): la cifra con que termina el gancho, determinista
    if (!c.presentacion || c.pitch === null) return S_SUELTA + Math.min(d, para);
    if (c.congelado) return Math.max(0, c.pitch - Math.max(0, d - para));
    if (d < para) {
      fijo.current = null;
      return c.pitch;
    }
    // el instante exacto en que se detuvo se anota una vez: restar dos relojes por cuadro haría temblar la cifra
    fijo.current ??= Math.max(0, c.pitch - (d - para));
    return fijo.current;
  };
}

function ProblemaB() {
  const segundos = useSegundos();
  const casillas = useRef<(HTMLSpanElement | null)[]>([]);
  const hojas = useRef<(HTMLDivElement | null)[]>([]);
  const corrida = useRef<HTMLDivElement>(null);
  const fichas = useRef<HTMLSpanElement>(null);
  const ultimo = useRef("");
  const geo = useRef<Fila>({ digitos: [], fila: [] });

  useCuadro((c) => {
    const txt = formatoCifra(valorContador(TASA, segundos(c)));
    if (txt !== ultimo.current) {
      ultimo.current = txt;
      geo.current = geometria(txt);
      casillas.current.forEach((el, j) => {
        if (!el) return;
        const ch = txt[j] ?? "";
        el.textContent = ch;
        el.style.display = ch ? "" : "none";
      });
    }
    // mientras corre es el `Contador` del gancho, el mismo nodo de texto: al voltearse entran las fichas
    const volteando = c.en(0) >= T_VOLTEA;
    if (corrida.current) corrida.current.style.visibility = volteando ? "hidden" : "visible";
    if (fichas.current) fichas.current.style.visibility = volteando ? "visible" : "hidden";
    const { digitos, fila } = geo.current;
    const n = Math.min(digitos.length, MAX_HOJAS);
    const asienta = c.rampa(0, T_ASIENTA[0], T_ASIENTA[1], "inOut");
    const coma = 1 - c.rampa(0, T_VOLTEA, T_VOLTEA + 0.3, "lineal");

    // cada dígito se voltea: se cierra sobre su eje y lo que se abre es una hoja
    let i = 0;
    const giro: number[] = [];
    casillas.current.forEach((el, j) => {
      if (!el || j >= txt.length) return;
      if (txt[j] === ",") {
        el.style.opacity = String(coma);
        el.style.transform = "";
        return;
      }
      const f = c.rampa(0, T_VOLTEA + i * PASO_VOLTEA, T_VOLTEA + i * PASO_VOLTEA + DUR_VOLTEA, "lineal");
      giro[i] = f;
      const cierra = 1 - CURVAS.in(clamp01(f / 0.45));
      el.style.transform = `scaleX(${cierra})`;
      el.style.opacity = f >= 0.45 ? "0" : "1";
      i++;
    });

    const off = n > 1 ? Math.min(28, (CARPETA.ancho - 48 - HOJA_DENTRO) / (n - 1)) : 0;
    hojas.current.forEach((el, idx) => {
      if (!el) return;
      const k = Math.floor(idx / MAX_HOJAS); // tanda = carpeta de destino; la última son los originales
      const h = idx % MAX_HOJAS;
      if (h >= n) {
        el.style.opacity = "0";
        return;
      }
      const abre = CURVAS.out(clamp01(((giro[h] ?? 0) - 0.45) / 0.55));
      const t0 = T_TANDA + k * PASO_TANDA + h * PASO_HOJA;
      const u = c.rampa(1, t0, t0 + VUELO, "lineal");
      const original = k === DEPENDENCIAS.length - 1;
      // la copia sale de debajo de su original en el instante en que despega
      el.style.opacity = String(original ? (abre > 0 ? 1 : 0) : c.rampa(1, t0, t0 + 0.08, "lineal"));
      const x0 = mezcla(digitos[h], fila[h], asienta);
      const centro = h - (n - 1) / 2;
      const x1 = carpetaX(k) + centro * off;
      const y1 = CARPETA.y + 42 + (h % 2) * 6;
      const x = mezcla(x0, x1, CURVAS.inOut(u));
      const y = mezcla(CENTRO_Y, y1, CURVAS.in(u)) - Math.sin(u * Math.PI) * 44;
      const s = mezcla(1, HOJA_DENTRO / HOJA.ancho, CURVAS.inOut(u));
      const r = centro * 3 * CURVAS.inOut(u);
      el.style.transform = `translate(${x - HOJA.ancho / 2}px, ${y - HOJA.alto / 2}px) rotate(${r}deg) scale(${s * abre}, ${s})`;
    });
  });

  const sale = useValor((c) => 1 - c.rampa(0, 0, 0.5, "lineal"));
  const saleY = useValor((c) => mezcla(0, 14, c.rampa(0, 0, 0.5, "in")));
  const hoy = useValor((c) => c.rampa(1, 0, 0.5));
  const hoyY = useValor((c) => mezcla(28, 0, c.rampa(1, 0, 0.6)));
  const arco = useValor((c) => c.rampa(2, 0, 0.7));
  const arcoY = useValor((c) => mezcla(24, 0, c.rampa(2, 0, 0.7)));
  const lema = useValor((c) => c.rampa(2, 0.35, 0.95));
  const tacha = useValor((c) => c.rampa(2, 0.85, 1.45, "inOut"));
  const copiarO = useValor((c) => 1 - 0.55 * c.rampa(2, 1.0, 1.55, "lineal"));

  return (
    <div className="absolute inset-0 bg-background">
      {/* el contador, como lo deja gancho-a */}
      <div ref={corrida} className="absolute inset-x-0 flex flex-col items-center" style={{ top: CIFRA_Y }}>
        <Contador tasa={TASA} desde={segundos} className={CLASE_CIFRA} />
      </div>
      <div className="absolute inset-x-0 flex flex-col items-center" style={{ top: CIFRA_Y }}>
        <span ref={fichas} className={`tabular-nums ${CLASE_CIFRA}`} style={{ visibility: "hidden" }} aria-hidden="true">
          {Array.from({ length: CASILLAS }, (_, j) => (
            <span
              key={j}
              ref={(el) => {
                casillas.current[j] = el;
              }}
              className="inline-block"
              style={{ transformOrigin: `calc(50% + ${SESGO}px) 50%` }}
            />
          ))}
        </span>
      </div>
      <motion.p className="absolute inset-x-0 top-[600px] text-center text-[44px] text-muted-foreground" style={{ opacity: sale, y: saleY }}>
        intentos de ciberataque en México
      </motion.p>
      <motion.p className="absolute inset-x-0 top-[690px] text-center font-mono text-[40px] text-foreground" style={{ opacity: sale, y: saleY }}>
        {A_LOS_5} <span className="text-signal">cada {MARCA_S} segundos</span>
      </motion.p>
      <motion.div style={{ opacity: sale }}>
        <Fuente>{FUENTE}</Fuente>
      </motion.div>

      {/* Hoy: las cuatro dependencias; las hojas pasan entre el fondo y el frente de cada carpeta */}
      <motion.div className="absolute inset-0" style={{ opacity: hoy, y: hoyY }}>
        <p className="absolute text-[72px] leading-none font-semibold" style={{ left: ZONA.margen, top: CARPETA.y + CARPETA.alto / 2 - 28 }}>
          Hoy
        </p>
        {DEPENDENCIAS.map((d, k) => (
          <div key={d} className="absolute" style={{ left: carpetaX(k) - CARPETA.ancho / 2, top: CARPETA.y }}>
            <Carpeta ancho={CARPETA.ancho} />
          </div>
        ))}
      </motion.div>
      {Array.from({ length: DEPENDENCIAS.length * MAX_HOJAS }, (_, idx) => (
        <div
          key={idx}
          ref={(el) => {
            hojas.current[idx] = el;
          }}
          className="absolute top-0 left-0 opacity-0"
          style={{ width: HOJA.ancho, height: HOJA.alto }}
        >
          <Hoja ancho={HOJA.ancho} borde />
        </div>
      ))}
      <motion.div className="absolute inset-0" style={{ opacity: hoy, y: hoyY }}>
        {DEPENDENCIAS.map((d, k) => (
          <div key={d} className="absolute" style={{ left: carpetaX(k) - CARPETA.ancho / 2, top: CARPETA.y, width: CARPETA.ancho, height: CARPETA.alto }}>
            <FrenteCarpeta ancho={CARPETA.ancho} />
            {/* el nombre, centrado en el frente; «Secretaría de Finanzas» va en dos renglones */}
            <p className="absolute inset-x-4 flex items-center justify-center text-center text-[30px] leading-[1.08] font-medium text-balance" style={{ top: CARPETA.alto * 0.47, bottom: CARPETA.alto * 0.07 }}>
              {d}
            </p>
          </div>
        ))}
      </motion.div>

      {/* ARCO · 0, donde estuvo el contador y con su misma tipografía */}
      <motion.div className="absolute inset-0" style={{ opacity: arco, y: arcoY }}>
        <p className="absolute text-[72px] leading-none font-semibold" style={{ left: ZONA.margen, top: CERO_Y + (CENTRO_Y - CIFRA_Y) - 36 }}>
          ARCO
        </p>
        <p className={`absolute inset-x-0 text-center tabular-nums ${CLASE_CIFRA}`} style={{ top: CERO_Y }}>
          0
        </p>
        <p className="absolute inset-x-0 text-center text-[44px] leading-none text-muted-foreground" style={{ top: CERO_Y + 256 }}>
          documentos copiados
        </p>
      </motion.div>

      {/* el remate; «Copiar» se tacha */}
      <motion.p className="absolute inset-x-0 text-center text-[64px] leading-none font-semibold tracking-[-0.02em]" style={{ top: 872, opacity: lema }}>
        <span className="relative inline-block">
          <motion.span style={{ opacity: copiarO }}>Copiar</motion.span>
          <motion.span className="absolute top-1/2 -right-2 -left-2 h-[7px] origin-left rounded-full bg-foreground" style={{ scaleX: tacha }} aria-hidden="true" />
        </span>{" "}
        para verificar
      </motion.p>
    </div>
  );
}

export const problemaB: Escena = {
  id: "problema-b",
  momento: "problema",
  nombre: "De los ataques a las copias",
  tipo: "datos",
  beats: BEATS,
  Componente: ProblemaB,
  notas: [
    "Y aun así, para inscribirnos a este hackathon, los cinco subimos identificación oficial, CURP y comprobante de domicilio en un PDF. Una pregunta: ¿cuántas copias de sus documentos tiene hoy el gobierno del estado? Nadie lo sabe. Y cada copia es una fuga esperando ocurrir.",
    "Hoy cada trámite pide los mismos documentos: viajan por correo y se quedan en carpetas de cuatro dependencias. Copias vulnerables, trámites lentos y miedo legal a compartir datos.",
    "No son tres problemas: es un solo fallo de arquitectura. Copiar para verificar.",
  ],
};
