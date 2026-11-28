# Pitch de 3 minutos — ARCO (*Verificar sin copiar*)

**Proyecto:** ARCO (*Arquitectura de Resguardo y Consulta Oficial*) — Equipo Overfitters, Hackathon Querétaro Digital 2026.  
**Presentadores:** **Perea** (`0:00–1:10`: Hook, Problema, Solución) · **Pasaye** (`1:10–3:00`: Demo, Valor, Viabilidad y Cierre).  
**Versión:** v4.0 (Final Escenario — Hook Opción A con contador en vivo + técnicas few-shot de *pitch-spetialist*: pausa Rosling, Regla de Tres de Jobs, pausa táctica en Tamper y Call-Back Circular al contador).  
**Duración objetivo:** 2:50 – 3:00 min (~395 palabras + pausas tácticas y clics de la demo).  
**Fuente de cifras:** [`doc/pitch-analytics.md`](pitch-analytics.md) (v3.0, 100% verificadas contra fuentes primarias).

> **RECORDATORIO PRE-ENSAYO (Auditoría Documental 2026-11-27):** Este guion es el **esqueleto base** (~476 palabras habladas actualmente, ~20% por encima del presupuesto de 3:00 min). Antes de los ensayos cronometrados, **consolidar y recortar a ≤395 palabras junto con Felipe** para alinearlo beat por beat con la presentación `/pitch` (`doc/design/pitch/DISENO.md`), y afinar la mención de Arts. 12/19 vs Art. 33 + Anexo A ISO 27001.

---

## 1. Guion Completo (3:00 min — Voz + Visual en `/pitch`)

### `[0:00–0:25]` Hook — 🎙️ **Perea**
*Visual `/pitch`: pantalla oscura, contador gigante corriendo en vivo desde `0` (`~10,274 intentos/seg`, Fortinet 2024) → corte a 1 PDF que se clona en 4 carpetas.*
> "En el instante que llevo aquí, en México ocurrieron **más de 50 mil intentos de ciberataque**. Y aun así, para inscribirnos a este hackathon, **todos subimos documentos oficiales en un PDF**. Una pregunta: ¿cuántas copias de sus documentos **están esparcidas por ahí**? Nadie lo sabe. Y cada copia es una fuga esperando ocurrir."

### `[0:25–0:50]` Problema (Regla de Tres + Giro de Unificación) — 🎙️ **Perea**
*Visual `/pitch`: `<CountUp>` **`12.6`** trámites/persona al año — Querétaro 1.er lugar nacional (INEGI ENCIG 2025) → contraste 2 columnas: **Hoy** (PDFs duplicados) vs. **ARCO** (0 copias).*
> "Hoy cada trámite pide los mismos documentos: viajan por correo y se quedan en carpetas de cuatro dependencias, operadas por equipos de pocas personas. Las copias vulnerables, trámites lentos y miedo legal a compartir datos. No son tres problemas: es un solo fallo de arquitectura — copiar para verificar."

### `[0:50–1:10]` Solución (Directo al Grano — Sin Analogía Bancaria) — 🎙️ **Perea**
*Visual `/pitch`: flujo literal limpio: `SEJUVE` → `¿18–29 años?` → `Registro Civil` → **`✓ SÍ`** · `SEJUVE` → `¿Vive en Querétaro?` → `CEA` → **`✓ SÍ`** · Pie: `Documentos copiados: 0`.*
> "Les presentamos **ARCO**. ¿Pero qué es? ARCO es un puente que permite a las instituciones confirmar requisitos entre sí con preguntas simples de sí o no. Por ejemplo: SEJUVE confirma edad y domicilio directo con Registro Civil y CEA, sin pedir papeles, sin copias y con validez oficial."

