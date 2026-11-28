#!/usr/bin/env node
// Arnés de punta a punta del CAPTCHA autoalojado (#91). Ver README.md en esta carpeta.
//
//   node tests/e2e/captcha/run.mjs [--checkout <dir>] [--python <exe>] [--browser <exe>] [--out <dir>] [--keep]
//
// Levanta `python run_all.py` del checkout con datos limpios en un directorio temporal, crea cuentas
// de prueba al vuelo, prueba la API por el proxy del hub y recorre la web con Brave sin ventana por
// CDP, con clics y teclado reales. Falla si alguna petición del navegador sale del origen, si hay
// violaciones de CSP o si una petición del CAPTCHA lleva CURP o folio.
import { spawn, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, openSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { lanzar, navegadorPorOmision, sleep } from "./lib/cdp.mjs";
import * as gancho from "./lib/gancho.mjs";
import { codigoFresco } from "./lib/totp.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const CDP_PUERTO = 31491; // fijo y propio de este arnés
const PROPOSITO_LOGIN = "login";
const PROPOSITO_RASTREADOR = "tracker";

// ------------------------------------------------------------------ argumentos

function argumentos() {
  const a = process.argv.slice(2);
  const o = { checkout: resolve(AQUI, "../../.."), keep: false };
  for (let i = 0; i < a.length; i++) {
    const k = a[i];
    if (k === "--keep") o.keep = true;
    else if (["--checkout", "--python", "--browser", "--out", "--desplazar"].includes(k)) o[k.slice(2)] = a[++i];
    else if (k === "-h" || k === "--help") {
      console.log(readFileSync(join(AQUI, "README.md"), "utf8"));
      process.exit(0);
    } else throw new Error(`Argumento desconocido: ${k}`);
  }
  o.checkout = resolve(o.checkout);
  return o;
}

function pythonDe(checkout, elegido) {
  if (elegido) return elegido;
  if (process.env.ARCO_PYTHON) return process.env.ARCO_PYTHON;
  for (const p of [join(checkout, ".venv/bin/python"), join(checkout, ".venv/Scripts/python.exe")]) if (existsSync(p)) return p;
  return process.platform === "win32" ? "python" : "python3";
}

// ------------------------------------------------------------------ resultados

const resultados = [];
let pagina = null;
let dirSalida = null;

async function prueba(nombre, fn, { requiereGancho = true } = {}) {
  const t0 = Date.now();
  if (requiereGancho && estado.sinGancho) {
    resultados.push({ nombre, ok: null, detalle: "omitida: falta el gancho de prueba del backend", ms: 0 });
    console.log(`  -  ${nombre} (omitida: sin gancho)`);
    return;
  }
  try {
    const detalle = await fn();
    resultados.push({ nombre, ok: true, detalle: detalle ?? "", ms: Date.now() - t0 });
    console.log(`  ok ${nombre}${detalle ? ` · ${detalle}` : ""}`);
  } catch (e) {
    if (e instanceof gancho.SinGancho) estado.sinGancho = true;
    let foto = "";
    if (pagina) {
      try {
        foto = await pagina.foto(join(dirSalida, `fallo-${resultados.length + 1}.png`));
      } catch {}
    }
    resultados.push({ nombre, ok: false, detalle: e.message, foto, ms: Date.now() - t0 });
    console.log(`  XX ${nombre}\n     ${e.message}${foto ? `\n     captura: ${foto}` : ""}`);
  }
}

function afirmar(cond, msg) {
  if (!cond) throw new Error(msg);
}

const estado = { sinGancho: false };

// Cupo de emisión de desafíos de imagen por cliente (node/captcha.py: 20 por 60 s). Aquí todo sale de
// 127.0.0.1 (la API del arnés y el navegador por el hub), así que el arnés reparte sus peticiones
// para no chocar con el límite en medio de una prueba de la UI.
const CUPO_IMAGEN = Number(process.env.ARCO_E2E_CUPO_IMAGEN ?? 20);
const emitidos = []; // instantes de cada desafío de imagen pedido (API y navegador)
async function cupo(n) {
  for (;;) {
    const recientes = emitidos.filter((t) => t > Date.now() - 62000).sort((x, y) => x - y);
    if (recientes.length + n <= CUPO_IMAGEN) return;
    const espera = recientes[recientes.length + n - CUPO_IMAGEN - 1] + 62000 - Date.now();
    console.log(`     (cupo de desafíos: espero ${Math.ceil(espera / 1000)} s)`);
    await sleep(Math.max(espera, 500));
  }
}

// ------------------------------------------------------------------ demo

function puertos(checkout) {
  const cfg = JSON.parse(readFileSync(join(checkout, "config/nodes.json"), "utf8"));
  const hub = new URL(cfg.hub);
  const todos = [Number(hub.port), Number(new URL(cfg.registry).port), ...Object.values(cfg.nodes).flatMap((n) => [n.peer_port, n.local_port])];
  return { hub: `${hub.protocol}//${hub.host}`, todos };
}

/**
 * Copia el checkout a `destino` (sin datos generados, PKI, venv ni node_modules) y suma `n` a cada
 * puerto de config/nodes.json y de la plantilla config/global_config.yaml. Así el arnés corre aunque
 * haya otra demo en los puertos normales. La copia es temporal; el checkout no se toca.
 */
function copiaDesplazada(origen, destino, n) {
  const fuera = new Set([".git", ".venv", "node_modules", ".next", "__pycache__", ".pytest_cache", ".ruff_cache"]);
  cpSync(origen, destino, {
    recursive: true,
    filter: (src) => {
      const rel = src.slice(origen.length).replace(/^[\\/]/, "");
      const partes = rel.split(/[\\/]/);
      if (partes.some((x) => fuera.has(x))) return false;
      if (/^pki[\\/]out/.test(rel)) return false;
      if (/^data[\\/]/.test(rel) && !/^data[\\/][^\\/]+\.py$/.test(rel)) return false; // solo el código de data/
      return true;
    },
  });
  const nodos = join(destino, "config/nodes.json");
  const cfg = JSON.parse(readFileSync(nodos, "utf8"));
  const mas = (u) => { const x = new URL(u); x.port = String(Number(x.port) + n); return x.toString().replace(/\/$/, ""); };
  cfg.hub = mas(cfg.hub);
  cfg.registry = mas(cfg.registry);
  for (const v of Object.values(cfg.nodes)) { v.peer_port += n; v.local_port += n; }
  writeFileSync(nodos, JSON.stringify(cfg, null, 2) + "\n");
  const plantilla = join(destino, "config/global_config.yaml");
  writeFileSync(plantilla, readFileSync(plantilla, "utf8").replace(/((?:peer|local)_port:\s*)(\d+)/g, (_, k, v) => k + (Number(v) + n)));
  return destino;
}

/** Puertos de la demo que ya escucha otro proceso. Si hay alguno, el arnés no arranca: nunca prueba
 * contra una demo ajena (crearía intentos e incidentes en sus datos). */
async function ocupados(lista) {
  const { connect } = await import("node:net");
  const uno = (port) => new Promise((ok) => {
    const s = connect({ host: "127.0.0.1", port });
    s.setTimeout(300);
    s.on("connect", () => { s.destroy(); ok(port); });
    s.on("error", () => ok(null));
    s.on("timeout", () => { s.destroy(); ok(null); });
  });
  return (await Promise.all(lista.map(uno))).filter(Boolean);
}

async function esperarDemo(hub, proc, log, ms = 120000) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    if (proc.exitCode !== null) throw new Error(`run_all.py terminó (código ${proc.exitCode}): ${readFileSync(log, "utf8").trim().split("\n").slice(-2).join(" / ")}`);
    try {
      const raiz = await fetch(hub + "/");
      const ses = await fetch(hub + "/api/officer/auth/session");
      if (raiz.status === 200 && ses.status === 401) return;
    } catch {}
    await sleep(500);
  }
  throw new Error(`La demo no respondió en ${hub} en ${ms / 1000} s (revisa run_all.log)`);
}

