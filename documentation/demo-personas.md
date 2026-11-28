# Solicitantes de la demo

Personas **inventadas**, una por resultado, para el escenario y los ensayos. Sus CURP se construyen con las reglas de RENAPO (`data/curp.py`), con `XX` en las posiciones 1-2 para que ninguna pueda ser real. Están en `data/seed.py` (`PERSONAS`) y quedan en las bases después de `run_all.py --reset`.

Probadas el 27 nov, 23:50, con el flujo real (hub → SEJUVE → Registro Civil y CEA por mTLS) y la cuenta `operador`:

| Caso | Nombre (sintético) | CURP | Cuenta CEA | Qué contesta ARCO |
|---|---|---|---|---|
| Elegible | MARIANA LÓPEZ RAMÍREZ, 14/08/2003, Querétaro | `XXRM030814MQTPMRA2` | `100200310` | edad **sí** · residencia **sí** |
| Mayor de 29 | JOSÉ LUIS HERNÁNDEZ GARCÍA, 20/02/1995, El Marqués | `XXGL950220HQTRRS02` | `100200311` | edad **no** (31 años) · residencia sí |
| Menor de 18 | DANIELA MARTÍNEZ CRUZ, 03/05/2010, Corregidora | `XXCD100503MQTRRNA1` | `100200312` | edad **no** (16 años) · residencia sí |
| San Juan del Río | LUIS ÁNGEL PÉREZ SÁNCHEZ, 09/01/2004 | `XXSL040109HQTRNSA3` | (ninguna) | edad sí · **no se consulta a la CEA**: su agua es de la JAPAM |
| Cuenta dada de baja | MARÍA FERNANDA RUIZ FLORES, 30/11/2001, Tequisquiapan | `XXFF011130MQTZLRA6` | `100200313` | edad sí · residencia **no** |
| Debe refrendo | ÁNGEL MUÑOZ DE LA CRUZ, 31/12/1999, Querétaro | `XXCA991231HQTXRN06` | `100200314` | edad sí · residencia sí. Finanzas tiene su adeudo, pero **nunca lo dice**: no hay política |

Los tres solicitantes de antes siguen igual, porque los usan la web y las pruebas: `XXAA050312HQTXXXA1` (elegible, cuenta `100200300`), `XXAB900101MQTXXXA2` (fuera de rango, cuenta `100200301`) y `XXAC060606HQTXXXA3` (no existe, cuenta `100200999`). Tienen el formato viejo: no salen de un nombre.

## Qué enseña cada uno en el escenario

- **Elegible:** lo normal. Dos sí firmados y ni una copia de la CURP en SEJUVE.
- **Mayor / menor:** la respuesta es "no" y nada más. SEJUVE no se entera de la edad.
- **San Juan del Río:** un caso real del estado. La CEA no da servicio ahí, así que la residencia se tendría que pedir a la JAPAM (otro nodo, otra política).
- **Cuenta dada de baja:** la CEA dice "no" igual que si la cuenta no existiera. No hay oráculo de existencia.
- **Debe refrendo:** Finanzas tiene el dato, pero SEJUVE no tiene política para preguntarlo. Es la escena 2 del pitch.
- **Ángel Muñoz de la Cruz:** su CURP muestra dos reglas de RENAPO: se salta "DE LA" y la Ñ se vuelve X.

## Base de datos

- Registro Civil tiene el acta completa: nombre, apellidos, sexo, fecha, entidad y municipio de registro, año y número de acta. Por ARCO solo sale un booleano.
- La CEA tiene el titular de la cuenta.
- Finanzas tiene el adeudo de refrendo.

Además hay 2,000 residentes generados con la mezcla del Censo 2020 (ver [datos-fuentes.md](datos-fuentes.md)).
