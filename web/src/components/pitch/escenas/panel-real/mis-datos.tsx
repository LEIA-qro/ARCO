"use client";
/**
 * La página real `/mis-datos/` en el paso «Consultas sobre tus datos», para el arnés: el layout real
 * de la superficie del ciudadano (`MarcoMisDatos`, el del layout de `/mis-datos`) y la lista real (`TusConsultas`) con lo
 * que contesta el rastreador simulado del producto para la persona de la demo.
 *
 * Por qué no `Portal`: guarda sus pasos en el historial del navegador, pide un CAPTCHA y espera a la
 * simulación con relojes reales. El paso de la lista es de presentación y recibe todo por props.
 */
import { useEffect, useState } from "react";
import { MarcoMisDatos } from "@/components/mis-datos/marco";
import { TusConsultas } from "@/components/mis-datos/tus-consultas";
import { crearSimulado, EJEMPLOS } from "@/lib/rastreador/simulado";
import { curpVisible } from "@/lib/rastreador/textos";
import type { ConsultaCiudadana } from "@/lib/rastreador/tipos";

const nada = () => {};
/** la persona elegible de la demo: dos consultas atendidas y un intento bloqueado en su historial */
const PERSONA = EJEMPLOS.conBloqueo;
/** el layout del portal mide con `dvh` (ventana real): aquí la ventana es la caja del puerto */
export const ALTO_MIS_DATOS = "[&>div:first-child]:min-h-full";

/** las consultas que el rastreador simulado del producto devuelve para esa persona (sin espera) */
export function useConsultasDeLaPersona(): ConsultaCiudadana[] {
  const [consultas, setConsultas] = useState<ConsultaCiudadana[]>([]);
  useEffect(() => {
    let vivo = true;
    void crearSimulado({ latenciaMs: 0 })({ curp: PERSONA.curp, folio: PERSONA.folio }).then((c) => vivo && setConsultas(c));
    return () => {
      vivo = false;
    };
  }, []);
  return consultas;
}

/**
 * `soloBloqueada`: de lo que devuelve el rastreador, solo el intento bloqueado (el remate de la demo).
 * Las consultas atendidas ya se vieron en Verificar como los dos «sí».
 */
export function CuerpoMisDatos({ consultas, soloBloqueada = false }: { consultas: ConsultaCiudadana[]; soloBloqueada?: boolean }) {
  const lista = soloBloqueada ? consultas.filter((c) => c.desenlace === "bloqueada") : consultas;
  return (
    <MarcoMisDatos>
      <TusConsultas consultas={lista} curpMascara={curpVisible(PERSONA.curp)} onAbrir={nada} onSalir={nada} />
    </MarcoMisDatos>
  );
}

/**
 * El cierre del pitch: UNA incidencia, grande. Felipe autorizó apartarse aquí del 1:1 con el producto:
 * la página real se monta más grande (`ESCALA_INCIDENCIA`, una ventana de 800×450) y, con clases desde
 * afuera, se le quita lo que no es la incidencia: la cuenta («1 consulta, de la más reciente…»), el
 * pie («Abre una consulta…»), «Salir» y «Volver al inicio»; el título baja de tamaño para no competir con la fila. La fila
 * es el componente real con su contenido real.
 */
export const ESCALA_INCIDENCIA = 2.4;
export const SOLO_INCIDENCIA = "[&_h1+p]:hidden [&_ul+p]:hidden [&_p+button]:hidden [&_header_span+a]:hidden [&_h1]:text-[1.125rem] [&_h1]:text-muted-foreground";
