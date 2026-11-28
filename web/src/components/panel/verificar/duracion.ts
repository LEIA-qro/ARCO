/** "11 min 56 s" (o "56 s"): la espera del límite como duración, que no se lea como hora ("11:56"). */
export function duracion(ms: number): string {
  const mm = Math.floor(ms / 60000);
  const ss = Math.floor((ms % 60000) / 1000);
  return mm > 0 ? `${mm} min ${ss} s` : `${ss} s`;
}
