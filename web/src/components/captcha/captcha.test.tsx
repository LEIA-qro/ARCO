import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { alternarCasilla, casillasElegidas } from "@/lib/arco/captcha";
import { CaptchaVista, type VistaProps } from "./captcha";
import type { EstadoControl } from "./control";

const IMG = (i: number) => `data:image/png;base64,iVBORw0KGgo${i}`;
const listo = (kind: "imagen" | "texto", extra: Partial<EstadoControl> = {}): EstadoControl => ({
  fase: "listo",
  kind,
  desafio: {
    challenge_id: "d1",
    kind,
    image: null,
    images: kind === "imagen" ? Array.from({ length: 9 }, (_, i) => IMG(i)) : null,
    prompt: kind === "imagen" ? "Selecciona todas las imágenes con una llave" : "¿Cuánto es siete más cuatro?",
    target: kind === "imagen" ? "una llave" : null,
    expires_in: 120,
  },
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
  renderToStaticMarkup(<CaptchaVista value={{ id: "d1", respuesta: "", kind: p.estado.kind, vence: 120_000 }} simulado={false} onRespuesta={nada} onRecargar={nada} onAlternar={nada} {...p} />);
const casillas = (h: string) => h.match(/<input[^>]*type="checkbox"[^>]*>/g) ?? [];

describe("selección de casillas", () => {
  it("marca, desmarca y deja la respuesta en su forma canónica", () => {
    expect(alternarCasilla("", 4)).toBe("4");
    expect(alternarCasilla("4", 0)).toBe("0,4");
    expect(alternarCasilla("0,4", 7)).toBe("0,4,7");
    expect(alternarCasilla("0,4,7", 4)).toBe("0,7");
    expect(alternarCasilla("7", 7)).toBe("");
    expect(casillasElegidas(" 7, 0 ,7,x,9,-1,,4")).toEqual([0, 4, 7]);
    expect(casillasElegidas("")).toEqual([]);
  });
});

describe("vista del CAPTCHA", () => {
  it("imágenes: 9 casillas de verificación con su <img> en data URI; nada dice qué muestran", () => {
    const h = html({ estado: listo("imagen") });
    expect(casillas(h)).toHaveLength(9);
    for (let i = 0; i < 9; i++) {
      expect(h).toContain(`src="${IMG(i)}"`);
      expect(h).toContain(`aria-label="Imagen ${i + 1} de 9"`);
    }
    expect(h.match(/<img[^>]*alt=""/g)).toHaveLength(9); // el nombre lo da la casilla, y no describe la imagen
    expect(h).not.toMatch(/<svg[^>]*viewBox="0 0 120 120/); // nunca el SVG del desafío en el DOM
    expect(h).not.toMatch(/name="/); // las casillas no viajan con el formulario
    // el grupo se llama como la instrucción, con lo que hay que buscar destacado
    const grupo = h.match(/<div role="group" aria-labelledby="([^"]+)"/)![1];
    expect(h).toMatch(new RegExp(`<p id="${grupo}"[^>]*>Selecciona todas las imágenes con <strong[^>]*>una llave</strong></p>`));
    expect(h).toMatch(/<button[^>]*>.*Otro reto<\/button>/);
    expect(h).toContain("No puedo ver las imágenes");
    expect(h).toContain('aria-live="polite"');
  });

  it("lo elegido se refleja en las casillas; un valor de otro desafío no cuenta", () => {
    const marcadas = (h: string) => casillas(h).map((c) => / checked=""/.test(c));
    const h = html({ estado: listo("imagen"), value: { id: "d1", respuesta: "0,4,7", kind: "imagen", vence: 1 } });
    expect(marcadas(h)).toEqual([true, false, false, false, true, false, false, true, false]);
    const viejo = html({ estado: listo("imagen"), value: { id: "otro", respuesta: "0,4,7", kind: "imagen", vence: 1 } });
    expect(marcadas(viejo)).toEqual(Array(9).fill(false));
    expect(casillas(viejo).every((c) => / disabled=""/.test(c))).toBe(true);
  });

  it("texto: la pregunta es la etiqueta del campo, sin imágenes, y ofrece volver a ellas", () => {
    const h = html({ estado: listo("texto") });
    expect(h).not.toContain("<img");
    expect(casillas(h)).toHaveLength(0);
    const id = h.match(/<label for="([^"]+)"/)![1];
    expect(h).toContain(`id="${id}"`);
    expect(h).toMatch(/<label[^>]*>¿Cuánto es siete más cuatro\?<\/label>/);
    expect(h).toContain('inputMode="numeric"');
    expect(h).toContain('autoComplete="off"');
    expect(h).toMatch(/<button[^>]*>.*Otra pregunta<\/button>/);
    expect(h).toContain("Usar imágenes");
  });

  it("error asociado al grupo y a cada casilla con aria-describedby e inválido", () => {
    const h = html({ estado: listo("imagen"), error: "La selección no coincide." });
    const desc = h.match(/<div role="group"[^>]*aria-describedby="([^"]+)"/)![1];
    expect(h).toContain(`id="${desc}"`);
    expect(casillas(h).every((c) => c.includes(`aria-describedby="${desc}"`) && c.includes('aria-invalid="true"'))).toBe(true);
    expect(h).toContain("La selección no coincide.");
    const t = html({ estado: listo("texto"), error: "No es correcta." });
    expect(t).toMatch(/<input[^>]*aria-invalid="true"[^>]*aria-describedby=/);
  });

  it("vencido: lo dice en pantalla y en la región polite", () => {
    const h = html({ estado: listo("imagen", { vencio: true, anuncio: "Venció. Te mostramos otro." }) });
    expect(h.match(/Venció\. Te mostramos otro\./g)?.length).toBe(2);
  });

  it("cargando: sin casillas todavía y botones deshabilitados; error de carga con texto", () => {
    const cargando: EstadoControl = { ...listo("imagen"), fase: "cargando", desafio: null };
    const c = html({ estado: cargando, value: null });
    expect(casillas(c)).toHaveLength(0);
    expect(c).toContain('aria-busy="true"');
    expect(c.match(/<button[^>]*disabled=""/g)).toHaveLength(2);
    expect(html({ estado: { ...listo("texto"), fase: "cargando", desafio: null }, value: null })).toMatch(/<input[^>]*disabled/);
    const error: EstadoControl = { ...listo("imagen"), fase: "error", desafio: null, fallo: "RATE_LIMIT" };
    const e = html({ estado: error, value: null });
    expect(e).toContain("Pediste demasiados seguidos");
    expect(e).toMatch(/<button[^>]*>(?:(?!disabled).)*Otro reto<\/button>/); // se puede pedir otro
  });

  it("verificando: lo dice sobre el reto y las casillas no se pueden cambiar", () => {
    const valor = { id: "d1", respuesta: "0,4", kind: "imagen" as const, vence: 1 };
    const h = html({ estado: listo("imagen"), value: valor, disabled: true, verificando: true });
    expect(h).toMatch(/<div role="status"[^>]*>.*Verificando…<\/div>/);
    expect(casillas(h).every((c) => / disabled=""/.test(c))).toBe(true);
    expect(html({ estado: listo("imagen"), value: valor })).not.toContain("Verificando…");
  });

  it("el rótulo de demostración solo aparece con la fuente simulada", () => {
    const rotulo = <span>Modo demo</span>;
    expect(html({ estado: listo("imagen"), rotulo })).not.toContain("Modo demo");
    expect(html({ estado: listo("imagen"), rotulo, simulado: true })).toContain("Modo demo");
  });

  it("429: el error del control no lo tapa el de campo vacío y dice el plazo real", () => {
    const h = html({ estado: { ...listo("texto"), fase: "error", desafio: null, fallo: "RATE_LIMIT", esperaS: 300 }, error: "Escribe la respuesta." });
    expect(h).toContain("Te mostramos otra en 5 min.");
    expect(h).not.toContain("Escribe la respuesta.");
    const i = html({ estado: { ...listo("imagen"), fase: "error", desafio: null, fallo: "RATE_LIMIT", esperaS: 40 } });
    expect(i).toContain("Te mostramos otro en 40 s.");
  });

  it("foco visible: anillo opaco (≥ 3:1) en las casillas y en los botones", () => {
    const h = html({ estado: listo("imagen") });
    expect(h.match(/<label[^>]*has-\[:focus-visible\]:ring-ring/g)).toHaveLength(9);
    const boton = h.match(/<button[^>]*>No puedo ver las imágenes<\/button>/)![0];
    expect(boton).toContain("focus-visible:ring-ring");
    expect(h).not.toContain("ring-ring/50");
  });
});
