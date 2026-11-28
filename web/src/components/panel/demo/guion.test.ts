import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Cancelado, esperar, sigueViva, type ControlGuion } from "./guion";

const nuevo = (): ControlGuion => ({ skip: false, paused: false, target: 0, epoch: 1 });

/** el paso 3 del Escenario, reducido: espera y luego borra la entrada de la bitácora */
async function paso3(ctl: ControlGuion, epoch: number, hecho: string[]) {
  await esperar(ctl, epoch, 1500);
  hecho.push("borra la entrada");
  await esperar(ctl, epoch, 4500);
  hecho.push("verifica la cadena");
}

describe("guion del Escenario", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("salir a mitad de la espera cancela el paso: no borra nada", async () => {
    const ctl = nuevo();
    const hecho: string[] = [];
    const corrida = paso3(ctl, 1, hecho).catch((e) => e);
    await vi.advanceTimersByTimeAsync(600);
    ctl.epoch++; // desmontar o "Reiniciar"
    await vi.advanceTimersByTimeAsync(10_000);
    expect(await corrida).toBeInstanceOf(Cancelado);
    expect(hecho).toEqual([]);
  });

  it("una corrida vieja sigue cancelada aunque ya arrancó otra", async () => {
    const ctl = nuevo();
    ctl.epoch = 3; // reinició y volvió a correr: la corrida 1 quedó atrás
    await expect(esperar(ctl, 1, 500)).rejects.toBeInstanceOf(Cancelado);
    expect(() => sigueViva(ctl, 1)).toThrow(Cancelado);
    expect(() => sigueViva(ctl, 3)).not.toThrow();
  });

  it("Siguiente termina el paso rápido, sin cancelarlo", async () => {
    const ctl = nuevo();
    const hecho: string[] = [];
    ctl.skip = true;
    await paso3(ctl, 1, hecho);
    expect(hecho).toEqual(["borra la entrada", "verifica la cadena"]);
  });

  it("la pausa no descuenta tiempo", async () => {
    const ctl = nuevo();
    let listo = false;
    void esperar(ctl, 1, 200).then(() => (listo = true));
    ctl.paused = true;
    await vi.advanceTimersByTimeAsync(1000);
    expect(listo).toBe(false);
    ctl.paused = false;
    await vi.advanceTimersByTimeAsync(250);
    expect(listo).toBe(true);
  });
});
