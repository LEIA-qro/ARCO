"use client";
/**
 * Arnés para montar una PÁGINA real del producto, completa, dentro del lienzo del pitch: el shell del
 * panel (barra lateral, encabezado, chip de identidad, guarda) y adentro la vista, como si fuera una
 * captura de la app en una ventana de `1920/escala × 1080/escala` px (escala 1.5 = 1280×720).
 *
 * Qué le da a los componentes reales, sin tocar nada global de la pestaña:
 * - **Sesión**: `SesionInyectada` (lib/sesion). `useSesion()` devuelve la del guion; la de la pestaña
 *   (sessionStorage, token) ni se lee ni se escribe. `SESION_FUNCIONARIA` es la operadora de SEJUVE
 *   tal como sale del login real (rol, programas y menú de la matriz de permisos).
 * - **Ruta**: los contextos de `next/navigation`. `usePathname()` devuelve `ruta` (título del
 *   encabezado, activo del menú y guarda salen de ahí), `useSearchParams()` va vacío y `useRouter()`
 *   es uno que no navega: nada de lo montado puede sacar al pitch de su página.
 * - **Barra lateral**: `barra` (expandida o colapsada) la fija el guion; el shell no lee ni guarda la
 *   preferencia del navegador (`PanelShell barra`).
 * - **Alto de ventana**: el shell usa `svh` (la ventana real). Aquí se ata a la caja del puerto.
 * - **Eventos**: el shell se suscribe al almacén de eventos del panel (alertas). El arnés apaga su
 *   tráfico de fondo mientras está montado y lo restaura al salir. Una vista que PINTE eventos
 *   (bitácora, evidencia) no debe leer ese almacén: pásale los eventos del guion por props.
 * - **Ventanas flotantes**: `flotante(contenedor)` monta diálogos y hojas dentro de la página
 *   escalada (p. ej. `ReceiptSheet contenedor`), no en `body`.
 *
 * El estado de la vista lo pone el guion (`useDiscreto` → props o controlador), igual que con
 * `PuertoUI`. Límites y cómo montar otra página: README del pitch, sección «Página real completa».
 */
import { AppRouterContext, type AppRouterInstance } from "next/dist/shared/lib/app-router-context.shared-runtime";
import { PathnameContext, SearchParamsContext } from "next/dist/shared/lib/hooks-client-context.shared-runtime";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "cn";
import { PanelShell } from "@/components/panel/shell/panel-shell";
import { getPanelStore } from "@/components/panel/lib/source";
import { SesionInyectada, sesionDemo, type Sesion } from "@/lib/sesion/sesion";
import { ZONA, useLienzo } from "../../lienzo";
import { PuertoUI } from "../../piezas";
import { alCargarFuentes } from "../../piezas/fuentes";

/** 1.5 → la app en una ventana de 1280×720: el texto de 16 px queda en 24 px del lienzo */
export const ESCALA_PAGINA = 1.5;

/**
 * La funcionaria de SEJUVE después del login real: operadora de trámite, con los programas que la
 * configuración firmada le da a SEJUVE. Es la sesión de revisión `?rol=operador&dep=sejuve&demo=0`.
 */
export const SESION_FUNCIONARIA: Sesion = { ...sesionDemo("operador", "sejuve"), origen: "backend", etiquetaDemo: null, officer_ref: "sejuve:op:0142" };

const nada = () => {};
/** un router que no navega */
const ROUTER_QUIETO: AppRouterInstance = { back: nada, forward: nada, refresh: nada, push: nada, replace: nada, prefetch: nada, bfcacheId: "pitch" };
const SIN_BUSQUEDA = new URLSearchParams();

/** el shell mide con `svh` (ventana real): aquí la ventana es la caja del puerto */
const ALTO_DE_CAJA = "[&_[data-slot=sidebar-wrapper]]:h-full [&_[data-slot=sidebar-wrapper]]:min-h-0 [&_[data-slot=sidebar-container]]:h-full";
/** con la escena congelada los indicadores de espera no giran: mismo `?t=`, mismo cuadro */
const SPINNER_QUIETO = "[&_[data-slot=spinner]]:[animation-play-state:paused]";

export interface PropsPaginaReal {
  /** nombre del puerto (`data-puerto`), para medir y para el aviso de error */
  nombre: string;
  /** la ruta que la página cree tener, sin barra final: `/panel/verificar` */
  ruta: string;
  /** sesión del guion; `null` = sin sesión (superficies públicas) */
  sesion: Sesion | null;
  /** `panel`: dentro del shell real del funcionario. `libre`: la página trae su propio layout */
  marco?: "panel" | "libre";
  /** barra lateral expandida (true) o colapsada a iconos */
  barra?: boolean;
  escala?: number;
  /** caja en px del lienzo; por omisión, el lienzo entero */
  x?: number;
  y?: number;
  ancho?: number;
  alto?: number;
  /** la escena está congelada o con movimiento reducido: nada gira por su cuenta */
  quieto?: boolean;
  /** clases del guion sobre la página (p. ej. el anillo de foco de un campo) */
  className?: string;
  /** diálogos y hojas: se montan dentro de la página escalada, en `contenedor` */
  flotante?: (contenedor: HTMLElement) => ReactNode;
  children: ReactNode;
}

