/**
 * Tiempos del guion del Escenario, sin React (se prueban en `guion.test.ts`).
 *
 * Cada corrida tiene su época. Salir de la vista o "Reiniciar" cambia la época, y entonces la
 * siguiente espera de esa corrida LANZA `Cancelado` en vez de regresar: el resto del paso no se
 * ejecuta (no borra la entrada de la bitácora, no lanza la consulta). `start` lo atrapa.
 * "Siguiente" (`skip`) es otra cosa: termina rápido el paso, sin cancelarlo.
 */
export class Cancelado extends Error {
  constructor() {
    super("guion cancelado");
    this.name = "Cancelado";
  }
}

export interface ControlGuion {
  /** "Siguiente": las esperas del paso en curso regresan de inmediato */
  skip: boolean;
  paused: boolean;
  /** `?paso=N`: corre rápido hasta N */
  target: number;
  /** cambia al salir o reiniciar: cancela la corrida que tenía la anterior */
  epoch: number;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** lanza `Cancelado` si la corrida `epoch` ya no es la vigente */
export function sigueViva(ctl: ControlGuion, epoch: number) {
  if (ctl.epoch !== epoch) throw new Cancelado();
}

/** espera `ms` (sin contar la pausa) dentro de la corrida `epoch`; lanza `Cancelado` si la cancelan */
export async function esperar(ctl: ControlGuion, epoch: number, ms: number, tick = 50) {
  let left = ms;
  while (left > 0) {
    sigueViva(ctl, epoch);
    if (ctl.skip) return;
    await sleep(tick);
    if (!ctl.paused) left -= tick;
  }
  sigueViva(ctl, epoch);
}
