/**
 * Pintor del diorama, fuera de React. Crea una vez los elementos SVG de las marcas (sedes, consultas,
 * capital, rótulos) y en cada cuadro solo escribe sus atributos, y solo los que cambiaron. La placa del
 * estado no está aquí: es un mapa de bits que se mueve con una transformación CSS (lienzo.ts).
 *
 * La lógica de qué se ve y cómo es la de marcas.tsx (la familia de marcas; la lámina `?muestra=nodos`
 * la sigue dibujando con esos componentes React): mismas formas, clases y tamaños.
 *
 * Los rótulos se colocan sin choques una vez por fase del guion y tramo de cámara, con la cámara del
 * final del tramo; en cada cuadro solo siguen a su cabeza con el mismo desplazamiento.
 *
 * Opcional (`nombres`): la capa de nombres de municipios (nombres.ts), colocada igual que los rótulos
 * (una vez por tramo) y proyectada en cada cuadro. El acceso la tiene apagada.
 */
import { camaras, centroSeguro, mezclar, type Area } from "./camara";
import { colocarNombres, type NombrePuesto } from "./nombres";
import { REPOSO, circuloPlano, clamp01, easeIn, easeOut, proyector, pts, salto, trazo, type Proyeccion, type Salto, type Vec } from "./escena";
import { poppins } from "./etiquetas";
import { CICLO, F, LEAD, SOLICITUDES, T_RESUMEN, claveDeFase, foco, opacidad, tramo } from "./guion";
import { Lienzo } from "./lienzo";
import { ALTURA, CERCA_R, HUELLA, arco, envolvente, geometria, palomita, sombraDe, type EstadoSede, type Geo } from "./marcas";
import { cajaDe, colocar, type Caja, type Rotulo } from "./rotulos";
import { ANCLA, DEMO, SEDES, type Sede, type SedeId } from "./sedes";

const NS = "http://www.w3.org/2000/svg";
const valores = new WeakMap<Element, Map<string, string>>();

/** escribe un atributo solo si cambió */
function fijar(e: Element, k: string, v: string | number) {
  const s = typeof v === "number" ? (Number.isInteger(v) ? String(v) : v.toFixed(2)) : v;
  let m = valores.get(e);
  if (!m) valores.set(e, (m = new Map()));
  if (m.get(k) === s) return;
  m.set(k, s);
  e.setAttribute(k, s);
}
const ver = (e: Element, si: boolean) => fijar(e, "display", si ? "inline" : "none");
const opac = (e: Element, o: number) => fijar(e, "opacity", (Math.round(o * 100) / 100).toString());

function crear<K extends keyof SVGElementTagNameMap>(tag: K, padre: Element, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  padre.appendChild(e);
  return e;
}

const suaveIO = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
const f1 = (n: number) => n.toFixed(1);

interface ElSede {
  sede: Sede;
  suelo: SVGGElement;
  sombraL: SVGLineElement;
  sombraP: SVGPolygonElement;
  ondas: SVGPolygonElement[];
  huella: SVGPolygonElement;
  poste: SVGLineElement;
  cab: SVGGElement;
  aDest: SVGCircleElement;
  aBase: SVGCircleElement;
  aArco: SVGPathElement;
  destello: SVGCircleElement;
  cabeza: SVGCircleElement;
  aroNo: SVGCircleElement;
  glifo: SVGPathElement;
  texto: SVGTextElement;
  t1: SVGTSpanElement;
  t2: SVGTSpanElement;
}

interface ElPaquete {
  g: SVGGElement;
  plom: SVGLineElement;
  somb: SVGEllipseElement;
  cuerpo: SVGPolygonElement | SVGCircleElement;
  marca: SVGCircleElement | SVGPathElement;
}

interface ElSol {
  ruta: SVGPolylineElement;
  sIda: SVGPolylineElement;
  ida: SVGPolylineElement;
  sVuelta: SVGPolylineElement;
  vuelta: SVGPolylineElement;
  cerca: { g: SVGGElement; env: SVGPolygonElement; abajo: SVGPolygonElement; arriba: SVGPolygonElement };
  consulta: ElPaquete;
  respuesta: ElPaquete;
}

interface Desplazado {
  dx: number;
  dy: number;
  anchor: string;
  sub: boolean;
  f: number;
  fs: number;
}

export interface OpcionesPintor {
  /** capa de nombres de municipios (18 en el estado; de cerca, los que se ven) */
  nombres?: boolean;
}

interface CapaNombres {
  lejos: SVGGElement;
  cerca: SVGGElement;
  textosLejos: SVGTextElement[];
  textosCerca: SVGTextElement[];
  puestosLejos: NombrePuesto[];
  puestosCerca: NombrePuesto[];
}

