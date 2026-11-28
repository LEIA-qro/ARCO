# Atrás funciona entre el acceso y las superficies, y el portal ciudadano permite denunciar una consulta

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 21:11
- **Issue / PR:** #74, #75 (y #26 para el endpoint real) / rama `cs/ui-denuncia-navegacion`
- **Archivos:** `web/src/components/acceso/pantalla.tsx` (1 línea), `web/src/components/acceso/selector-rol.tsx`, `web/src/components/acceso/eleccion-demo.ts`, `web/src/components/panel/shell/identidad.tsx`, `web/src/components/auditoria/auditoria-view.tsx`, `web/src/app/mis-datos/layout.tsx`, `web/src/components/mis-datos/{portal,historial,denuncia,volver,copiar,detalle-consulta,que-puedo-hacer}.ts(x)`, `web/src/lib/rastreador/{denuncia,cliente,simulado,textos}.ts`, `web/src/lib/sesion/navegacion.ts`

## Qué cambió
- **Navegación.** Entrar desde `/acceso/` a cualquier superficie ya se deshace con Atrás (antes `router.replace` borraba el acceso del historial y Atrás sacaba del sitio). En `/mis-datos/` cada paso (identifícate → consultas → detalle → denuncia → revisión → acuse) es una entrada del historial: Atrás retrocede un paso y desde el primero sale a donde venías.
- **Camino visible de regreso (#74).** Panel: el chip de identidad tiene "Ir al selector de roles" (demo) además de cambiar de rol y cerrar sesión. `/mis-datos/`: enlace "Demo · Cambiar de rol" (con sesión demo) o "Volver al acceso" (portal público). `/auditoria/`: "Cambiar de rol (demo)" junto al chip.
- **Selector demo (#75).** Una sola regla para los 8 roles: clic, toque, flechas y `1`–`8` solo seleccionan (se lee la descripción y, si aplica, se elige dependencia o firmante); se entra con el botón, `Enter` o doble clic.
- **Denuncia.** Desde el detalle → "No reconozco esta consulta" → "Denunciar esta consulta": formulario en pantalla propia (consulta prellenada, motivo cerrado, descripción opcional de 500, correo o teléfono validado, "Lo que digo es cierto"), revisión, y acuse con folio, a quién se turna, qué sigue, Copiar y Guardar (.txt hecho en el navegador).

## Decisiones
- **Regla de historial:** `push` cuando la persona navega por voluntad (entrar desde el acceso, pasos del portal); `replace` solo en redirecciones automáticas que rebotarían (raíz `/` → acceso, `/panel/` → inicio del rol, guarda sin sesión → acceso, guarda de otra superficie, 401 del hub) y al cambiar de rol desde el chip (la vista anterior es de otro rol y la guarda la mandaría de regreso: rebote).
- **Atrás al acceso con sesión demo: la sesión se conserva.** El acceso no redirige solo, así que no hay rebote; Adelante regresa a la superficie con la sesión viva. Elegir otro rol la reemplaza; "Cerrar sesión" la borra. Con sesión real pasa igual (el token sigue en memoria hasta que se entra de nuevo o se cierra).
- **Portal: en `history.state` solo va `{ paso, n }`.** Nunca CURP, folio ni lo capturado; la URL no cambia. Si una entrada ya no tiene datos (Salir, caducidad, recarga), no resucita nada: Adelante muestra "identifícate" y Atrás sale del portal sin repetir pantallas (`historial.ts`, probado).
- **El acuse sustituye a denuncia y revisión en el historial:** tras enviar, Atrás lleva al detalle ("Ya denunciaste esta consulta · Ver acuse") y no deja reenviar.
- **Fallo encontrado probando:** el portal escribe su paso al montar, antes de que Next parche `pushState`; escribir solo nuestro estado borraba `__NA` y Next recargaba la página al volver (se perdía el acuse al entrar por URL directa). `escribirEstado()` conserva las claves de Next.
- **Verbo "Denunciar"** (lo pidió Felipe); "Revisar denuncia" → "Enviar denuncia".
- **Honestidad:** `presentarDenuncia` vive detrás de `lib/rastreador/cliente.ts` (`crearPresentarDenuncia`), simulado: no sale nada del navegador. Folio `DEMO-XXXX-XXXX`; el acuse dice "Demostración: esta denuncia no se envió a ninguna autoridad". Se turna a la unidad de `contactos.ts`; contacto "Dato de contacto pendiente"; plazo "Pendiente de confirmar" (no hay plazo verificado en BLUEPRINT ni `doc/qa/`). Lo enviado no lleva CURP: la consulta va por su referencia de 8 caracteres.
- **Auditoría** no tiene pasos internos (cargar y ver resultado en la misma pantalla): no se le agregó historial.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 <scratchpad>/servir-csp.py web/out 3313        # con la cabecera CSP del servidor real
node <scratchpad>/nav-cdp.mjs                           # Brave sin ventana por CDP, puerto 25731
node <scratchpad>/fotos-denuncia.mjs                    # 390×844 y 1366×768, claro y oscuro
```
- `tsc` limpio, 219 pruebas en verde (nuevas: `historial.test.ts`, `denuncia.test.ts`, `eleccion-demo.test.ts`, `navegacion.test.ts`), build estático OK.
- Recorridos con clics reales y `Page.navigateToHistoryEntry`: (a) raíz → acceso → Ciudadano → consultas → detalle → Atrás ×3 hasta el acceso; (b) Operador → Mis trámites → Atrás ×2; (c) Auditor → Atrás; (d) DPO → Integridad → Bitácora → Atrás ×3; (e) Atrás/Adelante en panel y portal; (f) `/mis-datos/`, `/panel/bitacora/` y `/panel/` directos sin sesión; (g) denuncia completa con Atrás/Adelante y Salir; (h) chip y enlaces de cambio de rol; (i) recarga en el detalle y en el panel; (j) selector demo con clic, flechas, `4`, `Enter` y doble clic; (k) denuncia entrando por URL directa. Sin rebotes, pantallas en blanco ni bucles; consola sin errores ni violaciones de CSP. "Guardar acuse" (blob) descarga con la CSP puesta.

## Evidencia ISO / ley
Derecho de la persona a saber y reclamar sobre el tratamiento de sus datos (LPDPPSO Qro, derechos ARCO); el acuse no cita artículos ni plazos porque no están verificados en el repo. Privacidad: nada de lo capturado va a URL, historial ni almacenamiento del navegador (prueba en `simulado.test.ts`).

## Para el pitch / Q&A
"Si ves una consulta que no reconoces, la denuncias desde ahí mismo y te llevas un acuse con folio. En la demo el envío está simulado y lo decimos en pantalla."

## Pendiente
- Endpoint real de la denuncia (con #26): `POST`, sin CURP, misma forma `Denuncia` → `AcuseDenuncia`.
- Datos de contacto de cada unidad y plazo legal de respuesta: siguen pendientes (duda 5 de la espec).
- Volver con Atrás a `/acceso/?motivo=expirada&volver=…` tras entrar muestra otra vez el aviso de sesión vencida aunque ya hay sesión (cosmético; tocaría `pantalla.tsx`, que otra rama está cambiando).
