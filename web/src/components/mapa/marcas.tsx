/**
 * Familia de marcas del mapa. Todo lo que se dibuja sobre el plano es un objeto con base, altura y
 * sombra, no un punto de gráfica:
 *
 * - Sede: un marcador clavado en su lugar real. Huella escorzada sobre el plano, poste vertical con
 *   altura (constante en pantalla) y cabeza redonda de frente; su sombra cae sobre el plano. SEJUVE,
 *   que pregunta, es el más alto y azul; los custodios, medianos; los de presencia, bajos y grises.
 * - El estado de la sede vive en la cabeza y se lee sin color: en curso (anillo punteado), decidiendo
 *   (anillo que se completa), respondió sí (palomita), respondió no (aro vacío con raya), bloqueó
 *   (disco con barra, como señal de no pasar) más su frontera.
 * - Bloqueo: ocurre en la frontera de la dependencia que rechaza. Una cerca circular se levanta
 *   alrededor de la sede (cilindro bajo, rojo) y la consulta se detiene contra ella y cae. Queda la
 *   cerca, el disco con barra y la ruta cortada.
 * - Consulta en viaje: un rombo sellado (rombo con un sello al centro) que vuela con su sombra en el
 *   plano y una plomada fina que dice a qué altura va. Deja traza continua.
 * - Respuesta firmada: un sello redondo con palomita; deja traza punteada. Forma y traza la separan de
 *   la consulta aunque no se vea el color.
 * - Ruta ocurrida: al terminar, ida y vuelta se funden en una sola línea fina; la bloqueada, fina,
 *   discontinua y roja hasta la cerca.
 * - Capital en el estado completo: un marcador chico con ondas escorzadas sobre el plano.
 *
 * Rojo solo para el bloqueo. Todo en px de pantalla: mismo tamaño con cualquier zoom.
 */
import { circuloPlano, clamp01, easeOut, pts, type Proyeccion, type V3, type Vec } from "./escena";

export type Rol = "consulta" | "custodio" | "presencia";
export type EstadoSede = "reposo" | "origen" | "destino" | "decidiendo" | "si" | "no" | "bloqueo";

/** altura del poste y radio de la cabeza, en px */
export const ALTURA: Record<Rol, number> = { consulta: 62, custodio: 50, presencia: 26 };
export const RADIO: Record<Rol, number> = { consulta: 15, custodio: 13.5, presencia: 7 };
export const HUELLA: Record<Rol, number> = { consulta: 14, custodio: 13, presencia: 7 };
/** radio de la cerca del bloqueo, en px */
export const CERCA_R = 26;

export interface Geo {
  rol: Rol;
  base: V3;
  cabeza: V3;
  sBase: Vec;
  sCabeza: Vec;
  r: number;
}

export function geometria(P: Proyeccion, punto: Vec, rol: Rol): Geo {
  const base = { x: punto.x, y: punto.y, z: P.grosor };
  const cabeza = { ...base, z: P.grosor + P.alto(ALTURA[rol]) };
  return { rol, base, cabeza, sBase: P.p(base.x, base.y, base.z), sCabeza: P.p(cabeza.x, cabeza.y, cabeza.z), r: RADIO[rol] };
}

/** la luz viene de arriba a la izquierda de la pantalla: la sombra cae abajo a la derecha */
export function sombraDe(P: Proyeccion, g: Geo): Vec {
  const h = ALTURA[g.rol];
  return P.inversa({ x: g.sBase.x + h * 0.55, y: g.sBase.y + h * 0.18 });
}

/** huella, sombra del poste y de la cabeza; y las ondas del origen cuando pregunta */
export function Suelo({ P, g, estado, fase }: { P: Proyeccion; g: Geo; estado: EstadoSede; fase: number }) {
  const sc = sombraDe(P, g);
  const sSombra = P.p(sc.x, sc.y, P.grosor);
  return (
    <g>
      <line x1={g.sBase.x} y1={g.sBase.y} x2={sSombra.x} y2={sSombra.y} className="stroke-foreground/[0.13] dark:stroke-black/70" strokeWidth={2.5} strokeLinecap="round" />
      <polygon points={pts(circuloPlano(P, sc, g.r * 0.95, P.grosor, 20))} className="fill-foreground/[0.13] dark:fill-black/70" />
      {estado === "origen" &&
        [0, 0.5].map((d) => {
          const x = (fase + d) % 1;
          return <polygon key={d} points={pts(circuloPlano(P, g.base, HUELLA[g.rol] + 30 * easeOut(x), P.grosor))} fill="none" className="stroke-brand-2 dark:stroke-brand-3" strokeWidth={2} opacity={1 - x} />;
        })}
      <polygon
        points={pts(circuloPlano(P, g.base, HUELLA[g.rol], P.grosor))}
        className={g.rol === "presencia" ? "fill-background stroke-muted-foreground/60" : "fill-background stroke-foreground/50"}
        strokeWidth={1.5}
      />
    </g>
  );
}

