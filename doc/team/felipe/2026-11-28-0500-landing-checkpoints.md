# Landing: la animación del mapa avanza por checkpoints, no a trozos con el scroll

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 05:00
- **Issue / PR:** sin issue / (rama `cs/pulido-landing-checkpoints`)
- **Archivos:** `web/src/components/mapa/{conductor.ts,conductor.test.ts,iman.ts,scroll.ts,scroll.test.ts}`, `web/src/components/inicio/inicio.tsx`

## Qué cambió
Felipe: con mouse la animación del mapa avanzaba "a cachitos" entre partes del scroll; pidió checkpoints que disparen y te lleven a ellos sin importar cuánto se desplace entre uno y otro.
- Antes el reloj del guion seguía al scroll entre dos secciones (cada muesca de rueda movía un trozo de animación).
- Ahora cada sección es un checkpoint. El scroll solo decide cuál está activo; al dispararse, la animación corre sola y entera hasta el instante de ese checkpoint y ahí se queda. Se reproduce igual con rueda, trackpad, teclado o un salto.

## Ajuste 05:40 — la página también se queda en los checkpoints (imán)
Felipe aclaró: quería que el scroll lo jalara a los checkpoints, y que solo cuando ya se desplazó claramente baje suave al siguiente.
- `iman.ts` (nuevo): al detenerse el scroll (150 ms sin eventos), si se alejó menos que el umbral del checkpoint actual, la página regresa a él; si se alejó claramente, se desliza suave al siguiente en ese sentido (o más lejos si el salto fue largo). Umbral: 22 % del hueco entre dos checkpoints, con tope en 24 % del alto de la ventana. Una muesca de rueda regresa; tres o cuatro pasan a la siguiente.
- Cada sección "en su sitio" = su contenido centrado en la ventana. Si el contenido no cabe, el checkpoint es un tramo (del principio al final del contenido) y dentro el scroll es libre. Tras el último checkpoint (el pie) el scroll es libre.
- No bloquea: cualquier rueda, tecla, toque o clic corta el deslizamiento.
- Solo desde 1024 px de ancho y sin movimiento reducido. En celular el texto va bajo el mapa y el scroll sigue libre, con los disparos de siempre.
- `usarScroll` recibe la opción `{ checkpoints: true }`; el progreso del conductor usa los mismos checkpoints, así que el disparo de la animación y el imán coinciden.
- Probado en el navegador con rueda (`iman.mjs`, CDP), a 1920×1080 y 1366×768: 1 muesca regresa a 0; 3 muescas llegan exactas al checkpoint 1; 1 muesca arriba regresa; de 4 en 4 muescas llega exacto a cada checkpoint; 12 muescas hacia el pie quedan libres; Av Pág desde arriba llega al checkpoint 1. 435 pruebas (5 nuevas del imán).
- Sin probar: trackpad y táctil reales, arrastrar la barra de scroll (puede pelearse con el imán mientras se sostiene), Safari y Firefox.

## Decisiones
- Disparo al 40 % del tramo entre dos secciones (el texto que entra va por el 60 % del alto de la ventana); de regreso, simétrico.
- Cada tramo dura parecido, unos 3.6 s: la velocidad de crucero se fija al dispararse (distancia / 3.6 s, entre ×1.25 y ×7). De regreso, ×1.6. Arranca suave y frena al llegar, sin pasarse.
- Si a media animación se dispara otro checkpoint (scroll rápido o tecla Fin), el reloj cambia de destino sin salto: no se encolan animaciones.
- La rueda suavizada (`scroll.ts`) no cambia.
- `crearConductor` solo lo usa la portada. El pitch (`MapaPitch`) arma su propio conductor y el acceso no usa ninguno: no cambian.
- Se quitan del conductor las constantes del modelo anterior (`SUELTO_MS`, `SUELTO_ATRAS_MS`, `SEGUIR`, `RESOLVER`); nadie más las importaba.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build      # tsc limpio · 430 pruebas · build ok
node medir.mjs "http://127.0.0.1:3355/?tema=oscuro" <puerto> 1 <rueda|continuo>
./secciones.sh chk 1920 1080 oscuro
```
- Pruebas nuevas del conductor: el scroll no mueve el reloj antes del disparo; al dispararse corre hasta el ancla aunque el scroll se detenga; desde el disparo el reloj recorre lo mismo cuadro a cuadro con muescas, continuo o salto; la velocidad no salta entre cuadros ni al cambiar de destino; cada tramo dura entre 1 y 6 s; Fin llega sin pasarse.
- En el navegador (Brave sin ventana, 1920×1080, sin freno): recorrido completo con rueda, unas 139 muescas abajo y arriba: la animación arranca 4 veces y cambia de sentido 1 (la vuelta); 0 cuadros > 33 ms. Continuo: 0 cuadros > 33 ms en dos de tres corridas (7 en la primera, con la máquina cargada).
- Capturas: cada sección llega a su momento (estado, sí firmado, rechazo, resumen).
- Consola sin errores.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- La sensación (duración de 3.6 s, punto de disparo al 40 %) solo se puede juzgar en un navegador con ventana; se afinan con `CAMINAR.dura` y `DISPARO` en `conductor.ts`.
- Sin medir con CPU ×4.
- Falta desplegar (sesión principal).