export class Pintor {
  private area: Area | null = null;
  private cams: ReturnType<typeof camaras> | null = null;
  private sedes: Record<SedeId, ElSede>;
  private sols: ElSol[];
  private capital: { g: SVGGElement; ondas: SVGPolygonElement[]; linea: SVGLineElement; cabeza: SVGCircleElement };
  private claveRotulos = "";
  private rotulos = new Map<string, Desplazado>();
  private nombres: CapaNombres | null = null;
  readonly lienzo: Lienzo;

  constructor(
    private svg: SVGSVGElement,
    paraWorker: [HTMLCanvasElement, HTMLCanvasElement],
    locales: [HTMLCanvasElement, HTMLCanvasElement],
    raiz: HTMLElement,
    opciones: OpcionesPintor = {},
  ) {
    this.lienzo = Lienzo.de(paraWorker, locales, raiz);
    svg.replaceChildren();
    const capa = () => crear("g", svg);
    if (opciones.nombres) {
      // debajo de todas las marcas: es parte del suelo
      const g = capa();
      const grupo = () => crear("g", g, { class: "fill-muted-foreground [stroke:var(--background)] dark:[stroke:var(--muted)]", "stroke-width": 5, "paint-order": "stroke", "stroke-linejoin": "round", "font-weight": 500, style: "letter-spacing:0.14em" });
      const textos = (padre: SVGGElement) => Array.from({ length: 18 }, () => crear("text", padre, { "text-anchor": "middle", display: "none", class: "font-sans" }));
      const lejos = grupo();
      const cerca = grupo();
      this.nombres = { lejos, cerca, textosLejos: textos(lejos), textosCerca: textos(cerca), puestosLejos: [], puestosCerca: [] };
    }
    const lCapital = capa();
    const lSuelo = capa();
    const lRutas = capa();
    const lPostes = capa();
    const lTrazas = capa();
    const lCercas = capa();
    const lCabezas = capa();
    const lPaquetes = capa();
    const lRotulos = capa();

    // capital (estado completo)
    const cg = crear("g", lCapital);
    this.capital = {
      g: cg,
      ondas: [0, 1].map(() => crear("polygon", cg, { fill: "none", class: "stroke-brand-2 dark:stroke-brand-3", "stroke-width": 2 })),
      linea: crear("line", cg, { class: "stroke-foreground/75", "stroke-width": 2.25, "stroke-linecap": "round" }),
      cabeza: crear("circle", cg, { r: 7, class: "fill-brand-2 dark:fill-brand-3", stroke: "var(--background)", "stroke-width": 2 }),
    };

    this.sedes = Object.fromEntries(
      SEDES.map((s) => {
        const pres = s.papel === "presencia";
        const suelo = crear("g", lSuelo);
        const sombraL = crear("line", suelo, { class: "stroke-foreground/[0.13] dark:stroke-black/70", "stroke-width": 2.5, "stroke-linecap": "round" });
        const sombraP = crear("polygon", suelo, { class: "fill-foreground/[0.13] dark:fill-black/70" });
        const ondas = [0, 1].map(() => crear("polygon", suelo, { fill: "none", class: "stroke-brand-2 dark:stroke-brand-3", "stroke-width": 2 }));
        const huella = crear("polygon", suelo, { class: pres ? "fill-background stroke-muted-foreground/60" : "fill-background stroke-foreground/50", "stroke-width": 1.5 });
        const poste = crear("line", lPostes, { class: pres ? "stroke-muted-foreground/70" : "stroke-foreground/75", "stroke-width": pres ? 2.25 : 3.5, "stroke-linecap": "round" });
        const cab = crear("g", lCabezas);
        const aDest = crear("circle", cab, { fill: "none", class: "stroke-foreground", "stroke-width": 2, "stroke-dasharray": "3 3.2" });
        const aBase = crear("circle", cab, { fill: "none", class: "stroke-foreground/20", "stroke-width": 2.5 });
        const aArco = crear("path", cab, { fill: "none", class: "stroke-foreground", "stroke-width": 2.5, "stroke-linecap": "round" });
        const destello = crear("circle", cab, { fill: "none", class: "stroke-ok", "stroke-width": 2.5 });
        const cabeza = crear("circle", cab, { stroke: "var(--background)", "stroke-width": 2.5 });
        const aroNo = crear("circle", cab, { fill: "none", class: "stroke-foreground", "stroke-width": 3 });
        const glifo = crear("path", cab, { fill: "none", "stroke-linecap": "round", "stroke-linejoin": "round" });
        const texto = crear("text", lRotulos, { "stroke-width": 6, "paint-order": "stroke", "stroke-linejoin": "round", class: "[stroke:var(--background)] dark:[stroke:var(--muted)]" });
        const t1 = crear("tspan", texto, {
          "font-weight": 600,
          class: `${poppins.className} ${s.papel === "consulta" ? "fill-brand dark:fill-foreground" : pres ? "fill-muted-foreground" : "fill-foreground"}`,
          style: "letter-spacing:0.01em",
        });
        t1.textContent = s.siglas;
        const t2 = crear("tspan", texto, { "font-weight": 600, class: "fill-blocked font-sans" });
        t2.textContent = "Bloqueada";
        return [s.id, { sede: s, suelo, sombraL, sombraP, ondas, huella, poste, cab, aDest, aBase, aArco, destello, cabeza, aroNo, glifo, texto, t1, t2 }];
      }),
    ) as Record<SedeId, ElSede>;

    const paquete = (tipo: "consulta" | "respuesta"): ElPaquete => {
      const g = crear("g", lPaquetes);
      const plom = crear("line", g, { class: "stroke-foreground/20", "stroke-width": 1, "stroke-dasharray": "2 3" });
      const somb = crear("ellipse", g, { rx: 8, ry: 3, class: "fill-foreground/20 dark:fill-black/70" });
      if (tipo === "consulta") {
        const cuerpo = crear("polygon", g, { class: "fill-brand-2 dark:fill-brand-3", stroke: "var(--background)", "stroke-width": 2, "stroke-linejoin": "round" });
        const marca = crear("circle", g, { r: 3, fill: "var(--background)" });
        return { g, plom, somb, cuerpo, marca };
      }
      const cuerpo = crear("circle", g, { r: 10, class: "fill-ok", stroke: "var(--background)", "stroke-width": 2 });
      const marca = crear("path", g, { fill: "none", stroke: "var(--background)", "stroke-width": 2, "stroke-linecap": "round", "stroke-linejoin": "round" });
      return { g, plom, somb, cuerpo, marca };
    };

    this.sols = SOLICITUDES.map((sol) => {
      const ruta = crear("polyline", lRutas, {
        fill: "none",
        class: sol.bloqueada ? "stroke-blocked/75" : "stroke-foreground/35 dark:stroke-foreground/40",
        "stroke-width": 1.75,
        "stroke-linecap": "round",
        ...(sol.bloqueada ? { "stroke-dasharray": "6 5" } : {}),
      });
      const sombra = () => crear("polyline", lTrazas, { fill: "none", class: "stroke-foreground/[0.12] dark:stroke-white/[0.1]", "stroke-width": 3, "stroke-linecap": "round" });
      const sIda = sombra();
      const ida = crear("polyline", lTrazas, { fill: "none", class: "stroke-brand-2 dark:stroke-brand-3", "stroke-width": 3.5, "stroke-linecap": "round", "stroke-linejoin": "round" });
      const sVuelta = sombra();
      const vuelta = crear("polyline", lTrazas, { fill: "none", class: "stroke-ok", "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": "0.1 8" });
      const cg = crear("g", lCercas);
      const cerca = {
        g: cg,
        env: crear("polygon", cg, { class: "fill-blocked/[0.1] dark:fill-blocked/[0.14]" }),
        abajo: crear("polygon", cg, { fill: "none", class: "stroke-blocked/60", "stroke-width": 1.5 }),
        arriba: crear("polygon", cg, { fill: "none", class: "stroke-blocked", "stroke-width": 2.5 }),
      };
      return { ruta, sIda, ida, sVuelta, vuelta, cerca, consulta: paquete("consulta"), respuesta: paquete("respuesta") };
    });
  }