function lanzarDemo({ checkout, python, tmp, archivoGancho }) {
  const env = { ...process.env };
  for (const k of Object.keys(env)) if (k.startsWith("ARCO_")) delete env[k]; // nada heredado: ni exención ni modo demo
  Object.assign(env, {
    ARCO_DATA_DIR: join(tmp, "data"),
    ARCO_PKI_DIR: join(tmp, "pki"),
    ...gancho.entorno(archivoGancho, env.PYTHONPATH),
    PYTHONUNBUFFERED: "1",
  });
  const log = openSync(join(tmp, "run_all.log"), "a");
  const proc = spawn(python, ["run_all.py"], { cwd: checkout, env, detached: process.platform !== "win32", stdio: ["ignore", log, log] });
  proc.parar = async () => {
    if (proc.exitCode !== null) return;
    if (process.platform === "win32") spawnSync("taskkill", ["/pid", String(proc.pid), "/T", "/F"]);
    else {
      try {
        process.kill(-proc.pid, "SIGINT");
      } catch {}
      for (let i = 0; i < 60 && proc.exitCode === null; i++) await sleep(250);
      if (proc.exitCode === null) {
        try {
          process.kill(-proc.pid, "SIGKILL");
        } catch {}
      }
    }
  };
  return { proc, env };
}

function cuentas(python, checkout, env, accion, usuarios) {
  const r = spawnSync(python, [join(AQUI, "cuentas.py"), "--root", checkout, accion, ...usuarios], { env, encoding: "utf8" });
  if (r.status !== 0) throw new Error(`cuentas.py ${accion} falló: ${(r.stderr || "").trim().split("\n").pop()}`);
  return accion === "crear" ? JSON.parse(r.stdout) : Number(r.stdout.trim());
}

// ------------------------------------------------------------------ API por el proxy del hub

