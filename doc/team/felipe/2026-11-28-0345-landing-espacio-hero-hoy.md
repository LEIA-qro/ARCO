# Landing: menos espacio entre el hero y "Cada trámite pide tus documentos otra vez"

- **Persona:** Felipe Pacheco Zamorano
- **Fecha:** 2026-11-28 03:45
- **Issue / PR:** sin issue / (rama `cs/pulido-landing-espaciado`)
- **Archivos:** `web/src/components/inicio/inicio.tsx`

## Qué cambió
Felipe: entre el hero y la segunda sección quedaba demasiado espacio, y como el mapa ya no se anima en ese tramo (las dos secciones anclan el mismo instante del guion) no hacía falta ese recorrido. En escritorio, la sección "Hoy" ya no tiene alto mínimo de 120 % de pantalla ni centra su contenido: empieza casi pegada al final del hero. A 1920×1080 el hueco entre los botones del hero y el titular de "Hoy" baja de unos 650 px a unos 310 px.

## Decisiones
- Solo cambia la sección "Hoy" y solo desde 1024 px de ancho. En celular el hero ya deja el texto en la mitad de abajo y el hueco era chico: se queda igual.
- El hero sigue centrado en la primera pantalla; "Lo que deja" y "Cierre" conservan su espacio (ahí el mapa sí viene de moverse).
- No se toca el mapa ni el conductor.

## Cómo se probó
```
cd web && npx tsc --noEmit && npm test && npm run build      # tsc limpio · 430 pruebas · build ok
./tira.sh esp/antes-1920 1920 1080; ./tira.sh esp/despues-1920 1920 1080; ./tira.sh esp/despues-1366 1366 768
```
Tiras de capturas del tramo hero → Hoy (scroll a 0, 0.5, 1 y 1.5 pantallas) antes y después, a 1920×1080 y 1366×768: el titular de "Hoy" entra antes y no queda una pantalla casi vacía entre las dos. Consola sin errores.

## Evidencia ISO / ley
No aplica.

## Para el pitch / Q&A
No aplica.

## Pendiente
- La cifra 12.6 usa `NumberTicker`, que tarda varios segundos en asentarse: a los 2.5 s de entrar en pantalla todavía marca 12.4. Conviene acortarlo para que no se lea una cifra que no es.
- Falta desplegar (sesión principal).
