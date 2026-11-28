"use client";
/**
 * tamper-c · Terminal con el borrado (ui).
 *
 * Una terminal a tamaño de sala: alguien con acceso a la base de SEJUVE borra la entrada del rechazo con
 * SQL (la tabla real es `log`, en `data/sejuve/audit.db`; no «audit») y después corre `python verify.py`.
 * La salida es la que imprime el `verify.py` del repo sobre una bitácora con la misma forma: se comprobó
 * corriéndolo (`bitacora.test.ts` fija esas líneas y `salidaVerifyPy` las recalcula). Al final se apaga
 * lo que está en orden y queda lo que lo delata: la cadena, la conciliación y el testigo.
 *
 * Se borra la 22 cuando ya hay entradas después (la 23 y la 24): por eso BREAK en la 23.
 */
import { motion } from "motion/react";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { Rotulo, Tecleo, duracionTecleo } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";
import { SEQ, salidaVerifyPy, sinEntrada } from "./bitacora";

const BORRA = `sqlite3 data/sejuve/audit.db "DELETE FROM log WHERE seq = ${SEQ.rechazo};"`;
const VERIFICA = "python verify.py";
const SALIDA = salidaVerifyPy(sinEntrada(SEQ.rechazo));
const CPS = 30;

const BEATS = [
  { dur: 0.6, hold: 0.6 }, //                                  0 · la terminal
  { dur: duracionTecleo(BORRA, CPS) + 0.3, hold: 0.8 }, //     1 · se teclea el borrado
  { dur: duracionTecleo(VERIFICA, CPS) + 0.4 + SALIDA.length * 0.14 }, // 2 · verify.py y su salida (encadena)
  { dur: 0.8, hold: 1.5 }, //                                  3 · queda lo que lo delata; pausa para leer
] as const;

const T_SALIDA = duracionTecleo(VERIFICA, CPS) + 0.35;
const delata = (l: string) => !l.startsWith("[OK");

function Linea({ texto, i }: { texto: string; i: number }) {
  const o = useValor((c) => {
    const aparece = c.p(2) > 0 && c.en(2) >= T_SALIDA + i * 0.14 ? 1 : 0;
    return aparece * (delata(texto) ? 1 : mezcla(1, 0.32, c.rampa(3, 0, 0.6)));
  });
  const marca = useValor((c) => (delata(texto) ? c.rampa(3, 0.1, 0.6) : 0));
  const [etq, ...resto] = [texto.slice(0, 7), texto.slice(7)];
  return (
    <motion.p className="relative whitespace-pre" style={{ opacity: o }}>
      <motion.span className="absolute -inset-x-4 inset-y-0 rounded-md bg-foreground/12" style={{ opacity: marca }} aria-hidden="true" />
      <span className={`relative ${delata(texto) ? "font-semibold" : ""}`}>{etq}</span>
      <span className="relative">{resto.join("")}</span>
    </motion.p>
  );
}

function TamperC() {
  const entra = useValor((c) => c.rampa(0, 0, 0.6));
  const entraY = useValor((c) => mezcla(16, 0, c.rampa(0, 0, 0.6)));
  const segunda = useValor((c) => (c.p(2) > 0 ? 1 : 0));
  return (
    <div className="absolute inset-0 bg-background">
      <motion.div className="absolute overflow-hidden rounded-[24px] border-2 border-border bg-card" style={{ left: 96, top: 200, width: 1728, height: 580, opacity: entra, y: entraY }}>
        <div className="space-y-3 px-12 py-12 font-mono text-[38px] leading-snug">
          <p className="whitespace-pre">
            <span className="text-muted-foreground">$ </span>
            <Tecleo texto={BORRA} cps={CPS} tiempo={(c: Cuadro) => (c.p(2) > 0 ? 99 : c.en(1))} caret={false} />
          </p>
          <motion.p className="whitespace-pre" style={{ opacity: segunda }}>
            <span className="text-muted-foreground">$ </span>
            <Tecleo texto={VERIFICA} cps={CPS} tiempo={(c: Cuadro) => (c.p(3) > 0 ? 99 : c.en(2))} caret={false} />
          </motion.p>
          <div className="space-y-1 pt-2">
            {SALIDA.map((l, i) => (
              <Linea key={l} texto={l} i={i} />
            ))}
          </div>
        </div>
      </motion.div>
      <Rotulo />
    </div>
  );
}

export const tamperC: Escena = {
  id: "tamper-c",
  momento: "tamper",
  nombre: "Terminal con el borrado",
  tipo: "ui",
  beats: BEATS,
  Componente: TamperC,
  notas: [
    "¿Y si alguien intenta borrar ese registro?",
    "(clic) Entra directo a la base de SEJUVE y lo borra.",
    "En cuanto se verifica…",
    "…la cadena se rompe, la bitácora de la otra dependencia no coincide y el testigo externo ya no la encuentra. (1.5 s de silencio)",
  ],
};