function crearApi(hub) {
  return async function api(ruta, cuerpo) {
    const pedir = () => fetch(`${hub}/api/officer/${ruta}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(cuerpo) });
    let r;
    try {
      r = await pedir();
    } catch (e) {
      // una conexión que uvicorn cerró por inactividad justo al reusarla: se reintenta una vez
      if (!/fetch failed/.test(e.message)) throw e;
      await sleep(300);
      r = await pedir();
    }
    let json = null;
    try {
      json = await r.json();
    } catch {}
    return { status: r.status, json, detail: typeof json?.detail === "string" ? json.detail : JSON.stringify(json?.detail) };
  };
}

// ------------------------------------------------------------------ registro del navegador

function registrar(p, origen) {
  const reg = { peticiones: new Map(), externas: [], csp: [], errores: [], desafios: [] };
  p.on("Network.requestWillBeSent", (e) => {
    const url = e.request.url;
    reg.peticiones.set(e.requestId, { url, metodo: e.request.method, postData: e.request.postData, hasPostData: e.request.hasPostData, t: Date.now() });
    if (/^https?:/i.test(url) && new URL(url).origin !== origen) reg.externas.push(url);
    if (/^(wss?|ftp):/i.test(url)) reg.externas.push(url);
  });
  p.on("Network.webSocketCreated", (e) => {
    if (new URL(e.url.replace(/^ws/, "http")).origin !== origen) reg.externas.push(e.url);
  });
  p.on("Network.responseReceived", (e) => {
    const r = reg.peticiones.get(e.requestId);
    if (r) r.status = e.response.status;
  });
  p.on("Network.loadingFinished", async (e) => {
    const r = reg.peticiones.get(e.requestId);
    if (!r || !/\/api\/officer\/(captcha|auth\/login)/.test(r.url)) return;
    try {
      if (r.postData === undefined && r.hasPostData) r.postData = (await p.send("Network.getRequestPostData", { requestId: e.requestId })).postData;
      const b = await p.send("Network.getResponseBody", { requestId: e.requestId });
      r.body = b.base64Encoded ? Buffer.from(b.body, "base64").toString("utf8") : b.body;
      if (/\/captcha\/challenge/.test(r.url) && r.status === 200) {
        const d = JSON.parse(r.body);
        const pedido = JSON.parse(r.postData || "{}");
        if (d.kind === "imagen") emitidos.push(Date.now());
        reg.desafios.push({ id: d.challenge_id, kind: d.kind, purpose: pedido.purpose, prompt: d.prompt, image: d.images?.[0] ?? null, expires_in: d.expires_in, t: Date.now() });
      }
    } catch {}
    r.listo = true;
  });
  const anotarCsp = (texto) => {
    if (/Content[- ]Security[- ]Policy|CSP-VIOLATION/i.test(texto)) reg.csp.push(texto.slice(0, 300));
  };
  p.on("Log.entryAdded", ({ entry }) => {
    anotarCsp(entry.text);
    if (entry.level === "error") reg.errores.push(entry.text.slice(0, 300));
  });
  p.on("Runtime.consoleAPICalled", (e) => {
    const t = e.args.map((a) => a.value ?? a.description ?? "").join(" ");
    anotarCsp(t);
    if (e.type === "error") reg.errores.push(t.slice(0, 300));
  });
  p.on("Runtime.exceptionThrown", (e) => reg.errores.push("EXC " + (e.exceptionDetails.exception?.description ?? e.exceptionDetails.text).slice(0, 300)));
  return reg;
}

/** Peticiones a una ruta, en orden, a partir de un instante. */
function peticiones(reg, patron, desde = 0) {
  return [...reg.peticiones.values()].filter((r) => patron.test(r.url) && r.t >= desde);
}

async function esperarRespuesta(reg, patron, desde, ms = 15000) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    const r = peticiones(reg, patron, desde).find((x) => x.listo);
    if (r) return r;
    await sleep(100);
  }
  throw new Error(`No hubo respuesta a ${patron} en ${ms / 1000} s`);
}

async function esperarDesafio(reg, { desde = 0, purpose, kind, distintoDe } = {}, ms = 15000) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    const d = reg.desafios.filter((x) => x.t >= desde && (!purpose || x.purpose === purpose) && (!kind || x.kind === kind) && x.id !== distintoDe).pop();
    if (d) return d;
    await sleep(100);
  }
  throw new Error(`La página no pidió un desafío ${kind ?? ""} (${purpose ?? "cualquiera"}) al servidor en ${ms / 1000} s`);
}

/**
 * El desafío que la página MUESTRA (no el último pedido: la página puede pedir más de uno). Se
 * reconoce por la primera imagen de la cuadrícula (src) o, en el de texto, por la pregunta de la etiqueta.
 */
async function enPantalla(p, reg, purpose, { distintoDe, kind, ms = 15000 } = {}) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    try {
      const v = await p.eval(q(`campoCaptcha() ? { src: imgCaptcha()?.getAttribute("src") || null, etiqueta: etiqueta(campoCaptcha()), activo: !campoCaptcha().disabled } : null`));
      if (v?.activo) {
        const cand = reg.desafios.filter((x) => x.purpose === purpose && (!kind || x.kind === kind));
        const d = v.src ? cand.filter((x) => x.image === v.src).pop() : cand.filter((x) => x.kind === "texto" && v.etiqueta.includes(x.prompt)).pop();
        if (d && d.id !== distintoDe) return d;
      }
    } catch {}
    await sleep(150);
  }
  throw new Error(`La página no muestra un desafío ${kind ?? ""} (${purpose}) del servidor${distintoDe ? " distinto del anterior" : ""} en ${ms / 1000} s`);
}

// ------------------------------------------------------------------ ayudas dentro de la página

const H = `
const vis = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== "hidden";
const nombre = (e) => [e.textContent, e.getAttribute("aria-label"), e.getAttribute("title")].filter(Boolean).join(" ").replace(/\\s+/g, " ").trim();
const porTexto = (sel, t) => [...document.querySelectorAll(sel)].filter(vis).find((e) => nombre(e).includes(t));
const casillas = () => [...document.querySelectorAll('[data-slot="captcha"] input[type="checkbox"]')];
const imgsCaptcha = () => [...document.querySelectorAll('[data-slot="captcha"] img')].filter((e) => vis(e) && /^data:image\\/(png|svg\\+xml);base64,/.test(e.getAttribute("src") || ""));
const imgCaptcha = () => imgsCaptcha()[0];
const CONOCIDOS = new Set(["acceso-usuario", "acceso-contrasena", "md-curp", "md-folio"]);
const etiqueta = (e) => [...(e.labels || [])].map((l) => l.textContent).join(" ") + " " + (e.getAttribute("aria-label") || "");
const campoCaptcha = () => {
  if (casillas().length) return casillas()[0]; // cuadrícula de imágenes: la primera casilla
  const c = [...document.querySelectorAll("input")].filter((e) => vis(e) && !CONOCIDOS.has(e.id) && e.autocomplete !== "one-time-code"
    && ["text", "search", "tel", "number", ""].includes((e.getAttribute("type") || "").toLowerCase()));
  return c.find((e) => /imagen|caracter|respuesta|resultado|pregunta|captcha|verificaci/i.test(etiqueta(e))) || c[0] || null;
};
const otp = () => document.querySelector('input[autocomplete="one-time-code"]');
const avisos = () => [...document.querySelectorAll('[role="alert"], [aria-live]')].filter(vis).map((e) => e.textContent.trim()).filter(Boolean);
`;
const q = (expr) => `(() => { ${H}; return (${expr}); })()`;

/** Escribe un código TOTP fresco en el campo del paso 2 (borra lo que hubiera: la web puede conservarlo). */
async function escribirCodigo(p, secreto, { conRaton = true } = {}) {
  if (!(await p.eval(q("document.activeElement === otp()")))) {
    if (conRaton) await p.clic(q("otp()"), "campo TOTP");
    else await tabHasta(p, "document.activeElement === otp()", 20);
  }
  const previo = await p.eval(q("otp().value.length"));
  for (let i = 0; i < previo; i++) await p.tecla("Backspace");
  await p.teclear(await codigoFresco(secreto));
}

/** Resuelve el desafío en pantalla: clic en las casillas de la respuesta, o escribe la del de texto. */
async function resolver(p, respuesta, kind) {
  if (kind === "texto") {
    await p.clic(q("campoCaptcha()"), "campo del CAPTCHA");
    await p.teclear(respuesta);
    return;
  }
  for (const i of respuesta.split(",")) await p.clic(q(`casillas()[${Number(i)}].closest("label")`), `casilla ${i}`);
  const marcadas = await p.eval(q(`casillas().flatMap((c, i) => (c.checked ? [i] : [])).join(",")`));
  afirmar(marcadas === respuesta, `quedaron marcadas ${marcadas}, se quería ${respuesta}`);
}

async function tabHasta(p, predicado, max = 60) {
  for (let i = 0; i < max; i++) {
    if (await p.eval(q(predicado))) return i;
    await p.tecla("Tab");
  }
  throw new Error(`Con ${max} Tab no se llegó a: ${predicado}`);
}

// ------------------------------------------------------------------ principal

async function main() {
  const o = argumentos();
  const python = pythonDe(o.checkout, o.python);
  const navegador = o.browser ?? (await navegadorPorOmision());
  const tmp = mkdtempSync(join(tmpdir(), "arco-e2e-captcha-"));
  dirSalida = o.out ? resolve(o.out) : mkdtempSync(join(tmpdir(), "arco-e2e-captcha-resultado-"));
  mkdirSync(dirSalida, { recursive: true });
  const archivoGancho = join(tmp, "captcha-respuestas.jsonl");
  if (o.desplazar) {
    const n = Number(o.desplazar);
    afirmar(Number.isInteger(n) && n > 0 && n < 55000, "--desplazar necesita un entero positivo (los puertos deben quedar < 65536)");
    o.checkout = copiaDesplazada(o.checkout, join(tmp, "checkout"), n);
  }
  const { hub, todos } = puertos(o.checkout);

  console.log(`ARCO e2e CAPTCHA\n  checkout: ${o.checkout}\n  python:   ${python}\n  navegador: ${navegador}\n  temporal: ${tmp}`);
  afirmar(navegador, "No encontré Brave ni Chrome; pasa --browser <ruta>");
  afirmar(existsSync(join(o.checkout, "web/out/index.html")), "Falta web/out/index.html en el checkout: compila la web (cd web && npm run build). El arnés no baja nada de la red.");
  if (!existsSync(join(o.checkout, "node/captcha.py"))) console.log("  aviso: el checkout no tiene node/captcha.py; la mayoría de las pruebas fallarán");
  const runAll = readFileSync(join(o.checkout, "run_all.py"), "utf8");

  const tomados = await ocupados([...todos, CDP_PUERTO]);
  afirmar(!tomados.length, `Puertos ocupados: ${tomados.join(", ")}. Detén la otra demo (o el navegador del arnés) antes de correrlo.`);
  const { proc, env } = lanzarDemo({ checkout: o.checkout, python, tmp, archivoGancho });
  let navegadorAbierto = null;
  try {
    await esperarDemo(hub, proc, join(tmp, "run_all.log"));
    console.log(`  demo arriba en ${hub} (registro: ${join(tmp, "run_all.log")})`);
    const U = { api: "e2e_api", api2: "e2e_api_b", ui: "e2e_ui", mal: "e2e_mal", texto: "e2e_texto", teclado: "e2e_teclado" };
    const C = cuentas(python, o.checkout, env, "crear", Object.values(U));
    const fallos = (u) => cuentas(python, o.checkout, env, "fallos", [u]);
    const api = crearApi(hub);
    const desafio = async (purpose, kind) => {
      if (kind !== "texto") await cupo(1);
      let r = await api("captcha/challenge", kind ? { purpose, kind } : { purpose });
      if (r.status === 200 && r.json?.kind === "imagen") emitidos.push(Date.now());
      if (r.status === 429) {
        // el cupo es por cliente y aquí todo sale de 127.0.0.1 (también el navegador, por el hub)
        console.log("     (429 al pedir desafío: espero el cupo y reintento una vez)");
        await sleep(61000);
        r = await api("captcha/challenge", kind ? { purpose, kind } : { purpose });
      }
      afirmar(r.status === 200, `POST captcha/challenge ${purpose}/${kind ?? "omisión"} → ${r.status} ${r.detail}`);
      return r.json;
    };
    const login = async (u, { captcha, password, totp } = {}) => {
      const body = { username: u, password: password ?? C[u].password, totp: totp ?? (await codigoFresco(C[u].secret)) };
      if (captcha) Object.assign(body, { captcha_id: captcha.id, captcha_answer: captcha.answer });
      return api("auth/login", body);
    };
    const resuelto = async (purpose, kind) => {
      const d = await desafio(purpose, kind);
      return { ...d, id: d.challenge_id, answer: await gancho.respuesta(archivoGancho, d.challenge_id) };
    };

    console.log("\nEstático");
    await prueba("run_all.py no enciende el gancho ni la exención", async () => {
      afirmar(!runAll.includes(gancho.VARIABLE), `run_all.py menciona ${gancho.VARIABLE}`);
      afirmar(!/ARCO_CAPTCHA_LOGIN/.test(runAll), "run_all.py toca ARCO_CAPTCHA_LOGIN");
      const nodo = readdirSync(join(o.checkout, "node")).filter((f) => f.endsWith(".py"));
      for (const f of nodo) afirmar(!readFileSync(join(o.checkout, "node", f), "utf8").includes(gancho.VARIABLE), `node/${f} menciona ${gancho.VARIABLE}`);
    }, { requiereGancho: false });

    console.log("\nAPI (por el proxy del hub)");
    await prueba("por omisión el login exige CAPTCHA", async () => {
      const r = await login(U.api);
      afirmar(r.status === 400 && r.detail === "CAPTCHA_REQUIRED", `esperaba 400 CAPTCHA_REQUIRED, llegó ${r.status} ${r.detail}`);
      afirmar(fallos(U.api) === 0, "sin CAPTCHA contó un fallo de contraseña");
    }, { requiereGancho: false });

    await prueba("desafío de imágenes: 9 PNG del mismo tamaño, sin nada que leer", async () => {
      const d = await desafio(PROPOSITO_LOGIN, "imagen");
      afirmar(/^[A-Za-z0-9_-]{22,}$/.test(d.challenge_id), "challenge_id no es opaco urlsafe de ≥128 bits");
      afirmar(d.kind === "imagen" && d.expires_in > 0, "faltan kind/expires_in");
      afirmar(d.prompt?.startsWith("Selecciona todas las imágenes con ") && d.prompt.endsWith(d.target), "prompt/target no son la instrucción");
      afirmar(Array.isArray(d.images) && d.images.length === 9 && new Set(d.images).size === 9, "images no son 9 imágenes distintas");
      const firma = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      const tamanos = new Set();
      for (const uri of d.images) {
        afirmar(uri.startsWith("data:image/png;base64,"), "una casilla no es data:image/png;base64");
        const png = Buffer.from(uri.split(",")[1], "base64");
        afirmar(png.subarray(0, 8).equals(firma) && png.toString("latin1", 12, 16) === "IHDR", "una casilla no es un PNG");
        afirmar(png.readUInt32BE(16) === png.readUInt32BE(20) && png.readUInt32BE(16) >= 96, "dimensiones raras");
        afirmar(!/tEXt|iTXt|zTXt|eXIf/.test(png.toString("latin1")), "el PNG trae texto o metadatos");
        tamanos.add(png.length);
      }
      afirmar(tamanos.size === 1, `las casillas no pesan lo mismo (${[...tamanos].join(", ")}): el tamaño delataría algo`);
      const r = await gancho.respuesta(archivoGancho, d.challenge_id);
      afirmar(/^\d(,\d){1,3}$/.test(r), `la respuesta no son 2 a 4 casillas: ${r}`);
      const fuera = JSON.stringify({ ...d, images: null });
      afirmar(!fuera.includes(r), "la respuesta viaja en la carga útil");
      return `9 × ${[...tamanos][0]} bytes, expira en ${d.expires_in} s`;
    }, { requiereGancho: false });

    await prueba("desafío de texto: pregunta sin imagen", async () => {
      const d = await desafio(PROPOSITO_LOGIN, "texto");
      afirmar(d.kind === "texto" && d.image === null && d.images === null && d.prompt?.trim(), "texto debe traer prompt y sin imágenes");
      const r = await gancho.respuesta(archivoGancho, d.challenge_id);
      afirmar(/^\d+$/.test(r), "la respuesta de texto no es numérica");
      return d.prompt;
    }, { requiereGancho: false });

    // Se piden ahora y se usan al final: así su espera corre en paralelo con la prueba de la UI.
    let vencidos = null;
    await prueba("(prepara desafíos que van a vencer)", async () => {
      vencidos = { login: await resuelto(PROPOSITO_LOGIN), tracker: await resuelto(PROPOSITO_RASTREADOR), t: Date.now() };
    });

    let usado = null;
    await prueba("login correcto con CAPTCHA → 200", async () => {
      usado = await resuelto(PROPOSITO_LOGIN);
      const r = await login(U.api, { captcha: usado });
      afirmar(r.status === 200 && r.json?.access_token, `esperaba 200 con token, llegó ${r.status} ${r.detail}`);
    });
    await prueba("desafío reutilizado → CAPTCHA_USED", async () => {
      const r = await login(U.api, { captcha: usado });
      afirmar(r.status === 400 && r.detail === "CAPTCHA_USED", `llegó ${r.status} ${r.detail}`);
    });
    await prueba("respuesta incorrecta → CAPTCHA_INVALID y el desafío queda consumido", async () => {
      const d = await resuelto(PROPOSITO_LOGIN);
      const r1 = await login(U.api, { captcha: { id: d.id, answer: gancho.incorrecta(d.answer, d.kind) } });
      afirmar(r1.status === 400 && r1.detail === "CAPTCHA_INVALID", `incorrecta: ${r1.status} ${r1.detail}`);
      const r2 = await login(U.api, { captcha: d });
      afirmar(r2.status === 400 && r2.detail === "CAPTCHA_USED", `misma con la buena: ${r2.status} ${r2.detail}`);
    });
    await prueba("desafío desconocido → CAPTCHA_USED", async () => {
      const r = await login(U.api, { captcha: { id: "x".repeat(32), answer: "0,1" } });
      afirmar(r.status === 400 && r.detail === "CAPTCHA_USED", `llegó ${r.status} ${r.detail}`);
    }, { requiereGancho: false });
    await prueba("propósito cruzado: rastreador ↛ login y login ↛ rastreador", async () => {
      const t = await resuelto(PROPOSITO_RASTREADOR);
      const r1 = await login(U.api, { captcha: t });
      afirmar(r1.status === 400 && /^CAPTCHA_/.test(r1.detail), `desafío del rastreador en login: ${r1.status} ${r1.detail}`);
      const l = await resuelto(PROPOSITO_LOGIN);
      const r2 = await api("captcha/verify", { challenge_id: l.id, answer: l.answer, purpose: PROPOSITO_RASTREADOR });
      afirmar(r2.status === 400 && /^CAPTCHA_/.test(r2.detail), `desafío de login en verify: ${r2.status} ${r2.detail}`);
    });
    await prueba("CAPTCHA fallido no cuenta como fallo de contraseña; uno correcto con contraseña mala sí", async () => {
      for (let i = 0; i < 5; i++) {
        const d = await resuelto(PROPOSITO_LOGIN);
        const r = await login(U.api2, { captcha: { id: d.id, answer: gancho.incorrecta(d.answer, d.kind) }, password: "contrasena-equivocada" });
        afirmar(r.status === 400 && r.detail === "CAPTCHA_INVALID", `intento ${i + 1}: ${r.status} ${r.detail}`);
      }
      afirmar(fallos(U.api2) === 0, `tras 5 CAPTCHA fallidos hay ${fallos(U.api2)} fallos de contraseña`);
      const r1 = await login(U.api2, { captcha: await resuelto(PROPOSITO_LOGIN), password: "contrasena-equivocada" });
      afirmar(r1.status === 401, `CAPTCHA bueno y contraseña mala: ${r1.status} ${r1.detail}`);
      afirmar(fallos(U.api2) === 1, `esperaba 1 fallo, hay ${fallos(U.api2)}`);
      const r2 = await login(U.api2, { captcha: await resuelto(PROPOSITO_LOGIN) });
      afirmar(r2.status === 200, `después, el login bueno: ${r2.status} ${r2.detail}`);
    });
    await prueba("verify del rastreador → pase de un solo uso; repetir → CAPTCHA_USED", async () => {
      const d = await resuelto(PROPOSITO_RASTREADOR);
      const r1 = await api("captcha/verify", { challenge_id: d.id, answer: d.answer, purpose: PROPOSITO_RASTREADOR });
      afirmar(r1.status === 200 && typeof r1.json?.pass === "string" && r1.json.pass.length >= 22 && r1.json.expires_in > 0, `verify: ${r1.status} ${r1.detail}`);
      const r2 = await api("captcha/verify", { challenge_id: d.id, answer: d.answer, purpose: PROPOSITO_RASTREADOR });
      afirmar(r2.status === 400 && r2.detail === "CAPTCHA_USED", `segunda vez: ${r2.status} ${r2.detail}`);
    });

    // ---------------------------------------------------------------- navegador
    console.log("\nNavegador (Brave sin ventana, CDP :" + CDP_PUERTO + ")");
    const p = await lanzar({ ejecutable: navegador, puerto: CDP_PUERTO, dirTemporal: tmp });
    navegadorAbierto = p;
    pagina = p;
    await p.send("Page.enable");
    await p.send("Runtime.enable");
    await p.send("Log.enable");
    await p.send("Network.enable");
    await p.send("Network.setCacheDisabled", { cacheDisabled: true });
    await p.send("Page.addScriptToEvaluateOnNewDocument", {
      source: `document.addEventListener("securitypolicyviolation", (e) => console.error("CSP-VIOLATION " + e.violatedDirective + " " + e.blockedURI));`,
    });
    const reg = registrar(p, hub);
    const acceso = `${hub}/acceso/?fuente=hub`;

    let cuerpoLogin = null;
    await prueba("UI: login con CAPTCHA correcto entra; el paso TOTP no vuelve a pedirlo", async () => {
      await cupo(4);
      const t0 = Date.now();
      await p.ir(acceso);
      await p.esperar(q("imgsCaptcha().length === 9 && casillas().length === 9"), 10000, "cuadrícula de 9 imágenes con sus casillas");
      const d = await enPantalla(p, reg, PROPOSITO_LOGIN);
      const nombres = await p.eval(q(`casillas().map((c, i) => c.getAttribute("aria-label") + "|" + imgsCaptcha()[i].alt)`));
      afirmar(nombres.every((n, i) => n === `Imagen ${i + 1} de 9|`), `el nombre de una casilla dice más que su posición: ${nombres.join(" · ")}`);
      const r = await gancho.respuesta(archivoGancho, d.id);
      await p.clic(`document.getElementById("acceso-usuario")`);
      await p.teclear(U.ui);
      await p.clic(`document.getElementById("acceso-contrasena")`);
      await p.teclear(C[U.ui].password);
      await resolver(p, r, d.kind);
      await p.clic(q(`porTexto("button", "Continuar")`), "botón Continuar");
      await p.esperar(q("!!otp()"), 8000, "paso del código TOTP");
      afirmar(!(await p.eval(q("!!imgCaptcha() || !!campoCaptcha()"))), "el paso TOTP muestra otra vez el CAPTCHA");
      const pedidos = reg.desafios.filter((x) => x.t >= t0).length;
      await escribirCodigo(p, C[U.ui].secret);
      const res = await esperarRespuesta(reg, /\/api\/officer\/auth\/login/, t0);
      afirmar(res.status === 200, `login respondió ${res.status} ${res.body?.slice(0, 80)}`);
      const enviados = peticiones(reg, /\/api\/officer\/auth\/login/, t0);
      afirmar(enviados.length === 1, `se mandaron ${enviados.length} peticiones de login (debe ser una)`);
      const b = JSON.parse(enviados[0].postData || "{}");
      afirmar(b.captcha_id === d.id && b.captcha_answer === r && b.totp, "la petición de login no lleva captcha_id/captcha_answer/totp juntos");
      afirmar(reg.desafios.filter((x) => x.t >= t0).length === pedidos, "se pidió otro desafío en el paso TOTP");
      cuerpoLogin = enviados[0].postData;
      await p.esperar(`location.pathname.startsWith("/panel")`, 10000, "llegar a /panel");
      // informativo: cada desafío pedido gasta cupo de emisión (20 por minuto por cliente)
      return pedidos > 1 ? `aviso: la página pidió ${pedidos} desafíos al cargar y mostró uno` : "";
    });

    await prueba("UI: reenviar desde el navegador la misma petición de login → CAPTCHA_USED", async () => {
      afirmar(cuerpoLogin, "no hay petición de login capturada");
      const r = await p.eval(`fetch("/api/officer/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: ${JSON.stringify(cuerpoLogin)} })
        .then(async (r) => ({ status: r.status, detail: (await r.json()).detail }))`);
      afirmar(r.status === 400 && r.detail === "CAPTCHA_USED", `llegó ${r.status} ${r.detail}`);
    });

    await prueba("UI: 'Otro reto' pide un desafío nuevo", async () => {
      await cupo(4);
      const t0 = Date.now();
      await p.ir(acceso);
      const d1 = await enPantalla(p, reg, PROPOSITO_LOGIN);
      const src1 = await p.eval(q("imgCaptcha().src"));
      await p.clic(q(`porTexto("button", "Otro reto")`), "botón Otro reto");
      const d2 = await enPantalla(p, reg, PROPOSITO_LOGIN, { distintoDe: d1.id });
      await p.esperar(q(`imgCaptcha() && imgCaptcha().src !== ${JSON.stringify(src1)}`), 5000, "imagen distinta");
      return `${d1.id.slice(0, 6)}… → ${d2.id.slice(0, 6)}…`;
    }, { requiereGancho: false });

    await prueba("UI: CAPTCHA incorrecto → aviso accesible, desafío nuevo, usuario conservado, sin fallo de contraseña", async () => {
      await cupo(4);
      const t0 = Date.now();
      await p.ir(acceso);
      const d = await enPantalla(p, reg, PROPOSITO_LOGIN);
      const r = await gancho.respuesta(archivoGancho, d.id);
      await p.clic(`document.getElementById("acceso-usuario")`);
      await p.teclear(U.mal);
      await p.clic(`document.getElementById("acceso-contrasena")`);
      await p.teclear(C[U.mal].password);
      await resolver(p, gancho.incorrecta(r, d.kind), d.kind);
      await p.clic(q(`porTexto("button", "Continuar")`));
      await p.esperar(q("!!otp()"), 8000, "paso del código TOTP");
      const t1 = Date.now();
      await escribirCodigo(p, C[U.mal].secret);
      const res = await esperarRespuesta(reg, /\/api\/officer\/auth\/login/, t1);
      afirmar(res.status === 400 && JSON.parse(res.body).detail === "CAPTCHA_INVALID", `login: ${res.status} ${res.body?.slice(0, 80)}`);
      await p.esperar(q("!!campoCaptcha() && !!document.getElementById('acceso-usuario')"), 8000, "volver al paso de credenciales con el CAPTCHA");
      const nuevo = await enPantalla(p, reg, PROPOSITO_LOGIN, { distintoDe: d.id });
      afirmar(nuevo.t >= t1, "el desafío nuevo no se pidió después del fallo");
      const usuario = await p.eval(`document.getElementById("acceso-usuario").value`);
      afirmar(usuario === U.mal, `se perdió el usuario escrito (quedó "${usuario}")`);
      const avisos = await p.eval(q("avisos()"));
      afirmar(avisos.length > 0, "no hay aviso en role=alert ni aria-live");
      const asociado = await p.eval(q(`(() => { const c = campoCaptcha(); if (c.getAttribute("aria-invalid") === "true") return true;
        const ids = ((c.getAttribute("aria-describedby") || "") + " " + (c.getAttribute("aria-errormessage") || "")).split(/\\s+/).filter(Boolean);
        return ids.some((i) => document.getElementById(i)?.textContent.trim()); })()`));
      afirmar(asociado, "el error no está asociado al campo del CAPTCHA (aria-invalid / aria-describedby)");
      afirmar(fallos(U.mal) === 0, `el CAPTCHA incorrecto contó ${fallos(U.mal)} fallo(s) de contraseña`);
      // y se puede entrar con el desafío nuevo
      if (!(await p.eval(`document.getElementById("acceso-contrasena").value`))) {
        await p.clic(`document.getElementById("acceso-contrasena")`);
        await p.teclear(C[U.mal].password);
      }
      await resolver(p, await gancho.respuesta(archivoGancho, nuevo.id), nuevo.kind);
      await p.clic(q(`porTexto("button", "Continuar")`));
      await p.esperar(q("!!otp()"), 8000, "paso del código TOTP");
      const t2 = Date.now();
      await escribirCodigo(p, C[U.mal].secret);
      const ok = await esperarRespuesta(reg, /\/api\/officer\/auth\/login/, t2);
      afirmar(ok.status === 200, `reintento con el desafío nuevo: ${ok.status}`);
      return `aviso: "${avisos[0].slice(0, 60)}"`;
    });

    await prueba("UI: cuadrícula de imágenes solo con teclado (Tab y Espacio), con foco visible", async () => {
      await cupo(4);
      await p.ir(acceso);
      const d = await enPantalla(p, reg, PROPOSITO_LOGIN);
      const r = (await gancho.respuesta(archivoGancho, d.id)).split(",").map(Number);
      await tabHasta(p, `document.activeElement?.id === "acceso-usuario"`);
      await p.teclear(U.teclado);
      await tabHasta(p, `document.activeElement?.id === "acceso-contrasena"`);
      await p.teclear(C[U.teclado].password);
      for (let i = 0; i < 9; i++) {
        await tabHasta(p, `document.activeElement === casillas()[${i}]`, 6);
        const foco = await p.eval(q(`(() => { const l = document.activeElement.closest("label"); const s = getComputedStyle(l); return l.matches(":has(:focus-visible)") && s.boxShadow !== "none"; })()`));
        afirmar(foco, `la casilla ${i + 1} no muestra el foco`);
        if (r.includes(i)) await p.tecla("Space");
      }
      const marcadas = await p.eval(q(`casillas().flatMap((c, i) => (c.checked ? [i] : [])).join(",")`));
      afirmar(marcadas === r.join(","), `con el teclado quedaron ${marcadas}, se quería ${r.join(",")}`);
      await p.tecla("Enter");
      await p.esperar(q("!!otp()"), 8000, "paso del código TOTP");
      const t2 = Date.now();
      await escribirCodigo(p, C[U.teclado].secret, { conRaton: false });
      if (!peticiones(reg, /\/api\/officer\/auth\/login/, t2).length) await p.tecla("Enter");
      const res = await esperarRespuesta(reg, /\/api\/officer\/auth\/login/, t2);
      afirmar(res.status === 200, `login: ${res.status} ${res.body?.slice(0, 80)}`);
      await p.esperar(`location.pathname.startsWith("/panel")`, 10000, "llegar a /panel");
    });

    await prueba("UI: alternativa de texto de principio a fin, solo con teclado", async () => {
      await cupo(4);
      const t0 = Date.now();
      await p.ir(acceso);
      await enPantalla(p, reg, PROPOSITO_LOGIN);
      await tabHasta(p, `document.activeElement?.id === "acceso-usuario"`);
      await p.teclear(U.texto);
      await tabHasta(p, `document.activeElement?.id === "acceso-contrasena"`);
      await p.teclear(C[U.texto].password);
      await tabHasta(p, `document.activeElement?.tagName === "BUTTON" && nombre(document.activeElement).includes("No puedo ver las imágenes")`, 20);
      const t1 = Date.now();
      await p.tecla("Enter");
      const d = await enPantalla(p, reg, PROPOSITO_LOGIN, { kind: "texto" });
      await p.esperar(`document.body.innerText.includes(${JSON.stringify(d.prompt)})`, 5000, "la pregunta de texto en pantalla");
      await tabHasta(p, "document.activeElement === campoCaptcha()");
      await p.teclear(await gancho.respuesta(archivoGancho, d.id));
      await p.tecla("Enter");
      await p.esperar(q("!!otp()"), 8000, "paso del código TOTP");
      const t2 = Date.now();
      await escribirCodigo(p, C[U.texto].secret, { conRaton: false });
      if (!peticiones(reg, /\/api\/officer\/auth\/login/, t2).length) await p.tecla("Enter");
      const res = await esperarRespuesta(reg, /\/api\/officer\/auth\/login/, t2);
      afirmar(res.status === 200, `login: ${res.status} ${res.body?.slice(0, 80)}`);
      const b = JSON.parse(peticiones(reg, /\/api\/officer\/auth\/login/, t2)[0].postData || "{}");
      afirmar(b.captcha_id === d.id, "el login no usó el desafío de texto");
      return d.prompt;
    });

    let identidad = null;
    await prueba("UI: identificación ciudadana en /mis-datos con CAPTCHA (verify → pase)", async () => {
      await cupo(4);
      const t0 = Date.now();
      await p.ir(`${hub}/mis-datos/?fuente=hub`);
      await enPantalla(p, reg, PROPOSITO_RASTREADOR);
      await p.clic(q(`porTexto("button", "Usar datos de ejemplo")`), "Usar datos de ejemplo");
      await p.clic(q(`porTexto("button", "Con consultas")`), "ejemplo Con consultas");
      identidad = await p.eval(`({ curp: document.getElementById("md-curp").value, folio: document.getElementById("md-folio").value })`);
      afirmar(identidad.curp.startsWith("XX") && identidad.folio, "el ejemplo no llenó CURP sintética y folio");
      const d = await enPantalla(p, reg, PROPOSITO_RASTREADOR);
      await resolver(p, await gancho.respuesta(archivoGancho, d.id), d.kind);
      const t1 = Date.now();
      await p.clic(q(`porTexto("button[type=submit]", "Consultar")`), "botón Consultar");
      const v = await esperarRespuesta(reg, /\/api\/officer\/captcha\/verify/, t1);
      afirmar(v.status === 200 && JSON.parse(v.body).pass, `verify: ${v.status} ${v.body?.slice(0, 80)}`);
      const b = JSON.parse(v.postData || "{}");
      afirmar(b.challenge_id === d.id && b.purpose === PROPOSITO_RASTREADOR, "verify no lleva el desafío del rastreador");
      await p.esperar(`!document.getElementById("md-curp")`, 10000, "pasar de Identifícate a las consultas");
      const almacen = await p.eval(`JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage })`);
      afirmar(!almacen.includes(JSON.parse(v.body).pass), "el pase quedó en localStorage/sessionStorage");
    });

    await prueba("UI: el desafío vence en pantalla → pide otro y lo anuncia (aria-live)", async () => {
      await cupo(4);
      const t0 = Date.now();
      await p.ir(acceso);
      const d = await enPantalla(p, reg, PROPOSITO_LOGIN);
      const src = await p.eval(q("imgCaptcha().src"));
      const espera = (d.expires_in ?? 120) * 1000 + 5000;
      console.log(`     (esperando ${Math.round(espera / 1000)} s a que venza)`);
      const nuevo = await enPantalla(p, reg, PROPOSITO_LOGIN, { distintoDe: d.id, ms: espera });
      afirmar(nuevo.t > d.t + 5000, "el desafío cambió antes de vencer (¿la página pidió dos al cargar?)");
      await p.esperar(q(`imgCaptcha() && imgCaptcha().src !== ${JSON.stringify(src)}`), 5000, "imagen nueva");
      const live = await p.eval(q(`[...document.querySelectorAll("[aria-live]")].map((e) => e.textContent.trim()).filter(Boolean)`));
      afirmar(live.length > 0, "no se anunció el cambio en ninguna región aria-live");
      return `renovó a los ${Math.round((nuevo.t - d.t) / 1000)} s · "${live[0].slice(0, 50)}"`;
    }, { requiereGancho: false });

    console.log("\nAPI: desafíos vencidos");
    await prueba("desafío vencido → CAPTCHA_EXPIRED (login y verify)", async () => {
      afirmar(vencidos, "no se prepararon");
      const falta = vencidos.t + vencidos.login.expires_in * 1000 + 2000 - Date.now();
      if (falta > 0) await sleep(falta);
      const r1 = await login(U.api, { captcha: vencidos.login });
      afirmar(r1.status === 400 && r1.detail === "CAPTCHA_EXPIRED", `login: ${r1.status} ${r1.detail}`);
      const r2 = await api("captcha/verify", { challenge_id: vencidos.tracker.id, answer: vencidos.tracker.answer, purpose: PROPOSITO_RASTREADOR });
      afirmar(r2.status === 400 && r2.detail === "CAPTCHA_EXPIRED", `verify: ${r2.status} ${r2.detail}`);
    });

    console.log("\nNavegador: red, CSP y datos");
    await prueba("ninguna petición del navegador sale del origen", async () => {
      afirmar(reg.externas.length === 0, `peticiones fuera de ${hub}: ${[...new Set(reg.externas)].slice(0, 5).join(", ")}`);
      return `${reg.peticiones.size} peticiones, todas a ${hub} o data:`;
    }, { requiereGancho: false });
    await prueba("sin violaciones de CSP en la consola", async () => {
      afirmar(reg.csp.length === 0, reg.csp.slice(0, 3).join(" | "));
    }, { requiereGancho: false });
    await prueba("ninguna petición del CAPTCHA lleva CURP ni folio", async () => {
      afirmar(identidad, "no se llegó a identificar en /mis-datos");
      const limpia = (s) => (s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
      const curp = limpia(identidad.curp), folio = limpia(identidad.folio);
      const del = peticiones(reg, /\/api\/officer\/captcha\//);
      afirmar(del.length > 0, "no hubo peticiones del CAPTCHA");
      for (const r of del) {
        const todo = limpia(r.url + (r.postData || ""));
        afirmar(!todo.includes(curp) && !todo.includes(folio), `${r.url} lleva CURP o folio`);
      }
      return `${del.length} peticiones revisadas`;
    }, { requiereGancho: false });

    console.log("\nAPI: límite de desafíos (al final: agota el cupo)");
    await prueba("la pregunta de texto tiene límite (429 RATE_LIMIT)", async () => {
      for (let i = 1; i <= 80; i++) {
        const r = await api("captcha/challenge", { purpose: PROPOSITO_LOGIN, kind: "texto" });
        if (r.status === 429) {
          afirmar(r.detail === "RATE_LIMIT", `429 con detail ${r.detail}`);
          return `429 en la petición ${i}`;
        }
        afirmar(r.status === 200, `petición ${i}: ${r.status}`);
      }
      throw new Error("80 desafíos de texto seguidos sin 429");
    }, { requiereGancho: false });

    const errores = [...new Set(reg.errores)];
    if (errores.length) console.log(`\n  consola (informativo, ${errores.length}):\n    ` + errores.slice(0, 8).join("\n    "));
    writeFileSync(join(dirSalida, "peticiones.json"), JSON.stringify([...reg.peticiones.values()].map(({ url, metodo, status }) => ({ url, metodo, status })), null, 1));
  } finally {
    try {
      if (navegadorAbierto) await navegadorAbierto.cerrarTodo();
    } finally {
      await proc.parar(); // pase lo que pase, la demo del arnés no se queda corriendo
    }
    if (existsSync(archivoGancho)) rmSync(archivoGancho); // respuestas de CAPTCHA: no se quedan
  }

  const ok = resultados.filter((r) => r.ok === true).length;
  const mal = resultados.filter((r) => r.ok === false).length;
  const omit = resultados.filter((r) => r.ok === null).length;
  writeFileSync(join(dirSalida, "resultado.json"), JSON.stringify({ checkout: o.checkout, fecha: new Date().toISOString(), ok, mal, omit, resultados }, null, 1));
  console.log(`\n${ok} ok · ${mal} fallan · ${omit} omitidas   (resultado: ${join(dirSalida, "resultado.json")})`);
  if (!o.keep && mal === 0) rmSync(tmp, { recursive: true, force: true });
  else console.log(`  se conserva ${tmp} (datos de la demo y run_all.log)`);
  process.exit(estado.sinGancho ? 2 : mal ? 1 : 0);
}

main().catch((e) => {
  console.error("\nEl arnés no pudo correr: " + e.message);
  process.exit(3);
});
