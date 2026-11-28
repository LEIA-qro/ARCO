/**
 * La matriz (doc/qa/matriz-permisos-roles.md) transcrita como datos: roles (§2, §6), permisos rol ×
 * recurso (§4, con el número de nota de cada condición) y acciones (§5, con su estado en el backend
 * de §5.1). R9 (hub) y R10 (nodo par) no van a la UI. Si la matriz cambia, se cambia aquí y
 * `derivar.test.ts` dice qué vista dejó de cuadrar.
 */
import type { Acceso, AccionId, Alcance, DesfaseId, PermisoAccion, RecursoId, Rol, RolId } from "./tipos";

const NODOS = ["sejuve", "registro_civil", "cea", "finanzas"] as const;

export const ROLES: Record<RolId, Rol> = {
  ciudadano: {
    id: "ciudadano",
    matriz: "R1",
    nombre: "Ciudadano",
    corto: "Ciudadano",
    backend: null,
    dependencias: "ninguna",
    superficie: "ciudadano",
    inicio: "/mis-datos",
    nuncaVe: "No ves datos de otras personas, bitácoras, llaves ni seudónimos.",
  },
  operador: {
    id: "operador",
    matriz: "R2",
    nombre: "Operador de trámite",
    corto: "Operador",
    backend: "operador_tramite",
    // solo SEJUVE es solicitante en config/global_config.yaml
    dependencias: ["sejuve"],
    superficie: "funcionario",
    inicio: "/panel/verificar",
    nuncaVe: "No ves la bitácora, las políticas ni la actividad de otros funcionarios.",
  },
  supervisor: {
    id: "supervisor",
    matriz: "R3",
    nombre: "Supervisor de área",
    corto: "Supervisor",
    backend: "supervisor_area",
    dependencias: ["sejuve"],
    superficie: "funcionario",
    inicio: "/panel/equipo",
    nuncaVe: "No consultas a nadie ni ves la fila de un aspirante.",
  },
  dpo: {
    id: "dpo",
    matriz: "R4",
    nombre: "Oficial de Protección de Datos",
    corto: "DPO",
    backend: "dpo",
    dependencias: NODOS,
    superficie: "funcionario",
    inicio: "/panel/bitacora",
    nuncaVe: "No ejecutas verificaciones de trámite.",
  },
  admin: {
    id: "admin",
    matriz: "R5",
    nombre: "Admin de nodo",
    corto: "Admin",
    backend: "admin_nodo",
    dependencias: NODOS,
    superficie: "funcionario",
    inicio: "/panel/nodo",
    nuncaVe: "No ves resultados, datos de personas ni la bitácora completa, y no cambias políticas solo.",
  },
  ciberseguridad: {
    id: "ciberseguridad",
    matriz: "R6",
    nombre: "Ciberseguridad",
    corto: "Ciberseguridad",
    backend: null,
    dependencias: "ninguna",
    superficie: "funcionario",
    inicio: "/panel/ataques",
    nuncaVe: "No ves datos de personas ni verificas trámites.",
  },
  firmante: {
    id: "firmante",
    matriz: "R7",
    nombre: "Firmante de política",
    corto: "Firmante",
    backend: null,
    dependencias: "firmante",
    superficie: "funcionario",
    inicio: "/panel/politicas",
    nuncaVe: "No ves nodos, bitácoras ni consultas.",
  },
  auditor: {
    id: "auditor",
    matriz: "R8",
    nombre: "Auditor",
    corto: "Auditor",
    backend: null,
    dependencias: "ninguna",
    superficie: "auditor",
    inicio: "/auditoria",
    nuncaVe: "No ves datos de personas ni llaves: solo hashes y firmas.",
  },
};

// ---------------------------------------------------------------- §4 rol × recurso

const no: Acceso = { nivel: "ninguno" };
const si = (alcance: Alcance): Acceso => ({ nivel: "total", alcance });
const parcial = (alcance: Alcance, condicion: string, nota: number): Acceso => ({ nivel: "parcial", alcance, condicion, nota });

