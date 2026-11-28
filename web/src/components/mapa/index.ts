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
 *
 * Un solo motor y una sola apariencia (neon/): maqueta, colores y nombres de sede salen de
 * `neon/vuelo/sedes-vuelo.ts` y nadie los copia (lo revisa `frontera.test.ts`). El mapa trae su propio
 * fondo oscuro en cualquier tema. Verde = respuesta firmada; rojo solo para el rechazo de Finanzas.
 *
 * Revisión: `?t=<s>` congela un instante (mismo instante, mismo cuadro). Movimiento reducido (o la
 * prop `quieto`, o `?movimiento=reducido` en Acceso) deja un cuadro fijo legible; en Acceso,
 * `?movimiento=completo` lo anima aunque el sistema pida menos movimiento.
 *
 * Límites: hasta `MAX_GL` (6) mapas con edificios en WebGL2 a la vez por página (neon/vuelo/contextos.ts);
 * los demás, o sin WebGL, dibujan la ciudad en 2D. Al desmontar se suelta el contexto. La raíz expone
 * `data-fase` (estado, acercamiento, zona, pregunta, decision, respuesta, bloqueo, retiro, resumen,
 * alejamiento en el Diorama) para pruebas y capturas; no lleva estado de React por cuadro.
 */
export { Diorama, type PropsDiorama } from "./diorama";
export { crearConductor, instanteDe, type ConductorScroll } from "./conductor";
export { usarScroll } from "./scroll";
export { MOMENTOS, T_QUIETO } from "./guion";
export { ATRIBUCION } from "./queretaro";
export type { Caja2 } from "./camara";
export { EscenarioNeon } from "./neon/escenario";
