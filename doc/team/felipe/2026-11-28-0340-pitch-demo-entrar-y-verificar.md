# Pitch: la demo es una sola escena (entrar y verificar), «Qué es ARCO» con el conector y galería sin momentos vacíos

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 03:40
- **Issue / PR:** sin issue / rama `cs/pitch-lab-junto` (sin PR)
- **Archivos:** `web/src/components/pitch/escenas/consulta/consulta-g.tsx`, `escenas/que-es/que-es-c.tsx`, `pitch/archivo.ts`, `pitch/laboratorio/laboratorio.tsx`, `pitch/README.md`, `pitch/catalogo.json`, `doc/design/pitch/ideas/escenas.json`

## Qué cambió
- `consulta-g` ahora se llama «Demo · Entrar y verificar» y empieza con el login real (`LoginReal`, el de `solucion-a`), breve: 7.5 s entre el plano, usuario, contraseña, código y «Verificando…». El login se disuelve sobre `/panel/verificar/` y sigue la demo: captura, dos sí, bloqueo de la Secretaría de Finanzas y `/mis-datos/`. Total en `?auto=1`: 54.8 s.
- Ya no se abre el comprobante.
- Archivo: `solucion-a`, todo `bloqueo`, las demás de `consulta` y `que-es-a/b/d/e`. Elegidas: `gancho-a`, `problema-b`, `que-es-c`, `consulta-g`. La galería no pinta momentos sin opciones vigentes. El momento `consulta` se titula «Demo» (1:10–2:10).
- `que-es-c` cubre las dos preguntas del guion nuevo (edad con Registro Civil, «¿Vive en Querétaro?» con CEA) y termina con «Documentos copiados 0». Notas con la voz nueva, sin analogía bancaria.

## Decisiones
- Comprobante fuera: en simulación dice «Firma: simulada: sin firma real» y el paso costaba casi 12 s. El arnés lo sigue sabiendo montar.
- Transición login → panel: cruce de 0.6 s sin pasar por negro mientras la cámara del login vuelve al plano completo; el acceso (y su mapa en WebGL) se desmonta al terminar.
- En el login el mapa solo baja del estado a la capital; no corre consultas.
- `que-es-c`: el mismo plano para las dos vueltas; en la segunda solo cambia el nombre del recinto a CEA. La etiqueta sigue siendo «Conector ARCO» (la voz dice «puente»).
- `MOMENTOS_PITCH` y las pruebas no cambian: `solucion` y `bloqueo` siguen existiendo, sin vigentes.

## Cómo se probó
```
cd web && node scripts/pitch-catalogo.mjs && npx tsc --noEmit && npm test && npm run build
node <scratchpad>/pitch/foto-escena.mjs 3398 consulta-g <t> <salida.png> 29156
```
tsc sin errores; 430 pruebas pasan; build bien. Capturas sin errores de consola ni de CSP: `consulta-g` en 18 instantes a 1920×1080 (login cada ~1 s, transición cada 0.25 s) y 2 a 1366×768; `que-es-c` en 5; la galería. En `<scratchpad>/pitch/unificada/`.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
«Entramos a ARCO» y el clic corre solo hasta el formulario del trámite: lo que se ve son las pantallas del producto.

## Pendiente
- No se vio la escena corriendo en un navegador con ventana: falta revisar a ojo el ritmo del login, el cruce al panel, ir atrás (←) y `?auto=1`.
- La fila de Finanzas dentro de Verificar la pone el guion (la página real no pregunta a Finanzas).
- Tema claro y movimiento reducido no se volvieron a capturar con el login unido.
