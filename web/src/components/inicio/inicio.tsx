"use client";
/**
 * Página de inicio, enfoque "territorio": toda la página ocurre sobre el mapa de Querétaro, fijo
 * detrás. Es la MISMA maqueta neon del acceso (`@/components/mapa`): ciudad, pines, rótulos y arcos,
 * con dos opciones del motor encendidas: el reloj lo gobierna el scroll por checkpoints (cada sección
 * ancla un momento del guion; al entrar la sección, la animación corre sola hasta ese momento, sin
 * importar cuánto se desplace) y el plano general limpio (arriba solo se ve
 * el mapa; pines y rótulos salen cuando la cámara baja a la capital).
 *
 * En escritorio "Hoy", "Qué es ARCO" y el cierre llevan, a la derecha, la escena del pitch que cuenta lo
 * mismo (escena-pitch.tsx: problema-b, que-es-c y valor-h, montadas del pitch, sin copiarlas).
 *
 * Arriba, el estado completo respirando (inicio y "hoy"); al llegar a "qué es ARCO" la cámara entra
 * a la capital como en el acceso y corre la consulta a Registro Civil hasta su sí firmado; después, la
 * consulta a Finanzas bloqueada y el resumen (lo que deja y el cierre). Con movimiento reducido cada sección tiene su encuadre fijo, sin animación.
 *
 * Nada de esto pasa por el estado de React: el scroll va al conductor por un listener pasivo.
 */
import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { ATRIBUCION, Diorama, MOMENTOS, crearConductor, usarScroll, type Caja2 } from "@/components/mapa";
import { Cabecera } from "./cabecera";
import { ScrollProgress } from "@/components/magic/scroll-progress";
import { MomentoArco, MomentoBloqueo, MomentoCierre, MomentoDeja, MomentoHoy, MomentoInicio } from "./momentos";
import { Pie } from "./pie";

/**
 * Secciones y el momento del guion que ancla cada una. En celular el mapa se encuadra en la mitad de
 * arriba y el texto queda en la de abajo cuando la sección está en su sitio (centrada en la ventana);
 * en escritorio el texto va a la izquierda y el mapa se encuadra a la derecha.
 */
const TEXTO_ABAJO = "min-h-[120svh] pt-[56svh] pb-[12svh] lg:py-28";
/**
 * Sección donde manda el contenido: ocupa todo el ancho y atenúa el mapa con su propio fondo, que entra
 * y sale con el scroll (un degradado de la sección, sin JavaScript). El mapa sigue detrás, en segundo plano.
 * En claro el velo es más cerrado: la maqueta del mapa puede ser oscura también en ese tema.
 */
const VELO = "[--velo:97%] dark:[--velo:96%] [background:linear-gradient(to_bottom,transparent,color-mix(in_oklab,var(--background)_var(--velo),transparent)_24%,color-mix(in_oklab,var(--background)_var(--velo),transparent)_76%,transparent)]";
/** el mismo velo solo en escritorio (literal: Tailwind no arma clases en tiempo de ejecución) */
const VELO_LG = "lg:[--velo:97%] lg:dark:[--velo:96%] lg:[background:linear-gradient(to_bottom,transparent,color-mix(in_oklab,var(--background)_var(--velo),transparent)_24%,color-mix(in_oklab,var(--background)_var(--velo),transparent)_76%,transparent)]";
const CONTENIDO = `min-h-[120svh] py-[18svh] ${VELO}`;
/**
 * "Hoy" va pegada al hero en escritorio: el mapa no cambia entre las dos (mismo instante del guion), así
 * que no hace falta recorrido de scroll entre ellas. Sin alto mínimo y con el contenido arriba.
 */
const TRAS_HERO = `min-h-[120svh] py-[18svh] lg:min-h-0 lg:items-start lg:pt-[2svh] lg:pb-[20svh] ${VELO}`;
const SECCIONES = [
  { id: "inicio", Momento: MomentoInicio, ancla: MOMENTOS.estado, alto: "min-h-svh pt-[50svh] pb-[4svh] lg:py-28", ancho: false },
  { id: "hoy", Momento: MomentoHoy, ancla: MOMENTOS.estado, alto: TRAS_HERO, ancho: true },
  { id: "arco", Momento: MomentoArco, ancla: MOMENTOS.firmado, alto: `${TEXTO_ABAJO} ${VELO_LG}`, ancho: true },
  { id: "bloqueo", Momento: MomentoBloqueo, ancla: MOMENTOS.bloqueo, alto: TEXTO_ABAJO, ancho: false },
  { id: "deja", Momento: MomentoDeja, ancla: MOMENTOS.resumen, alto: CONTENIDO, ancho: true },
  { id: "cierre", Momento: MomentoCierre, ancla: MOMENTOS.resumen, alto: CONTENIDO, ancho: true },
] as const;

const ANCLAS = SECCIONES.map((s) => s.ancla);

/**
 * Zona segura del mapa: lo que no tapa el texto. Escritorio: a la derecha de la columna de texto
 * (mismo cálculo que sus clases: margen clamp(2rem,5vw,6rem) + max(40 %, 30rem)). Celular: la mitad
 * de arriba, bajo la cabecera.
 */
