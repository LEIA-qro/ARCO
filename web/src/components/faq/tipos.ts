/** Una pregunta con su respuesta corta, lista para leerse en pantalla. */
export type Pregunta = {
  pregunta: string;
  respuesta: string;
};

/** Un bloque de preguntas con su título (p. ej. «Costo», «Privacidad»). */
export type Grupo = {
  titulo: string;
  preguntas: readonly Pregunta[];
};
