"use client";
/**
 * La página real `/mis-datos/` en el paso «Consultas sobre tus datos», para el arnés: el layout real
 * de la superficie del ciudadano (`MarcoMisDatos`, el del layout de `/mis-datos`) y la lista real (`TusConsultas`) con lo
 * que contesta el rastreador simulado del producto para la persona de la demo.
 *
 * Por qué no `Portal`: guarda sus pasos en el historial del navegador, pide un CAPTCHA y espera a la
 * simulación con relojes reales. El paso de la lista es de presentación y recibe todo por props.
 */
import { Clock, Flag, UserRound } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { cn } from "cn";
import { FormularioDenuncia } from "@/components/mis-datos/denuncia";
import { BOTON_PRINCIPAL } from "@/components/mis-datos/estilos";
import { MarcoMisDatos } from "@/components/mis-datos/marco";
import { Button } from "@/components/ui/button";
import { borradorNuevo } from "@/lib/rastreador/denuncia";
import { TusConsultas } from "@/components/mis-datos/tus-consultas";
import { crearSimulado, EJEMPLOS } from "@/lib/rastreador/simulado";
import { T, curpVisible } from "@/lib/rastreador/textos";
import type { ConsultaCiudadana } from "@/lib/rastreador/tipos";
import { useCuadro } from "../../motor/contexto";
import type { Cuadro } from "../../tipos";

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

// ---------------------------------------------------------------- el cierre del pitch (NO es 1:1 con el producto)

/**
 * El cierre de la demo en «Mis datos». Felipe autorizó apartarse aquí del producto para que se entienda
 * de un vistazo; el producto (`components/mis-datos/`) no se toca. Qué es real y qué es del pitch:
 *
 * - Real: el marco (`MarcoMisDatos`), la lista (`TusConsultas`) con la única fila del intento bloqueado
 *   que devuelve el rastreador simulado, y el formulario de denuncia (`FormularioDenuncia`), que es la
 *   pantalla a la que lleva «Denunciar esta consulta» en el producto.
 * - Del pitch, injertado DENTRO de los nodos reales (portales): el glifo de perfil junto a la CURP y
 *   el reloj de la fecha (que va en una pastilla, con clases) y
 *   el desplegable de la tarjeta con el botón de denunciar (el `Button` y el estilo del producto, con
 *   su texto). En el producto la fila no se despliega: abre el detalle, y el botón vive ahí.
 * - Con clases desde afuera: la página más grande (`ESCALA_INCIDENCIA`), y fuera la cuenta de
 *   consultas, el pie, «Salir», «Atrás» y «Volver al inicio»; el título de la lista, chico y en gris.
 */
export const ESCALA_INCIDENCIA = 2.3;
const COMUN = "[&_header_span+a]:hidden [&_main]:pt-8";
/** la fecha de la tarjeta, en una pastilla (el reloj se injerta dentro): se reconoce sin leerla */
const FECHA_EN_PASTILLA = "[&_li_time]:inline-flex [&_li_time]:items-center [&_li_time]:gap-1.5 [&_li_time]:rounded-full [&_li_time]:bg-muted [&_li_time]:py-1 [&_li_time]:pr-3 [&_li_time]:pl-2";
/** la lista: la barra de sesión pasa a ser el perfil (glifo + CURP, a la izquierda) */
export const SOLO_INCIDENCIA = `${COMUN} [&_h1+p]:hidden [&_ul+p]:hidden [&_p+button]:hidden [&_h1]:text-[1.125rem] [&_h1]:text-muted-foreground [&_main>div>div:first-child]:justify-start [&_main>div>div:first-child]:gap-3 [&_main>div>div:first-child>p]:text-[17px] [&_li>button>svg]:duration-300 ${FECHA_EN_PASTILLA}`;
/** con la tarjeta abierta, su chevron apunta hacia abajo */
export const INCIDENCIA_ABIERTA = "[&_li>button>svg]:rotate-90";
/** el formulario: sin la barra «Atrás / Salir» */
export const SOLO_FORMULARIO = `${COMUN} [&_main>div>div:first-child]:hidden`;

/** selectores de lo que el cursor toca en el cierre (para `usePuntos`) */
export const SEL_MIS_DATOS = { fila: "main li > button", denunciar: "[data-denunciar]" } as const;

/**
 * Pinta `children` dentro de un nodo real ya montado (el primero que cumple `selector` bajo `raiz`).
 *
 * `raiz` es el ELEMENTO (un estado puesto con ref de callback), no un `RefObject`: los efectos de un
 * hijo corren antes de que React le ponga el ref a su padre, así que con `useRef` aquí `raiz.current`
 * era `null` en el primer efecto y el injerto no aparecía nunca si nada más volvía a dispararlo (pasaba
 * al llegar al cierre con las consultas ya cargadas: sin desplegable, sin botón, sin perfil). Además se
 * observa el DOM: si el nodo destino llega después o React lo reemplaza, el injerto lo sigue.
 */
