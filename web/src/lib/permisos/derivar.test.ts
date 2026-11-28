/** Las vistas cuadran con la matriz (ESPEC §2.3): si una vista muestra algo que el rol no tiene, falla. */
import { describe, expect, it } from "vitest";
import { sesionDemo } from "@/lib/sesion/sesion";
import { ACCIONES, DESFASES, PERMISOS, ROLES } from "./matriz";
import { ORDEN_ALCANCE, acceso, destino, inicioDe, menuDe, menuDemo, puede, rutaDeSuceso, veredictoRuta, vistaDe } from "./derivar";
import { ROL_IDS, type RolId } from "./tipos";
import { VISTAS } from "./vistas";

const trabajo = VISTAS.filter((v) => !v.soloDemo);
const parejas = trabajo.flatMap((v) => ROL_IDS.filter((r) => v.roles[r]).map((r) => [v, r] as const));

describe("regla 1: cada vista muestra un recurso que el rol tiene, sin alcance más ancho", () => {
  it.each(parejas.map(([v, r]) => [v.ruta, r, v] as const))("%s · %s", (_ruta, r, v) => {
    const a = acceso(r, v.recurso);
    expect(a.nivel, `${r} no tiene ${v.recurso} en la matriz`).not.toBe("ninguno");
    if (a.nivel === "ninguno") return;
    expect(ORDEN_ALCANCE[v.roles[r]!.alcance]).toBeLessThanOrEqual(ORDEN_ALCANCE[a.alcance]);
  });
});

describe("regla 2: cada acción de una vista la puede ejecutar el rol que la ve", () => {
  it.each(parejas.map(([v, r]) => [v.ruta, r, v] as const))("%s · %s", (_ruta, r, v) => {
    for (const a of v.acciones) {
      const p = puede(r, a);
      // una acción sin permiso solo puede aparecer deshabilitada y rotulada con su desfase
      if (!p) expect(v.roles[r]!.desfase, `${r} no puede ${a} en ${v.ruta}`).toBeTruthy();
      else expect(p.acceso.nivel).not.toBe("ninguno");
    }
  });
});

describe("regla 3: ningún menú pasa de 6 entradas", () => {
  it.each([...ROL_IDS])("%s", (r) => {
    expect(menuDe(r).length).toBeLessThanOrEqual(6);
  });
});

describe("regla 4: segregación de funciones (matriz §6)", () => {
  const recursos = (r: RolId) => trabajo.filter((v) => v.roles[r]).map((v) => v.recurso);
  const acciones = (r: RolId) => trabajo.filter((v) => v.roles[r]).flatMap((v) => v.acciones);
  it("el operador no ve bitácora ni incidentes", () => {
    expect(recursos("operador")).not.toContain("O4");
    expect(recursos("operador")).not.toContain("O5");
  });
  it("el DPO no verifica", () => {
    expect(acciones("dpo")).not.toContain("A1");
    expect(puede("dpo", "A1")).toBeNull();
  });
  it("el admin no ve resultados", () => {
    expect(recursos("admin")).not.toContain("O2");
  });
});

describe("menús de §4.1", () => {
  const titulos = (r: RolId) => menuDe(r).map((v) => v.titulo);
  it("uno por rol", () => {
    expect(titulos("ciudadano")).toEqual([]);
    expect(titulos("operador")).toEqual(["Verificar", "Mis trámites"]);
    expect(titulos("supervisor")).toEqual(["Equipo", "Alertas"]);
    expect(titulos("dpo")).toEqual(["Bitácora", "Integridad", "Incidentes", "Evidencia", "Políticas"]);
    expect(titulos("admin")).toEqual(["Nodo", "Incidentes", "Eventos"]);
    expect(titulos("ciberseguridad")).toEqual(["Ataques", "Incidentes", "Bitácora", "Integridad", "Eventos"]);
    expect(titulos("firmante")).toEqual(["Políticas"]);
    expect(titulos("auditor")).toEqual([]);
  });
  it("el operador tiene la red en vivo en la matriz pero no en su menú", () => {
    expect(acceso("operador", "O6").nivel).toBe("total");
    expect(titulos("operador")).not.toContain("Red en vivo");
  });
  it("grupo Demo solo con sesión demo", () => {
    expect(menuDemo(sesionDemo("operador", null)).map((v) => v.titulo)).toEqual(["Escenario", "Red en vivo"]);
    expect(menuDemo({ ...sesionDemo("operador", null), origen: "backend" })).toEqual([]);
  });
  it("cada inicio es una vista del rol", () => {
    for (const r of ROL_IDS) expect(vistaDe(inicioDe(r))?.roles[r], r).toBeTruthy();
  });
  it("las 16 rutas", () => {
    expect(VISTAS).toHaveLength(16);
    expect(new Set(VISTAS.map((v) => v.ruta)).size).toBe(16);
  });
});