export function PaginaReal({ nombre, ruta, sesion, marco = "panel", barra = true, escala = ESCALA_PAGINA, x = 0, y = 0, ancho = ZONA.ancho, alto = ZONA.alto, quieto = false, className, flotante, children }: PropsPaginaReal) {
  const [capa, setCapa] = useState<HTMLDivElement | null>(null);

  // el shell se suscribe al almacén de eventos: sin tráfico de fondo mientras el pitch lo tiene montado
  useEffect(() => {
    if (marco !== "panel") return;
    const almacen = getPanelStore();
    const antes = almacen.ambient();
    almacen.setAmbient(false);
    return () => almacen.setAmbient(antes);
  }, [marco]);

  return (
    <PuertoUI x={x} y={y} ancho={ancho} alto={alto} escala={escala} nombre={nombre} className="bg-background">
      <SesionInyectada.Provider value={sesion}>
        <AppRouterContext.Provider value={ROUTER_QUIETO}>
          <PathnameContext.Provider value={ruta}>
            <SearchParamsContext.Provider value={SIN_BUSQUEDA}>
              <div className={cn("relative h-full w-full overflow-hidden", ALTO_DE_CAJA, quieto && SPINNER_QUIETO, className)}>
                {marco === "panel" ? (
                  <PanelShell barra={barra} incrustado>
                    {children}
                  </PanelShell>
                ) : (
                  children
                )}
                <div ref={setCapa} data-flotante={nombre} className="pointer-events-none absolute inset-0" />
                {capa && flotante?.(capa)}
              </div>
            </SearchParamsContext.Provider>
          </PathnameContext.Provider>
        </AppRouterContext.Provider>
      </SesionInyectada.Provider>
    </PuertoUI>
  );
}

/** caja de un elemento de la página en px del lienzo, SIN la cámara (la capa donde vive el puerto) */
export interface CajaPunto {
  /** centro */
  x: number;
  y: number;
  w: number;
  h: number;
}

function mismas<K extends string>(a: Partial<Record<K, CajaPunto>>, b: Partial<Record<K, CajaPunto>>): boolean {
  const ka = Object.keys(a) as K[];
  if (ka.length !== Object.keys(b).length) return false;
  return ka.every((k) => {
    const p = a[k];
    const q = b[k];
    return p && q && Math.abs(p.x - q.x) < 0.5 && Math.abs(p.y - q.y) < 0.5 && Math.abs(p.w - q.w) < 0.5 && Math.abs(p.h - q.h) < 0.5;
  });
}

/**
 * Dónde están los elementos reales que el cursor va a tocar, en px del lienzo sin cámara: úsalos como
 * paradas `{x, y}` de un `CursorFantasma` montado DENTRO de la misma `Camara` que la página (así el
 * cursor acompaña al acercamiento). Las anclas `{ancla}` del cursor no sirven aquí: se resuelven con
 * la cámara puesta y se quedan viejas en cuanto se mueve.
 *
 * Mide al montar, cuando cambia `deps` (el estado del guion que mueve el layout), al cargar las
 * fuentes y cuando la página cambia de tamaño por su cuenta (la barra al colapsarse). Un selector que
 * todavía no existe (un botón del resultado antes de consultar) simplemente no viene.
 */
export function usePuntos<K extends string>(nombre: string, selectores: Readonly<Record<K, string>>, deps: readonly unknown[]): Partial<Record<K, CajaPunto>> {
  const { raiz } = useLienzo();
  const [puntos, setPuntos] = useState<Partial<Record<K, CajaPunto>>>({});
  const ultimo = useRef(puntos);

  useLayoutEffect(() => {
    const puerto = raiz()?.querySelector<HTMLElement>(`[data-puerto="${nombre}"]`);
    const pagina = puerto?.firstElementChild as HTMLElement | null | undefined;
    if (!puerto || !pagina) return;
    const medir = () => {
      const marco = pagina.getBoundingClientRect();
      if (!marco.width || !pagina.offsetWidth) return;
      // px de pantalla por px de la página, y px del lienzo por px de la página
      const pantalla = marco.width / pagina.offsetWidth;
      const lienzo = puerto.offsetWidth / pagina.offsetWidth;
      const nuevos: Partial<Record<K, CajaPunto>> = {};
      for (const k of Object.keys(selectores) as K[]) {
        const el = pagina.querySelector(selectores[k]);
        if (!el) continue;
        const r = el.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        nuevos[k] = {
          x: puerto.offsetLeft + ((r.left + r.width / 2 - marco.left) / pantalla) * lienzo,
          y: puerto.offsetTop + ((r.top + r.height / 2 - marco.top) / pantalla) * lienzo,
          w: (r.width / pantalla) * lienzo,
          h: (r.height / pantalla) * lienzo,
        };
      }
      if (!mismas(ultimo.current, nuevos)) {
        ultimo.current = nuevos;
        setPuntos(nuevos);
      }
    };
    medir();
    const bajaFuentes = alCargarFuentes(medir);
    // el layout cambia solo (la barra se colapsa, llega una fila): se vuelve a medir cuando se asienta
    const ro = new ResizeObserver(medir);
    pagina.querySelectorAll("main, [data-slot=sidebar-gap]").forEach((el) => ro.observe(el));
    pagina.addEventListener("transitionend", medir);
    const id = requestAnimationFrame(medir);
    return () => {
      bajaFuentes();
      ro.disconnect();
      pagina.removeEventListener("transitionend", medir);
      cancelAnimationFrame(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nombre, selectores, raiz, ...deps]);

  return puntos;
}
