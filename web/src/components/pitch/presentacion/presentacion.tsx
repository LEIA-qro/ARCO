"use client";
/**
 * La presentación (`/pitch/`): las escenas de `secuencia.ts` encadenadas de principio a fin sobre un
 * solo lienzo, para proyectar y manejar con clicker o teclado. El mando está en `control.ts`.
 *
 * Teclas: → · espacio · AvPág · Enter · clic = siguiente (al terminar la última espera de una escena,
 * la escena siguiente); ← · RePág · Retroceso = anterior (cruza a la escena previa, ya terminada);
 * Inicio / Fin; R reinicia la escena; F pantalla completa; Esc sale de ella; A automático; B o punto
 * = pantalla en negro; P abre la vista de presentador. F5 se ignora (hay clickers que lo mandan).
 *
 * Nada de esto re-renderiza una escena: el cursor, el indicador y el negro se escriben por ref, y el
 * avance de beat lo lleva el reloj de la escena. React solo repinta cuando cambia el juego de capas.
 */
import Link from "next/link";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { ArcoLockup } from "@/components/brand/logo";
import { Lienzo } from "../lienzo";
import { EscenaViva } from "../motor/contexto";
import type { ParametrosPitch } from "../motor/parametros";
import { RelojPresentacion, type RelojCompartido } from "../motor/presentacion";
import { abrirCanal, type EstadoPitch } from "./canal";
import { CRUCE_MS, crearControl, leerArranque, type Arranque, type Control, type Papel } from "./control";
import { LimiteEscena } from "./limite";
import { ESCENAS_PITCH } from "./secuencia";
import { AVANZA, RETROCEDE, alternarPantallaCompleta } from "./teclas";
import { useTemaPitch } from "./tema";

export const RUTA_PRESENTADOR = "/pitch/presentador/";
const RUTA_LABORATORIO = "/pitch/laboratorio/";

/** el cursor, el indicador y los enlaces se esconden tras este tiempo sin mover el puntero */
const QUIETO_MS = 2000;

export function Presentacion() {
  useTemaPitch();
  const [arranque, setArranque] = useState<Arranque | null>(null);
  // la URL solo existe en el cliente (export estático)
  useLayoutEffect(() => setArranque(leerArranque(window.location.search, window.location.hash)), []);
  if (!arranque) return <div className="fixed inset-0 bg-black" />;
  return <Escenario arranque={arranque} />;
}