export const PERMISOS: Record<RolId, Record<RecursoId, Acceso>> = {
  ciudadano: {
    O1: parcial("propio", "sus propios datos, ante su custodio; el conector no se los da", 1),
    O2: parcial("propio", "que se hizo una consulta sobre su persona, vía rastreador", 4),
    O3: parcial("propio", "quién, cuándo y con qué fundamento; no la aserción", 6),
    O4: parcial("propio", "proyección del rastreador sobre su seudónimo", 9),
    O5: parcial("propio", "proyección del rastreador, solo sobre su persona", 13),
    O6: parcial("propio", "proyección del rastreador, solo sobre su persona", 13),
    O7: parcial("propio", "fundamento y aviso de la política que amparó la consulta", 16),
    O8: no,
    O9: no,
    O10: no,
    O11: no,
    O12: no,
  },
  operador: {
    O1: parcial("propio", "captura los datos de su aspirante; el conector no los guarda", 2),
    O2: si("propio"),
    O3: si("propio"),
    O4: no,
    O5: no,
    O6: si("red"),
    O7: si("red"),
    O8: no,
    O9: no,
    O10: no,
    O11: no,
    O12: si("propio"),
  },
  supervisor: {
    O1: no,
    O2: parcial("equipo", "vista agregada del equipo, no la fila de un aspirante", 5),
    O3: no,
    O4: parcial("equipo", "solo sus officer_ref", 10),
    O5: parcial("equipo", "solo sus officer_ref", 10),
    O6: si("red"),
    O7: si("red"),
    O8: parcial("equipo", "solo sus officer_ref", 10),
    O9: no,
    O10: no,
    O11: no,
    O12: no,
  },
  dpo: {
    O1: no,
    O2: no,
    O3: parcial("nodo", "como evidencia de transferencia, solo para exportar", 7),
    O4: si("nodo"),
    O5: si("nodo"),
    O6: si("red"),
    O7: si("red"),
    O8: si("nodo"),
    O9: parcial("red", "lee el reporte; no lanza ataques", 20),
    O10: no,
    O11: no,
    O12: no,
  },
  admin: {
    O1: no,
    O2: no,
    O3: no,
    O4: parcial("nodo", "lectura operativa: códigos y estados, sin contenido", 11),
    O5: si("nodo"),
    O6: si("red"),
    O7: si("red"),
    O8: parcial("nodo", "participa en la generación técnica; exportar es del DPO", 18),
    O9: parcial("red", "provee el entorno; no interpreta resultados", 21),
    O10: si("nodo"),
    O11: parcial("nodo", "opera la VM y el usuario de solo lectura; sin SQL libre", 24),
    O12: no,
  },
  ciberseguridad: {
    O1: no,
    O2: no,
    O3: parcial("red", "solo como material de ataque o prueba", 8),
    O4: si("red"),
    O5: si("red"),
    O6: si("red"),
    O7: si("red"),
    O8: parcial("red", "le corresponde el reporte de pentest del paquete", 19),
    O9: si("red"),
    O10: parcial("red", "solo llaves sintéticas de la demo", 23),
    O11: no,
    O12: no,
  },
  firmante: {
    O1: no,
    O2: no,
    O3: no,
    O4: no,
    O5: no,
    O6: no,
    O7: si("red"),
    O8: no,
    O9: no,
    O10: si("propio"),
    O11: no,
    O12: no,
  },
  auditor: {
    O1: parcial("propio", "solo en investigación formal, con el expediente", 3),
    O2: no,
    O3: si("red"),
    O4: si("red"),
    O5: si("red"),
    O6: parcial("red", "no consume el feed: recibe checkpoints firmados", 15),
    O7: si("red"),
    O8: si("red"),
    O9: si("red"),
    O10: no,
    O11: no,
    O12: parcial("propio", "solo en investigación formal, con el expediente", 3),
  },
};

// ---------------------------------------------------------------- §5 acciones, con §5.1

