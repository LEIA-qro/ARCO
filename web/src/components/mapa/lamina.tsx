/**
 * Lámina de revisión (`?muestra=nodos`): todos los tipos y estados de marcas juntos, sobre el mismo
 * plano inclinado y con la misma cámara cercana del diorama. Los rótulos grises bajo cada muestra son
 * solo de la lámina.
 */
import { CERCA_R, Cabeza, Capital, Cerca, Consulta, Poste, Respuesta, Ruta, Suelo, Traza, geometria, type EstadoSede, type Rol } from "./marcas";
import { GIRO, REPOSO, proyector, salto, trazo, type Proyeccion, type Vec } from "./escena";
import { Etiquetas, rotuloDe } from "./etiquetas";
import { Placa } from "./placa";
import { colocar } from "./rotulos";
import { ANCLA, SEDES } from "./sedes";

interface Celda {
  titulo: string;
  dibujo: (P: Proyeccion, c: Vec, ancho: number) => React.ReactNode;
}

function marcador(P: Proyeccion, c: Vec, rol: Rol, estado: EstadoSede, prog = 0) {
  const g = geometria(P, P.inversa(c), rol);
  return {
    g,
    nodo: (
      <g>
        <Suelo P={P} g={g} estado={estado} fase={0.35} />
        <Poste g={g} />
        <Cabeza g={g} estado={estado} prog={prog} />
      </g>
    ),
  };
}

const CELDAS: Celda[] = [
  { titulo: "custodio en reposo", dibujo: (P, c) => marcador(P, c, "custodio", "reposo").nodo },
  { titulo: "SEJUVE pregunta (origen)", dibujo: (P, c) => marcador(P, c, "consulta", "origen").nodo },
  {
    titulo: "destino en curso",
    dibujo: (P, c, a) => {
      const m = marcador(P, c, "custodio", "destino");
      const desde = geometria(P, P.inversa({ x: c.x - a * 0.45, y: c.y }), "consulta");
      const f = salto(P, desde.cabeza, m.g.cabeza, 1);
      return (
        <g>
          {m.nodo}
          <Traza puntos={trazo(f.q, 0.35, 0.8)} tipo="consulta" sombra={trazo(f.suelo, 0.35, 0.8)} />
          <Consulta q={f.q(0.8)} suelo={f.suelo(0.8)} />
        </g>
      );
    },
  },
  { titulo: "decidiendo", dibujo: (P, c) => marcador(P, c, "custodio", "decidiendo", 0.62).nodo },
  { titulo: "respondió sí", dibujo: (P, c) => marcador(P, c, "custodio", "si").nodo },
  { titulo: "respondió no (firmado)", dibujo: (P, c) => marcador(P, c, "custodio", "no").nodo },
  {
    titulo: "bloqueó: cerca + ruta cortada",
    dibujo: (P, c, a) => {
      const m = marcador(P, c, "custodio", "bloqueo");
      const desde = geometria(P, P.inversa({ x: c.x - a * 0.45, y: c.y }), "consulta");
      const f = salto(P, desde.cabeza, m.g.cabeza, 1);
      const tope = 1 - P.u(CERCA_R) / f.d;
      return (
        <g>
          <Suelo P={P} g={m.g} estado="bloqueo" fase={0} />
          <Ruta puntos={trazo(f.q, 0.3, tope)} bloqueada />
          <Poste g={m.g} />
          <Cerca P={P} g={m.g} crece={1} />
          <Cabeza g={m.g} estado="bloqueo" />
        </g>
      );
    },
  },
  { titulo: "presencia", dibujo: (P, c) => marcador(P, c, "presencia", "reposo").nodo },
  { titulo: "capital (estado completo)", dibujo: (P, c) => <Capital P={P} c={P.inversa(c)} fase={0.3} /> },
  {
    titulo: "consulta en viaje",
    dibujo: (P, c, a) => {
      const o = marcador(P, { x: c.x - a * 0.36, y: c.y }, "consulta", "origen");
      const d = marcador(P, { x: c.x + a * 0.36, y: c.y }, "custodio", "destino");
      const f = salto(P, o.g.cabeza, d.g.cabeza, 1);
      return (
        <g>
          {o.nodo}
          {d.nodo}
          <Traza puntos={trazo(f.q, 0, 0.55)} tipo="consulta" sombra={trazo(f.suelo, 0, 0.55)} />
          <Consulta q={f.q(0.55)} suelo={f.suelo(0.55)} />
        </g>
      );
    },
  },
  {
    titulo: "respuesta firmada de regreso",
    dibujo: (P, c, a) => {
      const o = marcador(P, { x: c.x - a * 0.36, y: c.y }, "consulta", "reposo");
      const d = marcador(P, { x: c.x + a * 0.36, y: c.y }, "custodio", "si");
      const ida = salto(P, o.g.cabeza, d.g.cabeza, 1);
      const v = salto(P, d.g.cabeza, o.g.cabeza, -1);
      return (
        <g>
          {o.nodo}
          {d.nodo}
          <Traza puntos={trazo(ida.q, 0, 1)} tipo="consulta" />
          <Traza puntos={trazo(v.q, 0, 0.55)} tipo="respuesta" sombra={trazo(v.suelo, 0, 0.55)} />
          <Respuesta q={v.q(0.55)} suelo={v.suelo(0.55)} />
        </g>
      );
    },
  },
  {
    titulo: "ruta ya ocurrida",
    dibujo: (P, c, a) => {
      const o = marcador(P, { x: c.x - a * 0.36, y: c.y }, "consulta", "reposo");
      const d = marcador(P, { x: c.x + a * 0.36, y: c.y }, "custodio", "si");
      const f = salto(P, o.g.cabeza, d.g.cabeza, 1);
      return (
        <g>
          {o.nodo}
          <Ruta puntos={trazo(f.q, 0, 1)} bloqueada={false} />
          {d.nodo}
        </g>
      );
    },
  },
];

