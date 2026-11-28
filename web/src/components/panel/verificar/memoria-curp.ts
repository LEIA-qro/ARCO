/**
 * La CURP del trámite en curso, solo en memoria de la pestaña (vive en un `useRef` de `useVerify`).
 * Al mostrar el resultado el campo se vacía y enseña la enmascarada; esta copia deja que
 * "Reintentar" y "Agrégala y verifica de nuevo" funcionen con un clic, sin reescribirla.
 * Nunca va a sessionStorage ni a ningún estado de React. Se olvida con "Nuevo trámite", al
 * cambiar de folio, al escribir otra CURP y al desmontar la vista.
 */
export class MemoriaCurp {
  #curp: string | null = null;
  #folio: string | null = null;

  /** guarda la CURP con la que se consultó ese folio */
  guardar(curp: string, folio: string) {
    this.#curp = curp;
    this.#folio = folio;
  }

  /** la CURP con la que se envía: la escrita en el campo o, si está vacío, la del trámite en curso */
  paraEnviar(escrita: string): string {
    return escrita || this.#curp || "";
  }

  /** el folio del campo cambió: si ya no es el del trámite, la CURP se olvida */
  folioCambio(folio: string) {
    if (this.#curp !== null && folio !== this.#folio) this.borrar();
  }

  borrar() {
    this.#curp = null;
    this.#folio = null;
  }

  get retenida(): boolean {
    return this.#curp !== null;
  }
}
