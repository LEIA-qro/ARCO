# Mis datos y CAPTCHA: lo que quedó pendiente del dogfood tras el PR 114

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 03:10
- **Issue / PR:** sin issue / este PR (cierra pendientes de #117)
- **Archivos:** `web/src/components/mis-datos/identificate.tsx`, `denuncia.tsx`, `que-puedo-hacer.tsx`, `components/captcha/captcha.tsx`, `lib/rastreador/textos.ts`; se borra `mis-datos/textos-extra.ts`

## Qué cambió
- En identifícate, "No encontramos una solicitud…" y "No pudimos consultar" son un aviso neutro con icono; el rojo queda para la consulta bloqueada.
- Los enlaces de identifícate y el botón "Otra imagen" del CAPTCHA usan el mismo anillo de foco sólido que el resto de la app.
- Las cadenas temporales de `textos-extra.ts` pasan a `T` en `lib/rastreador/textos.ts` y el archivo se borra. "No se pudo. Anota tu folio." ahora dice "…el folio de tu denuncia."

## Decisiones
Eran tres pendientes de #117 que caían en archivos que el PR del CAPTCHA estaba cambiando. No se toca el contrato de `lib/arco/captcha.ts` ni `control.ts`.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
tsc limpio, 366 pruebas en verde, build correcto. Sin ventana (Brave por CDP, CSP con hashes): `/mis-datos/?ver=incorrecta` muestra el aviso con borde y texto neutros; con Tab el botón "Otra imagen" muestra el anillo completo; sin errores de consola.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
No probado en tema claro ni con lector de pantalla. Falta desplegar (sesión principal).