type B = PermisoAccion["backend"];
const accion = (acceso: Acceso, backend: B): PermisoAccion => ({ acceso, backend });
const sinCuenta = (ref: string): B => ({ estado: "abierta", hoy: "el rol no tiene cuenta en el backend", ref, desfase: "rol-sin-cuenta" });

const A3_BACKEND = "node/app.py:314-317";
const A6: B = { estado: "abierta", hoy: "cualquier cliente, sin sesión; solo metadatos", ref: "hub/app.py:43-65" };
const A8: B = { estado: "cerrada", hoy: "público por diseño; la firma da integridad", ref: "registry/app.py:14-20" };
const A9: B = { estado: "parcial", hoy: "por CLI; en la demo firman sti y dpo_sejuve", ref: "registry/sign_config.py:17-21", desfase: "firma-offline" };
const A12: B = { estado: "parcial", hoy: "verify.py por CLI, sin endpoint ni rol", ref: "verify.py:243-277" };
const A17: B = { estado: "parcial", hoy: "el reporte existe, sin control de rol", ref: "attacks/run.py:8" };

export const ACCIONES: Record<RolId, Partial<Record<AccionId, PermisoAccion>>> = {
  ciudadano: {
    A15: accion(si("propio"), { estado: "abierta", hoy: "no existe el rastreador (#26)", ref: "#26", desfase: "rastreador-simulado" }),
  },
  operador: {
    A1: accion(si("propio"), { estado: "cerrada", hoy: "solo sesión operador_tramite con el propósito y la cuota", ref: "node/app.py:247-260" }),
    A5: accion(si("propio"), { estado: "cerrada", hoy: "el proxy solo apunta a SEJUVE", ref: "hub/app.py:77-102", desfase: "proxy-sejuve" }),
    A6: accion(si("red"), A6),
    A8: accion(si("red"), A8),
  },
  supervisor: {
    A3: accion(parcial("equipo", "su equipo", 10), { estado: "parcial", hoy: "da la bitácora completa del nodo", ref: A3_BACKEND, desfase: "supervisor-equipo" }),
    A6: accion(si("red"), A6),
    A8: accion(si("red"), A8),
    A19: accion(parcial("equipo", "agregados de su equipo", 5), { estado: "cerrada", hoy: "los resultados no se guardan en la bitácora ni en eventos", ref: "node/app.py:317" }),
  },
  dpo: {
    A3: accion(si("nodo"), { estado: "parcial", hoy: "solo SEJUVE por el proxy del hub", ref: A3_BACKEND, desfase: "proxy-sejuve" }),
    A4: accion(parcial("nodo", "validar", 0), { estado: "abierta", hoy: "solo admin_nodo puede refrescar", ref: "node/app.py:271-276" }),
    A6: accion(si("red"), A6),
    A8: accion(si("red"), A8),
    A9: accion(si("nodo"), A9),
    A12: accion(si("nodo"), A12),
    A13: accion(si("nodo"), { estado: "parcial", hoy: "solo por CLI (evidence/export.py)", ref: "evidence/export.py:410-506", desfase: "evidencia-cli" }),
    A16: accion(si("nodo"), A9),
    A17: accion(si("red"), A17),
  },
  admin: {
    A3: accion(parcial("nodo", "operativa", 11), { estado: "abierta", hoy: "admin_nodo recibe 403", ref: A3_BACKEND, desfase: "admin-bitacora" }),
    A4: accion(si("nodo"), { estado: "cerrada", hoy: "exige sesión admin_nodo", ref: "node/app.py:271-276" }),
    A6: accion(si("red"), A6),
    A7: accion(si("nodo"), { estado: "abierta", hoy: "cualquier proceso local, sin autenticación", ref: "hub/app.py:32-40" }),
    A8: accion(si("red"), A8),
    A11: accion(si("nodo"), { estado: "abierta", hoy: "fuera de la API, sin control de rol", ref: "data/keys.py:4-10" }),
    A12: accion(parcial("nodo", "operativa", 0), A12),
    A14: accion(parcial("red", "entorno", 0), { estado: "abierta", hoy: "corre con una cuenta pentest de operador", ref: "attacks/run.py:68-74" }),
    A17: accion(parcial("red", "lectura", 0), A17),
  },
  ciberseguridad: {
    A2: accion(si("red"), { estado: "abierta", hoy: "lo exige a operador_tramite", ref: "node/app.py:300-305", desfase: "ataque-rol" }),
    A3: accion(si("red"), sinCuenta(A3_BACKEND)),
    A4: accion(parcial("red", "prueba", 0), sinCuenta("node/app.py:271-276")),
    A6: accion(si("red"), A6),
    A8: accion(si("red"), A8),
    A10: accion(si("red"), { estado: "cerrada", hoy: "solo nodos con certificado y llave en la config; se espera rechazo", ref: "node/app.py:120-131" }),
    A11: accion(parcial("red", "llaves sintéticas", 0), { estado: "abierta", hoy: "fuera de la API, sin control de rol", ref: "data/keys.py:4-10" }),
    A12: accion(si("red"), A12),
    A14: accion(si("red"), { estado: "abierta", hoy: "corre con una cuenta pentest de operador", ref: "attacks/run.py:68-74", desfase: "ataque-rol" }),
    A17: accion(si("red"), A17),
  },
  firmante: {
    A8: accion(si("red"), A8),
    A9: accion(si("red"), A9),
    A16: accion(si("red"), A9),
  },
  auditor: {
    A3: accion(si("red"), { estado: "abierta", hoy: "sin cuenta: se lee vía el paquete de evidencia", ref: A3_BACKEND, desfase: "rol-sin-cuenta" }),
    A8: accion(si("red"), A8),
    A12: accion(si("red"), A12),
    A17: accion(si("red"), A17),
    A18: accion(si("red"), { estado: "parcial", hoy: "el testigo es un archivo en la misma máquina", ref: "common/audit.py:106-125", desfase: "testigo-api" }),
  },
};

