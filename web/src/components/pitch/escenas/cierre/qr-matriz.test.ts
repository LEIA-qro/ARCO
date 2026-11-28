import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error el generador es un script de Node sin tipos
import { archivoDe, matrizDe, nivelDe } from "../../../../../scripts/pitch-qr.mjs";
import { MATRIZ_QR, URL_QR } from "./qr-matriz";

describe("QR del cierre", () => {
  it("codifica la web, sin ruta ni parámetros", () => {
    expect(URL_QR).toBe("https://arco-mexico.site");
  });

  it("la matriz guardada es la que da el generador (node scripts/pitch-qr.mjs)", () => {
    expect([...MATRIZ_QR]).toEqual(matrizDe(URL_QR));
    expect(readFileSync(new URL("./qr-matriz.ts", import.meta.url), "utf8")).toBe(archivoDe(URL_QR));
  });

  it("es cuadrada, versión 3, con corrección Q o mayor", () => {
    expect(MATRIZ_QR).toHaveLength(29);
    for (const fila of MATRIZ_QR) expect(fila).toMatch(/^[01]{29}$/);
    expect(["Q", "H"]).toContain(nivelDe(MATRIZ_QR));
  });
});