  tamano(area: Area) {
    this.area = area;
    this.cams = camaras(area);
    this.lienzo.tamano(area.w, area.h);
    this.claveRotulos = "";
    if (this.nombres) {
      // lejos: con la cámara del estado en reposo, una vez por tamaño (evita el marcador de la capital)
      const P = proyector(REPOSO.rx, REPOSO.ry, this.cams.de({ tipo: "estado" }), area.w, area.h, centroSeguro(area));
      const c = P.p(CAPITAL.x, CAPITAL.y, P.grosor);
      const evitar = [{ x0: c.x - 14, x1: c.x + 14, y0: c.y - 40, y1: c.y + 10 }];
      this.nombres.puestosLejos = colocarNombres(P, "lejos", area.seguro, evitar);
      this.nombres.puestosCerca = [];
    }
  }

  /**
   * Dibuja el instante `tcCrudo` del guion con la inclinación (rx, ry). `vida` (tiempo real) mueve los
   * pulsos; en el acceso es el mismo reloj del ciclo.
   */
  pintar(tcCrudo: number, rx: number, ry: number, vida = tcCrudo) {
    const area = this.area;
    const cams = this.cams;
    if (!area || !cams) return;
    const tc = ((tcCrudo % CICLO) + CICLO) % CICLO;
    const tr = tramo(tc);
    const cam = mezclar(cams.de(tr.a), cams.de(tr.b), tr.s);
    const centro = centroSeguro(area);
    const P = proyector(rx, ry, cam, area.w, area.h, centro);
    const cerca = clamp01(Math.log(cam.zoom / cams.zEstado) / Math.log(cams.zZona / cams.zEstado));
    const verSedes = clamp01((cerca - 0.55) / 0.3);
    const pulso = 1 - clamp01((cerca - 0.05) / 0.3);
    const tv = ((vida % CICLO) + CICLO) % CICLO;
    const fase = (tv % 1.4) / 1.4;

    this.lienzo.actualizar(P, cerca);
    this.pintarCapital(P, pulso, fase);

    const { estado, prog, destello, cercas } = estados(tc);
    const opSede = opacidades(tc);
    const geos = Object.fromEntries(SEDES.map((s) => [s.id, geometria(P, ANCLA[s.id], s.papel)])) as Record<SedeId, Geo>;

    // sedes
    for (const s of SEDES) {
      const e = this.sedes[s.id];
      const o = verSedes * opSede[s.id];
      const visible = o > 0.01;
      for (const g of [e.suelo, e.poste, e.cab]) {
        ver(g, visible);
        if (visible) opac(g, o);
      }
      if (visible) this.pintarSede(P, e, geos[s.id], estado[s.id], prog[s.id] ?? 0, s.id === "sejuve" ? destello : 0, fase);
    }

    // consultas
    for (let i = 0; i < SOLICITUDES.length; i++) this.pintarSolicitud(P, i, tc, geos, cercas, verSedes);

    // rótulos: colocación por fase y tramo, posición por cuadro
    const clave = `${tr.indice}|${claveDeFase(tc)}|${area.w}x${area.h}`;
    if (clave !== this.claveRotulos) {
      this.claveRotulos = clave;
      // se colocan con la cámara más abierta del tramo (la de menos zoom): al acercarse, las sedes solo se
      // separan, así que los rótulos no pueden chocar en ningún punto del tramo
      const ca = cams.de(tr.a);
      const cb = cams.de(tr.b);
      this.colocarRotulos(tc, ca.zoom < cb.zoom ? ca : cb, area, estado);
      if (this.nombres) this.colocarNombresCerca(tc, ca.zoom > cb.zoom ? ca : cb, area, cams);
    }
    if (this.nombres) this.pintarNombres(P, cerca);
    for (const s of SEDES) {
      const e = this.sedes[s.id];
      const d = this.rotulos.get(s.id);
      const o = d ? clamp01((verSedes - 0.5) / 0.3) * clamp01((opSede[s.id] - 0.5) / 0.2) : 0;
      ver(e.texto, o > 0.01);
      if (!d || o <= 0.01) continue;
      opac(e.texto, o);
      const q = geos[s.id].sCabeza;
      const x = f1(q.x + d.dx);
      fijar(e.texto, "x", x);
      fijar(e.texto, "y", f1(q.y + d.dy));
      fijar(e.texto, "text-anchor", d.anchor);
      fijar(e.t1, "font-size", d.f);
      ver(e.t2, d.sub);
      fijar(e.t2, "x", x);
      fijar(e.t2, "dy", f1(d.fs * 1.25));
      fijar(e.t2, "font-size", d.fs);
    }
  }

