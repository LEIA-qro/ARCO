import { describe, expect, it } from "vitest";
import { CLAVE_ESTADO, decidirPop, escribirEstado, estadoDe, estadoAlMontar, leerEstado, type Paso } from "./historial";

const todos = () => true;
const ninguno = (p: Paso) => p === "identificate";

describe("historial del portal", () => {
  it("lee solo su propia clave y tolera el estado de Next", () => {
    expect(leerEstado(null)).toBeNull();
    expect(leerEstado({ __NA: true })).toBeNull();
    expect(leerEstado({ __NA: true, ...estadoDe("detalle", 2) })).toEqual({ paso: "detalle", n: 2 });
    expect(leerEstado({ [CLAVE_ESTADO]: { paso: "otro", n: 1 } })).toBeNull();
    expect(leerEstado({ [CLAVE_ESTADO]: { paso: "consultas", n: -1 } })).toBeNull();
  });

  it("el estado nunca lleva más que el paso y la profundidad", () => {
    expect(JSON.stringify(estadoDe("revision", 4))).toBe('{"arcoMisDatos":{"paso":"revision","n":4}}');
  });

  it("con datos en memoria, Atrás y Adelante muestran el paso", () => {
    expect(decidirPop({ paso: "consultas", n: 1 }, 2, "detalle", todos)).toEqual({ tipo: "mostrar", paso: "consultas" });
    expect(decidirPop({ paso: "denuncia", n: 3 }, 2, "detalle", todos)).toEqual({ tipo: "mostrar", paso: "denuncia" });
  });

  it("identifícate siempre se muestra", () => {
    expect(decidirPop({ paso: "identificate", n: 0 }, 3, "detalle", ninguno)).toEqual({ tipo: "mostrar", paso: "identificate" });
  });

  it("Atrás a un paso sin datos, viendo identifícate, sale del portal (no rebota ni repite pantallas)", () => {
    expect(decidirPop({ paso: "consultas", n: 1 }, 2, "identificate", ninguno)).toEqual({ tipo: "saltar", delta: -2 });
  });

  it("Atrás a un paso sin datos, viendo otro paso, va a la primera entrada del portal", () => {
    expect(decidirPop({ paso: "detalle", n: 2 }, 3, "denuncia", ninguno)).toEqual({ tipo: "saltar", delta: -2 });
  });

  it("Adelante a un paso sin datos no salta: muestra identifícate ahí", () => {
    expect(decidirPop({ paso: "consultas", n: 1 }, 0, "identificate", ninguno)).toEqual({ tipo: "reiniciar" });
  });

  it("al montar, la entrada queda como identifícate con su misma profundidad", () => {
    expect(estadoAlMontar(null)).toEqual({ paso: "identificate", n: 0 });
    expect(estadoAlMontar({ paso: "detalle", n: 2 })).toEqual({ paso: "identificate", n: 2 });
  });

  it("escribir conserva lo de Next (__NA) y solo agrega el paso", () => {
    const llamadas: [string, unknown][] = [];
    const h = {
      state: { __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: { t: 1 }, ...estadoDe("consultas", 1) } as unknown,
      pushState: (d: unknown) => void llamadas.push(["push", d]),
      replaceState: (d: unknown) => void llamadas.push(["replace", d]),
    };
    escribirEstado("push", "detalle", 2, h);
    escribirEstado("replace", "identificate", 0, { ...h, state: null });
    expect(llamadas[0]).toEqual(["push", { __NA: true, __PRIVATE_NEXTJS_INTERNALS_TREE: { t: 1 }, [CLAVE_ESTADO]: { paso: "detalle", n: 2 } }]);
    expect(llamadas[1]).toEqual(["replace", { [CLAVE_ESTADO]: { paso: "identificate", n: 0 } }]);
  });
});
