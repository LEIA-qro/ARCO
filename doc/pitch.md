# Pitch de 3 minutos — ARCO (*Verificar sin copiar*)

**Proyecto:** ARCO (*Arquitectura de Resguardo y Consulta Oficial*) — Equipo Overfitters, Hackathon Querétaro Digital 2026.  
**Versión:** v2 (calibrada para los 5 jueces de la Secretaría de Finanzas de Querétaro).  
**Duración objetivo:** 2:50 – 3:00 min (~385 palabras + pausas para clics de la demo).

---

## 1. Guion Completo (3:00 min)

### `[0:00–0:25]` Hook
> "Para inscribirnos a este hackathon, los cinco subimos identificación oficial, CURP y comprobante de domicilio en un PDF. Una pregunta: ¿cuántas copias de su identificación oficial tiene hoy el gobierno del estado? Nadie lo sabe. Y cada copia es una fuga esperando ocurrir."

### `[0:25–0:50]` Problema
> "Cada trámite pide los mismos documentos. Viajan por correo, se quedan en carpetas de cuatro dependencias. Si una cae, caen todas. Y ante la Ley de Protección de Datos del estado, la responsable es la dependencia, con equipos de TI de tres personas."

### `[0:50–1:10]` Solución + Analogía
> "Les presentamos **ARCO**: Arquitectura de Resguardo y Consulta Oficial. Funciona como una terminal bancaria: el comercio nunca se queda con tu cuenta, solo recibe un *'aprobado'* del banco. Con ARCO, cuando SEJUVE necesita validar que un joven tiene entre 18 y 29 años y vive en Querétaro, no pide documentos: consulta a la dependencia dueña del dato, con un fundamento legal registrado, y recibe solo un **'sí'** firmado criptográficamente. El dato nunca sale de su dueño."

### `[1:10–2:10]` Demo en vivo (con clics pre-cargados)
> "Estas son cuatro dependencias corriendo en nuestras laptops, sin internet. La funcionaria de SEJUVE captura el folio… *[clic]* la consulta viaja cifrada a Registro Civil y a la CEA… *[verde]* cumple. Documentos copiados: **cero**.
>
> Ahora, un funcionario curioso intenta preguntarle a Finanzas si esta persona debe predial… *[clic → rojo]* **Bloqueado**: SEJUVE no tiene fundamento legal para esa consulta, ningún dato salió de Finanzas y el intento quedó registrado en ambas bitácoras.
>
> ¿Y si alguien intenta borrar ese registro? *[clic]* La cadena se rompe, la bitácora de la otra dependencia no coincide y lo detectamos al instante."

### `[2:10–2:35]` Valor Legal, Operativo y Económico
> "Hoy las dependencias no comparten datos por miedo legal; ARCO destraba esa coordinación porque nadie cede su base ni su padrón. Cada consulta genera evidencia lista para ISO 27001 y auditorías estatales —exportable con un clic, reduciendo semanas de trabajo manual a segundos. Y en presupuesto, es contención pura de gasto: cero licencias, cero nube, menos almacenamiento de PDFs duplicados y blindaje del erario frente al costo millonario de una fuga."

### `[2:35–3:00]` Viabilidad + Cierre
> "Corre como software libre en un conector ligero de solo lectura dentro del Centro de Datos que el estado ya paga, encima de sus sistemas actuales y sin reescribir nada. Proponemos un piloto de 90 días entre SEJUVE y Registro Civil, en un solo programa, para medir ahorro real en horas-hombre y cero copias. Así el ciudadano hace trámites más simples y ejerce sus derechos ARCO ante una sola fuente. Menos copias, menos gasto, menos riesgo. **ARCO: verificar sin copiar.** Somos Overfitters."

---

## 2. Métricas y Cifras con Fuente (`#31` — Integrado en `doc/pitch-analytics.md`, PR `#53`)

> Métricas verificadas con fuente oficial (costos de brechas, tiempos/costos de trámites manuales, ahorro de almacenamiento/horas-hombre y bloque `PITCH_STATS` para `web/`) disponibles en [`doc/pitch-analytics.md`](pitch-analytics.md).

---

## 3. Guía Rápida de Q&A por Juez (Secretaría de Finanzas Qro.)

| Juez | Pregunta probable | Respuesta de 20 segundos |
|---|---|---|
| **Gustavo Leal** *(Secretario de Finanzas)* | ¿Costo real anual de operación y qué incentiva a las áreas a conectarse? | *"Cero licencias y corre en infraestructura existente. El incentivo para cada titular es doble: deja de cargar con riesgo legal por copias ajenas y ahorra horas-hombre en validación manual y auditorías."* |
| **Lucero Durán** *(Secretaria Técnica)* | Si Jurídico frena hasta un "sí/no" sin convenio, ¿cómo arrancan en 90 días? | *"Art. 64 fr. II de la LPDPPSO Qro permite transferencias entre responsables por facultades compatibles; para el piloto de 90 días basta un solo programa (SEJUVE–Registro Civil) con el convenio marco y el aviso de privacidad actualizado (Art. 63)."* |
| **Paulina Samperio** *(Política Fiscal e Ingresos)* | ¿Qué evidencia jurídicamente vinculante entregan en 3 años ante la ESFE y cómo evitan perfilamiento? | *"Entregamos la aserción firmada + bitácora bilateral encadenada y exportable (`evidencia.zip`) con fundamento legal y funcionario responsable, sin exponer el padrón. Y contra perfilamiento: rate limit por operador, folio único por ciudadano y alertas de anomalías."* |
| **Héctor Suárez** *(Subsecretario de TI)* | ¿Quién mantiene el adaptador si cambia un esquema legacy y qué pasa si se cae un nodo? | *"El conector solo lee una vista SQL de solo lectura (sin tocar el sistema legacy), operado por STI de forma estandarizada. Si un nodo origen cae, la petición es idempotente y el trámite cae con gracia al flujo manual actual: nunca peor que hoy."* |
| **Diana Taboada** *(Subsecretaria de Egresos)* | Sin licencias, ¿cómo se cubre el soporte del piloto de 90 días? | *"Con el equipo e infraestructura del Centro de Datos estatal que ya existen: un conector ligero de solo lectura en un solo trámite. No requiere nueva partida de licenciamiento ni nube, y evita el pasivo contingente de una fuga o multa."* |

---

## 4. Notas de Entrega en Escenario
- **No decir** *"cifrado híbrido post-cuántico"* en el pitch de 3 min (reservarlo para Q&A si STI pregunta por criptografía / Harvest Now, Decrypt Later).
- **No mencionar** CFE ni INE como fuentes (estrictamente dependencias estatales: SEJUVE, Registro Civil, CEA, Finanzas).
- **Modo demo 1-clic:** nadie teclea en escenario; zoom al 150%; laptop de respaldo + video backup listos.
