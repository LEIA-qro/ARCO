# h-remix-b5 — remixes de B5 · Origen intacto

Ancla: B5 (bloque con el dato adentro; por el arco solo sale un punto). Las cinco conservan esa historia: el cuadrado sólido (el dato) nunca sale de su bloque y lo único que pasa por el arco es el punto, que es el elemento de acento (`fill="var(--accent, currentColor)"`).

Cambio de fondo frente a B5: en el original el arco colgaba en el aire y soltaba el punto hacia abajo, y se leía como lámpara o grifo. Al probar un arco sobre el bloque salía un candado abierto, que es justo lo contrario de lo que queremos decir. La solución fue convertir el arco en un arco de acueducto apoyado en el piso: la pared derecha del bloque es su pilar izquierdo, la otra pata baja al suelo y el punto pasa por debajo del vano, sobre la misma línea de piso. Ya no cuelga nada, así que no gotea, y a la vez se ve el acueducto.

Todo en `currentColor`, sin `<text>`, sin máscaras, trazo mínimo 6, validado con xmllint.

- **01 Origen depurado** (`01-origen-depurado`): la ancla bien dibujada, con bloque de pared gruesa, el dato al centro, un arco de medio punto que nace en la esquina del bloque y el punto apoyado en el piso bajo el vano. Wordmark geométrico con la A en arco y el mismo peso del isotipo.
- **02 Nicho macizo** (`02-nicho-macizo`) · cruce con **C1 Vano**: de C1 toma la masa sólida y el vano de medio punto calado. El bloque es macizo, el dato queda guardado en un nicho con cabeza de arco, el arco es más grueso y el wordmark es pesado, con la A como pilar con puerta.
- **03 Timbre de salida** (`03-timbre-de-salida`) · cruce con **D4 Timbre**: de D4 toma el doble marco de sello de goma y la regla vertical. En el horizontal todo el sello (dato y nombre) es el bloque, y el arco se apoya en su costado: lo único que sale del sello oficial es el punto. El iso es un bloque de doble marco redondeado.
- **04 Cuatro derechos** (`04-cuatro-derechos`) · cruce con **E3 Cuadrantes**: de E3 toma los cuatro cuadrantes A-R-C-O con las diagonales al 78 % de opacidad. El bloque se arma con los cuatro derechos alrededor de un hueco central donde vive el dato. También se lee como la ventana de un edificio.
- **05 Doble rosca** (`05-doble-rosca`) · cruce con **E4 Capas con un vano**: de E4 toma las dos capas concéntricas de resguardo con una sola abertura alineada. Aquí las capas son las dos roscas del arco (como la arquivolta de cantera), así que el punto pasa por un vano doble y no hay otra salida.

**Recomendada: 01 Origen depurado.** Es la más clara de las cinco. Se entiende en un segundo (edificio, arco, algo que sale), se ve el acueducto sin dibujarlo entero, aguanta a 32 px y hasta a 16 px, y el acento ámbar cae justo en el punto que cuenta la historia. Si se busca más presencia de "trámite oficial", la alternativa es **03** en su versión horizontal.

**Puntos débiles:**
- En los horizontales, el arco suelto junto a la A puede leerse como una "n" pegada al nombre. Se amplió el espacio entre isotipo y nombre para evitarlo, pero hay que vigilarlo en tamaños chicos y nunca juntarlos más.
- 03 horizontal: el nombre dentro del sello queda chico (unos 6 px a 32 px de alto). Funciona como sello, no como favicon; para favicon va el iso.
- 04: el hueco del dato y las opacidades se empastan a 16 px. Pierde los cuatro derechos y queda como un bloque con punto.
- 05: a 16 px las dos roscas se juntan en una sola. A 32 px sí se separan.
- 02: el bloque macizo con nicho puede leerse como casita o buzón.