  private pintarCapital(P: Proyeccion, pulso: number, fase: number) {
    const c = this.capital;
    ver(c.g, pulso > 0.01);
    if (pulso <= 0.01) return;
    opac(c.g, pulso);
    const centro = DEMO.reduce((a, id) => ({ x: a.x + ANCLA[id].x / DEMO.length, y: a.y + ANCLA[id].y / DEMO.length }), { x: 0, y: 0 });
    [0, 0.5].forEach((d, i) => {
      const x = (fase + d) % 1;
      fijar(c.ondas[i], "points", pts(circuloPlano(P, centro, 5 + 26 * easeOut(x), P.grosor)));
      opac(c.ondas[i], 1 - x);
    });
    const b = P.p(centro.x, centro.y, P.grosor);
    const h = P.p(centro.x, centro.y, P.grosor + P.alto(22));
    fijar(c.linea, "x1", f1(b.x));
    fijar(c.linea, "y1", f1(b.y));
    fijar(c.linea, "x2", f1(h.x));
    fijar(c.linea, "y2", f1(h.y));
    fijar(c.cabeza, "cx", f1(h.x));
    fijar(c.cabeza, "cy", f1(h.y));
  }

  private pintarSede(P: Proyeccion, e: ElSede, g: Geo, estado: EstadoSede, prog: number, destello: number, fase: number) {
    // suelo: sombra del poste y de la cabeza, ondas del origen, huella
    const sc = sombraDe(P, g);
    const sS = P.p(sc.x, sc.y, P.grosor);
    fijar(e.sombraL, "x1", f1(g.sBase.x));
    fijar(e.sombraL, "y1", f1(g.sBase.y));
    fijar(e.sombraL, "x2", f1(sS.x));
    fijar(e.sombraL, "y2", f1(sS.y));
    fijar(e.sombraP, "points", pts(circuloPlano(P, sc, g.r * 0.95, P.grosor, 20)));
    [0, 0.5].forEach((d, i) => {
      const on = estado === "origen";
      ver(e.ondas[i], on);
      if (!on) return;
      const x = (fase + d) % 1;
      fijar(e.ondas[i], "points", pts(circuloPlano(P, g.base, HUELLA[g.rol] + 30 * easeOut(x), P.grosor)));
      opac(e.ondas[i], 1 - x);
    });
    fijar(e.huella, "points", pts(circuloPlano(P, g.base, HUELLA[g.rol], P.grosor)));
    // poste
    fijar(e.poste, "x1", f1(g.sBase.x));
    fijar(e.poste, "y1", f1(g.sBase.y));
    fijar(e.poste, "x2", f1(g.sCabeza.x));
    fijar(e.poste, "y2", f1(g.sCabeza.y));
    // cabeza
    const { x, y } = g.sCabeza;
    const r = g.r;
    const R = r + 6.5;
    const cx = f1(x);
    const cy = f1(y);
    for (const c of [e.aDest, e.aBase, e.destello, e.cabeza, e.aroNo]) {
      fijar(c, "cx", cx);
      fijar(c, "cy", cy);
    }
    ver(e.aDest, estado === "destino");
    fijar(e.aDest, "r", R);
    ver(e.aBase, estado === "decidiendo");
    fijar(e.aBase, "r", R);
    ver(e.aArco, estado === "decidiendo");
    if (estado === "decidiendo") fijar(e.aArco, "d", arco(x, y, R, prog));
    const dOn = destello > 0 && destello < 1;
    ver(e.destello, dOn);
    if (dOn) {
      fijar(e.destello, "r", f1(r + 3 + 14 * easeOut(destello)));
      opac(e.destello, 1 - destello);
    }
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
    fijar(e.cabeza, "class", relleno);
    fijar(e.cabeza, "r", r);
    ver(e.aroNo, estado === "no");
    fijar(e.aroNo, "r", r - 1.5);
    // glifo del estado
    let d = "";
    let trazo = "var(--background)";
    let ancho = 3;
    if (estado === "si") d = palomita(x, y, r);
    else if (estado === "no") {
      d = `M${x - r * 0.42} ${y}L${x + r * 0.42} ${y}`;
      trazo = "var(--foreground)";
    } else if (estado === "bloqueo") {
      d = `M${x - r * 0.52} ${y}L${x + r * 0.52} ${y}`;
      ancho = 3.6;
    }
    ver(e.glifo, !!d);
    if (d) {
      fijar(e.glifo, "d", d);
      fijar(e.glifo, "stroke", trazo);
      fijar(e.glifo, "stroke-width", ancho);
    }
  }

