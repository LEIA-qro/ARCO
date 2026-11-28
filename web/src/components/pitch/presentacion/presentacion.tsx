"use client";
/**
 * La presentación (`/pitch/`): las escenas de `secuencia.ts` encadenadas de principio a fin sobre un
 * solo lienzo, para proyectar y manejar con clicker o teclado. El mando está en `control.ts`.
 *
 * Teclas: → · espacio · AvPág · Enter · clic = siguiente (al terminar la última espera de una escena,
 * la escena siguiente); ← · RePág · Retroceso = anterior (cruza a la escena previa, ya terminada);
 * Inicio / Fin; R reinicia la escena; F pantalla completa; Esc sale de ella; A automático; B o punto
 * = pantalla en negro; P abre la vista de presentador. F5 se ignora (hay clickers que lo mandan).
 * Una tecla sostenida no repite; con el foco en un enlace (tras usarlo con el ratón) las teclas siguen
 * siendo del clicker. Con la pantalla en negro, la primera tecla o clic solo la quita.
 *
 * Nada de esto re-renderiza una escena: el cursor, el indicador y el negro se escriben por ref, y el
 * avance de beat lo lleva el reloj de la escena. React solo repinta cuando cambia el juego de capas.
 */
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { memo, startTransition, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArcoLockup } from "@/components/brand/logo";
import { Lienzo } from "../lienzo";
import { EscenaViva } from "../motor/contexto";
import type { ParametrosPitch } from "../motor/parametros";
import { RelojPresentacion, type RelojCompartido } from "../motor/presentacion";
import { abrirCanal, type EstadoPitch } from "./canal";
import { CRUCE_MS, crearControl, leerArranque, type Arranque, type Control, type Papel } from "./control";
import { LimiteEscena } from "./limite";
import { BotonPantallaCompleta } from "./pantalla-completa";
import { enAnexo, ESCENAS_PITCH, RECORRIDO } from "./secuencia";
import { AVANZA, RETROCEDE, alternarPantallaCompleta } from "./teclas";
import { useTemaPitch } from "./tema";

export const RUTA_PRESENTADOR = "/pitch/presentador/";

/** el cursor, el indicador y los enlaces se esconden tras este tiempo sin mover el puntero */
const QUIETO_MS = 2000;

/** abre la vista de presentador en su propia ventana (no en una pestaña que tape al público) */
export function abrirPresentador() {
  window.open(RUTA_PRESENTADOR, "arco-presentador", "popup,width=1180,height=780");
}

export function Presentacion() {
  useTemaPitch();
  const [arranque, setArranque] = useState<Arranque | null>(null);
  // la URL solo existe en el cliente (export estático)
  useLayoutEffect(() => setArranque(leerArranque(window.location.search, window.location.hash)), []);
  // antes de hidratar (red lenta, equipo frío): la marca, tenue, para saber que la página está viva
  if (!arranque)
    return (
      <div translate="no" className="fixed inset-0 grid place-items-center bg-black">
        <ArcoLockup className="h-24 w-auto text-white/30" />
      </div>
    );
  return <Escenario arranque={arranque} />;
}

/**
 * Lo que la ventana del público pide al navegador mientras está abierta (todo con respaldo silencioso):
 * pantalla encendida (Wake Lock), sin ofrecer traducir y sin los «atrás» que no son teclas del clicker:
 * el gesto del trackpad (overscroll) y los botones laterales del ratón. Cmd+← / Alt+← los frena el
 * manejador de teclas.
 */
