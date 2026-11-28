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
import { DetalleConsulta } from "@/components/mis-datos/detalle-consulta";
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

/**
 * El detalle real de la consulta bloqueada (`DetalleConsulta`, el paso que abre la fila), con «No
 * reconozco esta consulta» abierto como lo abre el producto en un bloqueo: ahí vive el botón real
 * «Denunciar esta consulta». No se llena ni se envía nada.
 */
export function CuerpoDetalleBloqueada({ consultas }: { consultas: ConsultaCiudadana[] }) {
  const c = consultas.find((x) => x.desenlace === "bloqueada");
  if (!c) return <MarcoMisDatos>{null}</MarcoMisDatos>;
  return (
    <MarcoMisDatos>
      <DetalleConsulta consulta={c} curpMascara={curpVisible(PERSONA.curp)} acuse={null} conBorrador={false} onAtras={nada} onSalir={nada} onDenunciar={nada} onVerAcuse={nada} />
    </MarcoMisDatos>
  );
}

/**
 * El detalle, reducido a lo que el cierre necesita y grande (tampoco es 1:1): quién intentó preguntar
 * (el título real), el desenlace y la acción de denunciar. Con clases desde afuera se quitan la barra
 * «Atrás / Salir», «Volver al inicio», la ficha (cuándo, trámite, pregunta, fundamento), lo de acudir
 * en persona y las otras dos acciones («corregir», «aclaración»).
 */
/** un poco menos que la lista: el botón queda dentro del margen seguro */
export const ESCALA_DENUNCIA = 2.15;
export const SOLO_DENUNCIA =
  "[&_header_span+a]:hidden [&_main>div>div:first-child]:hidden [&_main_dl]:hidden [&_li+li]:hidden [&_h3+div>p]:hidden [&_h3+div>div]:hidden";