function Escenario({ arranque }: { arranque: Arranque }) {
  const control = useMemo(() => crearControl(arranque), [arranque]);
  const vista = useSyncExternalStore(control.alPintar, () => control.vista, () => control.vista);
  const compartido = useMemo<RelojCompartido>(() => ({ origen: control.origen }), [control]);
  const raiz = useRef<HTMLDivElement>(null);
  const indicador = useRef<HTMLDivElement>(null);
  const negro = useRef<HTMLDivElement>(null);

  useEffect(() => () => control.destruir(), [control]);

  // posición → indicador (por ref) y canal con la vista de presentador
  useEffect(() => {
    const pintarIndicador = (e: EstadoPitch) => {
      const el = indicador.current;
      if (!el) return;
      const escena = ESCENAS_PITCH[e.i];
      el.textContent = escena ? `${escena.id} · beat ${e.beat + 1}/${escena.beats.length} · escena ${e.i + 1}/${ESCENAS_PITCH.length}${e.auto ? " · auto" : ""}` : "";
    };
    const canal = abrirCanal((m) => {
      if (m.tipo === "hola") canal?.enviar(control.estado());
      else if (m.tipo === "orden") control.orden(m.orden);
    });
    pintarIndicador(control.estado());
    canal?.enviar(control.estado());
    const baja = control.alCambiar((e) => {
      pintarIndicador(e);
      canal?.enviar(e);
    });
    return () => {
      baja();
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
    const tecla = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // un enlace o botón con foco conserva su Enter y su espacio
      if (e.target instanceof HTMLElement && e.target.closest("a, button")) return;
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (negro.current && !negro.current.hidden && k !== "b" && k !== ".") negro.current.hidden = true;
      if (AVANZA.has(k)) control.siguiente();
      else if (RETROCEDE.has(k)) control.anterior();
      else if (k === "Home") control.inicio();
      else if (k === "End") control.fin();
      else if (k === "r") control.reiniciar();
      else if (k === "a") control.alternarAuto();
      else if (k === "f") alternarPantallaCompleta();
      else if (k === "Escape") {
        if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
      } else if (k === "b" || k === ".") {
        if (negro.current) negro.current.hidden = !negro.current.hidden;
      } else if (k === "p") window.open(RUTA_PRESENTADOR, "arco-presentador", "popup,width=1180,height=780");
      else if (k !== "F5") return;
      e.preventDefault();
      if (!AVANZA.has(k) && !RETROCEDE.has(k) && k !== "f" && k !== "b" && k !== "." && k !== "F5") avisar();
    };
    const hash = () => control.irAlHash(window.location.hash);
    window.addEventListener("keydown", tecla);
    window.addEventListener("pointermove", mover, { passive: true });
    window.addEventListener("hashchange", hash);
    return () => {
      window.removeEventListener("keydown", tecla);
      window.removeEventListener("pointermove", mover);
      window.removeEventListener("hashchange", hash);
      if (quieto) clearTimeout(quieto);
      if (aviso) clearTimeout(aviso);
    };
  }, [control]);

  const enInicio = vista.capas.some((c) => c.papel === "actual" && c.i < 0);
  return (
    <RelojPresentacion.Provider value={compartido}>
      <div ref={raiz} className="group/pitch fixed inset-0 cursor-none bg-black data-activo:cursor-auto" onClick={() => control.siguiente()}>
        <Lienzo zonas={arranque.base.zonas}>
          {vista.capas.map((c) => (
            <CapaEscena key={c.clave} control={control} clave={c.clave} i={c.i} parametros={c.parametros} papel={c.papel} cruce={vista.cruce} />
          ))}
        </Lienzo>
        <div ref={negro} hidden aria-hidden="true" className="fixed inset-0 z-40 bg-black" />
        {!control.congelada && (
          <div
            ref={indicador}
            aria-live="off"
            className="pointer-events-none fixed top-3 left-3 z-50 rounded-md bg-black/70 px-3 py-1.5 font-mono text-[13px] text-white/85 tabular-nums opacity-0 transition-opacity duration-300 empty:hidden group-data-activo/pitch:opacity-100 group-data-aviso/pitch:opacity-100"
          />
        )}
        {enInicio && (
          <nav
            aria-label="Antes de empezar"
            onClick={(e) => e.stopPropagation()}
            className="fixed inset-x-0 bottom-5 z-50 flex justify-center gap-6 text-[13px] text-white/60 opacity-0 transition-opacity duration-300 group-data-activo/pitch:opacity-100 focus-within:opacity-100"
          >
            <a href={RUTA_PRESENTADOR} target="arco-presentador" rel="opener" className={ENLACE}>
              Vista de presentador
            </a>
            <Link href={RUTA_LABORATORIO} className={ENLACE}>
              Laboratorio de escenas
            </Link>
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
  const escena = ESCENAS_PITCH[i];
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
        <PantallaInicial alMontar={() => control.alInicio(clave)} />
      )}
    </div>
  );
});

/** Antes del primer clic: negro, la marca y una sola indicación. No es una diapositiva de título. */
function PantallaInicial({ alMontar }: { alMontar: () => void }) {
  const montar = useRef(alMontar);
  montar.current = alMontar;
  useEffect(() => montar.current(), []);
  return (
    <div className="absolute inset-0 grid place-items-center bg-background">
      <div className="flex flex-col items-center">
        <ArcoLockup className="h-[168px] w-auto text-foreground" />
        <p className="mt-14 text-[28px] leading-none text-muted-foreground">Clic para empezar</p>
      </div>
    </div>
  );
}