function useEscenarioProtegido(activo: boolean) {
  useEffect(() => {
    if (!activo) return;
    const html = document.documentElement;
    const antes = { translate: html.translate, overscroll: html.style.overscrollBehaviorX };
    html.translate = false;
    html.style.overscrollBehaviorX = "none";
    window.name = "arco-pitch";

    let candado: { release: () => Promise<void> } | null = null;
    let vivo = true;
    const pedirCandado = () => {
      const wl = (navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } }).wakeLock;
      if (!wl || document.hidden) return;
      wl.request("screen").then(
        (c) => {
          if (vivo) candado = c;
          else void c.release().catch(() => {});
        },
        () => {},
      );
    };
    pedirCandado();
    // el navegador suelta el candado al ocultarse la pestaña: se pide de nuevo al volver
    const alVolver = () => !document.hidden && pedirCandado();
    document.addEventListener("visibilitychange", alVolver);

    // botones 3 y 4 del ratón (atrás / adelante): Chromium navega al soltarlos, y se puede cancelar
    const botonLateral = (e: MouseEvent) => {
      if (e.button === 3 || e.button === 4) e.preventDefault();
    };
    window.addEventListener("mouseup", botonLateral);

    return () => {
      vivo = false;
      html.translate = antes.translate;
      html.style.overscrollBehaviorX = antes.overscroll;
      document.removeEventListener("visibilitychange", alVolver);
      window.removeEventListener("mouseup", botonLateral);
      void candado?.release().catch(() => {});
    };
  }, [activo]);
}