### `[1:10–2:10]` Demo en vivo (`consulta-g`: «Demo · Entrar y verificar», `54.8 s` en `/pitch`) — 🎙️ **Pasaye**
*Visual `/pitch`: pantalla real del producto de corrido — Login con código 2FA (`7.5 s`) → `/panel/verificar/` (captura + dos `✓ Sí` de Registro Civil y CEA) → intento a Secretaría de Finanzas **Bloqueado** → corte a `/mis-datos/` (portal ciudadano con las 3 consultas).*
> "Cada usuario entra con un perfil específico para que solo vea y consulte lo que le corresponde.
>
> En segundos se valida el trámite sin guardar documentos: no hay nada que robar porque el dato nunca se quedó aquí.
>
> ¿Y si una cuenta comprometida o un error intenta consultar algo fuera de sus facultades? ARCO lo frena antes de que salga un solo dato y deja evidencia en ambas instituciones.
>
> Finalmente, cualquier ciudadano puede entrar a ver quién consultó su información y denunciar cualquier abuso al instante."

### `[2:10–2:35]` Valor Legal, Operativo y Económico — 🎙️ **Pasaye**
*Visual `/pitch`: tarjetas cinéticas **`USD $2.76M`** brecha LATAM · **`258 días`** (IBM 2024) · **`60%`** factor humano (DBIR 2025) → clic en botón `evidencia.zip`.*
> "ARCO destraba la coordinación entre dependencias porque nadie cede su base. Cumple la ley estatal por diseño y exporta evidencia ISO 27001 en un clic. Y en presupuesto, es contención pura de gasto: menos almacenamiento duplicado y mitigación de riesgo frente a brechas que en Latinoamérica cuestan en promedio **casi 3 millones de dólares por cada incidente de filtración**."

### `[2:35–3:00]` Viabilidad + Call-Back Circular al Contador — 🎙️ **Pasaye**
*Visual `/pitch` (`piloto-h`): el conector de ARCO se monta encima del sistema de Registro Civil (cero disrupción) y luego, en un solo plano, se suman SEJUVE, CEA y la Secretaría de Finanzas una por una (modular).*
*→ Regreso al **contador vivo** (`~1.85M intentos`) → logo **ARCO: Verificar sin copiar**.*
> "Y es viable: corre encima de los sistemas que el estado ya usa, sin reemplazarlos, y es modular: cada institución se suma sin detener a las demás.
>
> En los tres minutos de este pitch ocurrieron **casi 2 millones de intentos de ciberataque** en México. Con ARCO, si intentan robar las copias de los queretanos… **no van a encontrar nada.** **ARCO: verificar sin copiar.**"

---

## 2. Sincronización Voz ↔ Pantalla (`/pitch` de Felipe)

