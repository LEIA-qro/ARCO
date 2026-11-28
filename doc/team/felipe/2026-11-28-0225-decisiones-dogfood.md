# Decisiones del dogfood: Auditoría recalcula hashes, CURP del trámite, Escenario sin rastros y textos

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 02:25
- **Issue / PR:** sin issue / este PR (sigue a #108 y #111)
- **Archivos:** `web/src/lib/auditoria/`, `components/auditoria/`, `lib/permisos/matriz.ts`, `components/panel/` (bitácora, políticas, evidencia, eventos, roles, verificar, trámites, demo, alertas, incidentes, equipo, ataques, integridad, lib), `components/mis-datos/`, `lib/rastreador/`, `components/ui/`, `app/globals.css`

## Qué cambió
Felipe aprobó las recomendaciones que salieron del dogfood; siete fixers las implementaron por zona de archivos.
- **Auditoría:** recalcula el hash de cada entrada con los dos formatos reales (el del nodo, `common/audit.py` + `canon`, y el de la demo web). Si el contenido no corresponde al hash, es ruptura. El verde "Íntegra" queda solo cuando encadenado, hash y punto de control coinciden; sin punto de control dice "Encadenada". Resumen arriba con varias bitácoras.
- **Verificar:** la CURP del trámite en curso vive en memoria (un `useRef`, sin almacenamiento) para reintentar con un clic; se olvida con "Nuevo trámite", al cambiar de folio y al salir. Un solo "Marcar", "Datos de ejemplo", límite en tono neutro, CURP de 19 rechazada.
- **Escenario:** no escribe trámites ni gasta cuota del operador, y salir cancela de verdad el paso en curso. Pregunta a Finanzas "por adeudos".
- **Alertas e Incidentes:** columna Funcionario, salto a Equipo con la persona resaltada, ráfagas agrupadas ("×7"), ficha con funcionario y propósito, tarjetas a 390 px. Equipo con orden estable.
- **Ataques e Integridad:** fallan sin conexión con el nodo, veredicto por fila, Restaurar, "Falta la entrada N", el tráfico de fondo respeta "CEA no responde".
- **Textos:** fuera rutas, scripts y jerga de los rótulos; ficha de Bitácora en español; Políticas sin el botón Firmar muerto, con quórum en números y aviso de versión vencida.
- **Mis datos:** contacto y plazo ocultos mientras no haya datos reales; "Denuncia de prueba" en demo; rojo solo para bloqueo.
- **Toda la app:** anillo de foco sólido (de ~2:1 a más de 4.7:1); punto "Demo" en móvil.

## Decisiones
- El mapa conserva DIF, AMEQ y USEBEQ: son dependencias de Querétaro (se canceló quitarlas).
- Los huecos "Programa __"/"Convenio __" son dato firmado: no se tocan; hay que llenarlos y volver a firmar. La v1 vence el 4 dic 2026.
- No se tocaron los archivos del PR 114 (CAPTCHA). Quedan para después de ese PR: el aviso "No pudimos consultar" en rojo y dos anillos de foco en `mis-datos/identificate.tsx`, y mover `mis-datos/textos-extra.ts` a `lib/rastreador/textos.ts`.
- El nombre único del bloqueo en alertas quedó "sin política".
- En Ataques, el borrado dice "Detectado"/"No se detectó" (la entrada sí se borra; lo que puede salir bien es la detección).

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
tsc limpio, 325 pruebas en verde (43 nuevas), build correcto. Vectores reales para Auditoría: el paquete que descarga el DPO en Evidencia y uno generado con `evidence/export.py` del repo (que `verify.py` da por bueno). Recorrido sin ventana (Brave por CDP, CSP con hashes) de las vistas de los 8 roles a 1366 y 390 px: sin errores de consola ni scroll horizontal de página.

## Evidencia ISO / ley
A.8.15 (la verificación de la bitácora comprueba contenido, no solo encadenado), A.8.11/A.5.34 (la CURP no se persiste), LPDPPSO Qro: finalidad y trazabilidad (alertas con funcionario y propósito).

## Para el pitch / Q&A
"El portal del auditor recalcula el hash de cada entrada: si alguien cambia un campo sin tocar el hash, sale ruptura."

## Pendiente
- No probado: modo hub real, lector de pantalla, clic y teclado físicos, tema claro en varias vistas.
- La insignia del menú cuenta alertas sueltas, no filas agrupadas.
- Falta desplegar (sesión principal).
