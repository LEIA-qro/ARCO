# Login, pestaña Demo: ciudadano primero y selector de servidores públicos en rejilla

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 23:26
- **Issue / PR:** sin issue / este PR
- **Archivos:** `web/src/components/acceso/pantalla.tsx`, `selector-rol.tsx`, `textos.ts`, `eleccion-demo.test.ts`

## Qué cambió
- La pestaña del login se llama "Demo" (antes "Modo demo").
- Al abrirla, lo principal es entrar como ciudadano: un título y un botón. Abajo a la derecha, "Servidores públicos" abre el selector de los otros 7 roles, con "← Ciudadano" para volver.
- El selector es una rejilla de dos columnas y, debajo, una frase "Rol en [dependencia]" que es el segundo control (dependencia o firmante) pegada al botón Entrar. Ya no hay lista de 8 filas con chips de dependencia sueltos al final.
- El banner azul "Modo demo · datos ficticios" pasó a una píldora pequeña "Datos ficticios" a la derecha de las pestañas.

## Decisiones
- Se construyeron tres variantes en el stack real (lugar primero, dependencia en la fila, rejilla y una frase); quedó la tercera por ser la más corta y unir rol y dependencia en una sola lectura.
- Nombre de la opción: "Servidores públicos" (término legal; cubre también Auditor, Ciberseguridad y Firmante). Es una clave en `textos.ts`.
- La ficha del Oficial de Protección de Datos dice "DPO" (el `corto` de la matriz); el nombre completo va en la frase, en `aria-label` y en `title`.
- Ya no se muestra la línea "No ves…" del rol elegido.
- `?demo=ciudadano` o sin parámetro abre ciudadano; `?demo=<otro rol>` abre el selector con ese rol y el foco en Entrar. Atajos 1–7.
- No se tocó la pestaña Acceso ni `formulario.tsx`/`servicio.ts` (rama del CAPTCHA, #91).

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
tsc limpio, pruebas en verde y build estático correcto. Capturas con Brave sin ventana (CSP real) a 1366×768 y 390×844, oscuro y claro, de ciudadano y de servidores públicos con DPO.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
"La demo entra como ciudadano con un clic; los roles de gobierno están a un paso, cada uno con su dependencia."

## Pendiente
- No se probó con clic, toque ni teclado físicos, ni con lector de pantalla: solo eventos sintéticos sin ventana.
- Sin captura de `?estado=entrando` ni `?estado=demo-no-disponible`.
- Falta desplegar (lo hace la sesión principal).
