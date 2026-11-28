import type { Ciudad } from "./urbanismo";
import type { V3 } from "../../escena";
import type { EstadoLuz } from "./partitura";
import { ids } from "./sedes-vuelo";
import type { Lente } from "./camara";
import { soltarContexto, tomarContexto } from "./contextos";

const vertices = `#version 300 es
in vec3 pos;
in vec3 material;
in vec4 pieza;
in vec2 uv;
uniform mat4 camara;
uniform float alturas[7];
uniform float relieve;
uniform bool sombras;
out vec3 pigmento;
out vec2 cara;
out float nivel;
flat out int sede;
flat out float tipo;
flat out float pisos;
void main(){
  int grupo = int(pieza.x);
  float altura = grupo < 0 ? relieve : alturas[max(0,grupo)];
  vec3 p = vec3(pos.xy, pos.z * altura);
  if (sombras) { p.xy += p.z * vec2(.52,.28); p.z = 0.; }
  gl_Position = camara * vec4(p,1.);
  cara = uv; pigmento = material; sede = int(pieza.y); tipo = pieza.z; pisos = pieza.w;
  nivel = tipo == 1. ? 1. : uv.y;
}`;
const fragmentos = `#version 300 es
precision highp float;
in vec3 pigmento;
in vec2 cara;
in float nivel;
flat in int sede;
flat in float tipo;
flat in float pisos;
uniform bool sombras;
uniform vec4 luz[${ids.length}];
out vec4 pixel;
void main(){
  if (sombras && tipo==2.) discard;
  if (sombras) { pixel=vec4(.035,.041,.055,.23); return; }
  vec3 color=pigmento;
  if (tipo == -1.) { pixel=vec4(color,.30); return; }
  if (tipo == 0.) color *= mix(.63,1.,smoothstep(0.,.70,nivel));
  if (sede >= 0) {
    vec4 energia=luz[sede];
    if (tipo==2.) {
      float borde=energia.a * (1.-smoothstep(energia.a*1.18-.12,energia.a*1.18,nivel));
      if (borde<.015) discard;
      pixel=vec4(mix(color,energia.rgb,.77),borde*.77);
      return;
    }
    float frente = energia.a * 1.24 - .10;
    float encendido = energia.a * (1.-smoothstep(frente-.08,frente+.07,nivel));
    if (encendido>0.) {
      float ciclo = cara.y * pisos;
      float distancia=abs(fract(ciclo+.5)-.5);
      float espesor=clamp(fwidth(ciclo)*.8,.023,.15);
      float banda=1.-smoothstep(espesor*.45,espesor*1.7,distancia);
      float borde=1.-smoothstep(.004,.028,min(cara.x,1.-cara.x));
      if (tipo==1.) {
        float limite=min(min(cara.x,1.-cara.x),min(cara.y,1.-cara.y));
        banda=1.-smoothstep(.004,.027,limite);
        borde=0.;
      }
      float vidrio = tipo==1. ? .015 : .12 + .17 * (1.-nivel) + .06 * (1.-cara.x);
      float halo = tipo==1. ? 0. : exp(-9.*distancia);
      color += energia.rgb * encendido * (vidrio+.29*banda+.105*halo+.075*borde);
    }
  }
  pixel=vec4(color,1.);
}`;

function compilar(gl: WebGL2RenderingContext, tipo: number, fuente: string) {
  const shader = gl.createShader(tipo)!;
  gl.shaderSource(shader, fuente);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
  gl.deleteShader(shader);
  return null;
}

