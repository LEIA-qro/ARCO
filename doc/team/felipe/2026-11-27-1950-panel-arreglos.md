# Arreglos del panel tras el segundo juicio (rama cs/ui-panel-arreglos)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 19:50
- **Issue / PR:** sin PR (commits locales sobre `cs/ui-panel-base`, PR 62)
- **Archivos:** `web/src/components/panel/**` (nodo, bitácora, alertas/incidentes, políticas, verificar, escenario, kpi, partitura, guarda, roles, panel-state, scenes, api, curp), `web/src/app/globals.css` (un token)

## Qué cambió
- Nodo: solo cifras de `config/global_config.yaml` v1 y `config/nodes.json` (v1, vence, 2 de 3 STI · DPO SEJUVE, puertos, Ed25519) y el conteo de incidentes técnicos. Se quitó "vence en N días" por par y "Alcanzable: sí". El par apagado por escena dice "(escena simulada)".
- Bitácora: sin columna Controles ni código crudo (motivo con `reasonLabel`), hash y seudónimo visibles a 1366, contador "N de M". Sin `layout` en las filas: era la fila fantasma.
- Alertas e incidentes: sin Código ni Controles; la ficha ya no dice "No se leyó ningún dato personal"; el toast ya no lleva ISO.
- Cuota: arranca en 0, "Restablecer" la deja en 0, el ataque del escenario ya no la gasta; con el hub dice "Consultas en esta sesión".
- Textos: `chain_verification.json` = "Resultado de recorrer la cadena"; KPI "Documentos o datos fuente recibidos por SEJUVE: 0" + "Sí/no firmados recibidos: N"; fuera "Evidencias ISO" (contaba etiquetas) y "0 datos" de la partitura.
- Guarda: "Estás como <rol>. No ves …". El escenario en reposo cuenta desde que se abre (KPIs en 0 con carriles vacíos).
- Verificar: tras consultar, el campo CURP muestra la enmascarada y "· consultada"; máscara `XX····01` (sin iniciales ni fecha). Resultado en tarjetas con ícono de estado en círculo de color; botón principal con el acento en oscuro.
- Políticas: tarjeta por política con quórum por custodio (STI ✓, DPO SEJUVE ✓, DPO del custodio · falta). Escenario paso 2: "Recibiría: la CURP, cifrada" antes del ataque.
- Token `--signal-foreground: #161B38` para texto sobre el acento (5.3:1 con #5B95C5; el marino daba 4.2). Mismo valor en claro y oscuro.

## Decisiones
- Operador ve "Red en vivo": la matriz (`doc/qa/matriz-permisos-roles.md`, O6 y A6 con ✓ para R2, "feed en vivo") lo permite; se corrigió el `noVe` del operador ("ni la red" contradecía al menú).
- `noVe` pasa a segunda persona porque solo lo usa la guarda.
- La CURP consultada va como placeholder (no valor): se puede escribir otra sin pulsar "Nuevo trámite".
- Clicker del escenario (→, espacio, AvPág): ya existía en esta base; no se trasplantó nada.
- No se tocó el ejemplo "predial" ni `components/acceso/` (allí `pantalla.tsx:151` sigue con marino sobre acento).

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -m http.server 3377 --bind 127.0.0.1   # en web/out
node scratchpad/foto-cdp.mjs <url> <png> 1366 768 <ms>
```
tsc limpio, 70 pruebas (nuevas: `lib/curp.test.ts`, `lib/panel-state.test.ts`), build estático OK. Capturas en el scratchpad (`arreglos-B/`): nodo, bitácora (4 tiempos distintos, sin fila fantasma), incidentes, alertas, políticas, verificar, guarda, red, escenario en reposo y paso 2, evidencia; 1366 y 1920, claro y oscuro.

## Evidencia ISO / ley
A.5.3 (guarda por rol), A.8.11 (máscara de CURP), A.8.15 (bitácora con hash). BLUEPRINT §2.Q5: el sí/no también es dato personal; ya no se afirma "0 datos personales".

## Para el pitch / Q&A
"SEJUVE no recibe documentos ni el dato fuente: recibe un sí/no firmado por requisito, y eso también lo tratamos como dato personal."

## Pendiente
- El nodo no expone estado de pares ni cuota de la hora (falta `GET /api/node/status`); hoy no se muestra.
- No se probó contra el hub real ni interacción (Atender, ⌘K, Ver comprobante), ni ancho móvil.
- `components/acceso/pantalla.tsx:151`: cambiar `text-brand` por `text-signal-foreground` (lo dueño del login).
