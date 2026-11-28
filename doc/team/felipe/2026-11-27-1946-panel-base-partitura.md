# Base del panel y del acceso en la web (concepto Partitura)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 19:46
- **Issue / PR:** #25, #24 / (este PR)
- **Archivos:** `web/src/app/acceso/`, `web/src/app/panel/`, `web/src/components/acceso/`, `web/src/components/panel/`, `web/src/lib/arco/`, `web/src/components/ui/`, `doc/design/`

## Qué cambió
La web deja de ser una página vacía. Ahora tiene la pantalla de acceso (`/acceso/`) y el panel por rol (`/panel/…`, 17 rutas): verificar, mis trámites, equipo, alertas, bitácora, integridad, incidentes, evidencia, políticas, nodo, escenario de demo y red en vivo. La raíz lleva al acceso. Todo corre hoy con datos simulados en el navegador.

## Decisiones
- Se construyeron tres paneles distintos y se eligió este como base tras dos rondas de juicio: es el único con guarda de roles y rutas compartidas entre varios roles, que es lo que pide la matriz de permisos.
- Acento azul (`--signal: #5B95C5`); el ámbar salió de la paleta.
- Pasada de limpieza de texto: un solo título por vista, sin notas de desarrollo en pantalla.
- En simulación el comprobante dice "simulada: sin firma real"; no se presenta nada como firma verificada.
- `lib/arco/labels.ts`: se agregaron `LOGIN_FAILED` y `ROLE_FORBIDDEN` (los emite el backend desde el PR 58) y "póliza" pasó a "política".
- Conflicto de `ci.yml` al traer `main`: se tomó el de `main`.

## Cómo se probó
```
cd web && npm ci && npx tsc --noEmit && npm test && npm run build
pytest -q
```
Resultado: tipos sin errores, 64 pruebas web, build estático correcto, 155 pruebas Python (1 omitida). Capturas sin ventana de acceso y verificar a 1366×768. Desplegado en la instancia de pruebas con el backend de `main`; las rutas responden 200.

## Evidencia ISO / ley
No aplica todavía: el panel no está conectado al backend.

## Para el pitch / Q&A
No aplica.

## Pendiente
- El cliente web no manda el token de sesión: contra el hub real todo responde 401. Falta conectar el acceso a `/api/auth/*` y que el panel lea esa sesión.
- La matriz pide 8 roles de persona; el panel modela 4.
- El ataque de demo está al alcance de cualquier rol; la matriz lo reserva a ciberseguridad.
- Nadie probó las animaciones ni el escenario completo en un navegador real, ni con proyector.
- El ejemplo "predial" está en revisión (el impuesto es municipal).