function Escenario({ arranque }: { arranque: Arranque }) {
  const control = useMemo(() => crearControl(arranque), [arranque]);
  // el juego de capas: al instante si cambia lo que se ve; una pre-carga (invisible) se monta como
  // transición, que React parte en trozos cortos en vez de una tarea larga que congele la escena
  const [vista, setVista] = useState(control.vista);
  useLayoutEffect(() => {
    const pintar = () => {
      const v = control.vista;
      if (v.suave) startTransition(() => setVista(v));
      else setVista(v);
    };
    pintar();
    return control.alPintar(pintar);
  }, [control]);
  const compartido = useMemo<RelojCompartido>(() => ({ origen: control.origen }), [control]);
  const raiz = useRef<HTMLDivElement>(null);
  const indicador = useRef<HTMLDivElement>(null);
  const negro = useRef<HTMLDivElement>(null);

  useEffect(() => () => control.destruir(), [control]);
  useEscenarioProtegido(!control.congelada);

  // posición → indicador y negro (por ref) y canal con la vista de presentador
  useEffect(() => {
    const pintarIndicador = (e: EstadoPitch) => {
      if (negro.current) negro.current.hidden = !e.negro;
      const el = indicador.current;
      if (!el) return;
      const escena = RECORRIDO[e.i];
      const donde = enAnexo(e.i) ? "anexo, sin tiempo" : `escena ${e.i + 1}/${ESCENAS_PITCH.length}`;
      el.textContent = escena ? `${escena.id} · beat ${e.beat + 1}/${escena.beats.length} · ${donde}${e.auto ? " · auto" : ""}` : "";
    };
    // la vista de presentador elige entre ventanas del público: prefiere la que se está viendo
    const conVista = (e: EstadoPitch): EstadoPitch => ({ ...e, visible: !document.hidden });
    const canal = abrirCanal((m) => {
      if (m.tipo === "hola") canal?.enviar(conVista(control.estado()));
      else if (m.tipo === "orden") control.orden(m.orden, m.para);
    });
    pintarIndicador(control.estado());
    canal?.enviar(conVista(control.estado()));
    const baja = control.alCambiar((e) => {
      pintarIndicador(e);
      canal?.enviar(conVista(e));
    });
    const alVisibilidad = () => canal?.enviar(conVista(control.estado()));
    document.addEventListener("visibilitychange", alVisibilidad);
    return () => {
      baja();
      document.removeEventListener("visibilitychange", alVisibilidad);
      canal?.cerrar();
    };
  }, [control]);

  useEffect(() => {
    const el = raiz.current;
    if (!el || control.congelada) return;
    let quieto: ReturnType<typeof setTimeout> | null = null;
    let aviso: ReturnType<typeof setTimeout> | null = null;
    const mover = () => {
      el.dataset.activo = "";
      if (quieto) clearTimeout(quieto);
      quieto = setTimeout(() => delete el.dataset.activo, QUIETO_MS);
    };
    /** el indicador sale un momento con las teclas que no son el avance normal */
    const avisar = () => {
      el.dataset.aviso = "";
      if (aviso) clearTimeout(aviso);
      aviso = setTimeout(() => delete el.dataset.aviso, QUIETO_MS);
    };
    // el foco llegó con Tab (alguien navega con el teclado): ese enlace conserva su Enter y su espacio
    let tabulando = false;
    const tecla = (e: KeyboardEvent) => {
      // Cmd+← / Cmd+[ / Alt+← (atrás del navegador) no sacan de la presentación
      if ((e.metaKey || e.altKey) && (e.key === "ArrowLeft" || e.key === "[")) return void e.preventDefault();
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Tab") tabulando = true;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const enControl = e.target instanceof HTMLElement && e.target.closest("a, button");
      if (enControl && tabulando && (k === "Enter" || k === " ")) return;
      // una tecla sostenida (auto-repetición del sistema, ~30 por segundo) cuenta una sola vez
      if (e.repeat) {
        if (AVANZA.has(k) || RETROCEDE.has(k) || ["Home", "End", "r", "a", "b", ".", "f", "p", "F5"].includes(k)) e.preventDefault();
        return;
      }
      window.getSelection()?.removeAllRanges();
      if (AVANZA.has(k)) control.siguiente();
      else if (RETROCEDE.has(k)) control.anterior();
      else if (k === "Home") control.inicio();
      else if (k === "End") control.fin();
      else if (k === "r") control.reiniciar();
      else if (k === "a") control.alternarAuto();
      else if (k === "f") alternarPantallaCompleta();
      else if (k === "Escape") {
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      } else if (k === "b" || k === ".") control.alternarNegro();
      else if (k === "p") abrirPresentador();
      else if (k !== "F5") return;
      e.preventDefault();
      // el clicker no se queda «atorado» en un enlace: después de la tecla, el foco vuelve al documento
      if (enControl && document.activeElement instanceof HTMLElement) document.activeElement.blur();
      if (!AVANZA.has(k) && !RETROCEDE.has(k) && k !== "f" && k !== "b" && k !== "." && k !== "F5") avisar();
    };
    const puntero = () => {
      tabulando = false;
    };
    const hash = () => control.irAlHash(window.location.hash);
    window.addEventListener("keydown", tecla);
    window.addEventListener("pointermove", mover, { passive: true });
    window.addEventListener("pointerdown", puntero, { passive: true });
    window.addEventListener("hashchange", hash);
    return () => {
      window.removeEventListener("keydown", tecla);
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("pointerdown", puntero);
      window.removeEventListener("hashchange", hash);
      if (quieto) clearTimeout(quieto);
      if (aviso) clearTimeout(aviso);
    };
  }, [control]);

  const enInicio = vista.capas.some((c) => c.papel === "actual" && c.i < 0);
  return (
    <RelojPresentacion.Provider value={compartido}>
      <div
        ref={raiz}
        translate="no"
        className="group/pitch fixed inset-0 cursor-none bg-black select-none data-activo:cursor-auto"
        // un doble clic es un clic (el segundo no avanza otra vez) y no selecciona texto
        onClick={(e) => e.detail <= 1 && control.siguiente()}
        onMouseDown={(e) => e.detail > 1 && e.preventDefault()}
        // clic derecho = beat anterior (lo pidió quien presenta), sin el menú del navegador; sobre un botón o enlace no hace nada
        onContextMenu={control.congelada ? undefined : (e) => {
          e.preventDefault();
          if (!(e.target as Element).closest("a, button")) control.anterior();
        }}
      >
        <Lienzo zonas={arranque.base.zonas}>
          {vista.capas.map((c) => (
            <CapaEscena key={c.clave} control={control} clave={c.clave} i={c.i} parametros={c.parametros} papel={c.papel} cruce={vista.cruce} />
          ))}
        </Lienzo>
        <div ref={negro} hidden aria-hidden="true" className="fixed inset-0 z-40 bg-black" />
        {!control.congelada && (
          <div className="pointer-events-none fixed top-3 left-3 z-50 flex items-center gap-2">
            {/* salir: solo aparece (y solo se puede pulsar) cuando se mueve el puntero */}
            <Link
              href="/"
              prefetch={false}
              tabIndex={-1}
              aria-label="Salir de la presentación"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              className="pointer-events-none inline-flex items-center gap-1.5 rounded-md bg-black/70 py-1.5 pr-3 pl-2 text-[13px] text-white/85 opacity-0 transition-opacity duration-300 hover:bg-black/90 hover:text-white group-data-activo/pitch:pointer-events-auto group-data-activo/pitch:opacity-100"
            >
              <ArrowLeft className="size-3.5" aria-hidden="true" />
              Salir
            </Link>
            <BotonPantallaCompleta />
            <div
              ref={indicador}
              aria-live="off"
              className="rounded-md bg-black/70 px-3 py-1.5 font-mono text-[13px] text-white/85 tabular-nums opacity-0 transition-opacity duration-300 empty:hidden group-data-activo/pitch:opacity-100 group-data-aviso/pitch:opacity-100"
            />
          </div>
        )}
        {enInicio && (
          <nav
            aria-label="Antes de empezar"
            onClick={(e) => e.stopPropagation()}
            className="fixed inset-x-0 bottom-5 z-50 flex justify-center gap-6 text-[13px] text-white/60 opacity-0 transition-opacity duration-300 group-data-activo/pitch:opacity-100 focus-within:opacity-100"
          >
            <a
              href={RUTA_PRESENTADOR}
              className={ENLACE}
              onClick={(e) => {
                // en su propia ventana, y sin quedarse con el foco (el clicker sigue avanzando)
                e.preventDefault();
                e.currentTarget.blur();
                abrirPresentador();
              }}
            >
              Vista de presentador
            </a>
          </nav>
        )}
      </div>
    </RelojPresentacion.Provider>
  );
}

