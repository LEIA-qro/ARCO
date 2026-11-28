"use client";
import { Component, type ReactNode } from "react";

/**
 * Límite de errores de una escena: si su render lanza, queda un cuadro sobrio en su lugar y la
 * presentación sigue (siguiente = la escena que viene; R la monta de nuevo).
 */
export class LimiteEscena extends Component<{ alFallar: () => void; children: ReactNode }, { rota: boolean }> {
  state = { rota: false };

  static getDerivedStateFromError() {
    return { rota: true };
  }

  componentDidCatch() {
    this.props.alFallar();
  }

  render() {
    if (!this.state.rota) return this.props.children;
    return (
      <div className="absolute inset-0 grid place-items-center bg-background" data-pitch-escena-rota>
        <div className="text-center">
          <p className="text-[44px] leading-tight font-medium text-foreground">Esta escena no se pudo mostrar.</p>
          <p className="mt-6 text-[28px] text-muted-foreground">Siguiente para continuar · R para intentarla de nuevo</p>
        </div>
      </div>
    );
  }
}
