/**
 * Compuerta de sincronía: lee la configuración y el código Python del repo y exige que cada
 * código tenga texto en labels.ts y que los tipos de types.ts sigan a common/schemas.py.
 */
import { readFileSync, readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import {
  ISO_LABELS,
  ISO_SIN_DESCRIPCION,
  KIND_LABELS,
  NODE_LABELS,
  PREDICATE_LABELS,
  PURPOSE_LABELS,
  REASON_LABELS,
  isoLabel,
  kindLabel,
  nodeLabel,
  reasonLabel,
} from "./labels";
import { CAPTCHA_CODES } from "./captcha";
import { ALERT_CODES, CONFIG_CODES, DENY_CODES, HUB_EVENT_KINDS, NODE_IDS, PREDICATE_NAMES } from "./types";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));
const read = (p: string) => readFileSync(ROOT + p, "utf8");
const sorted = (xs: Iterable<string>) => [...new Set(xs)].sort();

const nodesJson = JSON.parse(read("config/nodes.json")) as { nodes: Record<string, unknown> };

/**
 * Pólizas de config/global_config.yaml (el registro firmado que carga common/config.py).
 * Sin dependencia de YAML: cada póliza empieza en "- policy_id:" y sus campos son escalares
 * de una línea; los predicados son las líneas "- name:" dentro de la póliza.
 */
function readPolicies() {
  const yaml = read("config/global_config.yaml");
  const body = yaml.slice(yaml.indexOf("\n  policies:"));
  return body
    .split(/\n\s*- policy_id:/)
    .slice(1)
    .map((chunk) => {
      const field = (k: string) => chunk.match(new RegExp(`\\n\\s*${k}: (\\S+)`))?.[1] ?? "";
      return {
        requester: field("requester"),
        custodian: field("custodian"),
        purpose_code: field("purpose_code"),
        predicates: [...chunk.matchAll(/\n\s*- name: (\S+)/g)].map((m) => ({ name: m[1] })),
      };
    });
}
const policies = readPolicies();
const schemas = read("common/schemas.py");
const pyDir = (dir: string) => readdirSync(ROOT + dir).filter((f) => f.endsWith(".py")).map((f) => read(`${dir}/${f}`));
const pySources = [...pyDir("node"), ...pyDir("registry"), read("common/jws.py")].join("\n");

/** Valores de `Nombre = Literal[...]` (o `campo: Literal[...]`) en common/schemas.py. */
function pyLiteral(name: string): string[] {
  const m = schemas.match(new RegExp(`${name}\\s*[:=]\\s*Literal\\[([\\s\\S]*?)\\]`));
  if (!m) throw new Error(`no encontré ${name} en common/schemas.py`);
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
}

describe("types.ts sigue a common/schemas.py", () => {
  it("NodeId", () => expect(sorted(NODE_IDS)).toEqual(sorted(pyLiteral("NodeId"))));
  it("PredicateName", () => expect(sorted(PREDICATE_NAMES)).toEqual(sorted(pyLiteral("PredicateName"))));
  it("DenyCode", () => expect(sorted(DENY_CODES)).toEqual(sorted(pyLiteral("DenyCode"))));
  it("HubEvent.kind", () => expect(sorted(HUB_EVENT_KINDS)).toEqual(sorted(pyLiteral("kind"))));
});

describe("nodos y pólizas (config/)", () => {
  it("las pólizas se pudieron leer", () => {
    expect(policies.length).toBeGreaterThan(0);
    for (const p of policies) expect(p.requester && p.custodian && p.purpose_code && p.predicates.length).toBeTruthy();
  });

  it("un nombre por nodo de config/nodes.json, sin sobrantes", () => {
    expect(sorted(Object.keys(NODE_LABELS))).toEqual(sorted(Object.keys(nodesJson.nodes)));
  });

  it("el papel coincide con config/policies.json", () => {
    for (const p of policies) {
      expect(NODE_LABELS[p.requester as keyof typeof NODE_LABELS].papel).toBe("solicitante");
      expect(NODE_LABELS[p.custodian as keyof typeof NODE_LABELS].papel).toBe("custodio");
    }
  });

  it("cada purpose_code de las pólizas tiene texto, sin sobrantes", () => {
    expect(sorted(Object.keys(PURPOSE_LABELS))).toEqual(sorted(policies.map((p) => p.purpose_code)));
  });

  it("cada predicado tiene texto", () => {
    expect(sorted(Object.keys(PREDICATE_LABELS))).toEqual(sorted(PREDICATE_NAMES));
    for (const p of policies) for (const pr of p.predicates) expect(PREDICATE_LABELS).toHaveProperty(pr.name);
  });
});

