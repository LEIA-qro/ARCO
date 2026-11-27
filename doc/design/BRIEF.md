# Brief de diseño — web de ARCO

Lee esto completo antes de diseñar. Vale para todas las superficies.

## El producto, en corto

**ARCO — Arquitectura de Resguardo y Consulta Oficial.** *Verificar sin copiar.*
Un conector entre dependencias del Gobierno del Estado de Querétaro. Cuando SEJUVE necesita saber si un joven tiene entre 18 y 29 años y vive en Querétaro, no pide documentos: le pregunta a la dependencia dueña del dato (Registro Civil, CEA) con una finalidad legal registrada y recibe solo "sí" o "no", firmado criptográficamente. El dato nunca sale de su dueño. Cada consulta queda en una bitácora encadenada que no se puede alterar sin que se note. Si alguien pregunta algo sin fundamento (SEJUVE pidiendo el predial a Finanzas), el nodo lo rechaza y lo registra.

Equipo Overfitters (LEIA), Hackathon Querétaro Digital 2026. Jurado: Secretaría de Finanzas y Subsecretaría de TI del estado (auditores ISO 27001, hackers éticos) más gente de finanzas no técnica. Pitch de 3 minutos.

Lo que el jurado dijo que le duele: fugas de datos ciudadanos en los medios, el impacto legal de una fuga (no solo lo técnico), ISO 27001, y que el talento humano es escaso (equipos de TI chicos).

## Cómo funciona de verdad (léelo en el código, no lo supongas)

- `BLUEPRINT.md` §1 (preguntas duras del jurado), §2 (diseño: nodos, permisos, sobre cifrado, bitácora, roles), §4 (mapeo ISO 27001 / ley estatal), §5 (guion del pitch).
- `common/schemas.py`: los contratos reales. `HubEvent` es lo que llega a la web por `/events` (SSE): `ts, node, kind (query_out | query_in | allow | deny | incident | attack | verify), peer, purpose_code, decision, reason, tx_id, iso[]`. **Solo metadatos: nunca CURP ni valores.**
- `node/app.py`: API local del nodo (`/api/verify`, `/api/demo/unauthorized`, `/api/audit`). `hub/app.py`: hub (SSE, proxy `/api/officer/*`, sirve la web).
- `config/nodes.json`, `config/policies.json`: qué nodos hay y qué puede preguntar cada uno.
- `WORKPLAN.md` y los issues #14, #16, #18, #24, #25, #26: lo que el equipo espera de la interfaz (rate limit y alertas, login con TOTP y roles, botón de paquete de evidencia, visualizador, pantalla del funcionario, rastreador ciudadano).

Roles del sistema: operador de trámite, supervisor de área, oficial de protección de datos (DPO), admin de nodo. Cada uno ve cosas distintas (§2.Q7).

## Regla de esta ronda: diseña desde cero

**No tomes como referencia ninguna interfaz que ya exista en este repo ni su historial:** ni el `ui/index.html` que hubo, ni la página actual de `web/src/app/`, ni la hoja `doc/brand/paleta-arco.html`, ni el boceto de pantalla que describe el blueprint en §2.Q7 ("top bar, center, right"). Esos planes se hicieron antes de entender cómo iba a funcionar todo y se quedaron básicos. Usa el blueprint para entender **el sistema y los datos**, no para copiar su idea de pantalla. Decide tú qué necesita ver y hacer cada persona.

Piensa primero en cómo funciona de punta a punta: quién entra, qué ve según su rol, qué hace, qué pasa cuando algo se bloquea, cómo se demuestra en 3 minutos ante un jurado, y cómo se lee desde el fondo de una sala en un proyector.

## Proyector: lo que sí es requisito

Lo que importa es que se lea desde el fondo de la sala. Eso se resuelve con tamaño de letra, peso y composición, no con el zoom del navegador. El blueprint dice "Screen zoom at 150%" en sus reglas de demo: es una línea sin razón ni medición detrás (no se conoce la sala, el proyector ni la laptop). **No es un requisito: no diseñes ni fijes breakpoints alrededor de ese número.** Diseña para 1920×1080 y para 1366×768, y que nada dependa de un zoom concreto.

## Sistema visual (esto sí es fijo)

- Stack: Next.js 16 estático, Tailwind 4, shadcn sobre Base UI, motion 14, lucide. Ver `web/STACK.md`.
- Tokens: `web/src/app/globals.css`. Marino `#242B57` (institucional, compartido con las webs del estado), azul medio `#266FB6`, azul claro `#5B95C5`, azul pálido `#E4EEF6`, gris `#F3F4F5`, texto `#1A1E36`, secundario `#4A5869`, borde `#D5DAE1`. Estado: permitido `#1F7A5C` / `#4CC9A0`, bloqueado `#B3261E` / `#FF8A80`. Acento propuesto, sin decidir: ámbar `#F2A93B` (si lo usas, justifícalo; si no, dilo).
- Tema oscuro: fondo **negro neutro** `#0A0A0B`, tarjetas `#131315`. Nada de fondos azul marino oscuro: se ven genéricos.
- Tipografía: Geist Sans y Geist Mono (folios, hashes, horas).
- Marca: `doc/brand/final/` (lockup y glifo J1, un solo color).
- Movimiento: `web/src/lib/motion.ts`.
- Todo funciona sin internet. Nada de CDN.

Evita lo que se ve generado: degradados morado-azul, todo centrado, tarjetas redondeadas idénticas con una barrita de color, emojis como iconos, fondo crema con serif, negro con un solo acento neón.

## Nivel de ambición

Alto. Hay 24 horas y capacidad para construir en paralelo; no elijas la opción fácil por ahorrar trabajo. Moderno de verdad, con criterio: una idea fuerte bien ejecutada por superficie.

## Qué entregas

Esta ronda es de **ideación**. No se hacen maquetas en HTML ni imágenes: un HTML estático no se parece a lo que se construye (React, shadcn sobre Base UI y motion) y solo estorba.

En tu carpeta `doc/design/<superficie>/` entrega un solo archivo, `DISENO.md` (no escribas en ningún otro lado, no toques `web/`, no hagas commits, no abras nada en el navegador):

1. **Conceptos:** 2 o 3 ideas realmente distintas, cada una con su idea central en una frase, qué se ve, qué se mueve y por qué es propia de ARCO. Tu recomendación y por qué.
2. **Cómo funciona:** a quién sirve, el flujo completo paso a paso, cada vista y cada estado (vacío, cargando, permitido, bloqueado, error, sin conexión).
3. **Cómo se construye con el stack real:** qué componentes de shadcn por nombre, qué es a medida, qué primitivas de `web/src/lib/motion.ts`, qué comparte con las otras superficies, y qué datos necesita y de dónde salen (y qué endpoint falta).
4. **Decisiones que necesita tomar Felipe** y lo que no pudiste resolver.
