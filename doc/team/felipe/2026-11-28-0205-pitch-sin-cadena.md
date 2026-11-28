# Pitch: sale el momento de la cadena y propuesta de recorte del guion

- **Persona:** Felipe Pacheco Zamorano (con Claude)
- **Fecha:** 2026-11-28 02:05, Querétaro
- **Issue / PR:** rama `cs/pitch-sin-cadena`
- **Archivos:** `web/src/components/pitch/escenas/tamper/` (borrada), `registro.ts`, `tipos.ts`, `catalogo.json`, `doc/design/pitch/ideas/escenas.json`

## Qué cambió
El laboratorio de pitch pasa de 9 momentos y 52 escenas a 8 momentos y 47: se quitó completo el momento "Demo 3: borrado detectado" (las cinco escenas `tamper-*`, la cinta de eslabones). Decisión de Felipe: la animación de bloquecitos se lee como blockchain y el proyecto no usa blockchain.

## Decisiones
- El panel (`/panel/integridad/`, `/panel/ataques/`, `/panel/demo/`) no se toca: la detección de alteraciones sigue en el producto; solo sale del pitch.
- Las escenas de «valor» que mencionan la cadena dentro del paquete de evidencia se quedan.
- `escenas.json` se reescribió con el mismo contenido menos ese momento (cambia el sangrado).

## Audios simulados del grupo (voicestudio, 00:35 y 01:35)
Mismo guion de 481 palabras a dos ritmos: 2:25 (198 palabras/min, sin pausas) y 3:53 (124 palabras/min, 59 s de pausas). Al ritmo lento sobran 53 s.

| Sección | Ventana | Rápido | Lento |
|---|---|---|---|
| Gancho | 25 s | 18 s | 30 s |
| Problema | 25 s | 21 s | 34 s |
| Solución | 20 s | 23 s | 36 s |
| Demo | 60 s | 29 s | 47 s |
| Valor | 25 s | 33 s | 52 s |
| Piloto y cierre | 25 s | 21 s | 34 s |

## Recorte acordado con Felipe (para Perea; `doc/pitch.md` no se editó aquí)
1. **Valor:** quitar "cero licencias, cero nube, menos almacenamiento duplicado" (decir "cero nube" es inconsistente: la demo pública corre en AWS) y comprimir la frase del conector a una línea. Unas 45 palabras.
2. **Solución:** se queda completa (nombre desglosado y fundamento legal): es fundamental y pasa a ser una escena de UI que enseña el login.
3. **Demo:** sale entera la parte de "¿Y si alguien intenta borrar ese registro? La cadena se rompe… lo detectamos al instante". Unas 24 palabras.
4. Propuestos, sin respuesta todavía: en Piloto quitar "para medir ahorro real en horas hombre y cero copias" (unas 15) y en Problema quitar "reflejo de nuestra actividad económica" y "operadas por equipos de TI de tres personas" (unas 15).

Con 1 y 3 el guion queda en unas 412 palabras (3:19 al ritmo lento); con los cuatro, en unas 382 (3:05). Para caer en 3:00 al ritmo lento hacen falta unas 370.

Frases que chocan con lo acordado para la pantalla: "corriendo en nuestras laptops, sin internet" (la demo del pitch es actuada y el sitio corre en AWS).

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build   # 46 archivos, 372 pruebas
```

## Evidencia ISO / ley
No aplica.

## Pendiente
- Perea: pasar el recorte a `doc/pitch.md` y regrabar los audios.
- Reacomodar las ventanas de tiempo de «valor», «piloto» y «cierre» en el catálogo cuando el guion quede fijo.