const bases = [
  [0.26, 0.30, 0.34], [0.32, 0.34, 0.37], [0.22, 0.28, 0.32], [0.36, 0.38, 0.40], [0.27, 0.30, 0.32],
];
const canales = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function malla(ciudad: Ciudad) {
  const datos: number[] = [];
  function vertice(q: V3, color: number[], pieza: number[], uv: number[]) {
    datos.push(q.x, q.y, q.z, ...color, ...pieza, ...uv);
  }
  const uv = [[0, 0], [1, 0], [1, 1], [0, 1]];
  function cara(v: V3[], color: number[], pieza: number[]) {
    for (const i of [0, 1, 2, 0, 2, 3]) vertice(v[i], color, pieza, uv[i]);
  }
  for (const b of ciudad.bloques) {
    const indice = ids.findIndex((id) => id === b.id);
    const tono = bases[b.tono], pisos = Math.max(4, Math.round(b.alto / 3.4));
    const piso = b.planta.map((p) => ({ ...p, z: 0 }));
    const techo = b.planta.map((p) => ({ ...p, z: b.alto }));
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4, sombra = [0.70, 0.94, 0.79, 0.55][i];
      cara([piso[i], piso[j], techo[j], techo[i]], tono.map((n) => n * sombra), [b.grupo, indice, 0, pisos]);
    }
    cara(techo, tono.map((n) => n * (indice >= 0 ? 0.79 : 1.14)), [b.grupo, indice, 1, pisos]);
    // Los cantos sobresalen de la fachada, como láminas finas alrededor de la torre activa.
    if (indice >= 0) for (let planta = 1; planta <= pisos; planta++) {
      const nivel = planta / pisos, z = b.alto * nivel;
      const cornisa = b.planta.map((q) => ({ x: b.x + (q.x - b.x) * 1.075, y: b.y + (q.y - b.y) * 1.075, z }));
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4, a = cornisa[i], f = cornisa[j];
        const borde = [a, f, { ...f, z: z + 0.19 }, { ...a, z: z + 0.19 }];
        for (const n of [0, 1, 2, 0, 2, 3]) vertice(borde[n], tono, [b.grupo, indice, 2, pisos], [0, nivel]);
      }
    }
  }
  const urbanos = datos.length / 12;
  for (const l of ciudad.lomas) {
    const color = canales(l.color);
    for (const q of l.p) vertice(q, color, [-1, -1, -1, 0], [0, 0]);
  }
  return { datos: new Float32Array(datos), urbanos };
}

export function prepararVolumenes(canvas: HTMLCanvasElement, ciudad: Ciudad) {
  const gl = tomarContexto(canvas);
  if (!gl) return null;
  const vs = compilar(gl, gl.VERTEX_SHADER, vertices), fs = compilar(gl, gl.FRAGMENT_SHADER, fragmentos);
  if (!vs || !fs) {
    gl.deleteShader(vs); gl.deleteShader(fs);
    soltarContexto(canvas);
    return null;
  }
  const programa = gl.createProgram()!;
  gl.attachShader(programa, vs); gl.attachShader(programa, fs); gl.linkProgram(programa);
  gl.deleteShader(vs); gl.deleteShader(fs);
  if (!gl.getProgramParameter(programa, gl.LINK_STATUS)) { gl.deleteProgram(programa); soltarContexto(canvas); return null; }
  const { datos, urbanos } = malla(ciudad);
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, datos, gl.STATIC_DRAW);
  gl.useProgram(programa);
  for (const [nombre, size, offset] of [["pos",3,0], ["material",3,3], ["pieza",4,6], ["uv",2,10]] as const) {
    const loc = gl.getAttribLocation(programa, nombre);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 48, offset * 4);
  }
  const uniforme = (nombre: string) => gl.getUniformLocation(programa, nombre);
  const matriz = uniforme("camara"), alturas = uniforme("alturas[0]"), luces = uniforme("luz[0]");
  const tierra = uniforme("relieve"), sombrear = uniforme("sombras");
  const total = datos.length / 12, rgba = new Float32Array(4 * ids.length);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  // con la ciudad plana el lienzo queda vacío: se limpia una vez y no se vuelve a presentar en cada cuadro
  // (cambiar el tamaño del lienzo también lo deja vacío, así que la marca sigue valiendo)
  let vacio = false;
  return {
    pintar(p: Lente, alzar: Float32Array, relieve: number, estados: EstadoLuz[]) {
      if (gl.isContextLost()) return false;
      const plano = alzar[0] === 0;
      if (plano && vacio) return true;
      vacio = plano;
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      if (plano) return true;
      estados.forEach((e, i) => rgba.set([...canales(e.color), e.fuerza], 4 * i));
      gl.uniformMatrix4fv(matriz, false, p.clip);
      gl.uniform1fv(alturas, alzar); gl.uniform1f(tierra, relieve); gl.uniform4fv(luces, rgba);
      gl.uniform1i(sombrear, 0);
      gl.drawArrays(gl.TRIANGLES, urbanos, total - urbanos);
      gl.uniform1i(sombrear, 1);
      // Coplanares con prueba LESS: la sombra de cada píxel se aplica una sola vez.
      gl.drawArrays(gl.TRIANGLES, 0, urbanos);
      gl.uniform1i(sombrear, 0);
      gl.drawArrays(gl.TRIANGLES, 0, urbanos);
      return true;
    },
    liberar() { gl.deleteBuffer(buffer); gl.deleteProgram(programa); soltarContexto(canvas); },
  };
}
