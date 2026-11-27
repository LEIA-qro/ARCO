# 🔴 Red-Team Review — `BLUEPRINT.md` (Perea / Neon)

**Repo:** `LEIA-qro/hackaton-cripto-2026` · **Base revisada:** `BLUEPRINT.md` v2 (`4252ea6`)  
**Objetivo:** Revisión adversarial previa a congelar contratos (`T+1h`) para validación de Santi y el equipo **Overfitters**. *(Este archivo no modifica `BLUEPRINT.md`.)*

---

## 1. Estado de Sincronización con `BLUEPRINT.md` v2

### ✅ Ya resuelto en v2
- **Colisión mTLS vs. SSE y Officer UI (`C1`, `C2`, `C7`):** Resuelto con el **Hub `:8080`** (`POST /internal/event` fire-and-forget) y **2 listeners por nodo** (`:900x` mTLS peer + `127.0.0.1:800x` local).
- **Reconciliación bilateral (`C4`):** Movida a **Must** (cierra el ataque de cadena sin ancla).
- **Spike `kyber-py` y honestidad en pitch (`C5`, `C6`):** Go/no-go explícito y alineación del pitch a lo que realmente corra.

---

## 2. Parches Críticos Pendientes (Validar Antes de Congelar `T+1h`)

### 1. Fuerza bruta offline a la CURP vía `req_hash` + Imposibilidad matemática de `sub` en Q6
- **Problema:**
  1. Una CURP tiene baja entropía (~100 intentos si se conoce nombre/fecha). Si `req_hash = sha256(request_json)` hashea el JSON en claro con la CURP y se guarda en `audit_log.jsonl` (exportado en `evidencia_*.zip`), cualquiera puede revertir la CURP offline y cruzar registros entre dependencias.
  2. En Q6, el request solo lleva `"subject": {"curp": "..."}` pero la respuesta exige `"sub": "ps:3b9e..."` (*requester-side pseudonym*). El custodio (Registro Civil) no tiene `k_sejuve_local` y **no puede calcular ese seudónimo**.
- **Propuesta de fix:**
  - Calcular `req_hash` sobre el **sobre cifrado** (`envelope` con nonce aleatorio de 96 bits + `kem_ct` efímero) o vía `HMAC(k_pair, ...)`, **nunca** `sha256(plaintext_con_curp)`.
  - Eliminar `sub` de la respuesta del custodio (vincular por `in_reply_to: req_jti` + `tx_id`) o documentar explícitamente que es el seudónimo local del custodio.

### 2. Schema Q6 incompleto para CEA y respuestas de error + SQLite WAL
- **Problema:**
  1. §2.Q6 no incluye el campo `declared_address` que exige el flujo de CEA, ni define el contrato JSON para `DENY` (`POLICY_NO_PURPOSE`, `RATE_LIMIT`, etc.).
  2. SQLite concurrente en Windows (FastAPI + verifier/export) sin `WAL` disparará `sqlite3.OperationalError: database is locked`.
- **Propuesta de fix:**
  - Congelar Q6 con `subject: {"curp": "...", "declared_address": "..."}` y contrato explícito `{ "status": "deny", "code": "...", "tx_id": "..." }`.
  - Activar `PRAGMA journal_mode=WAL; PRAGMA busy_timeout=5000;` en cada conexión SQLite.

### 3. Pérdida de No-Repudio del veredicto + Firma 2-de-3 sobre `nodes:`
- **Problema:**
  1. Si SEJUVE descarta el JWT de respuesta (guardando solo `{tx_id, verdict, assertion_hash}`) y Registro Civil no guarda el veredicto, nadie puede demostrar criptográficamente un mes después qué respondió Registro Civil.
  2. `global_config.yaml` exige firma 2-de-3 para *políticas*, pero si el bloque `nodes:` (llaves públicas `x_pub`, `kem_ek`, `ed25519_vk`) no lleva también co-firma, comprometer `:8000` permite inyectar una `kem_ek` atacante.
- **Propuesta de fix:**
  - Conservar el **JWT de respuesta completo** en el expediente de SEJUVE (no contiene CURP, no viola minimización y sí da no-repudio real).
  - Exigir firma 2-de-3 también sobre `nodes:` y disparar registro/checkpoint inmediato en `DENY`.

