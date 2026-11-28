# Panel: menos texto en pantalla y acento azul

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-27 19:33
- **Issue / PR:** sin issue / sin PR (commit local en `cs/ui2-panel`)
- **Archivos:** `web/src/components/panel/**`, `web/src/app/globals.css`

## Qué cambió
- Cada vista perdió su bloque de cabecera (antetítulo, título grande, párrafo). El título queda solo en el encabezado del panel, como `h1`.
- Barra lateral sin la línea "No ve…", sin el bloque de rol duplicado y sin el identificador `sejuve:op:demo`. Banda de modo demo en una línea, sin instrucciones de URL. Los puntos Nodo/Hub solo aparecen si algo falla.
- Verificar: sin ayudas obvias; "Lo que va a salir" pasa a la columna derecha mientras no hay resultado. Formulario y botón caben sin bajar a 1366×768 y 1920×1080. Los pasos Sellada/Enviada/Firmada solo se ven mientras la consulta está en curso.
- "póliza" → "política" en el panel (las etiquetas de `lib/arco/labels.ts` no se tocaron).
- Afirmaciones corregidas: comprobante en simulación dice "simulada: sin firma real"; `chain_verification.json` lleva `sha256` y `signature: null` en vez de un falso `ed25519:`; Nodo y `policy_snapshot.yaml` muestran al DPO de RC como pendiente; el ataque dice "Consulta rechazada" en vez de "0 registros leídos".
- Acento: `--signal` #5B95C5, `--signal-ink` #266FB6 (claro) y #5B95C5 (oscuro).

## Decisiones
- Se dejó la ayuda "Viene en el recibo de agua." (evita capturar otro número) y "Reintentar (usa otra consulta)" (gasta cuota).
- Se dejaron datos: tablas, fundamento legal de cada política, lista de archivos del paquete y lo que prueba cada uno.
- `--chart-4` sigue en ámbar en `globals.css`: ningún componente lo usa.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
```
64 pruebas pasan, build estático sin errores. Palabras visibles por vista medidas con Brave sin ventana (`--dump-dom`) antes y después; capturas a 1366×768 y 1920×1080 fuera del repo.

## Evidencia ISO / ley
No aplica (texto de interfaz).

## Para el pitch / Q&A
No aplica.

## Pendiente
- `lib/arco/labels.ts` todavía dice "póliza" en los motivos de rechazo (POLICY_NO_PURPOSE, etc.): le toca a quien es dueño de esa capa.
