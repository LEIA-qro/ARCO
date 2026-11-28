"use client";
/**
 * La pantalla de acceso REAL de ARCO dentro del lienzo, compartida por las escenas que la muestran
 * (gancho-c: apagada detrás del contador; solucion-a: actuada por el guion).
 *
 * Piezas reales: el mapa es el `Diorama` compartido vía `MapaPitch` (no `MapaAcceso`, que corre con su
 * propio reloj y no se puede congelar con `?t=`); el formulario es `FormularioAcceso` montado en un
 * `PuertoUI` con un servicio que nunca contesta (nadie hace `fetch`). La columna se arma como en
 * `acceso/pantalla.tsx` (borde izquierdo, centrado vertical, `max-w-sm`). Se omiten la pestaña «Modo
 * demo» y el indicador del hub: dependen de la red.
 *
 * Sin CAPTCHA: el formulario solo lo pinta si el servicio trae `captcha` (`conCaptcha` en
 * `acceso/formulario.tsx`); `SERVICIO_QUIETO` no lo trae. No se toca el login del producto.
 *
 * Guion (`usuario`, `contrasena`, `foco`): el formulario guarda su estado adentro (`useReducer`) y no
 * acepta valores por props, así que se le escribe como lo haría una persona: se fija el valor del
 * `<input>` real y se despacha su evento `input`, y el `onChange` del producto hace el resto. Los
 * valores llegan de la escena con `useDiscreto` (cambian por carácter, no por cuadro). El puerto es
 * `inert` (no puede tener foco de verdad), así que el anillo de foco del campo activo se pinta con
 * las mismas clases que usa el producto en `focus-visible`.
 */
import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "cn";
import { ArcoLockup } from "@/components/brand/logo";
import { FormularioAcceso } from "@/components/acceso/formulario";
import type { AccesoServicio } from "@/components/acceso/servicio";
import { MOMENTOS } from "@/components/mapa";
import { ZONA } from "../lienzo";
import { MapaPitch, PuertoUI } from "../piezas";
import type { Cuadro } from "../tipos";

/** un servicio que nunca contesta y no ofrece CAPTCHA: el formulario no se envía en el pitch */
const nunca = <T,>() => new Promise<T>(() => {});
export const SERVICIO_QUIETO: AccesoServicio = { config: nunca, health: nunca, login: nunca, demo: nunca };
const nada = () => {};

export type FocoAcceso = "usuario" | "contrasena" | null;

/** selectores del formulario real para el `CursorFantasma` */
export const ANCLA_ACCESO = {
  usuario: "#acceso-usuario",
  contrasena: "#acceso-contrasena",
  continuar: '[data-puerto="acceso"] button[type="submit"]',
} as const;

/** medidas del login en el lienzo para una escala y un ancho de columna (rem del panel) */
export function medidasAcceso(escala = 1.75, columnaRem = 30) {
  const columna = columnaRem * 16 * escala;
  return { columna, mapa: ZONA.ancho - columna };
}

// el anillo de `focus-visible` del producto (ui/input.tsx y ui/input-group.tsx), puesto desde afuera
const ANILLO_USUARIO =
  "[&_#acceso-usuario]:border-ring [&_#acceso-usuario]:ring-2 [&_#acceso-usuario]:ring-ring [&_#acceso-usuario]:ring-offset-2 [&_#acceso-usuario]:ring-offset-background";
const ANILLO_CONTRASENA =
  "[&_[data-slot=input-group]]:border-ring [&_[data-slot=input-group]]:ring-2 [&_[data-slot=input-group]]:ring-ring [&_[data-slot=input-group]]:ring-offset-2 [&_[data-slot=input-group]]:ring-offset-background";

/** escribe en un `<input>` controlado por React como lo haría el teclado */
function escribir(el: HTMLInputElement | null, valor: string) {
  if (!el || el.value === valor) return;
  const fijar = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
  fijar?.call(el, valor);
  el.dispatchEvent(new Event("input", { bubbles: true }));
}

export interface PropsLoginReal {
  /** cuánto se agranda la página real (formulario y mapa van a la misma escala) */
  escala?: number;
  /** ancho de la columna del formulario en rem del panel: 30 (xl) o 28 (md) */
  columnaRem?: number;
  /** padding horizontal de la columna, el de `pantalla.tsx` en ese ancho */
  relleno?: string;
  /** segundo del guion del mapa; por omisión, el estado completo y quieto */
  instante?: (c: Cuadro) => number;
  /** capa entre la maqueta y los pines; por omisión, la bruma del tema bajo el lockup (`null` = el mapa tal cual, oscuro en los dos temas) */
  fondoMapa?: ReactNode;
  /** lo que va sobre el mapa en px del lienzo; por omisión, el lockup donde lo pone la página */
  sobreMapa?: ReactNode;
  /** texto ya escrito en cada campo (guion); sin ellos el formulario queda vacío */
  usuario?: string;
  contrasena?: string;
  foco?: FocoAcceso;
}

export function LoginReal({ escala = 1.75, columnaRem = 30, relleno = "px-14", instante, fondoMapa, sobreMapa, usuario = "", contrasena = "", foco = null }: PropsLoginReal) {
  const { columna, mapa } = medidasAcceso(escala, columnaRem);
  const caja = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    escribir(caja.current?.querySelector<HTMLInputElement>(ANCLA_ACCESO.usuario) ?? null, usuario);
    escribir(caja.current?.querySelector<HTMLInputElement>(ANCLA_ACCESO.contrasena) ?? null, contrasena);
  }, [usuario, contrasena]);

  return (
    <div className="absolute inset-0">
      <div className="absolute inset-y-0 left-0 bg-card" style={{ width: mapa }}>
        <MapaPitch
          instante={instante ?? (() => MOMENTOS.estado)}
          ancho={mapa}
          escala={escala}
          atribucion={false}
          zona={(w, h) => ({ x0: 80, x1: w - 80, y0: 300, y1: h - 90 })}
          fondo={fondoMapa === undefined ? <div className="pointer-events-none absolute inset-x-0 top-0 h-[42%] bg-gradient-to-b from-card via-card/60 to-transparent" /> : fondoMapa}
        >
          {sobreMapa === undefined ? <ArcoLockup className="absolute top-[72px] left-[80px] h-[128px] w-auto text-foreground" /> : sobreMapa}
        </MapaPitch>
      </div>
      <PuertoUI x={mapa} y={0} ancho={columna} alto={ZONA.alto} escala={escala} nombre="acceso" className="border-l-2 border-border bg-background">
        <div className={cn("flex h-full flex-col justify-center", relleno)}>
          <div ref={caja} className={cn("w-full max-w-sm", foco === "usuario" && ANILLO_USUARIO, foco === "contrasena" && ANILLO_CONTRASENA)}>
            <FormularioAcceso servicio={SERVICIO_QUIETO} forzado={null} onSesion={nada} />
          </div>
        </div>
      </PuertoUI>
    </div>
  );
}
