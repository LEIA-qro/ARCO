// Cliente mínimo del protocolo CDP sobre WebSocket (Node 22+, sin dependencias).
// Lanza Brave (o Chrome) sin ventana, abre una página y expone send/on, clics y teclado reales.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const CANDIDATOS = [
  process.env.ARCO_E2E_BROWSER,
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  "C:\\Program Files\\BraveSoftware\\Brave-Browser\\Application\\brave.exe",
  "/usr/bin/brave-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);

export async function navegadorPorOmision() {
  const { existsSync } = await import("node:fs");
  return CANDIDATOS.find((p) => existsSync(p));
}

/**
 * Brave sin ventana con un perfil temporal. `--host-resolver-rules` hace que cualquier nombre que
 * no sea 127.0.0.1 no resuelva: la página corre como sin internet. Aun así cada petición queda
 * registrada por CDP y el arnés falla si alguna sale del origen.
 */
export async function lanzar({ ejecutable, puerto, dirTemporal, ancho = 1366, alto = 900 }) {
  const perfil = mkdtempSync(join(dirTemporal, "perfil-"));
  const proc = spawn(
    ejecutable,
    [
      "--headless=new",
      "--disable-gpu",
      "--hide-scrollbars",
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-background-networking",
      "--disable-component-update",
      "--disable-sync",
      "--disable-features=BraveRewards,BraveNews,BraveWallet",
      "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
      `--user-data-dir=${perfil}`,
      `--remote-debugging-port=${puerto}`,
      `--window-size=${ancho},${alto}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );
  let wsUrl;
  for (let i = 0; i < 100 && !wsUrl; i++) {
    try {
      const lista = await (await fetch(`http://127.0.0.1:${puerto}/json`)).json();
      wsUrl = lista.find((t) => t.type === "page")?.webSocketDebuggerUrl;
    } catch {
      /* todavía arrancando */
    }
    if (!wsUrl) await sleep(150);
  }
  if (!wsUrl) {
    proc.kill();
    throw new Error(`El navegador no abrió CDP en el puerto ${puerto} (¿ocupado?)`);
  }
  const pagina = await Pagina.conectar(wsUrl);
  pagina.cerrarTodo = async () => {
    try {
      pagina.ws.close();
    } catch {}
    proc.kill();
    await sleep(400);
    try {
      rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 });
    } catch {
      /* Brave todavía suelta archivos: el perfil está en el temporal del arnés */
    }
  };
  await pagina.send("Emulation.setDeviceMetricsOverride", { width: ancho, height: alto, deviceScaleFactor: 1, mobile: false });
  return pagina;
}

export class Pagina {
  static async conectar(url) {
    const ws = new WebSocket(url);
    await new Promise((ok, mal) => {
      ws.onopen = ok;
      ws.onerror = mal;
    });
    return new Pagina(ws);
  }

  constructor(ws) {
    this.ws = ws;
    this.id = 0;
    this.pendientes = new Map();
    this.oyentes = new Map();
    ws.onmessage = (m) => {
      const d = JSON.parse(m.data);
      if (d.id && this.pendientes.has(d.id)) {
        this.pendientes.get(d.id)(d);
        this.pendientes.delete(d.id);
      } else if (d.method) {
        for (const fn of this.oyentes.get(d.method) ?? []) fn(d.params);
      }
    };
  }

  send(method, params = {}) {
    return new Promise((ok, mal) => {
      const i = ++this.id;
      this.pendientes.set(i, (d) => (d.error ? mal(new Error(`${method}: ${d.error.message}`)) : ok(d.result)));
      this.ws.send(JSON.stringify({ id: i, method, params }));
    });
  }

  on(method, fn) {
    if (!this.oyentes.has(method)) this.oyentes.set(method, []);
    this.oyentes.get(method).push(fn);
  }

  /** Evalúa una expresión en la página y devuelve su valor (awaitPromise). */
  async eval(expr) {
    const r = await this.send("Runtime.evaluate", { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error("eval: " + (r.exceptionDetails.exception?.description ?? r.exceptionDetails.text));
    return r.result.value;
  }

  async ir(url, esperaMs = 1500) {
    await this.send("Page.navigate", { url });
    await this.esperar(`document.readyState === "complete"`, 15000);
    await sleep(esperaMs);
  }

  /** Espera a que la expresión sea verdadera. Devuelve su valor. */
  async esperar(expr, ms = 10000, que = expr) {
    const fin = Date.now() + ms;
    let v;
    while (Date.now() < fin) {
      try {
        v = await this.eval(expr);
        if (v) return v;
      } catch {
        /* la página puede estar navegando */
      }
      await sleep(150);
    }
    throw new Error(`Tiempo agotado esperando: ${que}`);
  }

  /** Clic real de ratón en el centro del elemento que devuelve `exprElemento`. */
  async clic(exprElemento, que = exprElemento) {
    const caja = await this.eval(`(() => { const el = ${exprElemento}; if (!el) return null;
      el.scrollIntoView({ block: "center", inline: "center" });
      const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height }; })()`);
    if (!caja || !caja.w || !caja.h) throw new Error(`No hay elemento visible para hacer clic: ${que}`);
    await this.send("Input.dispatchMouseEvent", { type: "mouseMoved", x: caja.x, y: caja.y });
    await this.send("Input.dispatchMouseEvent", { type: "mousePressed", x: caja.x, y: caja.y, button: "left", clickCount: 1 });
    await this.send("Input.dispatchMouseEvent", { type: "mouseReleased", x: caja.x, y: caja.y, button: "left", clickCount: 1 });
    await sleep(120);
    return caja;
  }

  /** Teclea texto tecla por tecla (keyDown con text + keyUp), como un teclado real. */
  async teclear(texto) {
    for (const ch of texto) {
      await this.send("Input.dispatchKeyEvent", { type: "keyDown", key: ch, text: ch, unmodifiedText: ch });
      await this.send("Input.dispatchKeyEvent", { type: "keyUp", key: ch });
      await sleep(15);
    }
  }

  async tecla(nombre, { shift = false } = {}) {
    const TECLAS = {
      Tab: { code: "Tab", windowsVirtualKeyCode: 9 },
      Enter: { code: "Enter", windowsVirtualKeyCode: 13, text: "\r" },
      Space: { key: " ", code: "Space", windowsVirtualKeyCode: 32, text: " " },
      Backspace: { code: "Backspace", windowsVirtualKeyCode: 8 },
    };
    const t = TECLAS[nombre];
    const key = t.key ?? nombre;
    const modifiers = shift ? 8 : 0;
    await this.send("Input.dispatchKeyEvent", { type: "keyDown", key, code: t.code, windowsVirtualKeyCode: t.windowsVirtualKeyCode, text: t.text, modifiers });
    await this.send("Input.dispatchKeyEvent", { type: "keyUp", key, code: t.code, windowsVirtualKeyCode: t.windowsVirtualKeyCode, modifiers });
    await sleep(80);
  }

  async foto(ruta) {
    const { writeFileSync } = await import("node:fs");
    const r = await this.send("Page.captureScreenshot", { format: "png" });
    writeFileSync(ruta, Buffer.from(r.data, "base64"));
    return ruta;
  }
}