// ---------------------------------------------------------------- §2.6 rótulos de desfase

export const DESFASES: Record<DesfaseId, { texto: string; ref: string }> = {
  "supervisor-equipo": { texto: "Bitácora completa del nodo SEJUVE. El filtro por equipo todavía no existe.", ref: "matriz §10.2" },
  "admin-bitacora": { texto: "El backend no te deja leer la bitácora operativa: aquí solo ves los incidentes del flujo en vivo.", ref: "node/app.py:314-317" },
  "ataque-rol": { texto: "Hoy el nodo exige una sesión de operador para este ataque. En la matriz es solo de Ciberseguridad.", ref: "node/app.py:300-305" },
  "rol-sin-cuenta": { texto: "Este rol no tiene cuenta en el backend: solo existe en modo demo.", ref: "matriz §2.1" },
  "proxy-sejuve": { texto: "Desde la web solo se llega al nodo SEJUVE.", ref: "hub/app.py:83" },
  "config-estatica": { texto: "Copia de config/global_config.yaml v1 incluida en la web; el hub no expone la configuración.", ref: "registry/app.py" },
  "nota-local": { texto: "Se guarda solo en esta pestaña.", ref: "—" },
  "nota-memoria": { texto: "No se guarda: se pierde al recargar la página.", ref: "panel-state.ts persist()" },
  "testigo-api": { texto: "El testigo (data/testigo/checkpoints.jsonl) no se expone por la API.", ref: "common/audit.py:67-69" },
  "evidencia-cli": { texto: "El paquete oficial lo arma evidence/export.py. Este se arma en tu navegador con la bitácora que lee la web.", ref: "evidence/export.py:410" },
  "firma-offline": { texto: "Las políticas se firman fuera de línea con registry/sign_config.py; la web no tiene llaves.", ref: "registry/sign_config.py" },
  "rastreador-simulado": { texto: "Simulado: el servicio para consultar tus datos todavía no existe.", ref: "#26" },
};