describe("veredicto de ruta", () => {
  const op = sesionDemo("operador", null);
  it("sin sesión pide acceso; el portal ciudadano es público", () => {
    expect(veredictoRuta(null, "/panel/bitacora/").tipo).toBe("sin_sesion");
    expect(veredictoRuta(null, "/panel").tipo).toBe("sin_sesion");
    expect(veredictoRuta(null, "/mis-datos").tipo).toBe("libre");
    expect(veredictoRuta(null, "/acceso").tipo).toBe("libre");
  });
  it("vista ajena: dice de quién es", () => {
    expect(veredictoRuta(op, "/panel/bitacora")).toEqual({ tipo: "no_es_tuya", duenos: ["dpo", "ciberseguridad"] });
    expect(veredictoRuta(op, "/panel/verificar?x=1")).toMatchObject({ tipo: "ok", alcance: "propio" });
  });
  it("el alcance y el desfase salen de la vista", () => {
    expect(veredictoRuta(sesionDemo("admin", "cea"), "/panel/incidentes")).toMatchObject({ tipo: "ok", alcance: "nodo", desfase: "admin-bitacora" });
    expect(veredictoRuta(sesionDemo("ciberseguridad", null), "/panel/incidentes")).toMatchObject({ tipo: "ok", alcance: "red" });
  });
  it("vistas de demo", () => {
    expect(veredictoRuta(sesionDemo("dpo", null), "/panel/demo").tipo).toBe("ok");
    expect(veredictoRuta({ ...sesionDemo("dpo", null), origen: "backend" }, "/panel/demo").tipo).toBe("solo_demo");
  });
  it("otra superficie", () => {
    expect(veredictoRuta(sesionDemo("ciudadano", null), "/panel/verificar")).toEqual({ tipo: "otra_superficie", destino: "/mis-datos" });
    expect(veredictoRuta(sesionDemo("auditor", null), "/panel")).toEqual({ tipo: "otra_superficie", destino: "/auditoria" });
    expect(veredictoRuta(sesionDemo("auditor", null), "/auditoria").tipo).toBe("ok");
    expect(veredictoRuta(sesionDemo("dpo", null), "/auditoria")).toEqual({ tipo: "no_es_tuya", duenos: ["auditor"] });
  });
  it("la ruta vieja /panel/nodo/incidentes ya no es de nadie", () => {
    expect(vistaDe("/panel/nodo/incidentes")?.ruta).toBe("/panel/nodo");
  });
});

describe("destino tras entrar", () => {
  it("volver solo acepta rutas que el rol puede ver", () => {
    expect(destino("dpo", "/panel/evidencia")).toBe("/panel/evidencia");
    expect(destino("dpo", "/panel/evidencia/")).toBe("/panel/evidencia");
    expect(destino("operador", "/panel/evidencia")).toBe("/panel/verificar");
    expect(destino("operador", "//evil.com/panel/x")).toBe("/panel/verificar");
    expect(destino("admin", "https://x.y")).toBe("/panel/nodo");
    expect(destino("admin", "/panel/../x")).toBe("/panel/nodo");
    expect(destino("operador", "/panel/demo")).toBe("/panel/verificar");
    expect(destino("operador", "/panel/demo", "demo")).toBe("/panel/demo");
  });
});

describe("tablas completas", () => {
  it("cada rol tiene los 12 recursos y su fila de acciones", () => {
    for (const r of ROL_IDS) {
      expect(Object.keys(PERMISOS[r])).toHaveLength(12);
      expect(ACCIONES[r]).toBeTruthy();
      expect(ROLES[r].id).toBe(r);
    }
  });
  it("todo desfase citado tiene texto", () => {
    const usados = [...VISTAS.flatMap((v) => Object.values(v.roles).map((x) => x?.desfase)), ...ROL_IDS.flatMap((r) => Object.values(ACCIONES[r]).map((p) => p?.backend.desfase))].filter(Boolean);
    for (const d of usados) expect(DESFASES[d!]?.texto, d).toBeTruthy();
  });
});

describe("a dónde lleva «Ver evento» en un aviso", () => {
  const tx = "ab12cd34ef56";
  it("con transacción: la bitácora filtrada si el rol la tiene", () => {
    expect(rutaDeSuceso("dpo", tx)).toBe(`/panel/bitacora?q=${tx}`);
    expect(rutaDeSuceso("ciberseguridad", tx)).toBe(`/panel/bitacora?q=${tx}`);
  });
  it("sin bitácora ni eventos: la bandeja del rol", () => {
    expect(rutaDeSuceso("supervisor", tx)).toBe("/panel/alertas");
  });
  it("sin transacción: la bandeja del rol", () => {
    expect(rutaDeSuceso("dpo", null)).toBe("/panel/incidentes");
  });
  it("nunca una ruta que el rol no puede ver", () => {
    for (const r of ROL_IDS) {
      const ruta = rutaDeSuceso(r, tx);
      if (ruta) expect(menuDe(r).some((v) => v.ruta === ruta.split("?")[0])).toBe(true);
    }
    expect(rutaDeSuceso("operador", tx)).toBeNull();
  });
});