  private pintarSolicitud(P: Proyeccion, i: number, tc: number, geos: Record<SedeId, Geo>, cercas: Cercas, verSedes: number) {
    const sol = SOLICITUDES[i];
    const e = this.sols[i];
    const a = tc - sol.inicio;
    const op = opacidad(tc, sol) * verSedes;
    const bloq = sol.bloqueada;

    // la cerca vive aunque la consulta ya se haya retirado: es la huella del bloqueo
    const ce = cercas.get(sol.destino);
    const cercaOn = bloq && !!ce && ce.crece > 0 && verSedes > 0.01;
    ver(e.cerca.g, cercaOn);
    if (cercaOn && ce) {
      const g = geos[sol.destino];
      opac(e.cerca.g, verSedes);
      const alto = (ALTURA[g.rol] + 14) * easeOut(ce.crece) * (1 - 0.72 * easeOut(ce.baja));
      const abajo = circuloPlano(P, g.base, CERCA_R, P.grosor, 36);
      const arriba = circuloPlano(P, g.base, CERCA_R, P.grosor + P.alto(alto), 36);
      fijar(e.cerca.env, "points", pts(envolvente([...abajo, ...arriba])));
      fijar(e.cerca.abajo, "points", pts(abajo));
      fijar(e.cerca.arriba, "points", pts(arriba));
    }

    const activa = a >= 0 && op > 0.01;
    for (const el of [e.ruta, e.sIda, e.ida, e.sVuelta, e.vuelta, e.consulta.g, e.respuesta.g]) if (!activa) ver(el, false);
    if (!activa) return;
    const A = geos.sejuve.cabeza;
    const B = geos[sol.destino].cabeza;
    const ida = salto(P, A, B, 1);
    const vuelta = salto(P, B, A, -1);
    const tope = bloq ? Math.min(0.97, Math.max(0.5, 1 - P.u(CERCA_R) / Math.max(1e-6, ida.d))) : 1;
    const cierre = bloq ? F.bajada + 0.8 : F.fin + 0.35;
    const kRuta = clamp01((a - cierre) / 0.4);
    const kAct = 1 - kRuta;
    const sIda = suaveIO(clamp01(a / F.bajada)) * tope;

    ver(e.ruta, kRuta > 0);
    if (kRuta > 0) {
      opac(e.ruta, kRuta * op);
      fijar(e.ruta, "points", pts(trazo(ida.q, 0, tope, 24)));
    }
    const vuelo = a < F.bajada;
    ver(e.ida, kAct > 0);
    ver(e.sIda, kAct > 0 && vuelo);
    if (kAct > 0) {
      opac(e.ida, kAct * op);
      fijar(e.ida, "points", pts(trazo(ida.q, 0, Math.max(0.001, sIda), 24)));
      if (vuelo) {
        opac(e.sIda, kAct * op);
        fijar(e.sIda, "points", pts(trazo(ida.suelo, 0, Math.max(0.001, sIda), 16)));
      }
    }
    // la consulta en viaje, o cayendo tras chocar con la cerca
    const cayendo = bloq && !vuelo && a < F.bajada + 0.5;
    ver(e.consulta.g, kAct > 0 && (vuelo || cayendo));
    if (vuelo) this.paqueteConsulta(e.consulta, ida.q(sIda), ida.suelo(sIda), 1, 1);
    else if (cayendo) {
      const x = (a - F.bajada) / 0.5;
      const q0 = ida.q(tope);
      const q1 = ida.suelo(tope);
      this.paqueteConsulta(e.consulta, { x: q0.x + (q1.x - q0.x) * easeIn(x), y: q0.y + (q1.y - q0.y) * easeIn(x) }, null, 1 - 0.3 * x, 1 - x * 0.8);
    }
    // la respuesta firmada
    const respOn = !bloq && kAct > 0 && a >= F.subida;
    ver(e.vuelta, respOn);
    ver(e.sVuelta, respOn && a < F.fin);
    ver(e.respuesta.g, respOn && a < F.fin);
    if (respOn) {
      const u = suaveIO(clamp01((a - F.subida) / (F.fin - F.subida)));
      opac(e.vuelta, kAct * op);
      fijar(e.vuelta, "points", pts(trazo(vuelta.q, 0, Math.max(0.001, u), 24)));
      if (a < F.fin) {
        opac(e.sVuelta, kAct * op);
        fijar(e.sVuelta, "points", pts(trazo(vuelta.suelo, 0, Math.max(0.001, u), 16)));
        this.paqueteRespuesta(e.respuesta, vuelta.q(u), vuelta.suelo(u));
      }
    }
  }