export function Poste({ g }: { g: Geo }) {
  return (
    <line
      x1={g.sBase.x}
      y1={g.sBase.y}
      x2={g.sCabeza.x}
      y2={g.sCabeza.y}
      className={g.rol === "presencia" ? "stroke-muted-foreground/70" : "stroke-foreground/75"}
      strokeWidth={g.rol === "presencia" ? 2.25 : 3.5}
      strokeLinecap="round"
    />
  );
}

/** cabeza del marcador con su estado. `prog` avanza la decisión (0–1); `destello` es la respuesta que llega (0–1) */
export function Cabeza({ g, estado, prog = 0, destello = 0 }: { g: Geo; estado: EstadoSede; prog?: number; destello?: number }) {
  const { x, y } = g.sCabeza;
  const r = g.r;
  const relleno =
    g.rol === "presencia"
      ? "fill-muted-foreground"
      : estado === "si"
        ? "fill-ok"
        : estado === "bloqueo"
          ? "fill-blocked"
          : estado === "no"
            ? "fill-background"
            : g.rol === "consulta"
              ? "fill-brand-2 dark:fill-brand-3"
              : "fill-foreground";
  const R = r + 6.5;
  return (
    <g>
      {estado === "destino" && <circle cx={x} cy={y} r={R} fill="none" className="stroke-foreground" strokeWidth={2} strokeDasharray="3 3.2" />}
      {estado === "decidiendo" && (
        <>
          <circle cx={x} cy={y} r={R} fill="none" className="stroke-foreground/20" strokeWidth={2.5} />
          <path d={arco(x, y, R, prog)} fill="none" className="stroke-foreground" strokeWidth={2.5} strokeLinecap="round" />
        </>
      )}
      {destello > 0 && destello < 1 && <circle cx={x} cy={y} r={r + 3 + 14 * easeOut(destello)} fill="none" className="stroke-ok" strokeWidth={2.5} opacity={1 - destello} />}
      <circle cx={x} cy={y} r={r} className={relleno} stroke="var(--background)" strokeWidth={2.5} />
      {estado === "no" && <circle cx={x} cy={y} r={r - 1.5} fill="none" className="stroke-foreground" strokeWidth={3} />}
      <Glifo x={x} y={y} r={r} estado={estado} />
    </g>
  );
}

function Glifo({ x, y, r, estado }: { x: number; y: number; r: number; estado: EstadoSede }) {
  if (estado === "si") return <path d={palomita(x, y, r)} fill="none" stroke="var(--background)" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" />;
  if (estado === "no") return <line x1={x - r * 0.42} y1={y} x2={x + r * 0.42} y2={y} className="stroke-foreground" strokeWidth={3} strokeLinecap="round" />;
  if (estado === "bloqueo") return <line x1={x - r * 0.52} y1={y} x2={x + r * 0.52} y2={y} stroke="var(--background)" strokeWidth={3.6} strokeLinecap="round" />;
  return null;
}

export const palomita = (x: number, y: number, r: number) => `M${x - r * 0.45} ${y + r * 0.02} L${x - r * 0.1} ${y + r * 0.36} L${x + r * 0.48} ${y - r * 0.34}`;

export function arco(x: number, y: number, R: number, p: number) {
  const a = Math.min(0.999, Math.max(0.001, p)) * Math.PI * 2;
  const x1 = x + R * Math.sin(a);
  const y1 = y - R * Math.cos(a);
  return `M${x} ${y - R} A${R} ${R} 0 ${a > Math.PI ? 1 : 0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`;
}