export function LaminaNodos({ w, h }: { w: number; h: number }) {
  const cols = 4;
  const filas = Math.ceil(CELDAS.length / cols);
  const cw = w / cols;
  const ch = h / filas;
  const P = proyector(REPOSO.rx, REPOSO.ry, { c: ANCLA.registro_civil, zoom: 16, rz: GIRO.cerca }, w, h);
  const fs = Math.round(Math.max(17, Math.min(26, w / 50)));

  // rótulos de ejemplo: la sigla de SEJUVE y la de Finanzas bloqueada
  const cSej = { x: cw * 1.5, y: ch * 0.5 + 18 };
  const cBloq = { x: cw * 2.5, y: ch * 1.5 + 18 };
  const gS = geometria(P, P.inversa(cSej), "consulta");
  const gB = geometria(P, P.inversa(cBloq), "custodio");
  const rot = [rotuloDe(SEDES[0], gS.sCabeza, gS.r, fs, "origen"), rotuloDe(SEDES.find((s) => s.id === "finanzas")!, gB.sCabeza, gB.r, fs, "bloqueo")];
  const colocados = colocar(rot, [], [], w, h);

  return (
    <svg className="absolute inset-0 h-full w-full overflow-visible" aria-hidden="true">
      <Placa P={P} cerca={1} w={w} h={h} />
      {CELDAS.map((celda, i) => {
        const c = { x: cw * (i % cols) + cw / 2, y: ch * Math.floor(i / cols) + ch / 2 + 18 };
        return (
          <g key={celda.titulo}>
            {celda.dibujo(P, c, cw)}
            <text x={c.x} y={c.y + 40} textAnchor="middle" fontSize={13} className="fill-muted-foreground font-sans" stroke="var(--background)" strokeWidth={4} paintOrder="stroke">
              {celda.titulo}
            </text>
          </g>
        );
      })}
      <Etiquetas rotulos={rot} colocados={colocados} />
    </svg>
  );
}