  private paqueteConsulta(p: ElPaquete, q: Vec, suelo: Vec | null, escala: number, o: number) {
    opac(p.g, o);
    ver(p.plom, !!suelo);
    ver(p.somb, !!suelo);
    if (suelo) this.sombraVuelo(p, q, suelo);
    const s = 11 * escala;
    fijar(p.cuerpo, "points", pts([{ x: q.x, y: q.y - s }, { x: q.x + s, y: q.y }, { x: q.x, y: q.y + s }, { x: q.x - s, y: q.y }]));
    fijar(p.marca, "cx", f1(q.x));
    fijar(p.marca, "cy", f1(q.y));
    fijar(p.marca, "r", f1(3 * escala));
  }

  private paqueteRespuesta(p: ElPaquete, q: Vec, suelo: Vec) {
    this.sombraVuelo(p, q, suelo);
    fijar(p.cuerpo, "cx", f1(q.x));
    fijar(p.cuerpo, "cy", f1(q.y));
    fijar(p.marca, "d", palomita(q.x, q.y, 9.5));
  }

  private sombraVuelo(p: ElPaquete, q: Vec, suelo: Vec) {
    fijar(p.plom, "x1", f1(q.x));
    fijar(p.plom, "y1", f1(q.y));
    fijar(p.plom, "x2", f1(suelo.x));
    fijar(p.plom, "y2", f1(suelo.y));
    fijar(p.somb, "cx", f1(suelo.x));
    fijar(p.somb, "cy", f1(suelo.y));
  }

