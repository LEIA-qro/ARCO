/**
 * Mapa de Querétaro: API pública del módulo compartido. Fuera de `components/mapa/` solo se importa
 * de aquí (lo revisa `frontera.test.ts`): nadie más dibuja el estado ni lee sus datos geográficos.
 *
 * - `Diorama`: mapa del inicio y del pitch. Opciones en `PropsDiorama`. Se pinta con la maqueta neon
 *   de Acceso (neon/) gobernada por el guion de consultas (guion.ts): mismos tiempos que antes.
 * - `EscenarioNeon`: recorrido aleatorio por las 17 instituciones en Acceso (la misma maqueta).
 * - `crearConductor` + `usarScroll`: reloj guiado por el scroll, un ancla del guion por sección.
 *   `usarScroll` también suaviza las muescas de la rueda de mouse en la página (scroll.ts).
 * - `MOMENTOS`: instantes del guion que se pueden anclar (estado, pregunta, firmado, bloqueo, resumen).
 * - `ATRIBUCION`: la fuente del mapa (INEGI), que debe quedar visible donde se muestre.
 */
export { Diorama, type PropsDiorama } from "./diorama";
export { crearConductor, instanteDe, type ConductorScroll } from "./conductor";
export { usarScroll } from "./scroll";
export { MOMENTOS, T_QUIETO } from "./guion";
export { ATRIBUCION } from "./queretaro";
export type { Caja2 } from "./camara";
export { EscenarioNeon } from "./neon/escenario";
