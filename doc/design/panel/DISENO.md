# Panel de ARCO (`/panel`): diseño

> **Nota (27-nov):** las referencias a "zoom al 150 %" de este documento parten de una línea del blueprint que no tiene sustento (nadie midió la sala ni el proyector). No es un requisito. Lo que sí lo es: que se lea desde el fondo de la sala a 1920×1080 y a 1366×768. Cualquier breakpoint o tamaño justificado con el 150 % queda pendiente de revisar.

Ronda de ideación, 27-nov-2026. Superficie: el producto en sí. Sin maquetas: este documento es la entrega.

Leído en el código de `origin/main` (7447a17), no solo en el checkout local, que va atrás: ya están mezclados el
límite por funcionario y las alertas (#35), el registro firmado 2-de-3 (#34) y mTLS (#37). Todo lo que digo del
backend sale de `common/schemas.py`, `node/app.py`, `node/client.py`, `node/alerts.py`, `node/ratelimit.py`,
`hub/app.py`, `registry/`, `config/` y `data/seed.py` de esa rama.

---

## 0. En una frase

**El panel es una sola herramienta con cuatro puertas (una por rol), y en el centro un mapa de "recintos": cada
dependencia es un recinto amurallado con sus registros adentro que nunca se mueven, y lo único que cruza su arco es
un sobre sellado de ida y un sello firmado de vuelta.**

---

## 1. Lo que el código obliga (y que cambia el diseño)

Antes de dibujar nada, estos hechos del sistema real deciden cómo tiene que funcionar la interfaz. Varios no están
en ningún issue.

1. **El hub nunca ve el "sí" o el "no".** El evento `allow` dice que cruzó una respuesta firmada, no su valor
   (`HubEvent` no trae `result`). Así que el mapa **no puede** pintar "sí" en verde y "no" en ámbar: solo puede
   pintar "cruzó una respuesta firmada". Eso no es una limitación, es el argumento: el que observa la red no sabe
   qué se respondió. El valor solo lo ve la operadora, en su pantalla, porque es la dueña del trámite.
2. **"Fuera de rango" y "no encontrado" son idénticos a propósito.** `predicates.py` devuelve el mismo `False` en
   los dos casos (sin oráculo de existencia, C29). Los botones de demo que pide #25 ("fuera de rango", "no
   encontrado") **deben verse exactamente igual**. La pantalla nunca dice "no existe" ni "no tiene la edad": dice
   "no se pudo confirmar".
3. **Una verificación son tres o cuatro eventos por custodio, sin un id que los agrupe.** Para un solicitante
   elegible llegan: `verify` (SEJUVE) → `query_out` (SEJUVE→RC) → `query_in` con `decision: allow` (RC) →
   `allow` (SEJUVE←RC), y lo mismo para CEA. El `tx_id` une los eventos de un custodio, pero nada une el `verify`
   con sus dos `tx_id`. La respuesta de `/api/verify` sí trae `results[custodio].tx_id`, así que la operadora
   puede correlacionar; el mapa tiene que agrupar por cercanía en el tiempo.
4. **Un rechazo con alerta llega dos veces.** `node/alerts.py` emite un `deny` y además un `incident` con el mismo
   `tx_id` y la misma razón para `RATE_LIMIT`, `POLICY_NO_PURPOSE` y `FOLIO_SUBJECT_MISMATCH`. La interfaz los
   funde en un solo suceso con la marca "alerta"; si no, el jurado ve el ataque a Finanzas contado doble.
5. **El límite de consultas ya es real y es un riesgo para el escenario.** 30 por hora por funcionario, cobrado una
   vez por verificación, compartido entre `/api/verify` y `/api/demo/unauthorized`. Mientras no llegue #16, la
   identidad es fija en el servidor: `sejuve:op:demo`. Consecuencias:
   - Diez ensayos de la demo (3 consultas cada uno) en una hora agotan la cuota y **la demo en vivo falla con 429**.
   - Mostrar el límite en vivo exige 31 consultas del mismo funcionario, y después de eso **todas** las
     verificaciones legítimas quedan bloqueadas una hora. No puede ir dentro de la secuencia de 3 minutos.
6. **Si un custodio no responde, hoy truena todo.** `peers.post` lanza la excepción de httpx, `/api/verify`
   devuelve 500 y se pierde también la respuesta del otro custodio. No se emite evento. El desenlace "dependencia
   que no responde" no existe en el backend.
7. **Un rechazo local no sale del nodo.** `RATE_LIMIT` y `POLICY_NO_PURPOSE` local se registran con
   `direction: local` y el evento `deny` no trae `peer`. En el mapa ese sobre **no debe salir de SEJUVE**: se
   detiene en su propia muralla. Es una diferencia visible e importante ("ni siquiera salió").
8. **El historial del SSE se reenvía completo al reconectar, sin id.** `hub/app.py` manda los últimos 500 eventos
   a cada suscriptor nuevo y no usa el campo `id:` de SSE. Sin dedupe, cada reconexión duplica contadores y
   animaciones; y después de 500 eventos los contadores calculados en el cliente están mal.
9. **El hub solo hace proxy a SEJUVE.** `/api/officer/*` llega a la API local de SEJUVE. La bitácora de Registro
   Civil, CEA o Finanzas no es accesible desde la web, así que la conciliación de dos lados y la vista del DPO de
   otra dependencia no tienen de dónde leer.
10. **El tipo `verify` ya está ocupado.** En `node/app.py`, `kind: "verify"` significa "una operadora inició una
    verificación". Si la verificación de la cadena de la bitácora también usa `verify`, la interfaz no las
    distingue. Hay que acordar razones (`CHAIN_OK`, `CHAIN_BREAK`) o usar `incident` para la ruptura.
11. **No existen todavía:** sesiones y roles (#16), verificación de cadena y conciliación (#17), paquete de
    evidencia (#18), alterar la bitácora en demo, rastreador por seudónimo (#26), estado del nodo para el admin.
    El seudónimo es distinto en cada nodo (llave HMAC por nodo), así que el rastreador no puede buscar "un
    seudónimo": tiene que pedirle a cada nodo que calcule el suyo.

---

## 2. Arquitectura de información por rol

### 2.1 Principio

En producción cada persona trabaja **dentro de su dependencia** y ve solo su nodo (BLUEPRINT §1 fila 13). El panel
se organiza por eso: arriba a la izquierda siempre dice **en qué nodo estás y con qué rol** ("SEJUVE · Operadora de
trámite"), y el menú solo muestra lo que ese rol puede hacer. No hay pantallas con botones deshabilitados "porque no
tienes permiso": lo que no te toca no aparece.

La vista que ve a las cuatro dependencias a la vez es otra cosa y se llama así: **Vista de demostración**. Solo
existe en modo demo, lleva su letrero y no es parte de ningún rol de producción.

La separación de funciones (A.5.3) se lee en el menú: quien consulta no ve la bitácora, quien ve la bitácora no
consulta, quien administra el nodo no ve consultas ni resultados.

### 2.2 Qué ve y hace cada rol

| Rol | Entra a | Ve | Hace | No ve / no hace |
|---|---|---|---|---|
| **Operador(a) de trámite** (SEJUVE) | Verificar | Su formulario, sus verificaciones de hoy, su cuota de la hora, la finalidad asignada con su fundamento | Verificar un solicitante con folio; ver el comprobante firmado; marcar "a revisión documental" | La bitácora, otras personas, las políticas, la red |
| **Supervisor(a) de área** | Equipo | Actividad del equipo: consultas por persona, rechazos, alertas, cuota usada, casos en revisión documental | Revisar alertas de su área y cerrarlas con nota; ver el detalle de un rechazo | Consultar fuera de su finalidad; ver valores de respuestas |
| **Oficial de Protección de Datos (DPO)** | Bitácora | Bitácora completa de su nodo (seudónimos), controles ISO, integridad de la cadena, incidentes, políticas y sus firmas, solicitudes de acceso de ciudadanos | Verificar la cadena; conciliar con la contraparte; generar el Paquete de Evidencia; atender una solicitud ARCO de acceso; ver estado de cofirma de políticas | Consultar a un ciudadano |
| **Admin de nodo** | Nodo | Estado técnico: versión y vigencia de la configuración firmada, firmantes, pares alcanzables, certificados, incidentes técnicos (`CONFIG_*`, `UNKNOWN_NODE`, `BAD_SIGNATURE`) | Refrescar la configuración del registro; ver por qué se rechazó una actualización | Consultas, resultados, finalidades, seudónimos |

### 2.3 Mapa de navegación

Rutas fijas (el sitio es `output: "export"`, sin rutas dinámicas que requieran servidor):

```
/panel                      → redirige a la casa del rol
/panel/entrar               → login (lo diseña la superficie "login"; aquí solo se consume la sesión)

Operador
  /panel/verificar          ★ casa
  /panel/tramites           mis verificaciones de hoy

Supervisor
  /panel/equipo             ★ casa
  /panel/alertas            alertas del área (compartida con DPO, filtrada)

DPO
  /panel/bitacora           ★ casa: feed de auditoría + controles ISO
  /panel/integridad         verificación de cadena, conciliación, testigo
  /panel/incidentes         bitácora de vulneraciones (art. 33)
  /panel/evidencia          Paquete de Evidencia
  /panel/politicas          políticas vigentes, fundamento, firmas
  /panel/solicitudes        solicitudes de acceso ARCO (usa el rastreador)

Admin de nodo
  /panel/nodo               ★ casa: configuración, pares, certificados
  /panel/nodo/incidentes    incidentes técnicos

Solo en modo demo
  /panel/demo               el escenario: Vista de demostración + guion
  /panel/red                el mapa de recintos a pantalla completa
```

Cada vista tiene una casa por rol y como mucho cinco entradas en el menú. La barra lateral es `sidebar` colapsable a
iconos; en el escenario va colapsada.

**Elementos del marco (en todas las vistas):**
- Izquierda arriba: glifo + "ARCO" + nodo y rol actuales.
- Barra superior: estado de conexión con el nodo y con el hub (punto + texto, nunca solo color), y la búsqueda
  (`command`, ⌘K / Ctrl+K): ir a una vista, buscar un `tx_id` o un folio, y en modo demo, correr una escena.
- Menú de usuario (`dropdown-menu`): nombre, rol, "Cerrar sesión". En modo demo, este mismo menú es el **selector de
  rol**, con el letrero "Modo demo: sesiones preautenticadas".
- Bandeja de alertas (campana con conteo) para supervisor y DPO: lo que llega por `sonner` también se queda aquí,
  porque un toast que se va no sirve como evidencia.

---

## 3. La pieza central: cómo se ve que el dato no viaja

Los tres conceptos comparten la regla de oro: **solo metadatos**, y el letrero obligatorio **"Vista de
demostración: solo metadatos"** fijo en la esquina superior izquierda del marco del mapa, en Geist Mono, no se
puede cerrar, sale en capturas y en el proyector. Su `tooltip` dice: "En producción cada dependencia ve solo su
nodo. Este observador recibe finalidad, decisión y controles; nunca CURP, cuentas ni respuestas."

Los tres consumen el mismo flujo: `/events` → normalizador (funde `deny`+`incident` del mismo `tx_id`, separa
historial de vivo, traduce códigos) → cola con ritmo → dibujo.

### Concepto A. Recintos (recomendado)

**Idea:** cada dependencia es un recinto amurallado con sus registros adentro; los registros nunca se mueven, y lo
único que pasa por el arco de la muralla es un sobre sellado de ida y un sello firmado de vuelta.

**Qué muestra.**
- Lienzo SVG en `viewBox` 1600 × 900. SEJUVE a la izquierda (quien pregunta), Registro Civil, CEA y Finanzas a la
  derecha (dueños del dato), apilados. El **Directorio** arriba al centro, pequeño, unido a cada nodo por una línea
  punteada con la etiqueta "llaves y políticas": se ve que **no está en el camino** de las consultas (C34: no hay
  nodo central). El hub no se dibuja: es el observador, y su presencia es el letrero.
- Cada recinto es un rectángulo con muralla gruesa (3 px a escala). Adentro, sus registros como una retícula densa
  y tenue de puntos ("500 actas", "500 cuentas", "predial"), con la cifra en texto. **Esa retícula es estática
  siempre**: es la imagen de "el dato se queda".
- En la muralla que da hacia SEJUVE hay un **arco**: la puerta, dibujada con la misma forma de los tres arcos del
  glifo J1 y su dintel. El arco es donde se aplica la política. Es la marca haciendo su trabajo, no decorando.
- Al pie de cada recinto, una **tira de bitácora**: los últimos 12 eslabones de su cadena como pequeños rectángulos
  unidos. Cada entrada nueva agrega un eslabón.
- En la muralla, un contador por recinto: "Salieron: 14 respuestas · 0 registros".

**Qué se mueve, por tipo de evento** (cada cosa con forma propia además de color, legible en blanco y negro):

| Evento | Movimiento |
|---|---|
| `verify` | El arco de salida de SEJUVE se ilumina un instante (empieza una verificación). |
| `query_out` | Sale de SEJUVE un **sobre**: rectángulo relleno, sin texto, con una muesca de candado. Viaja por la curva hasta el arco del custodio (0.7 s, `ease.out`). El sobre es opaco: el observador no ve qué lleva. |
| `query_in` (allow) | El sobre entra por el arco; una **línea de lectura** barre la retícula **por dentro** y se queda dentro (el predicado se evalúa en casa). Se agrega un eslabón a la tira del custodio. |
| `allow` | Sale del arco un **sello**: círculo con el anillo del glifo. Regresa a SEJUVE y se "estampa" en su bandeja de expedientes (escala 1.15 → 1, `spring.snappy`). Eslabón nuevo en SEJUVE. El sello es igual para un sí que para un no: el observador no distingue. |
| `deny` (en el custodio) | El sobre llega al arco y **cae el dintel**: la barra horizontal del glifo baja y cierra el arco (`ease.inOut`, 0.35 s). El sobre rebota medio paso y queda en contorno. El arco queda en color de bloqueo 2 s con la razón en español ("Sin fundamento legal"). Regresa un **sello hueco** (el rechazo también va firmado). Eslabón nuevo en ambos lados, unidos por un hilo fino de un segundo: mismo `tx_id`, conciliable. Contador del custodio: "0 registros leídos". |
| `deny` local (sin `peer`) | El sobre **no sale**: se detiene contra la muralla interior de SEJUVE y cae su propio dintel. Etiqueta: "Detenido en SEJUVE · Límite de consultas". |
| `attack` | Una etiqueta ámbar "Intento" se pega al sobre que sale a continuación y marca el origen. |
| `incident` | Anillo que se expande una vez desde el recinto (no infinito), y el suceso entra a la bandeja de alertas. |
| `incident` con `peer: registry` | La línea punteada del Directorio a ese nodo parpadea en bloqueo: "Configuración rechazada (1 de 2 firmas). Sigue la versión 1." |
| `CONFIG_NODE_REVOKED` / `UNKNOWN_NODE` | La muralla del nodo pasa a línea punteada gris, etiqueta "Revocado en el directorio"; sus sobres se detienen en el arco del destino. |
| Custodio sin respuesta (falta en backend) | El sobre llega al arco y no pasa nada; a los 5 s se desvanece y la curva queda punteada 3 s: "Sin respuesta · sigue el proceso actual". |
| Cadena rota (falta en backend) | En la tira de bitácora del nodo, el eslabón N se parte en dos, en color de bloqueo, con "seq 87". |

**Cuando llegan muchos eventos juntos.**
- Cola con ritmo: se suelta un evento cada 280 ms, como en la referencia; máximo 12 objetos en vuelo; cada uno se
  quita al terminar (`onComplete`), nada se acumula.
- Si la cola pasa de 20 (una ráfaga de enumeración, un script de ataque), el mapa cambia a **modo resumen**: deja de
  animar objetos sueltos, la curva de esa pareja se engruesa y muestra un contador "×37" que sube con `CountUp`, y el
  arco muestra cuántos detuvo. La lista de texto sigue mostrando cada uno. Vuelve al modo normal cuando la cola se
  vacía.
- El historial que llega al conectar **no se anima**: se aplica de golpe a contadores y tiras de bitácora. Solo lo
  vivo se mueve. (Necesita que el hub distinga historial; ver §9.)

**Por qué es propio de ARCO.** La frase del producto es "el dato nunca sale de su dueño". Aquí eso es geometría: la
retícula de registros es lo único que no se mueve en toda la pantalla, y el arco de la marca es literalmente la
compuerta donde se decide qué pasa. El Directorio fuera del camino responde, sin decirlo, a "¿no es un nodo
central?". Un jurado de finanzas lo entiende en 10 segundos sin saber qué es un JWS; un auditor ve la tira de
bitácora y el hilo de conciliación.

### Concepto B. Partitura

**Idea:** cada dependencia es un carril horizontal de custodia, el tiempo corre de izquierda a derecha, y cada
consulta es una puntada que baja de un carril a otro y regresa: el dato vive en su carril, solo la puntada cruza.

**Qué muestra.** Cinco carriles (Directorio arriba, luego SEJUVE, RC, CEA, Finanzas), cada uno con su nombre fijo a
la izquierda y una banda de fondo que es "su custodia". El borde derecho es "ahora". Es un diagrama de secuencia
vivo, como el que un auditor dibujaría en un pizarrón.

**Qué se mueve.** El carril se desplaza hacia la izquierda con el tiempo. `query_out` traza una puntada vertical de
SEJUVE al carril del custodio con un sobre en la punta; `query_in` pone un punto de decisión en el carril del
custodio; `allow` traza la puntada de regreso con un sello; `deny` termina la puntada en una barra en el carril del
custodio y regresa con sello hueco; un rechazo local es una puntada que no baja. Pasar el cursor por una puntada
resalta todas las de su `tx_id`.

**Muchos eventos.** Es el que mejor aguanta volumen: las puntadas se apilan en el tiempo de forma natural y una
ráfaga se ve como una franja densa (lo cual en sí ya dice "esto es anómalo"). Se puede comprimir la escala de tiempo.

**Por qué es propio de ARCO.** Es la bitácora encadenada dibujada: tiempo, dos lados, mismo `tx_id`. Pero en un
proyector a 150 % las puntadas son delgadas y el jurado no técnico lee "gráfica", no "el dato no se movió". Es mejor
como detalle de una transacción que como pieza central.

### Concepto C. La frontera

**Idea:** una sola línea vertical en el centro es la frontera de custodia; a la izquierda quien pregunta, a la
derecha quienes tienen el dato, y un marcador enorme cuenta lo que cruzó: preguntas selladas, respuestas firmadas y
**registros: 0**.

**Qué muestra.** SEJUVE a la izquierda; RC, CEA y Finanzas a la derecha, cada uno con una barra de "volumen en
custodia" (500 actas) que nunca cambia de nivel. En la línea central, un manifiesto como de aduana con dos
direcciones: "→ preguntas selladas: 12" y "← respuestas sí/no firmadas: 11", y debajo, grande, "Registros que
cruzaron: 0".

**Qué se mueve.** Los objetos van a la línea y la atraviesan; los rechazados se detienen pegados a la línea y se
apilan ahí, visibles como pila roja. Los contadores suben con `CountUp`.

**Muchos eventos.** Fácil: se vuelve un marcador; el movimiento individual se puede apagar y solo suben números.

**Por qué es propio de ARCO.** El cero es el argumento y aquí es protagonista. Pero esconde la topología (que las
consultas van directo de dependencia a dependencia y que el Directorio no está en medio) y pone a SEJUVE contra
"todos", lo que en el pitch puede leerse como "SEJUVE tiene acceso a todo".

### Recomendación

**A. Recintos**, por tres razones: pone la promesa del producto en el espacio (lo quieto es el dato), tiene un lugar
natural para cada tipo de evento real (arco = política, muralla = custodia, tira = bitácora, línea punteada =
directorio fuera del camino), y es el único que se lee a 3 metros en un proyector.

De los otros dos se toma una pieza cada uno, sin mezclar la idea central:
- De **B**, la partitura de una sola transacción vive en el detalle (`sheet`) de una fila de bitácora: los 3–4 pasos
  de ese `tx_id` con sus horas.
- De **C**, el marcador de lo que cruzó es la barra de cifras encima del mapa (§3.1).

### 3.1 Barra de cifras sobre el mapa

Cuatro cifras grandes, en una línea, en Geist con números `tabular`, alineadas a la izquierda, sin tarjetas:

`Documentos copiados 0` · `Datos personales recibidos por SEJUVE 0` · `Consultas bloqueadas 1` · `Alteraciones
detectadas 1` · `Evidencias ISO 47`

Ojo con la del blueprint, "Campos personales transferidos: 0": es atacable, porque la CURP **sí** viaja (cifrada) al
custodio que ya la tiene. "Datos personales recibidos por SEJUVE: 0" es cierto y defendible. Decisión en §10.

### 3.2 Accesibilidad y movimiento reducido

- `<svg role="img">` con `aria-label` que resume el estado ("4 dependencias, 14 respuestas firmadas, 1 consulta
  bloqueada, ningún registro salió").
- A la derecha (o debajo en pantallas angostas), la **lista de sucesos en texto** con `aria-live="polite"`, en
  español: "14:02:11 · SEJUVE → Registro Civil · Verificación de edad · Respuesta firmada · A.5.14 A.8.15". También
  le sirve al público del proyector.
- Con `useReducedMotion()`: nada viaja. La curva se enciende, el arco cambia de estado, el eslabón aparece. Ninguna
  animación es infinita.

---

## 4. El trabajo del operador: verificar a un solicitante

### 4.1 La vista `/panel/verificar`

Dos columnas en escritorio (formulario a la izquierda, resultado a la derecha); una sola columna en pantallas
angostas. Nada de mapa aquí: la operadora no necesita ver la red, necesita saber qué hacer con el trámite.

**Encabezado de la finalidad** (arriba del formulario, siempre visible):
"Finalidad: Programa Juventudes 2026 (SEJUVE-JUVENTUDES-2026)" con su fundamento en texto chico
("LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II") y el enlace al aviso de privacidad (arts. 20–22). Si el rol tiene una
sola finalidad, no hay selector; si tiene varias, `select`. La operadora nunca escribe una finalidad.

**Campos** (validados en el cliente con las mismas expresiones de `schemas.py`, antes de enviar):
- **Folio del trámite**: `SEJ-2026-3f9a1c7e5b2d`, mono, con máscara. Error en línea si no cumple `FOLIO_RE`.
- **CURP**: mono, mayúsculas automáticas, `autocomplete="off"`, nunca en la URL ni en `localStorage`; se borra del
  estado al mostrar el resultado. Después solo se muestra enmascarada: `XXAA05····A1`.
- **Cuenta CEA**: opcional, con la ayuda "El número que viene en el recibo de agua. Si no la trae, la residencia se
  revisa con el comprobante, como hoy."

**"Lo que va a salir"**, debajo de los campos, antes del botón. Es minimización (art. 19) hecha visible y es lo más
propio de ARCO en esta pantalla:

> Registro Civil recibirá **solo la CURP**, cifrada para ellos. Pregunta: ¿tiene entre 18 y 29 años?
> CEA recibirá **solo la cuenta**. Pregunta: ¿está activa en un municipio de Querétaro?
> SEJUVE recibirá **dos respuestas sí/no firmadas**. Ningún documento.

Sale de la política vigente (`subject_fields`, `predicates`), no está escrito a mano.

**Cuota**, junto al botón: "Consultas esta hora: 3 de 30". Pasa a ámbar en 25. (Necesita endpoint, §9.)

**Botón**: "Verificar". Un solo botón, a todo el ancho de la columna.

### 4.2 Mientras consulta

El resultado no es un mensaje único: es **una fila por dependencia**, porque cada una responde por su cuenta y
pueden salir distinto. Cada fila tiene tres pasos pequeños: "Sellada → Enviada → Firmada", que avanzan con los
eventos del SSE de ese `tx_id` (o, si el SSE no está, con la respuesta HTTP). Así la operadora ve que la pregunta
salió cifrada aunque no le importe la criptografía.

### 4.3 Todos los desenlaces

| Desenlace | Qué dice la fila | Color y forma | Qué puede hacer | Origen en el backend |
|---|---|---|---|---|
| **Sí, firmado** | "Confirmado por Registro Civil" · "Firmado 14:02:11 · válido para este trámite hasta 14:12" | Verde con palomita | "Ver comprobante" (`sheet`: emisor, `jti`, `in_reply_to`, `req_hash`, `data_as_of`, firma verificada, compromiso del sujeto) | `results[c].status == "allow"` y `result[k] == true` |
| **No (no confirmado)** | "Registro Civil no pudo confirmar la edad." Debajo, siempre: "**Esto no rechaza la solicitud.** Pide el acta como hoy y marca el caso para revisión documental." | **Ámbar** con un ícono de persona, nunca rojo ni tache | "Marcar para revisión documental" (queda en Mis trámites y en la vista del supervisor) | `allow` con `result[k] == false`. Mismo texto para "no existe" y "fuera de rango" |
| **Dependencia no responde** | "CEA no respondió en 5 s. La residencia se revisa con el comprobante, como hoy." | Gris neutro, reloj | "Reintentar" (avisa que cuenta como otra consulta de la cuota) | **No existe**: hoy es un 500 de todo el `/api/verify` (§9) |
| **Política lo niega** | "Bloqueado: no hay fundamento legal para esa pregunta." Código en mono: `POLICY_NO_PURPOSE`. "Quedó registrado en la bitácora de SEJUVE y de Finanzas." | Rojo con dintel cerrado | "Ver registro" (solo el `tx_id`; la bitácora es del DPO) | `results[c].status == "deny"` o 403 local |
| **Límite excedido** | Reemplaza todo el resultado: "Llegaste al límite de 30 consultas por hora. Podrás volver a consultar en 12 min." Cuenta regresiva desde `Retry-After`. "Tu supervisor fue notificado." | Rojo, formulario deshabilitado | Nada, por diseño. El folio y los datos no se pierden | HTTP 429 + `Retry-After` + `X-ARCO-Tx-Id` |
| **Falta un dato** | "No se consultó a CEA: falta la cuenta." | Gris, guion | Agregar la cuenta y verificar solo esa | `status: "skipped"` |
| **Folio no coincide** (#15) | "Ese folio ya está asociado a otra persona." | Rojo | Revisar el folio | `FOLIO_SUBJECT_MISMATCH` |
| **Error de forma** | En línea, en el campo | Borde de error + texto | Corregir | Validación en cliente / 422 |
| **Sin conexión con el nodo** | Banda arriba del formulario: "No hay conexión con el nodo de SEJUVE. No se envió nada." | Gris | Reintentar | `fetch` falla |

**Resumen del trámite**, arriba de las filas cuando ya respondieron todas:
- Las dos en sí: "Requisitos de edad y residencia confirmados. Sin documentos." (verde)
- Alguna en no o sin respuesta: "1 requisito confirmado, 1 para revisión documental." (ámbar)
- Nunca "Rechazado". Esa palabra no existe en esta pantalla para un "no" (BLUEPRINT §1 fila 12).

### 4.4 Mis trámites (`/panel/tramites`)

Tabla de las verificaciones de hoy de esta persona: hora, folio, resumen, y si quedó para revisión documental. Sin
CURP. Hasta que exista `expedientes_activos` (#15), es memoria de la sesión del navegador (se pierde al recargar);
decirlo en la vista vacía en vez de fingir persistencia.

### 4.5 Estados de la vista

- **Vacío**: el formulario con la sección "Lo que va a salir" ya llena. No hace falta otra ilustración.
- **Cargando la sesión o la política**: `skeleton` en el encabezado de finalidad y en "Lo que va a salir".
- **Política vencida** (la configuración firmada expiró: 503): banda roja "La configuración firmada venció. No se
  puede consultar hasta que el admin del nodo la renueve." El botón no aparece.

---

## 5. Bitácora y evidencia (DPO)

### 5.1 Feed de auditoría (`/panel/bitacora`)

`table` de shadcn, densa, filas de 40 px, ordenada de lo más nuevo a lo más viejo, con inserción en vivo (la fila
nueva entra con `layout` de motion y un fondo que se apaga en `dur.slow`).

Columnas: **Hora** (mono) · **Seq** (mono) · **Dirección** (Salida / Entrada / Local, con flecha) · **Contraparte**
· **Finalidad** · **Decisión** (`badge`: Permitida / Bloqueada / Incidente, con forma además de color) · **Motivo**
(español + código mono: "Sin fundamento legal `POLICY_NO_PURPOSE`") · **Funcionario** (`sejuve:op:7f3a`) ·
**Seudónimo** (`ps:3f9a…` truncado, mono) · **Controles** (`badge` por control, con `tooltip` del nombre: "A.8.15
Registro de eventos") · **Hash** (8 caracteres).

Filtros con `tabs`: Todo · Permitidas · Bloqueadas · Incidentes · Alertas. Búsqueda por `tx_id` o seudónimo con
`command`.

**Detalle** (`sheet` a la derecha al hacer clic en una fila):
- La entrada completa en campos legibles, con `prev` y `hash`.
- **Partitura de ese `tx_id`** (la pieza del concepto B): los pasos de ese intercambio con sus horas.
- **Conciliación de esa fila**: "Registro Civil tiene este `tx_id` · `req_hash` coincide" o la diferencia. (Necesita
  leer la bitácora de la contraparte, §9.)

Fuente: `GET /api/officer/audit` (ya existe, proxy a SEJUVE) para cargar, y el SSE para saber cuándo recargar o
insertar. El SSE no trae la entrada completa (sin `seq`, sin hash), así que una entrada nueva se pide al nodo.

**Panel de controles con evidencia**, a la derecha del feed en escritorio: una lista, no tarjetas. Una línea por
control: "A.5.15 Control de acceso · 31 eventos · último 14:02". Clic filtra el feed. Sale del arreglo `iso[]` de
cada evento.

### 5.2 Integridad (`/panel/integridad`)

Botón principal: **"Verificar cadena"**.

1. Progreso por nodo (`progress`), recorriendo seq 1 → N.
2. Resultado de la cadena como una **cinta de eslabones** (a medida, SVG): todos iguales y en calma si está íntegra
   ("Cadena íntegra: 1–214 · firmas válidas"); si no, el eslabón N partido en rojo y el texto "Ruptura en seq 87: el
   hash no coincide con el anterior. Lo que pasó después de la 87 ya no se puede dar por bueno."
3. **Conciliación** (`table`): `tx_id` presentes en un solo lado o con `req_hash` distinto. "Finanzas registra
   `tx 9f1c…` que SEJUVE ya no tiene."
4. **Testigo externo** (Should, C21): último punto de control atestiguado `(seq, head_hash, hora)` y si la bitácora
   todavía lo contiene.
5. Texto fijo debajo, para Q&A: qué cubre cada mecanismo (cadena y firmas, conciliación, testigo), sin decir
   "inalterable": "Cualquier alteración se detecta".

### 5.3 Incidentes (`/panel/incidentes`)

Es la bitácora de vulneraciones del art. 33. Lista de incidentes (de los eventos `incident` y de
`incidentes.json`): hora, nodo, tipo en español, código, controles, estado (Abierto / Atendido). Detalle con
`sheet`: qué pasó, qué registró cada lado, y para un incidente que implique datos personales, la lista de
seudónimos afectados que da la bitácora (base del aviso del art. 34). "Marcar atendido con nota" es Should y necesita
endpoint.

### 5.4 Paquete de Evidencia (`/panel/evidencia`)

Una vista, no solo un botón, porque el auditor tiene que saber qué va a recibir:

- Lista de los 9 archivos con qué prueba cada uno y qué control soporta: `audit_log.jsonl` (A.8.15) ·
  `chain_verification.json` firmado (A.8.15) · `reconciliation.json` (A.8.15) · `checkpoints.json` (C21) ·
  `policy_snapshot.yaml` con firmas (A.5.15, A.5.31) · `access_review.csv` (A.5.18) · `soa_extract.html` (6.1.3) ·
  `incidentes.json` (art. 33) · `pentest_report.html/.json` (A.8.29).
- Antes de generar, el paquete emite un punto de control y verifica la cadena (C25); se muestra como dos pasos.
- **"Generar Paquete de Evidencia"** → progreso → descarga `evidencia_2026-11-28.zip`, y en pantalla el SHA-256 del
  zip y de cada archivo (mono), para que el auditor lo pueda citar. Enlace "Abrir soa_extract.html" (abre sin
  internet).
- Estado de error honesto: si falta `pentest_report` (lo genera Robótica), la lista lo marca "no incluido" en vez de
  fallar todo.

### 5.5 Políticas (`/panel/politicas`)

Tabla de políticas vigentes del documento firmado: quién pregunta, a quién, para qué, qué pregunta exacta, qué
campos recibe el custodio, fundamento legal, cuota, vigencia y **firmas** ("STI ✓ · DPO SEJUVE ✓ · DPO Registro
Civil pendiente: 2 de 3, válida"). Sin edición: la cofirma es fuera de línea (BLUEPRINT §2.Q3). Es la respuesta en
pantalla a "¿y quién decide qué se puede preguntar?".

---

## 6. Ataques y alertas

Regla: **una alerta se ve en tres lugares a la vez y queda en uno para siempre.** Se ve en el mapa (si está
abierto), en un toast de `sonner` para el rol que le corresponde, y en la bandeja de alertas; queda en la bitácora.
Un `deny` y un `incident` con el mismo `tx_id` son un solo suceso con la marca "alerta".

Color: rojo = algo se bloqueó. Ámbar = algo necesita a una persona (alerta sin atender, revisión documental). Así el
ámbar tiene un trabajo preciso y no es decoración (§10).

| Ataque | Al ocurrir: mapa | Al ocurrir: pantalla del rol | Cómo queda registrado | ¿Va en los 3 min? |
|---|---|---|---|---|
| **Consulta sin fundamento** (SEJUVE pide predial a Finanzas) | Etiqueta "Intento" en el sobre, cae el dintel de Finanzas, regresa sello hueco, hilo de conciliación entre las dos tiras. Finanzas: "0 registros leídos" | Operadora: fila roja "Bloqueado: sin fundamento legal". Supervisor y DPO: toast + bandeja | Entrada `deny` `POLICY_NO_PURPOSE` con `alert: true` en Finanzas, entrada `deny` en SEJUVE, mismo `tx_id`; evento `incident` | Sí |
| **Bitácora alterada** | Nada al alterarla (ese es el punto). Al verificar: el eslabón N de la tira de SEJUVE se parte | DPO: cinta de integridad con ruptura en seq N + conciliación con la diferencia | Resultado firmado de verificación; incidente `CHAIN_BREAK` (falta) | Sí |
| **Límite de consultas** (ráfaga o enumeración) | Modo resumen: "×31" en la salida de SEJUVE; el 31 se detiene contra la muralla de SEJUVE: "no salió" | Operadora: pantalla de límite con cuenta regresiva. Supervisor: alerta "sejuve:op:… llegó a 30 en 4 min" | `deny` local `RATE_LIMIT`, `direction: local`, `alert: true`, sin contraparte | No: bloquea al funcionario de la demo una hora (§1.5). Va en Q&A con otro funcionario |
| **Nodo revocado** | Muralla del nodo punteada y gris, "Revocado en el directorio v2"; sus sobres se detienen en el arco destino | Admin del nodo afectado: banda roja `CONFIG_NODE_REVOKED`. DPO del custodio: incidente `UNKNOWN_NODE` | Incidente en ambos lados | No: Q&A |
| **Configuración con una sola firma** | La línea del Directorio parpadea en bloqueo | Admin: "Se rechazó la actualización (1 de 2 firmas). Sigue la versión 1 hasta 2026-12-04." | Incidente `CONFIG_QUORUM` | No: Q&A |
| **Repetición** (`REPLAY`) | Cae el dintel del custodio, "Repetición detectada" | DPO: incidente | `deny` `REPLAY` | No: Q&A |
| **Certificado ajeno** (TLS) | Nada: muere en el saludo TLS antes de la app (BLUEPRINT §2.Q1). La consola de ataque lo muestra | — | Fuera de la bitácora de la app; va en `pentest_report` | No: Q&A, consola de Pasaye |

---

## 7. Modo demo para el escenario

### 7.1 Cómo convive con el uso real sin parecer juguete

- **Nada es simulado.** El modo demo no inventa eventos: es un guion que llena los campos y oprime los botones
  reales de las pantallas reales, contra los endpoints reales, y el mapa reacciona a los eventos reales del SSE. Si
  algo falla, se ve el error real (y para eso está el video de respaldo).
- **Se nota que es demo, con sobriedad.** Banda delgada arriba en todas las vistas, en marino con texto blanco:
  "Modo demo · datos sintéticos (CURP `XX…`) · sesiones preautenticadas". Sin colores de juguete, sin confeti, sin
  sonidos, sin cursor falso. Cuando el guion oprime un botón, el botón real muestra su estado presionado y su anillo
  de foco; cuando escribe, el texto entra a ritmo humano (25 ms por carácter) y el campo lleva la etiqueta
  "capturado por el guion".
- **Vive en su propia ruta**, `/panel/demo`, que compone las piezas reales (formulario del operador, mapa, feed,
  integridad, evidencia). Las vistas de cada rol no traen botones de demo mezclados. Los escenarios para Q&A están
  en `command` (⌘K → "Escena: límite de consultas").
- **Subtítulo del paso**: abajo, una línea grande con el paso en que va ("2 de 5 · Un funcionario curioso pregunta
  por el predial"), para que el jurado sepa qué mirar aunque no oiga bien.

### 7.2 Disposición del escenario (`/panel/demo`)

- Barra de cifras arriba (§3.1).
- Izquierda 38 %: la pantalla del rol activo (cambia de operadora a "cliente alterado" a DPO según el paso). Su
  nombre y rol, grandes.
- Derecha 62 %: el mapa de recintos con el letrero "Vista de demostración: solo metadatos".
- Abajo: subtítulo del paso y, a la derecha, el control del guion (pausa, siguiente, reiniciar), pequeño.
- La barra lateral colapsada; la lista de sucesos en texto se esconde en el escenario (el subtítulo la sustituye) y
  sigue disponible para lectores de pantalla.

### 7.3 Lectura a 150 % de zoom en proyector

A 150 % una pantalla de 1920 × 1080 se comporta como 1280 × 720. El escenario se diseña y se prueba **a 1280 × 720
CSS**:
- Texto mínimo 16 px; cifras de la barra 40 px; subtítulo 24 px; etiquetas del mapa 20 px a escala del `viewBox`.
- Trazos del mapa de al menos 3 px; sobre y sello de 18 px; arcos de 64 px de alto.
- Nada depende solo del color: sobre (rectángulo), sello (círculo), sello hueco (anillo), dintel cerrado (barra).
- Contraste AA en ambos temas, medido con los tokens de `globals.css`.
- Tema del proyector forzado con `?tema=claro` u `?tema=oscuro` (ya existe). Mi recomendación es claro: los
  proyectores lavan el negro y el negro neutro `#0A0A0B` se vuelve gris sucio. Decisión en §10.

### 7.4 El botón

Un solo botón, "Correr demostración", en `/panel/demo`. Al oprimirlo:
1. Marca el inicio de la sesión de demo (la barra de cifras cuenta "desde las 11:02"; **no borra bitácoras**: borrar
   la bitácora para la demo contradice el producto).
2. Comprueba que los cuatro nodos y el hub respondan; si alguno no, lo dice antes de empezar ("Finanzas no responde:
   la escena 3 no va a funcionar").
3. Corre el guion.

El guion avanza solo con los tiempos de abajo, y el clicker del presentador (→ / espacio / PageDown, como el pitch)
adelanta al siguiente paso si el discurso va más rápido. Nunca retrocede sobre algo ya enviado.

### 7.5 La secuencia, paso a paso, con tiempos

Alineada con el guion de BLUEPRINT §5. Tiempos desde que empieza el pitch. Del 0:00 al 1:10 la pantalla la tiene el
pitch (`/pitch`); el panel entra en 1:10. Si el equipo decide que el panel esté en pantalla los 3 minutos, el
estado de 0:00–1:10 es el mapa quieto con las cifras en cero (§10).

| Tiempo | Paso | Rol en pantalla | Qué hace el guion | Qué se ve | Qué dice el presentador |
|---|---|---|---|---|---|
| 1:10 | — | — | El pitch cambia al panel (`/panel/demo`, ya cargado y conectado) | Mapa quieto, cuatro recintos, retículas llenas, cifras en 0 | "Estas son cuatro dependencias corriendo en nuestras laptops, sin internet." |
| 1:14 | **1. Elegible** | Operadora de trámite · SEJUVE | Escribe folio `SEJ-2026-…`, CURP `XXAA050312HQTXXXA1`, cuenta `100200300` (≈2.5 s en total) | "Lo que va a salir" ya está visible | "La funcionaria de SEJUVE captura el folio…" |
| 1:18 | | | Oprime "Verificar" | Salen dos sobres, a RC y a CEA; la línea de lectura barre **dentro** de cada recinto | "…la pregunta viaja cifrada a Registro Civil y a la CEA…" |
| 1:20 | | | — | Regresan dos sellos y se estampan en SEJUVE. Filas: "Confirmado" × 2. Resumen verde. "Documentos copiados 0" late una vez | "Cumple. Documentos copiados: cero." |
| 1:30 | **2. Sin fundamento** | Cambia a "Cliente alterado · SEJUVE" (rótulo ámbar "Intento") | Oprime "Consultar predial a Finanzas" (`/api/demo/unauthorized`) | Sobre con etiqueta "Intento" a Finanzas; cae el dintel; regresa sello hueco; hilo de conciliación entre las tiras de SEJUVE y Finanzas. Toast "Finanzas bloqueó una consulta sin fundamento · A.5.15". "Consultas bloqueadas 1" | "Ahora, un funcionario curioso pregunta a Finanzas si esta persona debe predial. Bloqueado: SEJUVE no tiene fundamento legal, y quedó registrado en ambas bitácoras." |
| 1:48 | **3. Bitácora alterada** | Cambia a "Oficial de Protección de Datos · SEJUVE", vista de integridad | Llama al endpoint de demo que borra la entrada del rechazo en la bitácora de SEJUVE | **Nada cambia en el mapa.** Subtítulo: "Alguien borró ese registro directamente en la base." | "¿Y si alguien borra ese registro?" |
| 1:54 | | | Oprime "Verificar cadena" | Barrido por la cinta de eslabones; el eslabón se parte en rojo: "Ruptura en seq 87". Conciliación: "Finanzas registra `tx 9f1c…` que SEJUVE ya no tiene". En el mapa se parte el eslabón de la tira de SEJUVE. "Alteraciones detectadas 1" | "La cadena se rompe, la bitácora de la otra dependencia no coincide, y lo detectamos." |
| 2:10 | **4. Evidencia** | DPO · SEJUVE, vista de evidencia | — | Lista de controles con evidencia de esta sesión (A.5.14, A.5.15, A.8.15, A.8.24…) | "Cada consulta genera evidencia de operación para ISO 27001…" |
| 2:22 | | | Oprime "Generar Paquete de Evidencia" | Dos pasos (punto de control, verificación) y la lista de 9 archivos con su SHA-256. No se abre el zip | "…y lo exporta con un botón." |
| 2:35 | **5. Cierre** | — | Regresa a la vista completa del mapa | Mapa con sus cuatro recintos, retículas intactas, cifras finales grandes: 0 · 0 · 1 · 1 · N | "Es software libre… ARCO: verificar sin copiar." |
| 3:00 | — | — | Fin; el panel queda quieto | Igual | — |

Paso opcional (apagado por defecto, para Q&A o si sobra tiempo), entre 1 y 2, 10 s: **"No confirmado"** con
`XXAB900101MQTXXXA2`: la fila ámbar "Esto no rechaza la solicitud" responde a "¿un `false` rechaza a un joven?". Y
justo después `XXAC060606HQTXXXA3` (no existe) para mostrar que se ve idéntico: no hay oráculo.

**Escenas para Q&A** (en `command`, cada una independiente, con su propio funcionario de demo para no quemar la
cuota del principal): límite de consultas · nodo revocado · configuración con una firma · repetición · custodio
apagado · no confirmado vs. no existe · rastreador ciudadano.

---

## 8. Rastreador ciudadano y "Hoy vs. con ARCO"

### 8.1 Rastreador "¿Quién consultó mis datos?" (#26)

**Dónde vive: en su propia ruta pública, `/consultas`, fuera del panel**, con un marco mínimo (logo, título, un
campo). Y el mismo componente se usa dentro del panel en `/panel/solicitudes`, donde el DPO atiende una solicitud de
acceso que un ciudadano hizo en ventanilla.

Por qué ahí:
- El ciudadano no es usuario del panel: no tiene rol ni sesión de funcionario, y meterlo en el menú confunde los
  permisos que el resto del panel se cuida de separar.
- No va en el inicio porque el inicio explica el producto; el rastreador es el producto sirviéndole a otra persona.
- No va en el pitch como pantalla propia: en el cierre ("cada ciudadano puede ver quién consultó sus datos") el pitch
  puede mostrar `/consultas` con la CURP de la demo, en vivo, en 5 s.

Qué muestra por consulta: fecha y hora, dependencia que preguntó, a quién le preguntó, finalidad en español,
fundamento legal, y si fue **permitida o bloqueada**. Mostrar también los intentos bloqueados es lealtad (art. 13):
"El 28-nov a las 11:03, SEJUVE intentó preguntar a Finanzas si tienes adeudos, sin fundamento. Se bloqueó y quedó
registrado." El tema se dice con el mismo detalle en permitidas y bloqueadas, con etiquetas de una lista cerrada (#76). Eso es lo que hace que la persona confíe. No muestra el valor de la respuesta ni el
funcionario (decisión en §10).

En producción necesita identificar al ciudadano (Llave Qro, e.firma) y CAPTCHA (C32); en la demo, la CURP sintética.
La CURP se manda por POST, nunca en la URL.

### 8.2 "Hoy vs. con ARCO"

**Dónde vive: en el pitch y en el inicio. No en el panel.** #25 lo pide como pestaña de la pantalla del funcionario;
recomiendo no hacerlo:
- Es un argumento para el jurado, no una herramienta para la operadora. Una pestaña de comparación en la pantalla de
  trabajo hace que todo el panel se lea como demo.
- El panel ya dice "con ARCO" con datos vivos: la barra de cifras (0 documentos, 0 datos personales recibidos) y
  "Lo que va a salir". La versión "hoy" (PDFs que se multiplican en cuatro carpetas) es narrativa, y la narrativa es
  del pitch.
- En el pitch es una escena de beats (0:25–0:50, el problema) que termina en el mapa de recintos: la misma pieza,
  así que la transición del pitch al panel en 1:10 se siente continua.

---

## 9. Cómo se construye con el stack real

### 9.1 Componentes de shadcn

Ya instalados: `button`, `card`, `badge`, `table`, `input`, `select`, `dialog`, `sheet`, `tabs`, `sonner`, `chart`,
`progress`, `separator`, `tooltip`.

Hay que agregar (`npx shadcn@4.23.1 add …`): `sidebar`, `command`, `dropdown-menu`, `skeleton`, `alert`, `label`,
`field`, `input-otp` (TOTP, para la superficie de login), `scroll-area`, `kbd`, `empty`, `spinner`,
`toggle-group`, `popover`, `breadcrumb`.

Recordatorio de `STACK.md`: Base UI usa la prop `render` donde Radix usaba `asChild`.

| Vista | shadcn | A medida | motion |
|---|---|---|---|
| Marco del panel | `sidebar`, `dropdown-menu` (usuario y selector de rol en demo), `command` (⌘K), `breadcrumb`, `tooltip`, `sonner` | `<NodeRoleTag>` (nodo + rol), `<ConnectionDot>` (nodo y hub) | `dur.fast` en hover y foco |
| Verificar | `field`, `label`, `input`, `select` (finalidad si hay varias), `button`, `alert` (cuota, política vencida, sin conexión), `sheet` (comprobante), `progress` (cuota), `skeleton` | `<PurposeHeader>`, `<OutboundPreview>` ("Lo que va a salir"), `<CustodianResultRow>` (tres pasos + desenlace), `<TramiteSummary>`, máscaras de folio y CURP | `AnimatePresence` en las filas, `ease.inOut` en los cambios de estado, `spring.snappy` en la palomita |
| Mis trámites | `table`, `badge`, `empty` | — | — |
| Equipo (supervisor) | `table`, `badge`, `chart` (consultas por persona por hora, barras), `tabs`, `sheet` | — | `CountUp` en totales |
| Bitácora | `table`, `tabs`, `badge`, `tooltip`, `sheet`, `command`, `scroll-area` | `<IsoControlList>`, `<TxScore>` (partitura de un `tx_id`) | `layout` en filas nuevas, fondo que se apaga en `dur.slow` |
| Integridad | `button`, `progress`, `table`, `alert` | `<ChainRibbon>` (cinta de eslabones, SVG) | barrido con `animate()`, ruptura con `spring.snappy` |
| Incidentes | `table`, `badge`, `sheet` | — | — |
| Evidencia | `dialog` (confirmación), `progress`, `table` (archivos y SHA-256), `button` | — | `RevealGroup` + `RevealItem` para la lista de archivos al terminar |
| Políticas | `table`, `badge`, `tooltip` | `<SignatureTally>` (2 de 3) | — |
| Nodo (admin) | `table`, `badge`, `alert`, `button` | — | — |
| Red / Demo | `kbd` (atajos del guion), `toggle-group` (velocidad), `sonner` | `<RecintosMap>`, `<KpiStrip>`, `<StepCaption>`, `<DemoDirector>`, `<DemoBanner>` | `CountUp` (cifras), `animate()` + `getPointAtLength` (viaje), `ACTION_GAP` entre acciones del guion, `useReducedMotion` |
| Rastreador | `field`, `input`, `button`, `table`, `empty`, `alert` | `<AccessTimeline>` | `Reveal` al mostrar resultados |

### 9.2 Las piezas a medida que importan

- **`useHubEvents()`**: abre el `EventSource` en un `useEffect`, normaliza (funde `deny`+`incident` por `tx_id`,
  separa historial de vivo, deduplica por id cuando el hub lo mande), traduce códigos con un diccionario único y
  expone `{events, stats, status}`. `status` alimenta `<ConnectionDot>` y el estado "sin conexión" de todas las vistas.
- **`usePacedQueue()`**: la cola con ritmo de 280 ms, tope de 12 en vuelo, cambio a modo resumen sobre 20.
- **`<RecintosMap driver=…>`**: SVG en `viewBox` fijo con coordenadas escritas a mano (son 5 nodos). Estado del nodo y
  del arco en atributos `data-state`, pintados por CSS con los tokens (patrón de la referencia). Acepta tres
  conductores: `live` (SSE, panel), `scripted` (progreso de beats, pitch), `ambient` (máquina acotada sin datos,
  inicio, `aria-hidden` + `inert`). Así una sola pieza sirve a las tres superficies.
- **`<DemoDirector>`**: un guion declarativo `[{ id, caption, role, actions: [type | press | call | wait], hold }]`
  con como mucho dos temporizadores vivos. Las acciones llaman a los mismos manejadores que los botones reales.
- **`codes.ts`**: diccionario `DenyCode` / `incident.reason` → texto en español, gravedad y control ISO. Lo comparten
  el panel, el rastreador y el pitch.

### 9.3 Qué comparte con las otras superficies

Tokens de `globals.css`, `motion.ts`, la marca (el arco del glifo J1 es la puerta del mapa), `<RecintosMap>` (inicio
en modo `ambient`, pitch en modo `scripted`), `codes.ts`, `<KpiStrip>` y `CountUp`. La superficie de login consume
la misma sesión que el panel.

### 9.4 Qué falta en el backend

| Falta | Para qué vista | Qué debería hacer | Dueño (WORKPLAN) |
|---|---|---|---|
| Sesión, login y roles | Todas | `POST /api/session/login`, `POST /api/session/totp`, `GET /api/session` → `{node, role, officer_ref, purposes}`, `POST /api/session/logout`; bloqueo 5×5 min con `Retry-After`. `officer_ref` sale de la sesión | Alondra (#16) |
| Sesiones de demo por rol | Demo | `POST /api/demo/session {role}` que devuelve una sesión preautenticada; un funcionario de demo distinto por escena para no compartir cuota | Alondra (#16) |
| Cuota visible | Verificar, Equipo | `GET /api/officer/quota` → `{used, limit, retry_after}` (el limitador ya lo sabe) | Alondra (#14 ya cerrado; es una línea más) |
| Reinicio de cuota en demo | Demo, ensayos | Solo con bandera de demo: reiniciar el limitador sin tocar la bitácora. Sin esto, los ensayos tumban la demo | Alondra |
| Custodio que no responde | Verificar, mapa | En `/api/verify`, capturar el error por custodio → `{status: "unavailable"}` y emitir `incident` con razón `PEER_UNAVAILABLE` (la razón es texto libre: no toca el contrato congelado) | Alondra (`node/app.py`) con Pasaye (`peers.py`) |
| Verificar cadena + conciliación | Integridad, demo | `POST /api/audit/verify` → `{chain: {ok, checked, break_at}, signatures, reconciliation: [...], checkpoint}`; emite `CHAIN_OK` o `CHAIN_BREAK` | Perea (#17) |
| Alterar la bitácora en demo | Demo paso 3 | `POST /api/demo/tamper {node, tx_id}`: modifica o borra de verdad la fila en SQLite. Tiene que ser real | Perea (#17), con Pasaye si lo empaqueta con los scripts de ataque (#22) |
| Paquete de Evidencia | Evidencia | `POST /api/evidence` → zip, y `GET /api/evidence/manifest` → archivos con SHA-256 y si están | Perea (#18); `pentest_report` de Pasaye (#22) |
| Incidentes | Incidentes | `GET /api/incidents` (lee `incidentes.json`) | Perea |
| Bitácora de otros nodos | Integridad, detalle de conciliación | Proxy del hub a la API local de cada nodo, `GET /api/node/{id}/audit`, **solo en modo demo** (en producción cada DPO ve su nodo) | Felipe (hub) |
| Historial vs. vivo en el SSE | Mapa, cifras | Campo `id:` en cada mensaje SSE y `event: history` / `event: live`, o `GET /api/events/history` aparte | Felipe (hub) |
| Cifras que no se rompen a los 500 | Barra de cifras | `GET /api/stats` con contadores del hub desde el inicio de la sesión de demo; `POST /api/demo/start` marca ese inicio | Felipe (hub) |
| Correlación de una verificación | Mapa | Agrupar los `tx_id` de un mismo `verify`. Sin cambiar el contrato se hace por cercanía en el tiempo; si se quiere exacto, un campo opcional en `HubEvent` (contrato congelado: hay que avisar) | Alondra decide |
| Rastreador | `/consultas`, Solicitudes | `POST /api/citizen/lookup {curp}`: cada nodo calcula **su** seudónimo con su llave y filtra su bitácora; el hub junta. Devuelve fecha, dependencias, finalidad, fundamento, decisión | Alondra (#26 lo dice) |
| Políticas y registro | Políticas, Nodo | `GET /api/policies` (de la configuración verificada, con firmantes) y `GET /api/registry/status` → `{version, issued_at, expires_at, signers}` | Alondra (#13) |
| Estado del nodo | Nodo | `GET /api/node/status` → pares alcanzables, vencimiento de certificados | Pasaye (#20) |
| Cabeceras de seguridad compatibles | Todas | La CSP de #21 tiene que permitir el `EventSource` del mismo origen y los scripts en línea que mete el export estático de Next (o usar hashes) | Pasaye (#21) |
| Expedientes | Mis trámites, folio | `expedientes_activos`: folio ↔ ciudadano, comprobante guardado, marca de revisión documental | Alondra (#15, Should) |

---

## 10. Decisiones que necesita tomar Felipe

1. **Concepto del mapa.** Recomiendo A (Recintos). B queda como detalle de transacción y C como barra de cifras.
2. **Ámbar.** Propongo usarlo solo para "necesita a una persona": no confirmado → revisión documental, alerta sin
   atender, el rótulo "Intento". Nunca para éxito ni para bloqueo. Si no se acepta, el "no confirmado" queda en gris y
   se pierde la diferencia entre "no pasó nada" y "alguien tiene que actuar".
3. **Tema en el proyector.** Recomiendo claro (`?tema=claro`). Probarlo en el proyector real antes de M2.
4. **Texto de las cifras.** Cambiar "Campos personales transferidos: 0" por "Datos personales recibidos por SEJUVE:
   0", porque la CURP sí viaja (cifrada) al custodio y un auditor lo puede señalar.
5. **Ritmo del guion.** Automático con tiempos y el clicker adelanta (recomendado), o completamente automático.
6. **¿Entra "no confirmado" en los 3 minutos?** Es la mejor respuesta a "un `false` rechaza a un joven", pero cuesta
   10 s. Recomiendo dejarlo fuera y tenerlo listo para Q&A.
7. **"Hoy vs. con ARCO"** fuera del panel (pitch e inicio), contra lo que dice #25. Hay que avisarle al equipo.
8. **Rastreador**: ruta pública `/consultas`; ¿muestra los intentos bloqueados? (recomiendo sí); ¿muestra al
   funcionario? (recomiendo no, solo la dependencia).
9. **Cuota en la demo**: funcionario de demo distinto por escena o endpoint de reinicio. Sin una de las dos, los
   ensayos tumban la demo. Hay que pedírselo a Alondra ya.
10. **Alteración real**: el paso 3 tiene que alterar de verdad la SQLite. Confirmar con Perea que el endpoint es
    real y que la verificación lo detecta.
11. **¿El panel está en pantalla los 3 minutos o solo de 1:10 a 2:35?** Depende de cómo se arme el pitch; hay que
    acordarlo con quien diseña `/pitch`.
12. **Vista de mi nodo en producción.** ¿Hay un mapa de recintos "solo mi dependencia y con quién hablo" para el DPO
    en producción? Propongo que sí, como la misma pieza filtrada; la vista de las cuatro solo existe en demo.

## 11. Lo que no pude resolver

- **Revisión documental.** El "no" manda a revisión manual, pero no hay dónde registrar que se revisó ni quién. Hoy
  el panel solo puede marcarlo en la memoria de la sesión. Sin #15 no hay persistencia.
- **Supervisor con datos reales.** Con una sola identidad de demo (`sejuve:op:demo`), la vista de equipo tiene una
  persona. Para que tenga sentido hacen falta varias sesiones de #16.
- **Revisión de accesos (A.5.18)** (`access_review.csv`): necesita historial de sesiones y roles que no existe.
- **Acciones del admin** (rotar certificados, revocar un nodo): no hay API; solo puedo mostrar estado.
- **Correlación exacta** de una verificación con sus consultas en el mapa sin tocar el contrato congelado: por tiempo
  funciona en la demo, pero con tráfico concurrente puede agrupar mal.
- **CSP contra el export estático de Next**: no verifiqué qué scripts en línea genera el build de Next 16.4; si #21
  pone una CSP estricta, la web puede no cargar. Hay que probarlo con Pasaye.
- **Contraste exacto** de los estados sobre el negro `#0A0A0B` y sobre el gris del proyector: no lo medí; está en
  `doc/brand/PALETA.md` para los pares básicos, pero no para el ámbar sobre las tarjetas `#131315`.
