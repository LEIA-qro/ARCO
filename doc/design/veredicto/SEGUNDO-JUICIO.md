**Veredicto: B · Partitura (`e2-panel`) es la base.** La limpieza cerró la ventaja visual de A; lo que le sigue sobrando a B se arregla en unas horas, y lo que le falta a A en roles es reescribir su base.

# Segundo juicio: A (Piedra) contra B (Partitura), ya limpias

- A = `arco-wt/e1-panel` @ `92d6d22`, servida en :3301. B = `arco-wt/e2-panel` @ `cf13a38`, servida en :3302.
- **Ojo:** mientras juzgaba, `e2-panel` avanzó a `486686d` (rama `cs/ui-panel-base`, con un merge de main y una nota "base del panel y del acceso"). Entre `cf13a38` y `HEAD` no cambió nada en `components/panel/`; sí cambió `lib/arco/labels`: "póliza" pasó a "política". Hacia las 19:46, :3302 devolvió un 404 pasajero, señal de que se reconstruyó a media captura. Repetí la que salió rota.
- Capturas en `/private/tmp/claude-502/-Volumes-Nuevo-vol-Trabajo-Proyectos-hackaton-cripto-2026/e3b2f566-f31f-4fab-9cf1-76a3354da615/scratchpad/segundo-juicio/`, con nombre `<A|B>-<vista>-<ancho>.png`: 98 capturas, todas las vistas a 1366×768 y 1920×1080, en oscuro (el tema por defecto del sistema) y con versiones `-claro` donde importa.
- **Desvío de método:** el comando pedido (`--screenshot` con `--virtual-time-budget`) no terminó en ninguna de las dos: el flujo de eventos en vivo no deja que se agote el tiempo virtual y `timeout 40` lo mató sin PNG. Usé el mismo Brave sin ventana, manejado por CDP (`scratchpad/foto-cdp.mjs`), con 7 s de espera real (14 s en los pasos de la demo). No usé el navegador integrado.

## Notas (1–5)

| Eje | A | B | Evidencia clave |
|---|:-:|:-:|---|
| Limpieza / texto que sobra | **4** | 3 | B todavía pone pastillas ISO por fila y códigos crudos (`POLICY_NO_PURPOSE`, `C21`) en bitácora, alertas e incidentes (`B-bitacora-1366b.png`, `B-alertas-1366.png`, `B-evidencia-listo-1366.png`). A ya los quitó (`A-bitacora-1366.png`, `A-alertas-1366.png`). |
| Jerarquía / lectura desde el fondo | 4 | 4 | Las dos ponen el título en la barra superior y un veredicto en banda. B lo escribe más grande (`B-verificar-si-1366.png`). |
| Tarea principal sin bajar | **5** | 4 | Verificar cabe en las dos a 1366 y 1920: **ya no hay diferencia**. La bitácora de B sigue desbordando a 1366 (Hash cortado, buscador truncado). |
| Consistencia / shadcn | 4 | 4 | Mismos 40 componentes de `ui/`. B es más uniforme; A mezcla estilos de pastilla. |
| Defectos visibles | 3 | 2 | **A:** texto de conciliación cortado (`A-integridad-rota-1366.png`); "2 detenidas" contra 1 bloqueada; en reposo, KPIs en 0 con historial en el mapa (`A-demo-1920.png`); "A.5.24" sin nombre. **B:** fila fantasma o en blanco en la bitácora en vivo (aparece en 3 de 3 capturas); "Intento" cortado y rótulos encima de los carriles (`B-red-1920.png`); KPIs con 1 bloqueada y 118 "evidencias" antes de empezar (`B-demo-1920.png`); cuota que arranca en 3. |
| Honestidad en pantalla | 3 | 3 | Ver abajo. Empate: B corrigió lo peor; A conserva sus propias afirmaciones falsas. |
| Camino a la matriz y a sesiones | 2 | **4** | Ver abajo. |
| Escenario de demo | 3 | **4** | B: frase de paso grande, ataque contado con honestidad y un paso 3 muy claro (`B-demo-paso3-oscuro-1920.png`). A: mapa claro, pero letra chica y cifras que no cuadran. |
| **Suma** | 28 | 28 | El empate se rompe por el costo de llegar a la meta (roles y sesiones), no por la pantalla. |

