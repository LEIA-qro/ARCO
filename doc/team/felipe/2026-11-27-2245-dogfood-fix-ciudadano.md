# Arreglos rápidos del dogfood del portal ciudadano (/mis-datos/)

- **Persona:** Felipe Pacheco Zamorano (fixer con agente)
- **Fecha:** 2026-11-27 22:45
- **Issue / PR:** dogfood 2026-11-27, rama `dogfood-fix/ciudadano` (sin PR propio: se junta con las otras ramas)
- **Archivos:** `web/src/components/mis-datos/{denuncia,estilos,que-puedo-hacer,detalle-consulta,tus-consultas,portal,volver}.tsx|ts`, `web/src/lib/rastreador/textos.ts`

## Qué cambió
- "Enviar denuncia" no suelta el foco al body mientras envía ni tras un fallo (`focusableWhenDisabled`).
- Revisión: arriba dice "Atrás" (había dos "Corregir"); "Lo que nos contaste" respeta los saltos de línea.
- Acuse: el aviso de demostración es la barra gris de la revisión, no una barra azul que parecía botón.
- La lista marca "Denunciada" en la consulta ya denunciada.
- Detalle: el trámite sin el prefijo "Programa" (decía "Programa un trámite de la dependencia" sin purpose_code conocido).
- Sin sesión, el enlace de arriba dice "Volver al inicio" y lleva a `/`, no al login de funcionarios.
- El enlace de regreso no hace prefetch: se van los dos avisos de consola de Poppins y CSS precargados.
- "Copiar número de referencia" ya no cambia de ancho; más aire bajo el encabezado abierto de "¿Qué puedo hacer?"; textarea sin asa.

## Decisiones
- `identificate.tsx` no se tocó (rama del CAPTCHA, #91); su parche va en "Común" del registro del dogfood.
- El título "Denuncia registrada" y los contactos pendientes no se cambiaron: piden decisión.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
ARCO_URL=http://127.0.0.1:3391 CDP_PORT=28531 node herramientas/arco.mjs f-ciudadano/v.mjs
```
241 pruebas pasan. El guion mide antes y después: foco BODY → BUTTON durante y tras el fallo, ancho del botón 256→116 px → 256→256, aire 4 → 12 px, consola con 2 avisos → sin avisos.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
Contactos reales de las unidades de transparencia, título honesto del acuse en demo, parche de `identificate.tsx`.
