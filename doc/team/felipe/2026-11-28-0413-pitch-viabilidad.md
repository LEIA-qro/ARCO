# Pitch: cuatro opciones nuevas de «Viabilidad» en dos partes (piloto-g … piloto-j)

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 04:13
- **Issue / PR:** sin issue / sin PR (rama `cs/pitch-viabilidad`, no se abre PR)
- **Archivos:** `web/src/components/pitch/escenas/piloto/{viabilidad,piloto-g,piloto-h,piloto-i,piloto-j}.tsx`, `web/src/components/pitch/escenas/piloto/index.ts`, `doc/design/pitch/ideas/escenas.json`, `web/src/components/pitch/catalogo.json`

## Qué cambió
El guion de viabilidad cambió (c5d5925): ya no hay piloto de 90 días ni «1 de cada 5». Hay cuatro opciones nuevas, todas en DOS partes: (1) modelo probado, con la cifra de X-Road; (2) modular, las dependencias se suman una por una y el conector se monta encima del sistema que ya existe. `piloto-a…f` siguen ahí, sin tocar.

- `piloto-g` Años y calle: 1,345 marcas (una por año laboral) junto a la cifra; luego una calle a la que se enganchan los conectores.
- `piloto-h` El mismo plano: un plano en SVG a tres distancias (país conectado, un edificio, la cuadra).
- `piloto-i` Cifra y cuenta: solo tipografía; la cifra se va a la esquina y sube la cuenta de dependencias conectadas.
- `piloto-j` La retícula: el país con todas las casillas encendidas; se apaga, se acerca a doce y se encienden cuatro.

## Decisiones
- Encargo ajustado a media tarea: de tres opciones con tres razones a cuatro opciones con dos partes. «Se conecta encima» va dentro del gesto de la parte 2.
- Cifra: `>1,345` · «años laborales ahorrados al año» · «X-Road · Estonia»; fuente «e-Estonia, X-Road Interoperability Services» (doc/pitch-analytics.md, beat 6). No se usa el «2 % del PIB» (es de la firma digital) ni «sin base central».
- Sin mapa, sin Poppins (no está en la API pública de `components/mapa`; las siglas van en Geist como en `que-es-c`), sin tocar `piezas/`, `motor/` ni `archivo.ts`.
- Las dependencias que «siguen» usan siglas de `mapa/neon/vuelo/sedes-vuelo.ts` (DIF, AMEQ, USEBEQ, SEGOB, SEDEQ, SESEQ, SSC), en gris y sin conector.
- En la parte 2 las idas y vueltas son solo SEJUVE↔Registro Civil y SEJUVE↔CEA (las que la demo responde con sí); a Finanzas no se le dibuja un sí.
- `piloto-h` dibuja el plano en SVG con trazo que no escala y mueve la cámara con un `transform` por cuadro: nítido a cualquier distancia, sin `setState`.
- Rótulo «Esquema» / «Ejemplo» en la parte 2 de las cuatro.
- Impeccable `distill` y `critique` en el mismo hilo (sin subagentes ni navegador, por encargo); detector `impeccable detect`: 0 hallazgos. Corregido tras la crítica: fuente encimada al plano (h), rótulo encimado a la fila de abajo (h), rótulo cortado en el borde (h), conectores amontonados (i), conectores encima de la casilla vecina (j), frase demasiado grande (g).

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build
python3 -I <scratchpad>/pitch/servir-csp.py web/out 3396
node <scratchpad>/pitch/foto-escena.mjs 3396 piloto-h 16 <salida.png> 29177
```
`tsc` limpio; 431 pruebas en 51 archivos pasan; build con 99 hashes de CSP. 46 capturas (1920×1080, 1366×768, tema claro, movimiento reducido), todas con código 0 (sin errores de consola ni de CSP). `pytest` no se corrió: no se tocó Python.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
«Este modelo ya opera a escala nacional en Estonia: X-Road ahorra más de 1,345 años laborales al año. Aquí se conecta encima de lo que cada dependencia ya tiene, una por una.»

## Pendiente
- Felipe elige opción; después se marca en `archivo.ts` (no se tocó) y se archivan `piloto-a…f`.
- No se vio en movimiento ni en el proyector: solo instantes congelados con `?t=`.
- `doc/pitch.md` §2 (tabla de sincronía) todavía dice «1 de cada 5» para 2:35–3:00; le toca a Perea.
