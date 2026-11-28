"use client";
/**
 * bloqueo-d · Portal ciudadano (ui).
 *
 * La pantalla REAL «Consultas sobre tus datos» del portal `/mis-datos` (`TusConsultas`), montada en un
 * PuertoUI con sus props. Las filas salen de `proyectar()`, la misma proyección que usa el portal
 * simulado: la bitácora reducida a lo que puede ver la persona titular (nunca el sí o el no). La más
 * reciente es el intento de SEJUVE a Finanzas: «Se bloqueó: no tenía permiso. No se entregó nada.»
 * La cámara se acerca a esa fila.
 *
 * El portal trae su propio aviso («El servicio real aún no está conectado»): es cierto y se deja.
 * La pregunta sale de la lista cerrada del portal («si tienes adeudos»); el predicado interno no sale.
 */
import { motion } from "motion/react";
import { useMemo } from "react";
import { TusConsultas } from "@/components/mis-datos/tus-consultas";
import { curpVisible, ordenarConsultas } from "@/lib/rastreador/textos";
import { proyectar } from "@/lib/rastreador/simulado";
import { useValor } from "../../motor/contexto";
import { mezcla } from "../../motor/curvas";
import { ZONA, LIENZO, type Region } from "../../lienzo";
import { Camara, DATOS_PRUEBA, PuertoUI, Rotulo, entreRegiones } from "../../piezas";
import type { Cuadro, Escena } from "../../tipos";

const BEATS = [
  { dur: 1.0, hold: 1.2 }, // 0 · entra el portal con la lista
  { dur: 1.4, hold: 3 }, //   1 · la cámara se acerca a la fila bloqueada
] as const;

const BASE = { requester: "sejuve", purpose_code: "SEJUVE-JUVENTUDES-2026", officer_ref: "sejuve:op:0142" } as const;
const FUNDAMENTO = "LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II";

/** tres entradas sintéticas de bitácora con la forma que proyecta el portal */
const REGISTROS = [
  { ...BASE, custodian: "registro_civil", predicate: "edad_en_rango", tx_id: "4f2a9c1b7e0d4a6f9b3c2d1e0f8a7b6c", ts: "2026-11-27T10:42:00-06:00", subject_pseudonym: "rc:5d0c8e2a91f4", legal_basis: FUNDAMENTO, decision: "allow" },
  { ...BASE, custodian: "cea", predicate: "cuenta_activa_en_municipio", tx_id: "a81d03e6c2b94f57a0e1d9c8b7f6e5d4", ts: "2026-11-27T10:43:00-06:00", subject_pseudonym: "cea:77b1a0c4e9d2", legal_basis: FUNDAMENTO, decision: "allow" },
  { ...BASE, custodian: "finanzas", predicate: "sin_adeudos", tx_id: "c3e7f9a2d4b6481e9f0a1b2c3d4e5f60", ts: "2026-11-27T11:15:00-06:00", officer_ref: "sejuve:op:0199", subject_pseudonym: "fin:0a9e3b7c2d1f", legal_basis: null, decision: "deny" },
] as const;

const nada = () => {};

const PUERTO = { x: 420, y: ZONA.margen, w: 1080, h: 1080 - 2 * ZONA.margen } as const;
const ESCALA = 1.8;
/** la fila bloqueada (la primera de la lista), en px del lienzo; medida en la captura a t = 2 (1920×1080) */
const FILA: Region = { x: 436, y: 484, w: 1048, h: 236 };

function Portal() {
  const consultas = useMemo(() => ordenarConsultas(REGISTROS.map((r) => proyectar(r))), []);
  return <TusConsultas consultas={consultas} curpMascara={curpVisible(DATOS_PRUEBA.curp)} onAbrir={nada} onSalir={nada} />;
}

function region(c: Cuadro): Region {
  const foco: Region = { x: FILA.x - 120, y: FILA.y - 150, w: FILA.w + 240, h: (FILA.w + 240) * (9 / 16) };
  return entreRegiones(LIENZO, foco, c.rampa(1, 0, 1.4, "inOut"));
}

function BloqueoD() {
  const entra = useValor((c) => c.rampa(0, 0, 0.8));
  const entraY = useValor((c) => mezcla(30, 0, c.rampa(0, 0, 0.8)));
  const apaga = useValor((c) => 0.6 * c.rampa(1, 0.2, 1.0));
  return (
    <div className="absolute inset-0 overflow-hidden bg-background">
      <Camara region={region}>
        <motion.div className="absolute inset-0" style={{ opacity: entra, y: entraY }}>
          <div className="absolute inset-0 [mask-image:linear-gradient(to_bottom,black_88%,transparent)]">
            <PuertoUI nombre="mis-datos" x={PUERTO.x} y={PUERTO.y} ancho={PUERTO.w} alto={PUERTO.h} escala={ESCALA} className="rounded-[28px]" claseContenido="px-2 pt-2">
              <Portal />
            </PuertoUI>
          </div>
          {/* todo menos la fila bloqueada se apaga: la misma pantalla, sin redibujar nada */}
          <motion.div className="pointer-events-none absolute inset-x-0 top-0 bg-background" style={{ height: FILA.y, opacity: apaga }} />
          <motion.div className="pointer-events-none absolute inset-x-0 bottom-0 bg-background" style={{ top: FILA.y + FILA.h, opacity: apaga }} />
        </motion.div>
      </Camara>
      <Rotulo />
    </div>
  );
}

export const bloqueoD: Escena = {
  id: "bloqueo-d",
  momento: "bloqueo",
  nombre: "Portal ciudadano",
  tipo: "ui",
  beats: BEATS,
  Componente: BloqueoD,
  notas: [
    "Y la persona lo puede ver: en su portal aparece quién consultó sus datos…",
    "(clic) …y el intento de Finanzas: se bloqueó, no se entregó nada. Quedó en las bitácoras.",
  ],
};
