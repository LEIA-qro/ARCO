"use client";
/**
 * PuertoUI: monta una pantalla REAL del producto dentro del lienzo, a una escala dada y aislada.
 *
 * Qué hace:
 * - Una caja del lienzo (`x`, `y`, `ancho`, `alto`, en px lógicos) que recorta. Adentro, la pantalla
 *   se dibuja a su tamaño nativo (`ancho/escala` × `alto/escala` px CSS, como en el panel) y se agranda
 *   con un solo `transform: scale(escala)`. Con escala 1.75 el texto de 16 px del panel queda en 28 px
 *   del lienzo (el mínimo): no bajes de ahí para texto que se deba leer.
 * - `inert` + sin puntero: el clic del presentador no la toca; la "mano" es el `CursorFantasma`.
 * - `contain` + `isolation`: su layout y sus capas no se escapan al pitch. Si la pantalla truena, una
 *   barrera de error lo dice en el lienzo en vez de tumbar la escena.
 *
 * Cómo se le inyecta estado (el patrón):
 *   1. Usa los componentes de PRESENTACIÓN que reciben su estado por props o por un "controlador"
 *      (VerifyForm/VerifyResult reciben un `VerifyController`; TxList recibe `txs`; KpiStrip recibe
 *      `events`), nunca la página completa (`VerifyPage`, `BitacoraView`…), que trae shell, sesión y red.
 *   2. Deriva ese estado del reloj con `useDiscreto(c => …)`: cambia cuando el guion lo dice (un
 *      carácter, un clic, una respuesta), no por cuadro.
 *   3. Arma el controlador con un ayudante sin red, p. ej. `controladorVerificar()` en
 *      `piezas/guiones/verificar.ts`. Los manejadores no hacen nada: nadie hace `fetch`.
 * Límites reales: README.md de esta carpeta, sección PuertoUI.
 */
import { Component, type ReactNode } from "react";
import { cn } from "cn";

class Barrera extends Component<{ children: ReactNode; nombre: string }, { error: string | null }> {
  state = { error: null as string | null };
  static getDerivedStateFromError(e: unknown) {
    return { error: e instanceof Error ? e.message : String(e) };
  }
  render() {
    if (this.state.error)
      return (
        <div className="grid h-full place-items-center p-6 text-center text-sm text-blocked">
          <p>
            {this.props.nombre}: la pantalla real falló al montarse.
            <br />
            <span className="font-mono text-xs">{this.state.error}</span>
          </p>
        </div>
      );
    return this.props.children;
  }
}

export interface PropsPuertoUI {
  /** caja en px del lienzo */
  x: number;
  y: number;
  ancho: number;
  alto: number;
  /** cuánto se agranda la pantalla real (≥ 1.75 para texto legible) */
  escala: number;
  /** nombre para el error y para `data-puerto` */
  nombre: string;
  /** clases de la caja exterior (marco, fondo, sombra) */
  className?: string;
  /** clases del contenido a tamaño nativo (padding del panel, fondo de tarjeta) */
  claseContenido?: string;
  children: ReactNode;
}

export function PuertoUI({ x, y, ancho, alto, escala, nombre, className, claseContenido, children }: PropsPuertoUI) {
  return (
    <div className={cn("absolute overflow-hidden", className)} style={{ left: x, top: y, width: ancho, height: alto, contain: "layout paint style", isolation: "isolate" }} data-puerto={nombre}>
      <div
        inert
        className={cn("pointer-events-none origin-top-left text-base select-none", claseContenido)}
        style={{ width: ancho / escala, height: alto / escala, transform: `scale(${escala})` }}
      >
        <Barrera nombre={nombre}>{children}</Barrera>
      </div>
    </div>
  );
}
