import { pbkdf2, solveChallenge } from "altcha/lib";
import { describe, expect, it } from "vitest";
import { CaptchaError, type Desafio } from "./captcha";
import { COSTO_SIMULADO, VIGENCIA_S, crearSimuladorCaptcha } from "./captcha-simulado";

/** Lo que hace `<altcha-widget>`: resolver la prueba de trabajo y armar la carga útil en base64. */
async function resolver(d: Desafio): Promise<string> {
  const solution = await solveChallenge({ challenge: d.challenge, deriveKey: pbkdf2.deriveKey });
  return btoa(JSON.stringify({ challenge: d.challenge, solution }));
}

const editar = (carga: string, f: (d: { challenge: Desafio["challenge"]; solution: { counter: number } }) => void) => {
  const d = JSON.parse(atob(carga));
  f(d);
  return btoa(JSON.stringify(d));
};

describe("CAPTCHA simulado (ALTCHA en el navegador; no es un control de seguridad)", () => {
  it("emite un desafío de ALTCHA firmado, con su propósito y vigencia", async () => {
    const sim = crearSimuladorCaptcha({ costo: 50 });
    const d = await sim.pedir("login");
    expect(d).toMatchObject({ kind: "altcha", expires_in: VIGENCIA_S });
    expect(d.challenge_id).toMatch(/^sim-[0-9a-f]{24}$/);
    expect(d.challenge.parameters).toMatchObject({ algorithm: "PBKDF2/SHA-256", cost: 50, data: { purpose: "login" } });
    expect(d.challenge.signature).toBeTruthy();
    expect(COSTO_SIMULADO).toBeGreaterThan(0);
  });

  it("la carga útil resuelta pasa una vez; después, usada", async () => {
    const sim = crearSimuladorCaptcha({ costo: 50 });
    const d = await sim.pedir("login");
    const carga = await resolver(d);
    expect(await sim.comprobar(d.challenge_id, carga, "login")).toBeNull();
    expect(await sim.comprobar(d.challenge_id, carga, "login")).toBe("CAPTCHA_USED");
  });

  it("solución equivocada, carga de otro desafío o basura: inválida, y el desafío se gasta", async () => {
    const sim = crearSimuladorCaptcha({ costo: 50 });
    const a = await sim.pedir("login");
    const mala = editar(await resolver(a), (x) => void (x.solution.counter += 1));
    expect(await sim.comprobar(a.challenge_id, mala, "login")).toBe("CAPTCHA_INVALID");
    expect(await sim.comprobar(a.challenge_id, await resolver(a), "login")).toBe("CAPTCHA_USED");
    const b = await sim.pedir("login");
    const c = await sim.pedir("login");
    expect(await sim.comprobar(c.challenge_id, await resolver(b), "login")).toBe("CAPTCHA_INVALID");
    const e = await sim.pedir("login");
    expect(await sim.comprobar(e.challenge_id, "esto-no-es-base64", "login")).toBe("CAPTCHA_INVALID");
  });

  it("alterar lo firmado (propósito o costo) rompe la firma", async () => {
    const sim = crearSimuladorCaptcha({ costo: 50 });
    const d = await sim.pedir("login");
    const alterada = editar(await resolver(d), (x) => void (x.challenge.parameters.cost = 1));
    expect(await sim.comprobar(d.challenge_id, alterada, "login")).toBe("CAPTCHA_INVALID");
  });

  it("vacío, desconocido, de otro propósito o vencido", async () => {
    let t = 0;
    const sim = crearSimuladorCaptcha({ costo: 50, now: () => t });
    expect(await sim.comprobar(null, null, "login")).toBe("CAPTCHA_REQUIRED");
    expect(await sim.comprobar("desconocido", "x", "login")).toBe("CAPTCHA_USED");
    const ajeno = await sim.pedir("tracker");
    expect(await sim.comprobar(ajeno.challenge_id, await resolver(ajeno), "login")).toBe("CAPTCHA_USED");
    const d = await sim.pedir("login");
    const carga = await resolver(d);
    t += VIGENCIA_S * 1000;
    expect(await sim.comprobar(d.challenge_id, carga, "login")).toBe("CAPTCHA_EXPIRED");
  });

  it("verificar canjea por un pase o lanza CaptchaError", async () => {
    const sim = crearSimuladorCaptcha({ costo: 50 });
    const d = await sim.pedir("tracker");
    await expect(sim.verificar(d.challenge_id, await resolver(d), "tracker")).resolves.toMatchObject({ expires_in: VIGENCIA_S });
    const otro = await sim.pedir("tracker");
    await expect(sim.verificar(otro.challenge_id, "x", "tracker")).rejects.toSatisfy((e) => e instanceof CaptchaError && e.codigo === "CAPTCHA_INVALID");
  });

  it("cada simulador tiene su propia llave: una carga de otra página no sirve", async () => {
    const uno = crearSimuladorCaptcha({ costo: 50 });
    const dos = crearSimuladorCaptcha({ costo: 50 });
    const d1 = await uno.pedir("login");
    const d2 = await dos.pedir("login");
    const prestada = editar(await resolver(d1), (x) => void (x.challenge.signature = d2.challenge.signature));
    expect(await dos.comprobar(d2.challenge_id, prestada, "login")).toBe("CAPTCHA_INVALID");
  });
});
