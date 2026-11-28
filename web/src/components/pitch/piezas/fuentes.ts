/**
 * «Cuando terminen de cargar las fuentes, vuelve a medir». Se escucha el evento `loadingdone` en vez de
 * leer `document.fonts.ready`: en Chromium ese getter obliga a recalcular estilos del árbol recién
 * montado, y en la pre-carga de la demo eso alargaba la tarea de montaje (y se repetía en cada beat).
 * Si ninguna fuente está cargando, no pasa nada: la medida que ya se hizo vale.
 */
export function alCargarFuentes(fn: () => void): () => void {
  const f = typeof document === "undefined" ? undefined : document.fonts;
  if (!f?.addEventListener) return () => {};
  const h = () => fn();
  f.addEventListener("loadingdone", h);
  return () => f.removeEventListener("loadingdone", h);
}
