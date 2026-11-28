/**
 * Qué opciones del laboratorio ya no compiten y cuáles quedaron elegidas (decisiones de Felipe).
 *
 * Archivar NO borra nada: la escena sigue en el registro, se abre con `?escena=<id>` y aparece en la
 * sección «Archivo» de la galería. Para devolver una a la lista, quita su id de `ARCHIVADAS`.
 */
export const ELEGIDAS: ReadonlySet<string> = new Set(["gancho-a", "problema-b", "solucion-a", "cierre-a"]);

export const ARCHIVADAS: ReadonlySet<string> = new Set([
  // cierre: se queda «Contador frente al 0» (cierre-a)
  "cierre-b", "cierre-d", "cierre-e", "cierre-f",
  // gancho: se queda el contador (gancho-a)
  "gancho-c", "gancho-d", "gancho-e", "gancho-f",
  // problema: se queda «Barras y columna» (problema-b)
  "problema-a", "problema-c", "problema-d", "problema-e",
  // solución: se queda el login real (solucion-a); la explicación «Qué es ARCO» entra como opciones nuevas
  "solucion-b", "solucion-c", "solucion-d", "solucion-e", "solucion-f",
  // el mapa solo va en el login y en el piloto: fuera de la lista las demás escenas con mapa
  "gancho-b", "consulta-a", "consulta-b", "consulta-d", "bloqueo-b", "bloqueo-f", "valor-c", "cierre-c",
]);

export const archivada = (id: string) => ARCHIVADAS.has(id);