/** envolvente convexa (cadena monótona) */
export function envolvente(p: Vec[]): Vec[] {
  const s = [...p].sort((a, b) => a.x - b.x || a.y - b.y);
  const cruz = (o: Vec, a: Vec, b: Vec) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);
  const lo: Vec[] = [];
  for (const q of s) {
    while (lo.length >= 2 && cruz(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop();
    lo.push(q);
  }
  const hi: Vec[] = [];
  for (const q of [...s].reverse()) {
    while (hi.length >= 2 && cruz(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop();
    hi.push(q);
  }
  return [...lo.slice(0, -1), ...hi.slice(0, -1)];
}

/** la frontera de la dependencia que rechaza: una cerca circular que se levanta alrededor de su base */
export function Cerca({ P, g, crece, baja = 0 }: { P: Proyeccion; g: Geo; crece: number; baja?: number }) {
  if (crece <= 0) return null;
  // se levanta a la altura de la cabeza para detener la consulta; después baja a un cerco bajo que queda como huella
  const alto = (ALTURA[g.rol] + 14) * easeOut(crece) * (1 - 0.72 * easeOut(baja));
  const abajo = circuloPlano(P, g.base, CERCA_R, P.grosor, 36);
  const arriba = circuloPlano(P, g.base, CERCA_R, P.grosor + P.alto(alto), 36);
  return (
    <g>
      <polygon points={pts(envolvente([...abajo, ...arriba]))} className="fill-blocked/[0.1] dark:fill-blocked/[0.14]" />
      <polygon points={pts(abajo)} fill="none" className="stroke-blocked/60" strokeWidth={1.5} />
      <polygon points={pts(arriba)} fill="none" className="stroke-blocked" strokeWidth={2.5} />
    </g>
  );
}

/** sombra de un objeto en vuelo y la plomada que la une a él */
function SombraVuelo({ q, suelo }: { q: Vec; suelo: Vec }) {
  return (
    <g>
      <line x1={q.x} y1={q.y} x2={suelo.x} y2={suelo.y} className="stroke-foreground/20" strokeWidth={1} strokeDasharray="2 3" />
      <ellipse cx={suelo.x} cy={suelo.y} rx={8} ry={3} className="fill-foreground/20 dark:fill-black/70" />
    </g>
  );
}

/** la consulta en viaje: rombo sellado */
export function Consulta({ q, suelo, escala = 1 }: { q: Vec; suelo?: Vec; escala?: number }) {
  const s = 11 * escala;
  return (
    <g>
      {suelo && <SombraVuelo q={q} suelo={suelo} />}
      <polygon points={pts([{ x: q.x, y: q.y - s }, { x: q.x + s, y: q.y }, { x: q.x, y: q.y + s }, { x: q.x - s, y: q.y }])} className="fill-brand-2 dark:fill-brand-3" stroke="var(--background)" strokeWidth={2} strokeLinejoin="round" />
      <circle cx={q.x} cy={q.y} r={3 * escala} fill="var(--background)" />
    </g>
  );
}

/** la respuesta firmada: sello redondo con palomita */
export function Respuesta({ q, suelo }: { q: Vec; suelo?: Vec }) {
  return (
    <g>
      {suelo && <SombraVuelo q={q} suelo={suelo} />}
      <circle cx={q.x} cy={q.y} r={10} className="fill-ok" stroke="var(--background)" strokeWidth={2} />
      <path d={palomita(q.x, q.y, 9.5)} fill="none" stroke="var(--background)" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

/** trazas en curso: la consulta deja línea continua; la respuesta, punteada */
export function Traza({ puntos, tipo, sombra }: { puntos: Vec[]; tipo: "consulta" | "respuesta"; sombra?: Vec[] }) {
  return (
    <g>
      {sombra && <polyline points={pts(sombra)} fill="none" className="stroke-foreground/[0.12] dark:stroke-white/[0.1]" strokeWidth={3} strokeLinecap="round" />}
      <polyline
        points={pts(puntos)}
        fill="none"
        className={tipo === "consulta" ? "stroke-brand-2 dark:stroke-brand-3" : "stroke-ok"}
        strokeWidth={tipo === "consulta" ? 3.5 : 4}
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={tipo === "respuesta" ? "0.1 8" : undefined}
      />
    </g>
  );
}

/** ruta ya ocurrida: una sola línea fina por consulta */
export function Ruta({ puntos, bloqueada }: { puntos: Vec[]; bloqueada: boolean }) {
  return (
    <polyline
      points={pts(puntos)}
      fill="none"
      className={bloqueada ? "stroke-blocked/75" : "stroke-foreground/35 dark:stroke-foreground/40"}
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeDasharray={bloqueada ? "6 5" : undefined}
    />
  );
}

/** la capital en el estado completo: marcador chico y ondas escorzadas sobre el plano */
export function Capital({ P, c, fase }: { P: Proyeccion; c: Vec; fase: number }) {
  const base = P.p(c.x, c.y, P.grosor);
  const cabeza = P.p(c.x, c.y, P.grosor + P.alto(22));
  return (
    <g>
      {[0, 0.5].map((d) => {
        const x = (fase + d) % 1;
        return <polygon key={d} points={pts(circuloPlano(P, c, 5 + 26 * easeOut(x), P.grosor))} fill="none" className="stroke-brand-2 dark:stroke-brand-3" strokeWidth={2} opacity={clamp01(1 - x)} />;
      })}
      <line x1={base.x} y1={base.y} x2={cabeza.x} y2={cabeza.y} className="stroke-foreground/75" strokeWidth={2.25} strokeLinecap="round" />
      <circle cx={cabeza.x} cy={cabeza.y} r={7} className="fill-brand-2 dark:fill-brand-3" stroke="var(--background)" strokeWidth={2} />
    </g>
  );
}
