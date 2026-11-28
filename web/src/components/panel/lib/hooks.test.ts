import { afterEach, describe, expect, it, vi } from "vitest";
import { avisarCambioDeBusqueda, leerParam, suscribirBusqueda } from "./hooks";

// Sin DOM: una ventana mínima con location y eventos basta para el almacén de la búsqueda.
function ventana(search: string) {
  const w = Object.assign(new EventTarget(), { location: { search } });
  vi.stubGlobal("window", w);
  return w;
}

afterEach(() => vi.unstubAllGlobals());

describe("useQueryParam sigue a la URL (⌘K a otra tx en la misma vista)", () => {
  it("relee la búsqueda cuando el shell avisa del cambio", () => {
    const w = ventana("");
    const oyente = vi.fn();
    const soltar = suscribirBusqueda(oyente);
    expect(leerParam("q")).toBeNull();

    w.location.search = "?q=abc123";
    avisarCambioDeBusqueda();
    expect(oyente).toHaveBeenCalledTimes(1);
    expect(leerParam("q")).toBe("abc123");

    soltar();
    avisarCambioDeBusqueda();
    expect(oyente).toHaveBeenCalledTimes(1);
  });

  it("Atrás/Adelante (popstate) también avisa", () => {
    const w = ventana("?nodo=cea");
    const oyente = vi.fn();
    const soltar = suscribirBusqueda(oyente);
    w.dispatchEvent(new Event("popstate"));
    expect(oyente).toHaveBeenCalledTimes(1);
    expect(leerParam("nodo")).toBe("cea");
    soltar();
    w.dispatchEvent(new Event("popstate"));
    expect(oyente).toHaveBeenCalledTimes(1);
  });
});