### Honestidad, verificada en código

- **B corrigió de verdad:** `chain_verification.json` ahora trae `sha256` y `signature: null` (`evidencia/evidence.tsx:43`). Ya no hay `ed25519:` falso. `policy_snapshot` lista a `pending: [dpo_registro_civil]` (`:46`). El admin ve "DPO RC pendiente" (`roles/admin-views.tsx:38`). El ataque dice "Consulta rechazada · Finanzas no la contestó" (`demo/demo-stage.tsx:369`). Un comprobante simulado dice "simulada: sin firma real" (`verificar/verify-view.tsx:262`). "Tu supervisora fue notificada" ya no está.
- **B sigue inventando:**
  - "vence en {90−i·7} días" y "Alcanzable: sí" (`roles/admin-views.tsx:65`). La limpieza **borró** el aviso "Datos de la simulación / falta GET /api/node/status", así que ahora el dato inventado sale sin aviso (`B-nodo-1366.png`).
  - `quotaUsed: 3` inicial (`lib/panel-state.ts:87`).
  - "Resultado firmado de recorrer la cadena" para un archivo sin firma (`B-evidencia-listo-1366.png`).
  - "No se leyó ningún dato personal" en la ficha de la alerta (`roles/oversight-views.tsx:235`).
- **A tiene sus equivalentes:**
  - El comprobante dice "Verificada por el nodo de SEJUVE al recibirla (Ed25519)" también en el simulador, donde el JWS es `hexId` aleatorio (`views/verify.tsx:937`, `lib/sim.ts:253`).
  - "Verificación firmada de la cadena" sin firma (`views/evidence.tsx:32`).
  - `reconciliation.json = {node, checked: N}`, que no concilia nada (`:96`).
  - "Bloqueado por política: no se consultó ningún dato" y "Finanzas no leyó ningún registro" (`A-verificar-bloqueado-1366.png`). La CURP sí viajó sellada.
  - La DPO captura la CURP en "Solicitudes ARCO".
- **Comunes:** "Datos personales recibidos por SEJUVE: 0", "Evidencias ISO: N" (cuenta etiquetas) y "predial".

### Roles y sesiones, releído

- **A** (`shell.tsx:297-302`): abrir la URL de otro rol **te cambia de rol en silencio**. La captura `A-guarda-op-en-bitacora-1366.png` pide `?rol=operador` en `/panel/bitacora/` y aparece como "Marta Ríos · DPO". `routeOwner` da un solo dueño por ruta (`lib/model.ts:87`). `demo` es fijo. Contra el backend del #58, que responde 401/403, esto deja a la interfaz fingiendo roles.
- **B** (`shell/role-guard.tsx`, `lib/roles.ts:102-109`): tiene una guarda real (`B-guarda-op-en-bitacora-1366.png`). `rolesForPath` devuelve **una lista** de roles. El modo demo se puede apagar (`?demo=0`) y bloquea `/panel/demo` y `/panel/red`. El rol entra por un solo punto (`hydratePanelState`), donde se conecta `GET /api/auth/session`. Defectos: el nodo está fijado en el tipo (`nodo: "sejuve"`) y Alertas para DPO es un parche (`roles.ts:107`).

## Por qué B, en 5 puntos

1. La razón que hizo ganar a A en el primer juicio (Verificar no cabía en B) **ya no existe**: B cabe a 1366 y a 1920 en los cuatro estados (`B-verificar-*-1366.png`).
2. Lo que le sobra a B está en **tres tablas** (quitar la columna Controles y los códigos crudos en bitácora, alertas e incidentes). Es trabajo de horas. Lo que le falta a A es su **modelo de roles** (guarda, rutas con varios roles, modo demo apagable). Es reescribir la base.
3. B está preparada para el backend del #58: un solo punto de entrada del rol y una guarda que dice "esta vista no es tuya" en vez de fingir.
4. B ya corrigió las afirmaciones criptográficas falsas de su versión (firma, firmantes, ataque). A conserva un "Verificada (Ed25519)" sobre un JWS aleatorio, que ante un hacker ético es igual de grave.
5. El escenario de B se lee mejor desde lejos y cuenta el ataque con honestidad.

