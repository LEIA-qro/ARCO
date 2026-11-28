# Dogfood, zona común del panel: buscador, cabecera, avisos, Red en vivo y Escenario

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 00:45
- **Issue / PR:** sin issue / este PR (sigue a #108)
- **Archivos:** `web/src/components/panel/shell/`, `panel/lib/hooks.ts` (+ prueba), `panel/red/tx-sheet.tsx`, `tx-list.tsx`, `panel/demo/demo-stage.tsx`, `components/ui/` (etiquetas), los `page.tsx` de `/panel` (título)

## Qué cambió
- ⌘K a otra transacción estando ya en la Bitácora sí filtra (`useQueryParam` sigue a la URL, también con Atrás/Adelante).
- ⌘K se abre vacía, encuentra sin acentos ni espacios y ya no deja un encabezado suelto en la página.
- A 390 px la cabecera no desborda: el chip de sesión se encoge y trunca, y el título de la vista se lee entero.
- La ficha de transacción toma su ancho y la partitura se encoge en vez de cortarse; el estado de la lista ya no se trunca.
- Los avisos salen abajo a la derecha con botón de cerrar (ya no tapan "Lanzar" ni "Atender"); en el Escenario se quedan arriba.
- La insignia de Incidentes del DPO y del admin cuenta solo su dependencia, igual que la vista.
- El Escenario se detiene al salir de la vista y el chip vuelve a tu sesión; Espacio o → sobre un enlace o menú ya no arranca la demo.
- Etiquetas de `ui/` en español, título de pestaña por vista, un solo `<main>` y enlace "Saltar al contenido".

## Decisiones
- La 404 propia ya había entrado por #98: se conserva esa y se descarta la de esta rama.
- La insignia "Demo" de la cabecera se oculta en móvil para que quepa el chip.
- No se tocó la palabra "predial" (decisión de texto de Felipe) ni el anillo de foco (token).
- No se tocó `components/acceso/`, `mis-datos/identificate.tsx`, `lib/arco/labels.ts` ni el mapa.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
tsc limpio, 271 pruebas en verde, build correcto. Sin ventana (Brave por CDP, CSP real): vistas de 6 roles a 390 px sin scroll horizontal de página; ⌘K encuentra "bitacora"; título "Red en vivo · ARCO" y un solo `<main>`.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- Al salir del Escenario a mitad del paso 3 la entrada de bitácora de ese paso podría borrarse (igual que con "Reiniciar"); arreglarlo toca la máquina de pasos.
- No probado: clic y teclado físicos, lector de pantalla.
- Falta desplegar (sesión principal).
