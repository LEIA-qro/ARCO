/**
 * Qué opciones del laboratorio ya no compiten y cuáles quedaron elegidas (decisiones de Felipe).
 *
 * Archivar NO borra nada: la escena sigue en el registro, se abre con `?escena=<id>` y aparece en la
 * sección «Archivo» de la galería. Para devolver una a la lista, quita su id de `ARCHIVADAS`.
 */
export const ELEGIDAS: ReadonlySet<string> = new Set(["gancho-a", "problema-b", "que-es-c", "consulta-g", "valor-h", "piloto-h", "cierre-a"]);

export const ARCHIVADAS: ReadonlySet<string> = new Set([
  // viabilidad: se queda «El mismo plano» (piloto-h); las anteriores contaban el guion viejo (90 días, 1 de 5)
  "piloto-a", "piloto-b", "piloto-c", "piloto-d", "piloto-e", "piloto-f", "piloto-g", "piloto-i", "piloto-j",
  // valor: se queda «La cifra y lo que cuelga» (valor-h)
  "valor-a", "valor-b", "valor-d", "valor-e", "valor-f", "valor-g", "valor-i",
  // cierre: se queda «Contador frente al 0» (cierre-a)
  "cierre-b", "cierre-d", "cierre-e", "cierre-f",
  // gancho: se queda el contador (gancho-a)
  "gancho-c", "gancho-d", "gancho-e", "gancho-f",
  // problema: se queda «De los ataques a las copias» (problema-b, antes «Barras y columna»)
  "problema-a", "problema-c", "problema-d", "problema-e",
  // qué es ARCO: se queda «El conector» (que-es-c)
  "que-es-a", "que-es-b", "que-es-d", "que-es-e",
  // solución: el login real (solucion-a) ahora es el arranque de la demo (consulta-g); el momento queda sin vigentes
  "solucion-a", "solucion-b", "solucion-c", "solucion-d", "solucion-e", "solucion-f",
  // demo: una sola escena continua (consulta-g): entrar, verificar, bloqueo de Finanzas y Mis datos
  "consulta-a", "consulta-b", "consulta-c", "consulta-d", "consulta-e", "consulta-f",
  // demo 2 ya no es un momento aparte: el bloqueo va dentro de consulta-g
  "bloqueo-a", "bloqueo-b", "bloqueo-c", "bloqueo-d", "bloqueo-e", "bloqueo-f",
  // el mapa solo va en el login y en el piloto: fuera de la lista las demás escenas con mapa
  "gancho-b", "valor-c", "cierre-c",
]);

export const archivada = (id: string) => ARCHIVADAS.has(id);
