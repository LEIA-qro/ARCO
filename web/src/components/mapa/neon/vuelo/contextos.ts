/**
 * Contextos WebGL de los mapas neon. El navegador tiene un tope (Chrome: 16 por página) y, al pasarlo,
 * tira el más viejo sin avisar. El pitch monta varios mapas a la vez, así que los volúmenes piden su
 * contexto aquí: hasta `MAX_GL` a la vez; los demás dibujan la ciudad en 2D (el respaldo de siempre).
 * Al desmontar se suelta el contexto de verdad (WEBGL_lose_context), no al recolector de basura; si el
 * lienzo sigue en la página (el efecto solo se volvió a correr) se conserva para reusarlo.
 */
export const MAX_GL = 6;
const vivos = new Set<HTMLCanvasElement>();

/** cuántos contextos de mapa hay ahora (pruebas y diagnóstico) */
export const contextosVivos = () => vivos.size;

export function tomarContexto(canvas: HTMLCanvasElement): WebGL2RenderingContext | null {
  if (!vivos.has(canvas) && vivos.size >= MAX_GL) return null;
  let gl: WebGL2RenderingContext | null;
  try {
    gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
  } catch {
    // una GPU en lista negra o un controlador que falla puede lanzar en vez de dar null: ciudad en 2D
    return null;
  }
  if (!gl || gl.isContextLost()) return null;
  vivos.add(canvas);
  return gl;
}

export function soltarContexto(canvas: HTMLCanvasElement) {
  if (!vivos.delete(canvas)) return;
  // React desmonta el DOM después de limpiar los efectos: se decide en la siguiente vuelta
  setTimeout(() => {
    if (canvas.isConnected || vivos.has(canvas)) return;
    canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
  }, 0);
}
