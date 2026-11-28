# Login con mapa de Querétaro, Magic UI para la landing y documentos de diseño

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 20:10
- **Issue / PR:** #25, #24 / (este PR)
- **Archivos:** `web/src/components/acceso/mapa/`, `web/src/components/acceso/pantalla.tsx`, `web/src/components/magic/`, `web/components.json`, `web/STACK.md`, `doc/qa/matriz-permisos-roles.md`, `doc/design/mapa/`, `doc/design/veredicto/`

## Qué cambió
El display del acceso ahora es un mapa del estado de Querétaro (INEGI, límites simplificados) con cámara: abre en el estado, entra a la capital y sigue cada consulta entre las sedes reales de las dependencias; el intento hacia Finanzas se bloquea. Entran nueve componentes de Magic UI (copiados al repo, sin dependencia) para la landing. Entra la matriz de permisos y roles de Diego Pasaye como documentación, puesta al día contra `main`.

## Decisiones
- Una sola placa con el estado completo y zoom, en vez de nodos sacados del mapa.
- Siglas en Poppins (OFL, archivo local), la tipografía de los sitios del gobierno estatal. Sin logos ni escudo.
- Magic UI vive en `components/magic/`, separado de shadcn; el panel no lo usa.
- Conflictos al traer el login: `ci.yml` y `lib/arco/labels*` de `main`; `pantalla.tsx` del login nuevo.

## Cómo se probó
```
cd web && npm ci && npx tsc --noEmit && npm test && npm run build
```
Tipos sin errores, 74 pruebas, build correcto. El mapa se revisó con capturas congeladas (`/acceso/?t=<segundos>`, `/acceso/?muestra=nodos`); la animación continua no se ha visto en un navegador real.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
Las sedes del mapa son las reales; el crédito a INEGI va al pie del display.

## Pendiente
- Ver el movimiento de cámara en vivo y decidir si el mapa gira al acercarse.
- De cerca no hay nada que identifique a Querétaro (solo retícula y límites).
- Coordenadas de varias sedes son aproximadas por calle o colonia.
