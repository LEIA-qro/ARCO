# k-remix-e3 — remixes de E3 · Cuadrantes ARCO

Ancla: cuatro partes (Acceso, Rectificación, Cancelación, Oposición) unidas por un solo arco. En las cinco se conserva "cuatro partes + un arco". Para que no se lea como el logo de Windows ni como un gráfico de pastel, el arco ya no es una banda encima de cuatro cuadros iguales: es un vano real que rompe la silueta (o un anillo hueco), y no hay sectores circulares. Todo en `currentColor`; el acento va en un solo elemento con `var(--accent, currentColor)` (en 02 y 05). Logotipo ARCO dibujado con trazos propios (A de medio punto con travesaño), salvo en 03, donde las letras son los cuadrantes.

- **01 Cuadrantes depurado** (`01-cuadrantes-depurado`): un bloque partido en cuatro cuyo arco es un vano de medio punto que nace en la línea de impostas (el canal horizontal) y baja hasta el piso; las dos piezas de arriba llevan el arco, las dos de abajo son los pilares. Toma solo de E3. Sale de la silueta cuadrada, se lee a 32 px y funciona como icono de app.
- **02 Cuadrantes que guardan el dato** (`02-cuadrantes-dato`): los cuatro cuadrantes rodean un hueco central con el dato adentro, y el arco sale por encima del bloque y deja caer un solo punto (acento). De B5 toma el dato guardado en el bloque, el arco que sale y el punto único que cae.
- **03 Cuadrantes letra** (`03-cuadrantes-letra`): cada cuadrante es una letra maciza tallada en un bloque: A (pilar con puerta de medio punto), R, C y O. En el iso van 2×2 (AR/CO) y en horizontal en fila, con las mismas cuatro piezas. De C1 toma el peso de las letras y la A como pilar con vano; el arco es esa puerta.
- **04 Cuadrantes en sello** (`04-cuadrantes-sello`): el bloque depurado dentro del doble marco de timbre, y el vano atraviesa los dos marcos por abajo, así el sello queda abierto solo por donde sale la respuesta. De D4 toma el doble marco (rectangular en horizontal, cuadrado redondeado en el iso), la línea divisoria y el aire de trámite oficial.
- **05 Cuadrantes en anillo** (`05-cuadrantes-anillo`): el anillo exterior está partido en cuatro arcos por la misma cruz de canales de los cuadrantes; adentro, un arco de herradura y el vano macizo (acento), con una sola salida abajo. De E4 toma los dos anillos de resguardo, el vano en forma de puerta y la abertura alineada.

**Recomendada: 01 Cuadrantes depurado.** Es la que mejor guarda la idea del ancla con menos piezas: cuatro derechos y un arco que los toca a todos, sin acento y sin detalles finos. A 32 px sigue siendo un bloque con una puerta y no se confunde con Windows. Segunda opción: **04** si se quiere el tono de sello oficial; usa el mismo núcleo, así que pueden convivir (01 para la app y el favicon, 04 para documentos y constancias).

Puntos débiles:
- 01 y 04 pueden leerse como "puerta" o "casa" antes que como cuatro derechos; los cuatro derechos se entienden cuando alguien los explica.
- 02 a 32 px: el dato central desaparece y el bloque queda chico junto al arco; la cruz con círculo al centro recuerda un punto de mira.
- 03: la C y la O también usan curvas, así que el "único arco" (la puerta de la A) es menos evidente; la A con chaflanes puede leerse como casita.
- 04: el marco interior de 6 casi desaparece a 32 px (igual que en D4), y el iso cuadrado con cuatro paneles se acerca a una ventana; el vano que rompe el marco es lo que lo salva.
- 05: el anillo partido puede leerse como mira o como icono de señal/radio.
