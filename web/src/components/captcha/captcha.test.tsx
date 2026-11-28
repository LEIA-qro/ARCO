import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CaptchaVista, type VistaProps } from "./captcha";
import type { EstadoControl } from "./control";

const IMG = "data:image/png;base64,iVBORw0KGgo=";
const listo = (kind: "imagen" | "texto", extra: Partial<EstadoControl> = {}): EstadoControl => ({
  fase: "listo",
  kind,
  desafio: { challenge_id: "d1", kind, image: kind === "imagen" ? IMG : null, prompt: kind === "imagen" ? "Escribe los 5 caracteres" : "¿Cuánto es siete más cuatro?", expires_in: 120 },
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

describe("vista del CAPTCHA", () => {
  it("imagen: <img> con data URI y alt que no revela nada; etiqueta visible ligada al campo", () => {
    const h = html({ estado: listo("imagen") });
    expect(h).toContain(`src="${IMG}"`);
    expect(h).toContain('alt="Imagen con caracteres distorsionados"');
    expect(h).not.toMatch(/<svg[^>]*viewBox="0 0 220/); // nunca el SVG del servidor en el DOM
    const id = h.match(/<label for="([^"]+)"/)![1];
    expect(h).toContain(`id="${id}"`);
    expect(h).toMatch(/<label[^>]*>Escribe los 5 caracteres<\/label>/);
    expect(h).toContain('autoComplete="off"');
    expect(h).toContain('aria-label="Otra imagen"');
    expect(h).not.toContain('title="Otra imagen"'); // un solo nombre accesible
    expect(h).toContain("No puedo ver la imagen");
    expect(h).toContain('aria-live="polite"');
  });

  it("texto: la pregunta es la etiqueta, sin imagen, y ofrece volver a la imagen", () => {
    const h = html({ estado: listo("texto") });
    expect(h).not.toContain("<img");
    expect(h).toMatch(/<label[^>]*>¿Cuánto es siete más cuatro\?<\/label>/);
    expect(h).toContain('inputMode="numeric"');
    expect(h).toContain('aria-label="Otra pregunta"');
    expect(h).toContain("Usar imagen");
  });

  it("error asociado al campo con aria-describedby e inválido", () => {
    const h = html({ estado: listo("imagen"), error: "No coincide." });
    const desc = h.match(/aria-describedby="([^"]+)"/)![1];
    expect(h).toContain(`id="${desc}"`);
    expect(h).toContain('aria-invalid="true"');
    expect(h).toContain("No coincide.");
  });

  it("vencido: lo dice en pantalla y en la región polite", () => {
    const h = html({ estado: listo("imagen", { vencio: true, anuncio: "Venció. Te mostramos otra." }) });
    expect(h.match(/Venció\. Te mostramos otra\./g)?.length).toBe(2);
  });

  it("cargando: campo y botones deshabilitados; error de carga con texto", () => {
    const cargando: EstadoControl = { ...listo("imagen"), fase: "cargando", desafio: null };
    expect(html({ estado: cargando, value: null })).toMatch(/<input[^>]*disabled/);
    const error: EstadoControl = { ...listo("imagen"), fase: "error", desafio: null, fallo: "RATE_LIMIT" };
    expect(html({ estado: error, value: null })).toContain("Pediste demasiadas seguidas");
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
    expect(i).toContain("Te mostramos otra en 40 s.");
  });

  it("No puedo ver la imagen: anillo de foco opaco (≥ 3:1)", () => {
    const h = html({ estado: listo("imagen") });
    const boton = h.match(/<button[^>]*>No puedo ver la imagen<\/button>/)![0];
    expect(boton).toContain("focus-visible:ring-ring");
    expect(boton).not.toContain("ring-ring/50");
  });
});
