# Dogfood por rol: 24 testers, arreglos evidentes de 8 equipos

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 23:45
- **Issue / PR:** sin issue / este PR
- **Archivos:** vistas de `web/src/components/panel/` (bitácora, incidentes, integridad, evidencia, alertas, políticas, ataques, eventos, roles/admin, verificar, trámites), `components/auditoria/auditoria-view.tsx`, `components/mis-datos/` (denuncia, detalle, lista, volver), `panel/lib/{alerts,api,panel-state}.ts`, 3 líneas en `lib/permisos/`.

## Qué cambió
Tres testers por rol (recorrido real, pulido visual, bordes) usaron el build de `main` y un fixer por equipo arregló solo lo evidente (1–2 archivos, sin decisión de producto). Lo principal:
- **DPO:** las filas de la Bitácora vuelven a marcar hover y foco; las fichas de Bitácora e Incidentes toman su ancho; Incidentes se abre con teclado; la hora de la alerta es la del suceso; el paso con ruptura sale en rojo.
- **Operador:** el límite por hora se libera al llegar a 0:00 y sobrevive a recargar; foco al primer campo con error; Mis trámites vacío dice la verdad.
- **Supervisor:** una nota larga ya no saca "Marcar atendida" del diálogo; "Atender" visible a 390 px; el rótulo de Alertas dice que la nota no se guarda.
- **Admin:** "Refrescar configuración" limpia el estado vencido en la simulación y avisa si no hay conexión; "Estado" visible en la tabla de Nodo a 390 px; filtros de Eventos sin desborde.
- **Ciberseguridad:** Ataques usa las mismas palabras que Integridad y su enlace lleva a la ruptura; una ráfaga deja un aviso en vez de siete.
- **Firmante:** las tarjetas de Políticas ya no se enciman entre 1024 y 1280 px; el comando de firma se ve completo; la cabecera dice quién falta por firmar.
- **Auditor:** Tab ya no cae en el input invisible; comparar SHA-256 acepta la línea de `shasum`; frases de ruptura completas; nombres y hashes legibles con copiar.
- **Ciudadano:** "Enviar denuncia" conserva el foco; sin sesión el regreso lleva a la portada; la lista marca "Denunciada"; consola limpia.

## Decisiones
- Cada fixer en su worktree; lo de zona común (shell, ⌘K, 404, `ui/`, Red en vivo, Escenario) va en un PR aparte.
- No se tocó `components/acceso/`, `mis-datos/identificate.tsx`, `lib/arco/client.ts` ni `labels.ts` (rama del CAPTCHA, #91).
- Un commit del operador (pedir la CURP otra vez al reintentar y fijar el folio consultado) chocaba con #101 y #105 y se dejó fuera; se rehace sobre `main`.
- Lo que pide decisión de producto no se arregló: "Íntegra" sin recalcular hashes, "predial" en el Escenario, firma fuera de línea, datos de contacto pendientes, alertas sin contexto.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
tsc limpio, 247 pruebas en verde, build correcto. Recorrido sin ventana (Brave por CDP, CSP real) de las vistas de los 8 roles a 1366 y 390 px: sin errores de consola. Cada fixer midió su síntoma antes y después.

## Evidencia ISO / ley
A.8.15 (bitácora legible y navegable), A.5.34 (el ciudadano puede denunciar con teclado). Sin evidencia nueva.

## Para el pitch / Q&A
No aplica.

## Pendiente
- No probado: tema claro en varias vistas, modo hub real, lector de pantalla, clic y teclado físicos.
- Queda desborde del chip de sesión a 390 px (va en el PR de zona común).
- Falta desplegar (sesión principal).
