# La dependencia se llama "Secretaría de Finanzas" en toda la web

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 03:45
- **Issue / PR:** sin issue / este PR
- **Archivos:** `web/src/lib/arco/labels.ts`, `lib/rastreador/contactos.ts`, `components/panel/partitura/partitura.tsx`, `panel/red/tx-sheet.tsx`, `panel/red/tx-list.tsx`, `panel/demo/demo-stage.tsx`, `panel/ataques/ataques-view.tsx`, `acceso/partitura/simulacion.ts`, `inicio/momentos.tsx` y tres pruebas

## Qué cambió
"Finanzas" a secas confundía. El nombre de la dependencia pasa a "Secretaría de Finanzas" (como en el mapa de instituciones de #124) en la etiqueta central (`NODE_LABELS`), que alimenta panel, Mis datos, Auditoría y login, y en los textos escritos a mano del Escenario, Ataques, la simulación del login y la portada.

## Decisiones
- En frases escritas a mano se dice "la Secretaría de Finanzas"; en las que se arman con la etiqueta queda sin artículo ("preguntó a Secretaría de Finanzas"), igual que "a Registro Civil".
- El nombre largo no cabía en tres sitios y se ajustó: el rótulo del carril de la partitura va en dos renglones, la ficha de transacción da más margen al rótulo y la ruta de la lista de transacciones ya no se trunca.
- No se tocó: las siglas del pin del mapa compartido (`mapa/sedes.ts`, "FINANZAS") ni las escenas del pitch (posiciones medidas a mano). Los identificadores internos (`finanzas`) no cambian.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
tsc limpio, 377 pruebas en verde, build correcto. Sin ventana (Brave por CDP, CSP con hashes): selector del login, cabecera a 1366/390/320 px, Bitácora del DPO de la Secretaría, Red en vivo con su ficha, Escenario. Sin scroll horizontal de página.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
Decir siempre "Secretaría de Finanzas".

## Pendiente
- Pin del mapa y escenas del pitch siguen diciendo "Finanzas" (decisión de Felipe y de la sesión del pitch).
- Falta desplegar (sesión principal).
