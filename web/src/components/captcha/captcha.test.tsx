import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CaptchaVista, type VistaProps } from "./captcha";
import type { EstadoControl } from "./control";

const RETO = { parameters: { algorithm: "PBKDF2/SHA-256", nonce: "n1", salt: "s1", cost: 20000, keyLength: 32, keyPrefix: "00", data: { purpose: "login" } }, signature: "firma-1" };
const listo = (extra: Partial<EstadoControl> = {}): EstadoControl => ({
  fase: "listo",
  kind: "altcha",
  desafio: { challenge_id: "d1", kind: "altcha", challenge: RETO, expires_in: 120 },
  vence: 120_000,
  fallo: null,
  esperaS: null,
  anuncio: "",
  vencio: false,
  serie: 1,
  ...extra,
});
const nada = () => {};
const html = (p: Partial<VistaProps> & { estado: EstadoControl }) =>
  renderToStaticMarkup(<CaptchaVista value={{ id: "d1", respuesta: "", kind: "altcha", vence: 120_000 }} simulado={false} widgetListo onRecargar={nada} {...p} />);
const widget = (h: string) => h.match(/<altcha-widget[^>]*>/)?.[0] ?? null;

describe("vista del CAPTCHA (ALTCHA)", () => {
  it("con desafío: un <altcha-widget> con el desafío del nodo, en español y sin internet", () => {
    const h = html({ estado: listo() });
    const w = widget(h)!;
    expect(w).toBeTruthy();
    const reto = JSON.parse(w.match(/challenge="([^"]+)"/)![1].replaceAll("&quot;", '"'));
    expect(reto).toEqual(RETO); // el desafío va como datos; nunca una URL a la que el widget llame
    expect(w).toContain('language="es-419"');
    expect(w).toContain('type="checkbox"');
    expect(w).toContain('auto="off"'); // solo al marcar la casilla: nada corre sin que la persona actúe
    expect(h).not.toMatch(/https?:\/\/(?!www\.w3\.org\/2000\/svg)/); // nada apunta fuera del origen (salvo el xmlns de los íconos)
    expect(h).toMatch(/<div role="group" aria-label="Verificación contra robots"/);
    expect(h).toMatch(/<button[^>]*>.*Otra verificación<\/button>/);
    expect(h).toContain('aria-live="polite"');
  });

  it("antes de cargar el widget o el desafío: un marcador con estado, sin <altcha-widget>", () => {
    const cargando: EstadoControl = { ...listo(), fase: "cargando", desafio: null };
    const c = html({ estado: cargando, value: null });
    expect(widget(c)).toBeNull();
    expect(c).toContain('aria-busy="true"');
    expect(c).toContain("Preparando la verificación…");
    expect(c.match(/<button[^>]*disabled=""/g)).toHaveLength(1);
    expect(widget(html({ estado: listo(), widgetListo: false }))).toBeNull(); // el módulo aún no llega
  });

  it("error asociado al grupo con aria-describedby", () => {
    const h = html({ estado: listo(), error: "La verificación no pasó." });
    const desc = h.match(/<div role="group"[^>]*aria-describedby="([^"]+)"/)![1];
    expect(h).toContain(`id="${desc}"`);
    expect(h).toContain("La verificación no pasó.");
    expect(h).toContain('data-invalid="true"');
  });

  it("vencido: lo dice en pantalla y en la región polite", () => {
    const h = html({ estado: listo({ vencio: true, anuncio: "Venció. Vuelve a marcar la casilla." }) });
    expect(h.match(/Venció\. Vuelve a marcar la casilla\./g)?.length).toBe(2);
  });

  it("error al pedir el desafío: texto del fallo y se puede pedir otro", () => {
    const error: EstadoControl = { ...listo(), fase: "error", desafio: null, fallo: "SIN_CONEXION" };
    const e = html({ estado: error, value: null });
    expect(widget(e)).toBeNull();
    expect(e).toContain("No pudimos preparar la verificación. Revisa la conexión.");
    expect(e).toMatch(/<button[^>]*>(?:(?!disabled).)*Otra verificación<\/button>/);
  });

  it("verificando: lo dice sobre el reto solo si ya hay una respuesta de este desafío", () => {
    const valor = { id: "d1", respuesta: "eyJjIjoxfQ==", kind: "altcha" as const, vence: 1 };
    expect(html({ estado: listo(), value: valor, disabled: true, verificando: true })).toMatch(/<div role="status"[^>]*>.*Verificando…<\/div>/);
    expect(html({ estado: listo(), value: valor })).not.toContain("Verificando…");
    expect(html({ estado: listo(), value: { ...valor, id: "otro" }, verificando: true })).not.toContain("Verificando…");
  });

  it("deshabilitado: el widget no se puede usar mientras se envía", () => {
    const h = html({ estado: listo(), disabled: true });
    expect(h).toMatch(/<div role="group"[^>]*class="[^"]*pointer-events-none[^"]*"[^>]*aria-disabled="true"/);
  });

  it("el rótulo de demostración solo aparece con la fuente simulada", () => {
    const rotulo = <span>Modo demo</span>;
    expect(html({ estado: listo(), rotulo })).not.toContain("Modo demo");
    expect(html({ estado: listo(), rotulo, simulado: true })).toContain("Modo demo");
  });

  it("429: el error del control no lo tapa el de campo vacío y dice el plazo real", () => {
    const h = html({ estado: { ...listo(), fase: "error", desafio: null, fallo: "RATE_LIMIT", esperaS: 300 }, error: "Marca la casilla de verificación." });
    expect(h).toContain("Te damos otra en 5 min.");
    expect(h).not.toContain("Marca la casilla de verificación.");
  });

  it("los colores del widget salen del tema (claro y oscuro)", () => {
    const w = widget(html({ estado: listo() }))!;
    expect(w).toContain("--altcha-color-base:var(--card)");
    expect(w).toContain("--altcha-color-base-content:var(--foreground)");
  });
});