function Injerto({ raiz, selector, alInjertar, children }: { raiz: HTMLElement | null; selector: string; alInjertar?: () => void; children: ReactNode }) {
  const [nodo, setNodo] = useState<Element | null>(null);
  useLayoutEffect(() => {
    if (!raiz) return;
    const buscar = () => setNodo((previo) => (previo && previo.isConnected && raiz.contains(previo) && previo.matches(selector) ? previo : raiz.querySelector(selector)));
    buscar();
    const mo = new MutationObserver(buscar);
    mo.observe(raiz, { childList: true, subtree: true });
    return () => mo.disconnect();
  }, [raiz, selector]);
  // avisa cuando el injerto ya está en el DOM (para volver a medir lo que el cursor va a tocar)
  const aviso = useRef(alInjertar);
  aviso.current = alInjertar;
  useLayoutEffect(() => {
    if (nodo) aviso.current?.();
  }, [nodo]);
  return nodo ? createPortal(children, nodo) : null;
}

/** El desplegable de la tarjeta: crece hacia abajo con el reloj del pitch (`abre(c)` de 0 a 1). */
function Desplegable({ abre, children }: { abre: (c: Cuadro) => number; children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null);
  const dentro = useRef<HTMLDivElement>(null);
  // Excepción a «no animes height»: la tarjeta real tiene que crecer en su sitio, con su borde, y es un
  // solo nodo chico. Se escribe por ref y solo cuando cambia: mismo instante, mismo alto.
  const ultimo = useRef("");
  useCuadro((c) => {
    if (!caja.current || !dentro.current) return;
    const p = abre(c);
    const alto = `${(dentro.current.offsetHeight * p).toFixed(2)}px`;
    if (alto !== ultimo.current) {
      ultimo.current = alto;
      caja.current.style.height = alto;
    }
  });
  // el mismo tinte de la fila bloqueada (`TusConsultas`): es una sola tarjeta
  return (
    <div ref={caja} className="overflow-hidden bg-blocked/[0.045] dark:bg-blocked/[0.07]" style={{ height: 0 }}>
      <div ref={dentro} className="px-4 pt-1 pb-5 sm:px-5">
        {children}
      </div>
    </div>
  );
}

/**
 * La lista con UNA incidencia (el intento bloqueado), el perfil de la persona y la tarjeta que se
 * despliega con «Denunciar esta consulta».
 */
export function CuerpoIncidencia({ consultas, abre, alInjertar }: { consultas: ConsultaCiudadana[]; abre: (c: Cuadro) => number; alInjertar?: () => void }) {
  const [raiz, setRaiz] = useState<HTMLDivElement | null>(null);
  const lista = consultas.filter((c) => c.desenlace === "bloqueada");
  return (
    <div ref={setRaiz} className="contents">
      <MarcoMisDatos>
        <TusConsultas consultas={lista} curpMascara={curpVisible(PERSONA.curp)} onAbrir={nada} onSalir={nada} />
      </MarcoMisDatos>
      {/* el perfil: quién está viendo sus datos */}
      <Injerto raiz={raiz} selector="main > div > div:first-child">
        <span className="order-first grid size-11 shrink-0 place-items-center rounded-full bg-secondary text-brand dark:text-signal-ink">
          <UserRound className="size-6" aria-hidden="true" />
        </span>
      </Injerto>
      {/* el reloj de la pastilla de la fecha */}
      <Injerto raiz={raiz} selector="main li time">
        <Clock className="order-first size-4 shrink-0" aria-hidden="true" />
      </Injerto>
      {/* la acción, dentro de la misma tarjeta */}
      <Injerto raiz={raiz} selector="main li" alInjertar={alInjertar}>
        <Desplegable abre={abre}>
          <Button data-denunciar className={cn(BOTON_PRINCIPAL, "gap-2")}>
            <Flag className="size-5" aria-hidden="true" />
            {T.denunciar}
          </Button>
        </Desplegable>
      </Injerto>
    </div>
  );
}

/** El formulario real de denuncia de esa consulta, recién abierto: sin llenar y sin enviar. */
export function CuerpoDenuncia({ consultas }: { consultas: ConsultaCiudadana[] }) {
  const c = consultas.find((x) => x.desenlace === "bloqueada");
  const borrador = useMemo(() => (c ? borradorNuevo(c.clave) : null), [c]);
  return <MarcoMisDatos>{c && borrador ? <FormularioDenuncia consulta={c} curpMascara={curpVisible(PERSONA.curp)} borrador={borrador} onCambio={nada} onRevisar={nada} onAtras={nada} onSalir={nada} /> : null}</MarcoMisDatos>;
}