  /** nombres de cerca: con la cámara más cercana del tramo, evitando sedes y rótulos */
  private colocarNombresCerca(tc: number, cam: Parameters<typeof proyector>[2], area: Area, cams: ReturnType<typeof camaras>) {
    const capa = this.nombres!;
    if (cercania(cam.zoom, cams) < 0.5) {
      capa.puestosCerca = [];
      return;
    }
    const P = proyector(REPOSO.rx, REPOSO.ry, cam, area.w, area.h, centroSeguro(area));
    const opSede = opacidades(tc);
    const evitar: Caja[] = [];
    for (const s of SEDES) {
      if (opSede[s.id] < 0.2) continue;
      const g = geometria(P, ANCLA[s.id], s.papel);
      evitar.push(cajaDe(g.sCabeza, g.r + 10), cajaDe(g.sBase, 24), { x0: g.sCabeza.x - 6, x1: g.sCabeza.x + 6, y0: g.sCabeza.y, y1: g.sBase.y });
      const d = this.rotulos.get(s.id);
      if (d) {
        const w = s.siglas.length * d.f * 0.72;
        const x = g.sCabeza.x + d.dx;
        const x0 = d.anchor === "end" ? x - w : d.anchor === "middle" ? x - w / 2 : x;
        evitar.push({ x0: x0 - 6, x1: x0 + w + 6, y0: g.sCabeza.y + d.dy - d.f - 4, y1: g.sCabeza.y + d.dy + (d.sub ? d.fs * 1.4 : 0) + 6 });
      }
    }
    capa.puestosCerca = colocarNombres(P, "cerca", area.seguro, evitar);
  }

  private pintarNombres(P: Proyeccion, cerca: number) {
    const capa = this.nombres!;
    const oLejos = 1 - clamp01((cerca - 0.12) / 0.3);
    const oCerca = clamp01((cerca - 0.62) / 0.25);
    const uno = (g: SVGGElement, textos: SVGTextElement[], puestos: NombrePuesto[], o: number) => {
      const on = o > 0.01 && puestos.length > 0;
      ver(g, on);
      if (!on) return;
      opac(g, 0.9 * o);
      for (let i = 0; i < textos.length; i++) {
        const t = textos[i];
        const n = puestos[i];
        ver(t, !!n);
        if (!n) continue;
        if (t.textContent !== n.nombre) t.textContent = n.nombre;
        const q = P.p(n.plano.x, n.plano.y, P.grosor);
        fijar(t, "x", f1(q.x + n.dx));
        fijar(t, "y", f1(q.y + n.dy));
        fijar(t, "font-size", n.f);
      }
    };
    uno(capa.lejos, capa.textosLejos, capa.puestosLejos, oLejos);
    uno(capa.cerca, capa.textosCerca, capa.puestosCerca, oCerca);
  }