function zonaSegura(_: HTMLElement, w: number, h: number): Caja2 {
  const lado = Math.max(16, Math.min(72, w * 0.036));
  if (w >= 1024) {
    const columna = Math.min(96, Math.max(32, w * 0.05)) + Math.max(w * 0.4, 480);
    return { x0: Math.max(w * 0.47, columna + 32), x1: w - lado, y0: 88, y1: h - 28 };
  }
  return { x0: lado, x1: w - lado, y0: 76, y1: Math.round(h * 0.5) };
}

/** En escritorio la página se queda en cada sección (imán de checkpoints); en celular el scroll es libre. */
const CHECKPOINTS = { checkpoints: true } as const;

/** En escritorio el estado llena el alto libre arriba (plano general más cerca); en celular, el de siempre. */
const planoGeneral = (w: number) => (w >= 1024 ? 1.22 : 1);

/**
 * Velo del tema claro sobre la maqueta (que es oscura en los dos temas): fondo sólido hasta `solido` %
 * y luego una caída en curva. Un degradado lineal de blanco a la maqueta deja una banda gris ancha.
 */
function veloClaro(hacia: string, solido: number) {
  const paso = (100 - solido) / 5;
  const alfa = [100, 86, 60, 32, 12, 0];
  const paradas = alfa.map((a, i) => `color-mix(in oklab, var(--background) ${a}%, transparent) ${solido + paso * i}%`);
  return `linear-gradient(${hacia}, ${paradas.join(", ")})`;
}

/**
 * Tema: oscuro por defecto en el inicio (`?tema=claro|oscuro` lo fuerza; el script de layout.tsx lo
 * pone antes de pintar). Al salir de la página se devuelve el del sistema, para que el acceso no herede
 * el oscuro forzado en una navegación del lado del cliente.
 */
function useTemaInicio() {
  useLayoutEffect(() => {
    const html = document.documentElement;
    const q = new URLSearchParams(window.location.search).get("tema");
    html.classList.toggle("dark", q ? q === "oscuro" : true);
    return () => {
      const q2 = new URLSearchParams(window.location.search).get("tema");
      html.classList.toggle("dark", q2 ? q2 === "oscuro" : matchMedia("(prefers-color-scheme: dark)").matches);
    };
  }, []);
}

export function Inicio() {
  useTemaInicio();
  const secciones = useRef<(HTMLElement | null)[]>([]);
  const conductor = useMemo(() => crearConductor(ANCLAS), []);
  usarScroll(conductor, secciones, CHECKPOINTS);
  const zona = useCallback(zonaSegura, []);

  return (
    <div className="relative overflow-x-clip bg-background">
      <div className="fixed inset-x-0 top-0 z-0 h-lvh" aria-hidden="true" inert>
        <Diorama
          zonaSegura={zona}
          conductor={conductor}
          planoLimpio
          planoGeneral={planoGeneral}
          fondo={
            <>
              {/* contraste para la columna de texto (escritorio) y bruma hacia el horizonte */}
              <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[58%] bg-gradient-to-r from-background via-background/70 to-transparent dark:lg:block" />
              <div className="pointer-events-none absolute inset-x-0 top-0 hidden h-[26%] bg-gradient-to-b from-background via-background/50 to-transparent dark:block" />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-[45%] bg-gradient-to-t from-background via-background/70 to-transparent dark:block dark:lg:hidden" />
              {/* tema claro: la maqueta sigue oscura, así que el velo es sólido bajo el texto y se desvanece en curva */}
              <div className="pointer-events-none absolute inset-y-0 left-0 hidden w-[60%] lg:block dark:hidden" style={{ backgroundImage: veloClaro("to right", 62) }} />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-[24%] dark:hidden" style={{ backgroundImage: veloClaro("to bottom", 35) }} />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[58%] lg:hidden dark:hidden" style={{ backgroundImage: veloClaro("to top", 62) }} />
            </>
          }
        />
      </div>
      <p className="pointer-events-none fixed right-4 bottom-3 z-[1] inline-flex items-center gap-1.5 text-xs text-muted-foreground lg:text-white/55 md:right-8 md:bottom-5 md:text-sm">
        <span className="size-1.5 rounded-full border border-current" aria-hidden="true" />
        Simulación
      </p>

      <ScrollProgress aria-hidden className="h-0.5 bg-brand bg-none dark:bg-signal" />
      <div className="fixed inset-x-0 top-0 z-20">
        <Cabecera />
      </div>

      <main className="relative z-10">
        {SECCIONES.map(({ id, Momento, alto, ancho }, i) => (
          <section
            key={id}
            id={id}
            ref={(el) => {
              secciones.current[i] = el;
            }}
            className={`flex ${alto} items-center px-5 sm:px-8 lg:px-[clamp(2rem,5vw,6rem)]`}
          >
            <div className={ancho ? "w-full" : "w-full lg:w-[40%] lg:min-w-[30rem]"}>
              <Momento />
            </div>
          </section>
        ))}
      </main>

      <div className="relative z-10">
        <Pie atribucion={ATRIBUCION} />
      </div>
    </div>
  );
}