### 4. Validación en `open_()` / JWS + Rogue Node visible en `incidentes.json` + Folio único
- **Problema:**
  1. `open_()` debe verificar `env["from"] == claims["iss"]`, `env["to"] == claims["aud"] == MY_NODE_ID` y `0 < claims["exp"] - claims["iat"] <= 60`.
  2. Con `ssl.CERT_REQUIRED`, `uvicorn` rechaza un certificado rogue antes de FastAPI, dejando `incidentes.json` vacío para `A.8.20/A.8.22`.
  3. Sin tabla `expedientes_activos` en SEJUVE, un funcionario puede reciclar un folio viejo para consultar 30 CURPs/hora.
- **Propuesta de fix:**
  - Añadir las 3 aserciones en `common/jws.py`.
  - Demostrar Rogue Node como certificado de CA válido con `iss`/llave JWS no registrada en `global_config.yaml` (FastAPI sí lo captura en `incidentes.json`).
  - Tabla mínima `expedientes_activos(folio, status, purpose_code, subject_pseudonym)` en SEJUVE: 1 folio `OPEN` = 1 ciudadano.

### 5. Huecos Legales LPDPPSO Querétaro y Reforma 2025
- **Problema:**
  1. `domicilio_con_servicio_activo_en_qro: true` permite declarar la dirección de cualquier tercero/cafetería y consulta tomas de agua ajenas sin Aviso de Privacidad.
  2. La petición saliente de SEJUVE hacia RC/CEA también es transferencia de datos (**Arts. 63 y 64 LPDPPSO Qro**); Finanzas toca **secreto fiscal**; y en 2025 entró en vigor la reforma federal (nueva LGPDPPSO 20-mar-2025, extinción INAI) y transición local del órgano garante.
- **Propuesta de fix:**
  - Sustituir `art. __` por los artículos reales: **Arts. 16–22** (principios), **Art. 63** (comunicación del aviso de privacidad), **Art. 64** (transferencias entre sujetos obligados sin consentimiento para facultades compatibles) y **Art. 71+** (**EIPD**).
  - Refinar predicado CEA a `contrato_activo_coincide_apellido_o_titular` (con derivación manual si renta, nunca rechazo automático).
  - Aclarar que en producción el *Citizen Tracker* requiere **Llave Qro / e.firma / OTP** para evitar acoso.

---

## 3. Recortes Sugeridos para Blindar las 18 Horas (Scope Creep)
1. **Cortar `dilithium-py` / ML-DSA** y adelantar go/no-go de `kyber-py` a `T+1h` (fallback honesto: `Ed25519 + X25519` + campo `alg` listo para ML-KEM).
2. **Cortar `median/MAD`** → reemplazar por regla determinista de *rate-limit* + propósito no autorizado (<15 líneas).
3. **Cortar Wireshark en escenario y 2.ª laptop por LAN.**
4. **Cortar UI de firma 2-de-3 interactiva y daemons de gossip cada 30s** → usar `global_config.yaml` prefirmado + `bad_policy_1sig.yaml` para demostrar rechazo en vivo.
5. **Cortar TOTP con QR en escenario** → selector rápido de rol en Demo Mode.
6. **Alivianar DS3:** sacar `blast-radius` a una tabla HTML estática para que DS3 se concentre en `audit.py`, `verify.py`, `export.py` (ZIP ISO) y el pitch.

---

## 4. Top 3 Preguntas Asesinas del Jurado (Respuestas <20s)
1. ***"¿Puedo sacar la CURP por fuerza bruta desde `req_hash` en el log?"***  
   > *"`req_hash` se calcula sobre el sobre cifrado (con nonce aleatorio) o HMAC con clave efímera, nunca SHA-256 del JSON con CURP; el log exportable es auditable pero criptográficamente irreversible."*
2. ***"¿Cómo prueba CEA que el joven vive ahí y qué pasa con el Aviso de Privacidad?"***  
   > *"El predicado valida folio de contrato o coincidencia de apellido —si no coincide, deriva a revisión documental sin rechazar—; la consulta saliente se ampara en Arts. 63 y 64 LPDPPSO Qro con aviso desde la captura."*
3. ***"¿Cómo opera esto un equipo de TI de 3 personas si pide VM, mTLS y HSM por dependencia?"***  
   > *"STI despliega y opera los contenedores estandarizados en su infraestructura; la dependencia solo expone una vista SQL de solo lectura y conserva únicamente la llave jurídica del DPO para autorizar políticas."*