describe("kinds y reasons", () => {
  it("cada kind tiene texto, sin sobrantes", () => {
    expect(sorted(Object.keys(KIND_LABELS))).toEqual(sorted(HUB_EVENT_KINDS));
  });

  it("cada código que emite node/ o common/jws.py tiene texto", () => {
    const emitted = new Set<string>();
    const patterns = [
      /reason="([A-Za-z_]+)"/g,
      /deny\("([A-Z_]+)"\)/g,
      /incident\("([A-Z_]+)"/g,
      /local_denial\("([A-Z_]+)"/g,
      /(?:Claim|Config)Error\("([A-Z_]+)"\)/g,
      /HTTPException\(\d+,\s*"([A-Z_]+)"\)/g,
      /return None, "([A-Z_]+)"/g,
      /code = "([A-Z_]+)"/g,
    ];
    for (const re of patterns) for (const m of pySources.matchAll(re)) emitted.add(m[1]);
    expect(emitted.size).toBeGreaterThan(5); // si los patrones dejan de encontrar, que truene
    for (const code of emitted) expect(REASON_LABELS, `falta texto para ${code}`).toHaveProperty(code);
  });

  it("cada DenyCode y ConfigCode tiene texto y no sobra ninguno", () => {
    expect(sorted(Object.keys(REASON_LABELS))).toEqual(sorted([...DENY_CODES, ...CONFIG_CODES, "unauthorized_purpose", "LOGIN_FAILED", "ROLE_FORBIDDEN", "INVALID_RESPONSE", ...CAPTCHA_CODES]));
  });

  it("los 4 códigos del CAPTCHA (issue 91) tienen texto propio", () => {
    expect(CAPTCHA_CODES).toHaveLength(4);
    for (const c of CAPTCHA_CODES) {
      expect(REASON_LABELS, `falta texto para ${c}`).toHaveProperty(c);
      expect(reasonLabel(c)).not.toBe(c);
    }
  });

  it("si node/ ya emite códigos CAPTCHA_*, son exactamente los de captcha.ts", () => {
    const emitidos = new Set([...pySources.matchAll(/"(CAPTCHA_[A-Z_]+)"/g)].map((m) => m[1]));
    for (const c of emitidos) expect(CAPTCHA_CODES as readonly string[], `código nuevo sin texto: ${c}`).toContain(c);
  });

  it("CONFIG_CODES sigue a registry/ y node/", () => {
    const found = new Set([...pySources.matchAll(/"(CONFIG_[A-Z_]+)"/g)].map((m) => m[1]));
    expect(sorted(CONFIG_CODES)).toEqual(sorted(found));
  });

  it("ALERT_CODES sigue a node/alerts.py", () => {
    const m = read("node/alerts.py").match(/ALERT_CODES = frozenset\(\{([^}]*)\}\)/);
    expect(m).not.toBeNull();
    expect(sorted(ALERT_CODES)).toEqual(sorted([...m![1].matchAll(/"([A-Z_]+)"/g)].map((x) => x[1])));
  });
});

describe("ISO 27001 (documentation/cumplimiento.md)", () => {
  const doc = read("documentation/cumplimiento.md");
  const section = doc.slice(doc.indexOf("## Controles del Anexo A"), doc.indexOf("## Contenido de `evidencia.zip`"));
  const inTable = new Set([...section.matchAll(/^\| \*\*([^|]+?)\*\*/gm)].flatMap((m) => m[1].match(/A\.\d+\.\d+/g) ?? []));
  // todo literal "A.x.y" en node/: iso=[...] en emit(), y listas pasadas a incident()
  const emitted = new Set([...pyDir("node").join("\n").matchAll(/"(A\.\d+\.\d+)"/g)].map((m) => m[1]));

  it("la tabla y el código se pudieron leer", () => {
    expect(inTable.size).toBeGreaterThan(15);
    expect(emitted.size).toBeGreaterThan(5);
  });

  it("cada control con texto está en la tabla (no se inventa ninguno)", () => {
    for (const c of Object.keys(ISO_LABELS)) expect(inTable.has(c), `${c} no está en documentation/cumplimiento.md`).toBe(true);
  });

  it("cada control de la tabla tiene texto", () => {
    expect(sorted(Object.keys(ISO_LABELS))).toEqual(sorted(inTable));
  });

  it("cada control emitido tiene texto o está declarado sin descripción", () => {
    for (const c of emitted) expect(c in ISO_LABELS || ISO_SIN_DESCRIPCION.includes(c), `${c} sin texto`).toBe(true);
  });

  it("ISO_SIN_DESCRIPCION solo lista controles emitidos que no están en la tabla", () => {
    for (const c of ISO_SIN_DESCRIPCION) {
      expect(emitted.has(c)).toBe(true);
      expect(inTable.has(c)).toBe(false);
    }
  });
});

describe("funciones", () => {
  it("devuelven el código si no lo conocen", () => {
    expect(nodeLabel("japam")).toBe("japam");
    expect(reasonLabel("NUEVO")).toBe("NUEVO");
    expect(kindLabel("otro")).toBe("otro");
    expect(isoLabel("A.5.24")).toBe("A.5.24");
  });

  it("usan los textos conocidos y — para vacío", () => {
    expect(nodeLabel("registro_civil")).toBe("Registro Civil");
    expect(reasonLabel("POLICY_NO_PURPOSE")).toBe("No hay política para ese propósito");
    expect(nodeLabel(null)).toBe("—");
  });
});