  /** coloca los rótulos sin choques con la cámara del final del tramo (en reposo) */
  private colocarRotulos(tc: number, camFin: Parameters<typeof proyector>[2], area: Area, estado: Record<SedeId, EstadoSede>) {
    const P = proyector(REPOSO.rx, REPOSO.ry, camFin, area.w, area.h, centroSeguro(area));
    const fs = Math.round(Math.max(17, Math.min(26, area.w / 50)));
    const geos = Object.fromEntries(SEDES.map((s) => [s.id, geometria(P, ANCLA[s.id], s.papel)])) as Record<SedeId, Geo>;
    const opSede = opacidades(tc);
    const { cercas } = estados(tc);
    const S = area.seguro;
    const enCuadro = (q: Vec) => q.x > S.x0 && q.x < S.x1 && q.y > S.y0 && q.y < S.y1;
    const actual = [...SOLICITUDES].reverse().find((s) => tc >= s.inicio)?.destino;
    const duros: Caja[] = [];
    const blandos: Caja[] = [];
    for (const s of SEDES) {
      const g = geos[s.id];
      (s.papel === "presencia" || opSede[s.id] < 0.6 ? blandos : duros).push(cajaDe(g.sCabeza, g.r + 3), cajaDe(g.sBase, 9));
    }
    for (const [id, c] of cercas) {
      const g = geos[id];
      duros.push({ x0: g.sBase.x - CERCA_R - 2, x1: g.sBase.x + CERCA_R + 2, y0: c.baja >= 1 ? g.sBase.y - 22 : g.sCabeza.y - 16, y1: g.sBase.y + 14 });
    }
    // las trayectorias de las consultas presentes en esta fase
    for (const sol of SOLICITUDES) {
      if (opacidad(tc, sol) <= 0) continue;
      const ida: Salto = salto(P, geos.sejuve.cabeza, geos[sol.destino].cabeza, 1);
      for (const q of trazo(ida.q, 0, 1, 20)) blandos.push(cajaDe(q, 3));
    }
    const rotulos: Rotulo[] = [];
    for (const s of [...SEDES].sort((a, b) => peso(b, actual) - peso(a, actual))) {
      const g = geos[s.id];
      if (!enCuadro(g.sCabeza) || opSede[s.id] < 0.6) continue;
      const f = s.papel === "presencia" ? Math.max(14, Math.round(fs * 0.72)) : s.papel === "consulta" ? Math.round(fs * 1.1) : fs;
      rotulos.push({
        id: s.id,
        texto: s.siglas,
        f,
        em: 0.72,
        ancla: g.sCabeza,
        r: g.r + (estado[s.id] === "destino" || estado[s.id] === "decidiendo" ? 7 : 2),
        lados: s.lados,
        sub: estado[s.id] === "bloqueo" ? { texto: "Bloqueada", f: Math.max(14, Math.round(fs * 0.72)), em: 0.58 } : undefined,
      });
    }
    // los límites de la colocación son la zona segura: ningún rótulo bajo el logo ni el crédito
    const local = (c: Caja) => ({ x0: c.x0 - S.x0, x1: c.x1 - S.x0, y0: c.y0 - S.y0, y1: c.y1 - S.y0 });
    const colocados = colocar(
      rotulos.map((r) => ({ ...r, ancla: { x: r.ancla.x - S.x0, y: r.ancla.y - S.y0 } })),
      duros.map(local),
      blandos.map(local),
      S.x1 - S.x0,
      S.y1 - S.y0,
    );
    this.rotulos.clear();
    for (const r of rotulos) {
      const c = colocados.get(r.id);
      if (!c) continue;
      this.rotulos.set(r.id, { dx: c.x + S.x0 - r.ancla.x, dy: c.y + S.y0 - r.ancla.y, anchor: c.anchor, sub: !!r.sub, f: r.f, fs: r.sub?.f ?? 14 });
    }
  }
}

type Cercas = Map<SedeId, { crece: number; baja: number }>;

/** 0 con la cámara del estado, 1 con la de la zona de las sedes */
function cercania(zoom: number, cams: ReturnType<typeof camaras>) {
  return clamp01(Math.log(zoom / cams.zEstado) / Math.log(cams.zZona / cams.zEstado));
}

/** el centro de la capital: promedio de las sedes de la demo */
const CAPITAL = DEMO.reduce((a, id) => ({ x: a.x + ANCLA[id].x / DEMO.length, y: a.y + ANCLA[id].y / DEMO.length }), { x: 0, y: 0 });

/** estado de cada sede según las consultas */
function estados(tc: number) {
  const estado = Object.fromEntries(SEDES.map((s) => [s.id, "reposo"])) as Record<SedeId, EstadoSede>;
  const prog: Partial<Record<SedeId, number>> = {};
  let destello = 0;
  const cercas: Cercas = new Map();
  for (const sol of SOLICITUDES) {
    const a = tc - sol.inicio;
    if (a < 0) continue;
    const dest = sol.destino;
    if (a < F.bajada) {
      estado[dest] = "destino";
      estado.sejuve = "origen";
    } else if (sol.bloqueada) estado[dest] = "bloqueo";
    else if (a < F.subida) {
      estado[dest] = "decidiendo";
      prog[dest] = (a - F.bajada) / (F.subida - F.bajada);
    } else estado[dest] = "si";
    if (!sol.bloqueada && a >= F.fin && a < F.fin + 0.6) destello = (a - F.fin) / 0.6;
    if (sol.bloqueada) cercas.set(dest, { crece: clamp01((a - F.bajada * 0.7) / (F.bajada * 0.3)), baja: clamp01((a - F.bajada - 1.2) / 0.6) });
  }
  return { estado, prog, destello, cercas };
}

/** durante una consulta solo origen y destino quedan plenos; en el resumen, las de presencia se apartan */
function opacidades(tc: number) {
  const fo = foco(tc);
  const resumen = clamp01((tc - (T_RESUMEN - LEAD)) / 0.6);
  return Object.fromEntries(
    SEDES.map((s) => {
      const base = s.papel === "presencia" ? 0.7 - 0.45 * resumen : 1;
      const enJuego = s.id === "sejuve" || s.id === fo.destino;
      return [s.id, enJuego ? 1 : base * (1 - 0.8 * fo.k)];
    }),
  ) as Record<SedeId, number>;
}

function peso(s: Sede, actual: SedeId | undefined) {
  if (s.papel === "consulta") return 4;
  if (s.id === actual) return 3;
  if (s.papel === "custodio") return 2;
  return 1;
}