const ENLACE = "rounded-sm underline decoration-white/25 underline-offset-4 transition-colors hover:text-white hover:decoration-white/60 focus-visible:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white/70";

interface PropsCapa {
  control: Control;
  clave: number;
  i: number;
  parametros: ParametrosPitch;
  papel: Papel;
  cruce: boolean;
}

/**
 * Una escena montada. `memo`: pre-cargar la siguiente o desmontar la saliente no re-renderiza la que
 * se está viendo. La que entra va encima y sube de 0 a 1 sobre la saliente, que sigue opaca debajo: el
 * cruce nunca pasa por el fondo.
 */
const CapaEscena = memo(function CapaEscena({ control, clave, i, parametros, papel, cruce }: PropsCapa) {
  const escena = RECORRIDO[i];
  return (
    <div
      data-pitch-capa={papel}
      data-pitch-escena={escena?.id ?? "inicio"}
      aria-hidden={papel !== "actual"}
      className="absolute inset-0 bg-background"
      style={{
        opacity: papel === "espera" ? 0 : 1,
        zIndex: papel === "saliente" ? 1 : 2,
        transition: papel === "actual" && cruce ? `opacity ${CRUCE_MS}ms cubic-bezier(0.4, 0, 0.2, 1)` : "none",
      }}
    >
      {escena ? (
        <LimiteEscena alFallar={() => control.alFallar(clave)}>
          <EscenaViva escena={escena} parametros={parametros} pausada={papel === "espera"} alCambiarBeat={(b) => control.alBeat(clave, b)} alListo={(r) => control.alListo(clave, r)} />
        </LimiteEscena>
      ) : (
        <PantallaInicial vacia={parametros.auto} alMontar={() => control.alInicio(clave)} />
      )}
    </div>
  );
});

/** Antes del primer clic: negro, la marca y una sola indicación. No es una diapositiva de título. */
function PantallaInicial({ alMontar, vacia = false }: { alMontar: () => void; vacia?: boolean }) {
  const montar = useRef(alMontar);
  montar.current = alMontar;
  useEffect(() => montar.current(), []);
  // en automático (el video de respaldo) solo dura lo que tarda en pre-cargarse el gancho: en negro
  if (vacia) return <div className="absolute inset-0 bg-background" />;
  return (
    <div className="absolute inset-0 grid place-items-center bg-background">
      <div className="flex flex-col items-center">
        <ArcoLockup className="h-[168px] w-auto text-foreground" />
        <p className="mt-14 text-[28px] leading-none text-muted-foreground">Clic para empezar</p>
      </div>
    </div>
  );
}