| Tiempo | Cifra hablada (redondeada) | Cifra exacta en pantalla (`/pitch`) | Fuente oficial |
|---|---|---|---|
| `0:00–0:25` | `>50 mil intentos` en 5 s | Contador vivo `10,274 intentos/seg` (`324,000M` en 2024) | Fortinet FortiGuard Labs (MX 2024) |
| `0:25–0:50` | `~13 trámites` al año (Qro #1) | **`12.6`** trámites/persona/año (vs `9.5` nacional, `+32.6%`) | INEGI — ENCIG 2025 (mayo 2026) |
| `2:10–2:35` | `~3 millones de dólares` | **`USD $2.76M`** LATAM · `258 días` · `60%` factor humano | IBM/Ponemon 2024 · Verizon DBIR 2025 |
| `2:50–3:00` | `casi 2 millones` de intentos (cierre) | Contador vivo desde el clic del gancho (`10,274 intentos/seg`) | Fortinet FortiGuard Labs (MX 2024) |

---

## 3. Guía Rápida de Q&A por Juez (Secretaría de Finanzas Qro.)

| Juez | Pregunta probable | Respuesta de 20 segundos |
|---|---|---|
| **Gustavo Leal** *(Secretario de Finanzas)* | ¿Costo real anual de operación y qué incentiva a las áreas a conectarse? | *"Cero licencias y corre en infraestructura existente. El incentivo para cada titular es doble: deja de cargar con riesgo legal por copias ajenas y ahorra horas-hombre en validación manual y auditorías."* |
| **Lucero Durán** *(Secretaria Técnica)* | Si Jurídico frena hasta un "sí/no" sin convenio, ¿cómo arrancan en 90 días? | *"Art. 64 fr. II de la LPDPPSO Qro permite transferencias entre responsables por facultades compatibles; para el piloto de 90 días basta un solo programa (SEJUVE–Registro Civil–CEA) con el convenio marco, aviso de privacidad actualizado (Art. 63) y la EIPD 30 días antes (Art. 70)."* |
| **Paulina Samperio** *(Política Fiscal e Ingresos)* | ¿Qué evidencia jurídicamente vinculante entregan en 3 años ante la ESFE y cómo evitan perfilamiento? | *"Entregamos la aserción firmada + bitácora bilateral encadenada y exportable (`evidencia.zip`) con fundamento legal y funcionario responsable, sin exponer el padrón. Y contra perfilamiento: rate limit por operador, folio único por ciudadano y alertas de anomalías."* |
| **Héctor Suárez** *(Subsecretario de TI)* | ¿Quién mantiene el adaptador si cambia un esquema legacy y qué pasa si se cae un nodo? | *"El conector solo lee una vista SQL de solo lectura (sin tocar el sistema legacy), operado por STI de forma estandarizada. Si un nodo origen cae, la petición es idempotente y el trámite cae con gracia al flujo manual actual: nunca peor que hoy."* |
| **Héctor Suárez** *(Subsecretario de TI)* | ¿Por qué no usar el X-Road que el estado ya tiene? | *"No compiten: X-Road es el camino seguro entre instituciones; ARCO decide qué viaja por él: solo un sí o no firmado, de una lista fija de preguntas con su finalidad registrada, con bitácora en ambas dependencias y el ciudadano viendo quién lo consultó. Sin esa capa, por un camino seguro todavía puede viajar el acta completa. ARCO podría correr encima de X-Road; eso no lo hemos probado todavía."* (Lámina de apoyo, solo si preguntan: `/pitch/xroad/`. No sacar el tema sin que lo pregunten.) |
| **Héctor Suárez** *(Subsecretario de TI)* | ¿Cómo contribuye ARCO a ISO 27001? ¿El sistema o la dependencia queda certificada? | *"No: ISO 27001 certifica el SGSI de cada dependencia, no un software. ARCO implementa controles del Anexo A —acceso por política, mínima divulgación, cifrado y bitácoras firmadas (A.5.15, A.5.34, A.8.24 y A.8.15)— y `evidencia.zip` demuestra su operación con registros conciliados, alertas y un extracto de SoA. Así alimenta el SGSI y su monitoreo (6.1.3 y 9.1); el análisis de riesgos, la SoA completa y la certificación siguen siendo responsabilidad institucional."* |
| **Diana Taboada** *(Subsecretaria de Egresos)* | Sin licencias, ¿cómo se cubre el soporte del piloto de 90 días? | *"Con el equipo e infraestructura del Centro de Datos estatal que ya existen: un conector ligero de solo lectura en un solo trámite. No requiere nueva partida de licenciamiento ni nube, y mitiga el pasivo contingente de una fuga o multa."* |

---

## 4. Reglas de Higiene en Escenario
- **Decir siempre "intentos"** de ciberataque (nunca "ataques exitosos").
- **No mencionar** en voz alta la cifra de corrupción (`$17,707.4M MXN`) frente a funcionarios estatales.
- **No decir** *"cifrado híbrido post-cuántico"* en el pitch de 3 min (reservarlo para Q&A si STI pregunta).
- **No mencionar** CFE ni INE como nodos (solo dependencias estatales: SEJUVE, Registro Civil, CEA, Finanzas).
- **No prometer** *"ahorramos $2.76M"* — hablar siempre de **contención de gasto y mitigación de riesgo**.
