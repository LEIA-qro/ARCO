/** Motor del pitch: reloj fuera de React y los hooks con que las escenas lo leen. */
export { EscenaViva, useEscena, useCuadro, useValor, useDiscreto, type PropsEscenaViva } from "./contexto";
export { crearReloj, lineaDeTiempo, finDeBeat, HORA_CONGELADA, type Reloj, type OpcionesReloj } from "./reloj";
export { leerParametros, type ParametrosPitch } from "./parametros";
export { CURVAS, clamp01, mezcla, bezier } from "./curvas";
export { RelojPresentacion, type RelojCompartido } from "./presentacion";
