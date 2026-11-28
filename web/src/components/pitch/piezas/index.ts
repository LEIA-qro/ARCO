/** Piezas compartidas del pitch. Las escenas importan de aquí (y del motor, `../motor`). */
export { Contador, ContadorEsquina, Cifra, formatoCifra, decimalesDe, valorContador, type PropsContador, type PropsCifra } from "./contador";
export { Fuente, CLASE_REFERENCIA, type Esquina, type LineaFuente } from "./fuente";
export { CursorFantasma, Tecleo, escrito, duracionTecleo, type Parada, type Punto } from "./cursor";
export { Camara, entreRegiones, transformDe } from "./camara";
export { PuertoUI, type PropsPuertoUI } from "./puerto-ui";
export { MapaPitch, CREDITO_MAPA, type PropsMapaPitch } from "./mapa-pitch";
export { Rotulo } from "./rotulo";
export { controladorVerificar, siFirmado, DATOS_PRUEBA, PROGRAMA_SEJUVE, type EstadoVerificar } from "./guiones/verificar";