## Qué trasplantar de A a B

- La **bitácora de A** (`views/audit.tsx`): sin columna Controles, con el Hash visible y el contador "26 de 26". Cabe a 1366.
- **Alertas e incidentes de A**: frase legible, sin código ni ISO, con "Cerrar con nota".
- **Políticas de A**: el quórum por custodio con "pendiente" (`views/policies.tsx`, `lib/model.ts` `firmas`). Es la semilla de la vista del firmante (R7).
- **Nodo de A**: cifras sin inventar (v1, vence, 2 de 3, incidentes). Sustituye a la tabla de certificados inventada de B.
- El envoltorio `reasonLabel`→"política" de A (`lib/model.ts:209-211`) mientras `lib/arco` no se actualice.
- Del escenario de A: el control con clicker (→, espacio, AvPág) y el texto previo "Finanzas recibiría la CURP…" (`views/verify.tsx:570`).

## 5 arreglos más urgentes de B

1. **Nodo:** quitar "vence en N días" y "Alcanzable: sí", o volver a avisar que son datos simulados (`roles/admin-views.tsx:52-67`).
2. **Bitácora, alertas, incidentes:** quitar la columna Controles y el código crudo, y que quepa a 1366. Arreglar la fila fantasma de la animación de entrada.
3. **Cuota:** que arranque en 0 en el simulador y que diga "el nodo aún no expone la cuota" con el hub (`lib/panel-state.ts:87`).
4. **Textos falsos que quedan:** "Resultado firmado" en `chain_verification` y "No se leyó ningún dato personal" (la CURP viajó sellada). En común: "Datos personales recibidos: 0", "Evidencias ISO" y "predial".
5. **Guarda y menú:** el cuerpo de la guarda perdió el sujeto ("No ve la bitácora…", ¿quién?) y además contradice el "Red en vivo" del menú del operador. Restituir "Estás como X" y decidir si el operador ve la red. También: el escenario en reposo muestra KPIs del historial (1 bloqueada, 118) con los carriles vacíos.

## Lo que la limpieza rompió

- **B, Nodo:** desapareció el aviso de simulación, y el dato inventado quedó como si fuera real (`B-nodo-1366.png`). Es la regresión más seria.
- **B, guarda:** se borró "Estás como …" y la frase quedó sin sujeto (`B-guarda-op-en-bitacora-1366.png`).
- **B, Verificar:** después de consultar, el campo CURP vuelve al placeholder "18 caracteres" y la CURP enmascarada solo queda en la banda (`B-verificar-si-1366.png`). Es menor.
- **A:** no encontré información necesaria que se perdiera. Sí quedó el texto de conciliación cortado (`A-integridad-rota-1366.png`). No sé si es de la limpieza.

## Las 2 capturas que mejor muestran la diferencia

- A: `…/segundo-juicio/A-bitacora-1366.png` (limpia, cabe) y `…/segundo-juicio/A-guarda-op-en-bitacora-1366.png` (pedí operador y entró como DPO en silencio).
- B: `…/segundo-juicio/B-bitacora-1366b.png` (ISO por fila, desborde, fila fantasma) y `…/segundo-juicio/B-guarda-op-en-bitacora-1366.png` (guarda real).

## Confianza y límites

**Confianza media-alta (70 %).** En pantalla, A gana por poco. B gana por la base de roles y sesiones, que es lo que cuesta. Si el equipo decidiera que el servidor dicta todo y la UI solo pinta, la ventaja de B se reduce.

No pude ver:
- Interacción: selector de rol, ⌘K, "Ver comprobante", cerrar alerta.
- La demo entera; solo el reposo y los pasos 2 y 3.
- Ancho móvil.
- Nada contra el hub real (las dos reciben 401 sin token).
- Si la build servida en :3302 era la de `cf13a38` o la de `486686d` en cada captura (el panel no cambió entre ambas).
