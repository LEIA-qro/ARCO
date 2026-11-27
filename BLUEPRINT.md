# Verificar sin copiar: Blueprint (Overfitters, Hackathon Querétaro Digital 2026)

**Project:** Verificación de Mínima Divulgación, a federated connector between Querétaro state agencies.
**Tagline:** *Verificar sin copiar.*
**Status:** v2. Includes Neon's review and the corrections that came out of it (§0).

---

## 0. Corrections since v1 (read this first)

| # | Problem | Fix |
|---|---|---|
| C1 | The browser can't open SSE to nodes on `https://localhost:900x`: the CA is self-signed and the nodes require a client certificate | A **hub** at `http://127.0.0.1:8080` receives metadata events from the nodes (`POST /internal/event`) and serves **one** SSE stream to the browser |
| C2 | The officer UI has the same problem: it can't reach a node that requires client certs | **Each node has two listeners**: a peer API (mTLS, for other nodes) and a local API (`127.0.0.1`, plain HTTP, for the officer UI only). The hub proxies `/api/officer/*` to SEJUVE's local API. The browser talks to one origin: no CORS, no certificate prompts. |
| C3 | The wheelhouse only works for one exact Python version and OS | Everyone uses **Python 3.12 on Windows** (check now with `python --version`). Anyone on another version or OS installs directly while the Wi-Fi still works. |
| C4 | The tamper demo is weak without an anchor ("root just recomputes the chain") | Minimal **two-sided reconciliation on `tx_id`** moves to **Must** (about 45 min, it's a join in the verifier). Periodic checkpoints stay Should. |
| C5 | kyber-py's `encaps` return order has changed between versions | Run the 5-line test in §2.Q4 before writing any crypto code |
| C6 | The pitch claims post-quantum | If the PQ spike fails at T+2h, **remove the PQ sentence from the pitch**. The pitch must match what ships. |
| C7 | Node → hub events could take down the verification flow | Events are **fire-and-forget** (timeout around 200 ms, errors swallowed). If the dashboard dies, verification keeps working. |

---

## 1. Red-team critique: what the auditor and the security judge will ask

Train every answer to fit in 20 seconds, using the pattern *"Correcto, en la demo… en producción…"*.

| # | Attack in Q&A | Why it's real | How to neutralize it |
|---|---|---|---|
| 1 | **"Software can't be ISO 27001 compliant."** | ISO 27001 certifies an ISMS, not a product | Say: *"El conector genera evidencia de operación para controles del Anexo A dentro del SGSI de cada dependencia."* Know the basics: 93 controls in 4 themes (5 Organizational, 6 People, 7 Physical, 8 Technological); clause 6.1.3 (SoA), 9.1 (monitoring). |
| 2 | **"It's not blind."** | The custodian learns that citizen X applied to a SEJUVE program, and that metadata is personal data. Real blind queries (PIR/PSI) are out of scope. | Blind **for the requester**, which never sees the data. The custodian already holds the data; it only learns that a query happened, and that fact is logged and visible to the citizen. Name: **"Verificación de Mínima Divulgación"**. |
| 3 | **"How does the custodian find the citizen without the CURP?"** | It can't. Also, a CURP has low entropy (derived from name, birth date and state), so a plain SHA-256 can be brute-forced. | The CURP travels **only inside the E2EE envelope, only to the custodian that already has it**. It is never stored by the requester and never logged. Logs use `HMAC-SHA256(k_node_local, CURP)` with a **different key per node**, so cross-agency joins are impossible without the keys. |
| 4 | **"A corrupt SEJUVE officer looks up their ex."** (insider fishing) | "Purpose" is just a string | Layers: (a) purpose authorized in the signed policy for the requester→custodian→predicate tuple; (b) mandatory folio; (c) per-officer rate limit; (d) statistical anomaly flags; (e) officer identity logged on both sides; (f) citizen tracker *"¿Quién consultó mis datos?"* (Estonia does this). Deterrence through attribution. |
| 5 | **"The Trust Registry is the new crown jewel."** | Compromise it and you can inject rogue keys or policies | Signed, versioned global config (X-Road model). Policy changes need **2-of-3 signatures** (STI + requester DPO + custodian DPO). Nodes verify and cache it, so they keep working while the registry is down, until the config expires. |
| 6 | **"A hash chain is useless if root rewrites it."** | Correct, an unanchored chain is theater | (a) **Two-sided reconciliation**: requester and custodian log the same `tx_id` + `req_hash`, so a deletion on one side shows up. (b) Signed checkpoints to the registry and peers. The design is close to Certificate Transparency, without consensus or tokens. |
| 7 | **"Where are your private keys?"** | In the demo, PEM files on disk | Demo: password-encrypted PEM + synthetic data. Production: USB HSM / PKCS#11 (SoftHSM2 / Nitrokey-class) or OpenBao, with rotation and revocation through the registry. Say it before they ask. |
| 8 | **"Post-quantum is buzzword padding."** | Pure-Python ML-KEM is not constant-time; Harvest Now, Decrypt Later only threatens confidentiality | *"The request carries a CURP plus a purpose; who applied for which social program is sensitive for decades. That's what the hybrid KEM protects. Signatures only need to be unforgeable today: Ed25519 with an `alg` field for agility toward ML-DSA. The pure-Python version is a demo; production uses liboqs / OpenSSL 3.5."* |
| 9 | **"What's the legal basis? Do you need consent?"** | Transfers between obligated subjects for compatible powers are often exempt from consent, but you need the exact article, a collaboration agreement and Reglas de Operación. 2025 reform: new General LGPDPPSO, INAI dissolved, state guarantor bodies being restructured. | **Download the current state law PDF** and cite real articles. Don't name a guarantor body you haven't verified. Mention the **Evaluación de Impacto en la Protección de Datos Personales**, which the audit log feeds. |
| 10 | **"CEA water contracts are in the parents' name."** | A young person living with their parents isn't the account holder | Predicate: the applicant **declares an address** and CEA answers `domicilio_con_servicio_activo_en_qro: true`. It proves the same as a utility bill does today. |
| 11 | **"Registro Civil Qro only has people registered in Querétaro."** | RENAPO is federal (excluded) | Clear scope: *"Pilot coverage: people registered in Querétaro. Everyone else falls back to today's process, and we still remove most of the copies."* |
| 12 | **"`false` auto-rejects a young person."** | Automated adverse decision | `false` **never** rejects; it sends the case to manual review. Rectification happens at the source (ARCO), and fixing it once fixes it everywhere. |
| 13 | **"Your dashboard sees everything, so it's a honeypot."** | The demo visualizer watches every node | **Metadata only** (pseudonyms, purpose, decision; never values). In production each agency sees its own node, and STI sees aggregates. UI label: *"Vista de demostración: solo metadatos."* |
| 14 | **"Why not just deploy X-Road?"** | It's open source | *"X-Road moves data; we move assertions. Our contribution is the minimal-assertion layer, purpose enforcement, automatic ISO evidence and the citizen tracker, and it could run on top of X-Road in production. X-Road needs a central server, security servers, TSA and OCSP; that's heavy for a 3-person IT team."* |
| 15 | **"Legacy DB integration is where breaches happen."** | A connector with SQL access is attack surface | Read-only user on a **column-restricted view**. Named, parameterized predicates. No SQL passthrough. |
| 16 | **"Custodian offline means the trámite stops."** | P2P availability | Fallback to the current manual process, idempotent requests (by `jti`), SLA monitoring. Never worse than today. |

---

## 2. The 7 design questions

### Q1. Node hardening

| Layer | Production (say it) | Demo (build it) |
|---|---|---|
| Network | Interop VLAN for the peer API; officer API on the internal LAN; egress only to peers + registry | Peer API on `:900x` (mTLS); local API on `127.0.0.1:800x` (**A.8.22 segregation of networks**) |
| Transport | mTLS with a state internal CA; TLS 1.3 | ✅ mTLS with a local CA (`pki/make_ca.py`) |
| Runtime | Rootless container, read-only filesystem, non-root user, seccomp | `docker-compose.yml` as the deployment artifact. Live demo runs as processes unless the images are already cached. |
| Data | Read-only DB user on a view | ✅ Each node has its own SQLite "legacy DB" + a separate audit DB |
| Keys | HSM / PKCS#11 / OpenBao | Password-encrypted PEM files |
| Abuse | Rate limiting per officer and per peer; anomaly alerts | ✅ Token bucket in memory |
| Time | NTP from the State DC (A.8.17); optionally RFC 3161 TSA | Local clock; mention NTP |

**uvicorn gotcha:** uvicorn **doesn't expose the client certificate** in the ASGI scope. mTLS gates the channel (only certs from the state CA get in), and the **app-layer signature binds identity**: the signed `iss` must match the node's key in the registry.

**Two listeners in one process (C2):**
```python
import asyncio, ssl, uvicorn

async def main():
    peer = uvicorn.Server(uvicorn.Config(
        peer_app, host="127.0.0.1", port=9002,
        ssl_keyfile="pki/rc.key", ssl_certfile="pki/rc.crt",
        ssl_ca_certs="pki/ca.crt", ssl_cert_reqs=ssl.CERT_REQUIRED))
    local = uvicorn.Server(uvicorn.Config(local_app, host="127.0.0.1", port=8002))
    await asyncio.gather(peer.serve(), local.serve())

asyncio.run(main())
```
If signal handling misbehaves on Windows, run them as two processes that share the node's SQLite files.

**mTLS client:** use an `SSLContext` (paths as strings are deprecated in recent httpx).
```python
ctx = ssl.create_default_context(cafile="pki/ca.crt")
ctx.load_cert_chain("pki/sejuve.crt", "pki/sejuve.key")
client = httpx.Client(verify=ctx)
```

### Q2. Stopping receivers from hoarding raw data

You **can't** technically stop a receiver from copying what it receives (DRM doesn't work). Say it, then:
1. **Don't send the data:** the receiver gets `edad_en_rango_18_29: true`.
2. **Every copy is attributable:** each assertion is signed, bound to `aud` + purpose + `req_hash`, with a `jti`.
3. **Assertions expire:** `exp` is about 10 min. The requester keeps only `{tx_id, verdict, assertion_hash}`.

### Q3. Permission matrix and legal purpose

**Deny by default.** A row in the signed registry config:

```yaml
- policy_id: POL-SEJUVE-RC-001
  requester: sejuve
  custodian: registro_civil
  purpose_code: SEJUVE-JUVENTUDES-2026
  legal_basis: "LPDPPSO-Qro art. __ ; Reglas de Operación Programa __ ; Convenio SEJUVE-RC __"
  predicates: [{name: edad_en_rango, params: {min: 18, max: 29}}]   # fixed params
  roles: [operador_tramite]
  requires_folio: true
  rate_limit: {per_officer_per_hour: 30}
  valid: {from: 2026-01-01, to: 2026-12-31}
  signatures: [sti, dpo_sejuve, dpo_rc]   # 2-of-3 required
```

- Enforced on **both** sides. The requester fails fast; the **custodian is authoritative**.
- Predicates are named functions implemented by the custodian, with whitelisted parameters. Never free-form SQL.
- Denial reason codes: `POLICY_NO_PURPOSE`, `PREDICATE_NOT_ALLOWED`, `RATE_LIMIT`, `FOLIO_MISSING`. Logged on both sides.
- Production: OPA or Cedar. Demo: a Python dict loaded from the signed YAML.

### Q4. Transport and E2EE crypto

**Classical mTLS transport + a hybrid envelope at the application layer.** The envelope keeps the payload opaque across proxies, load balancers and WAFs that terminate TLS.

| Option | Windows | Verdict |
|---|---|---|
| `cryptography` (X25519, Ed25519, AES-GCM, HKDF) | ✅ | **Use for everything classical** |
| `liboqs-python` | ⚠️ Needs CMake + MSVC | **Avoid** (unless someone has WSL already working) |
| `pqcrypto` | ❓ Wheels vary by version | Second option |
| `kyber-py` / `dilithium-py` (pure Python) | ✅ | **Safe default for the demo.** Not constant-time; say so. |
| `cryptography` ML-KEM API (OpenSSL 3.5) | ❓ Depends on version | Check with `pip show cryptography` |

**Decision rule:** if hybrid ML-KEM isn't working at **T+2h**, ship classical X25519 with an `alg` field, say "PQ-ready by design" and **remove the PQ sentence from the pitch** (C6). ML-DSA is Could.

**kyber-py order test (C5), run it first.** ML-KEM-768 sizes: shared secret 32 B, ciphertext 1088 B.
```python
from kyber_py.ml_kem import ML_KEM_768
ek, dk = ML_KEM_768.keygen()
a, b = ML_KEM_768.encaps(ek)
key, ct = (a, b) if len(a) == 32 else (b, a)
assert len(ct) == 1088 and ML_KEM_768.decaps(dk, ct) == key
print("key-first" if len(a) == 32 else "ct-first")
```

**Envelope (sign, then encrypt).** Sender and recipient go into the AAD and into the signed body. Adjust the `encaps` order to match the test result.
```python
# common/crypto.py
import os, json, base64
from cryptography.hazmat.primitives.asymmetric.x25519 import X25519PrivateKey, X25519PublicKey
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from kyber_py.ml_kem import ML_KEM_768

ALG = "X25519+ML-KEM-768/HKDF-SHA256/AES-256-GCM"
b64 = lambda b: base64.urlsafe_b64encode(b).rstrip(b"=").decode()
ub64 = lambda s: base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))
canon = lambda d: json.dumps(d, sort_keys=True, separators=(",", ":")).encode()
HDR_KEYS = ("v", "alg", "from", "to", "epk", "kem_ct")

def _kdf(ss: bytes, aad: bytes) -> bytes:
    return HKDF(hashes.SHA256(), 32, salt=None, info=b"qro-conector/v1|" + aad).derive(ss)

def seal(pt: bytes, rcpt_x_pub: X25519PublicKey, rcpt_kem_ek: bytes, sender: str, rcpt: str) -> dict:
    eph = X25519PrivateKey.generate()
    epk = eph.public_key().public_bytes(serialization.Encoding.Raw, serialization.PublicFormat.Raw)
    ss_k, kem_ct = ML_KEM_768.encaps(rcpt_kem_ek)          # verify order with the test
    hdr = {"v": 1, "alg": ALG, "from": sender, "to": rcpt, "epk": b64(epk), "kem_ct": b64(kem_ct)}
    aad = canon(hdr)
    key = _kdf(eph.exchange(rcpt_x_pub) + ss_k, aad)      # concatenation combiner
    nonce = os.urandom(12)
    return {**hdr, "nonce": b64(nonce), "ct": b64(AESGCM(key).encrypt(nonce, pt, aad))}

def open_(env: dict, my_x_priv: X25519PrivateKey, my_kem_dk: bytes, me: str) -> bytes:
    if env["to"] != me or env["alg"] != ALG:
        raise ValueError("wrong recipient/alg")
    aad = canon({k: env[k] for k in HDR_KEYS})
    ss_x = my_x_priv.exchange(X25519PublicKey.from_public_bytes(ub64(env["epk"])))
    ss_k = ML_KEM_768.decaps(my_kem_dk, ub64(env["kem_ct"]))
    return AESGCM(_kdf(ss_x + ss_k, aad)).decrypt(ub64(env["nonce"]), ub64(env["ct"]), aad)
```
Required tests: round trip; modified ciphertext fails; wrong recipient fails; modified header fails.

### Q5. Tamper-evident logs without blockchain

```python
def append(db, node_sk, entry: dict) -> dict:
    prev = db.head_hash() or "0" * 64
    body = {**entry, "seq": db.next_seq(), "prev": prev}
    h = hashlib.sha256(canon(body)).hexdigest()
    db.insert(body, h, node_sk.sign(bytes.fromhex(h)).hex())   # Ed25519 per entry
    return body
```

**Fields:** `seq, ts, tx_id, direction (out/in), peer, purpose_code, policy_id, officer_ref, subject_pseudonym, predicates, decision (allow/deny + reason), req_hash, prev, hash, sig`.

**Never log the result value.** "Age in range: true" is personal data. Log `decision` + `assertion_hash`.

**Verifier (`verify.py` + UI button):**
1. Recompute the chain and check each signature, reporting `OK` or `BREAK at seq N`.
2. **Reconciliation (Must, C4):** join the requester and custodian logs on `tx_id`. Flag any entry that exists on only one side or whose `req_hash` differs.
3. (Should) Check signed checkpoints `{node, seq, head_hash, ts}` sent every 30 s to the registry and peers.

**ARCO:** logs hold pseudonyms, not PII. Retention follows the legal period, then purge. With blockchain you couldn't delete anything.

### Q6. Payload schema

**JWS/JWT with EdDSA** (PyJWT or joserfc), inside the envelope. SD-JWT / W3C VC is the future citizen-wallet direction; don't build it.

**Request (signed by the requester, sealed to the custodian):**
```json
{
  "iss": "sejuve", "aud": "registro_civil",
  "jti": "9f1c…", "iat": 1764259200, "exp": 1764259260,
  "purpose_code": "SEJUVE-JUVENTUDES-2026", "policy_id": "POL-SEJUVE-RC-001",
  "folio": "SEJ-2026-004512",
  "officer_ref": "sejuve:op:7f3a",
  "subject": {"curp": "…"},
  "predicates": [{"name": "edad_en_rango", "params": {"min": 18, "max": 29}}]
}
```
`subject.curp` exists only inside the E2EE envelope.

**Response assertion (signed by the custodian, sealed back to the requester):**
```json
{
  "iss": "registro_civil", "aud": "sejuve",
  "jti": "a77e…", "in_reply_to": "9f1c…", "req_hash": "sha256:…",
  "iat": 1764259201, "exp": 1764259801,
  "sub": "ps:3b9e…",
  "purpose_code": "SEJUVE-JUVENTUDES-2026",
  "result": {"edad_en_rango_18_29": true},
  "source": "registro_civil:actas", "data_as_of": "2026-11-26"
}
```

**Anti-replay:** the custodian caches `jti` values; request `exp` ≤ 60 s; a repeated `jti` is rejected.

**Hub event (metadata only, C1/C7):**
```json
{"ts": "…", "node": "registro_civil", "kind": "query_in|query_out|deny|attack|verify",
 "peer": "sejuve", "purpose_code": "…", "decision": "allow|deny", "reason": "…",
 "tx_id": "…", "iso": ["A.5.14", "A.8.15"]}
```

### Q7. Officer authentication and UI

**Demo:** password (argon2/bcrypt) + **TOTP with `pyotp`** (QR enrollment). **Production:** state IdP via OIDC (Keycloak) + MFA, ideally WebAuthn/FIDO2.

| Role | Can do | Can't do |
|---|---|---|
| Operador de trámite | Run queries for assigned purposes, with a folio | See logs, change policy |
| Supervisor de área | Review the team's activity | Query outside their purpose |
| Oficial de Protección de Datos (DPO) | Read audit logs, export evidence, co-sign policies | Run queries |
| Admin de nodo | Rotate certs, configure the node | Run queries or see results |

**The screen a Finance judge gets in 10 seconds:**
1. **Top bar:** `Documentos personales copiados: 0` · `Campos personales transferidos: 0` · `Consultas bloqueadas: 2` · `Evidencias ISO generadas: 47`.
2. **Center:** network map, 4 agencies + registry. Blue packets = request, green = signed answer, red = blocked.
3. **Right:** audit feed in Spanish with ISO tags, e.g. *"14:02:11 · SEJUVE → Registro Civil · Verificación de edad · Permitido · A.5.14 A.8.15"*.
4. **"Hoy vs. Con el Conector" tab:** PDFs multiplying vs. one green checkmark.

---

## 3. The 18-hour MVP

### Stack (offline)
**Python 3.12 on everyone's laptop** · FastAPI + uvicorn · httpx · cryptography · PyJWT · pydantic · pyotp + qrcode · Faker (es_MX) · kyber-py · SQLite · frontend: plain HTML/JS + **Cytoscape.js or vis-network, vendored locally** · SSE served **only by the hub**.

**Right now (C3):**
1. `python --version` on all 5 laptops, and standardize on 3.12.
2. Build the wheelhouse:
   ```powershell
   pip download -d wheelhouse fastapi uvicorn httpx cryptography pyjwt pydantic pyotp qrcode faker kyber-py dilithium-py
   ```
3. To fetch Windows wheels from another machine:
   ```powershell
   pip download -d wheelhouse --only-binary=:all: --python-version 3.12 --platform win_amd64 cryptography pydantic
   ```
4. Install offline on each laptop:
   ```powershell
   pip install --no-index --find-links wheelhouse fastapi uvicorn httpx cryptography pyjwt pydantic pyotp qrcode faker kyber-py
   ```
5. Vendor every JS/CSS/font file. Copy everything to a USB stick.

### Topology (C1 + C2)

```
Browser ──http──> Hub 127.0.0.1:8080   (dashboard + officer UI + attack buttons + 1 SSE stream)
                    └─ /api/officer/* ──proxy──> SEJUVE local API 127.0.0.1:8001
Nodes ──POST metadata (fire-and-forget, ~200 ms timeout)──> Hub /internal/event
Peer API  :9001 SEJUVE · :9002 Registro Civil · :9003 CEA · :9004 Finanzas   ←── mTLS between nodes only
Local API :8001–8004 (127.0.0.1, officer/admin)
Registry  :8000  (signed config; the signature gives integrity, so TLS is optional)
```

### Repo layout
```
conector/
  common/   crypto.py  jws.py  audit.py  schemas.py  pseudonym.py  ratelimit.py  events.py
  registry/ app.py (:8000)  sign_config.py  global_config.yaml
  node/     peer_app.py  local_app.py  main.py (dual listener)  policy.py
            predicates/{registro_civil,cea,finanzas}.py
  hub/      app.py (:8080: UI static + SSE + /internal/event + officer proxy + attack triggers)
  ui/       index.html  app.js  vendor/
  pki/      make_ca.py → ca + 1 cert per node
  data/     seed.py (synthetic, Faker es_MX)
  attacks/  unauthorized_purpose.py  tamper_log.py  replay.py  rogue_node.py  enumerate.py
  evidence/ export.py → evidencia_<fecha>.zip
  verify.py
  run_all.ps1     docker-compose.yml (deployment story)
```
One generic node codebase configured by env vars (`NODE_ID`, `PEER_PORT`, `LOCAL_PORT`, `DB`).

### Request flow
1. Officer logs in through the hub (proxied to SEJUVE's local API), enters folio + CURP + declared address.
2. The SEJUVE node checks its cached signed policy, signs the request, seals it to each custodian, and POSTs over mTLS to the peer API.
3. The custodian checks mTLS, opens the envelope, verifies the signature, `jti`/`exp`, the policy (authoritative) and the rate limit, runs the predicate on its read-only view, signs the assertion, seals it back, and logs the transaction.
4. SEJUVE verifies the assertion, logs it, and keeps only the verdict + hash. Both nodes emit metadata events to the hub, which animates the UI.

### Work split

| Person | Owns | First deliverable (T+1h) |
|---|---|---|
| **CS / SW** | Hub (SSE + proxy + event endpoint), UI, officer screen, "Hoy vs. Conector" tab, one-click demo mode | Static mock of the screen + hub emitting fake events |
| **Robotics / Systems** | PKI, mTLS, dual listener, `run_all.ps1`, rate limiter, **attack scripts**, Wireshark (Npcap loopback), docker-compose, backup laptop + video | CA + certs + two nodes talking over mTLS |
| **DS1: crypto** | `crypto.py`, `jws.py`, kyber-py test, PQ spike, unit tests | **`crypto.py` stub** (identity functions) for DS2 in the first hour; PQ go/no-go by T+2h |
| **DS2: protocol** | `peer_app.py`/`local_app.py`, `policy.py`, predicates, synthetic DBs, pseudonyms, registry with 2-of-3 signatures | **JSON schemas frozen in the repo** + walking skeleton SEJUVE→RC over plain HTTP |
| **DS3: audit + compliance + pitch** | `audit.py`, `verify.py` with reconciliation, evidence export, anomaly flags (median/MAD), blast-radius panel, ISO/legal mapping, pitch, Q&A drills | Hash chain + verifier on a fake log; **current state law PDF downloaded** |

**Integration rule:** the schemas in §2.Q6 are frozen at T+1h. Everyone codes against them.

### Timeline (T0 ≈ Friday 14:00)

| Window | Milestone |
|---|---|
| T+0–1 | Python check, wheelhouse, schemas frozen, crypto stub, kyber-py test, mTLS spike, law PDF |
| T+1–5 | **M1, ~19:00:** walking skeleton SEJUVE→RC→answer→hub→UI, plain HTTP |
| T+5–10 | **M2, ~midnight:** mTLS + signatures + envelope + policy deny + hash chain + verifier with reconciliation + 2 attacks |
| T+10–14 | Evidence export, TOTP, citizen tracker, checkpoints, replay/rate-limit. **Sleep rotation starts** (3–4 h shifts; the pitcher gets 5 h). |
| T+14–17 | Polish, blast-radius panel, anomaly flags, **record the backup video** |
| **T+18 (~08:00 Sat)** | **FEATURE FREEZE.** Bug fixes only. |
| T+18–23 | Rehearse 10+ times with a timer, Q&A drills, test on the presentation laptop + hot spare |

### Priorities (MoSCoW, frozen)

- **Must:** 4 nodes + registry · mTLS on peer ports · signed + sealed envelope · policy deny · hash chain + verifier **with `tx_id` reconciliation** · hub + visualizer · officer screen through the hub · 2 attacks (Finanzas predial request blocked; log tampering detected) · `evidencia.zip`
- **Should** (only after the 3-minute flow runs **twice in a row without failing**): hybrid ML-KEM · TOTP + roles · signed checkpoints · citizen tracker · replay + rogue-node attacks · rate limit
- **Could:** blast-radius panel · anomaly flags · ML-DSA · Wireshark on stage · second laptop over LAN
- **Won't:** write operations, citizen wallet/VC, real IdP, live Docker, blockchain

> A flawless demo with 2 real attacks beats 6 half-working features.

### DLC 1: breach blast radius
**Not a simulation.** One panel computed from your synthetic data (about 1.5 h, DS3, after M2, Could):

| If the SEJUVE node is breached | Today (copied PDFs) | With the Conector |
|---|---|---|
| Records exposed | N full files | N verdicts + pseudonyms |
| Fields per person | INE scan, CURP, address, photo, signature… (~20) | 1 boolean + 1 pseudonym that can't be linked |
| Usable for identity theft | Yes | No |
| Who must be notified | Unknown | Exact list from the audit log |

Label it: *"datos sintéticos, supuestos explícitos"*.

---

## 4. ISO/IEC 27001:2022 + LGPDPPSO Qro mapping

### Annex A controls with live evidence

| Control | What the code does | Evidence |
|---|---|---|
| **A.5.14** Information transfer | Sealed envelope under a policy | Transfer log with policy_id |
| **A.5.15** Access control | Deny by default; custodian authoritative | Policy snapshot + denial records |
| **A.5.18** Access rights | Role → purpose | **Access review report** (role, last used, unused rights) |
| **A.5.3** Segregation of duties | Disjoint operator / DPO / admin roles | Role matrix |
| **A.5.17 / A.8.5** Authentication | Password + TOTP; node keys | Login log |
| **A.5.31** Legal requirements | `legal_basis` mandatory | Policy ↔ article table |
| **A.5.34** Privacy and protection of PII | Predicates only, keyed pseudonyms, no CURP at rest | Fields transferred = 0 |
| **A.8.3** Information access restriction | Read-only views, whitelisted predicates | Predicate catalog |
| **A.8.11** Data masking | HMAC pseudonyms in logs and UI | Sample log lines |
| **A.8.12** Data leakage prevention | Minimal assertions, short TTL | TTL config |
| **A.8.15** Logging | Hash chain, signed, two-sided | `audit_log.jsonl` + `chain_verification.json` |
| **A.8.16** Monitoring activities | Rate limits + anomaly flags | Alerts |
| **A.8.17** Clock synchronization | Timestamps + NTP | Clock-skew check |
| **A.8.20 / A.8.22** Network security / segregation | mTLS on the peer API; local API on 127.0.0.1; peer allowlist | Rejected-handshake log |
| **A.8.24** Use of cryptography | Documented suite, `alg` field | Crypto profile |
| **A.8.33** Test information | **Synthetic data only** | Seed script + statement |
| **A.5.28** Collection of evidence | Signed evidence pack | The zip |

### LGPDPPSO principles → code

| Principle / duty | In code |
|---|---|
| Licitud (lawfulness) | No `legal_basis` + policy → no query |
| Finalidad (purpose) | `purpose_code` signed and checked by the custodian |
| Proporcionalidad (minimization) | Booleans; fixed parameters |
| Calidad (quality) | Authoritative source; `data_as_of` |
| Información (notice) | Privacy-notice link per purpose in the UI |
| Responsabilidad (accountability) | Signed logs + evidence + access reviews |
| Deber de seguridad | mTLS, E2EE, MFA, keys; feeds the *documento de seguridad* |
| Deber de confidencialidad | Plaintext only at the two endpoints |
| ARCO | Access → citizen tracker; Rectification → at the custodian |
| Transferencias | Each query logged as a transfer with its legal basis |
| Vulneraciones (breaches) | Exact list of affected people from the log |
| Supresión (deletion) | Assertions expire; logs purged per retention |

> ⚠️ Replace every `art. __` with real articles from the **current** *Ley de Protección de Datos Personales en Posesión de Sujetos Obligados del Estado de Querétaro*. Check for 2025-reform harmonization.

### "Paquete de Evidencia" button
`evidencia_2026-11-28.zip`: `audit_log.jsonl` · `chain_verification.json` (signed) · `reconciliation.json` · `checkpoints.json` · `policy_snapshot.yaml` (with signatures) · `access_review.csv` · `soa_extract.html` (control → status → evidence link) · `incidentes.json`. Printable HTML, no PDF generation.

**Show `soa_extract.html` to the auditor mentors tonight** (Luis Madero, Gustavo Rangel or Alberto Uribe) and ask what evidence a state auditor would add.

---

## 5. 3-minute pitch (Spanish, ~380 words)

Time it. If it runs long, cut the crypto sentence. If the PQ spike failed, **remove "post-cuántico"** (C6).

**[0:00–0:25] Hook (presenter, eye contact)**
> "Para inscribirnos a este hackathon, los cinco subimos INE, CURP y comprobante de domicilio en un PDF. Una pregunta: ¿cuántas copias de su INE tiene hoy el gobierno del estado? Nadie lo sabe. Y cada copia es una fuga esperando ocurrir."

**[0:25–0:50] Problem**
> "Cada trámite pide los mismos documentos. Viajan por correo, se quedan en carpetas de cuatro dependencias. Si una cae, caen todas. Y ante la Ley de Protección de Datos del estado, la responsable es la dependencia, con equipos de TI de tres personas."

**[0:50–1:10] Solution**
> "Nuestra propuesta: verificar sin copiar. Cuando SEJUVE necesita saber si un joven tiene entre 18 y 29 años y vive en Querétaro, no pide documentos: le pregunta a la dependencia que ya tiene el dato, con un fundamento legal registrado, y recibe solo una respuesta: 'sí', firmada criptográficamente. El dato nunca sale de su dueño."

**[1:10–2:10] Live demo (second person clicks; demo mode pre-loaded)**
> "Estas son cuatro dependencias corriendo en nuestras laptops, sin internet. La funcionaria de SEJUVE captura el folio… *[click]* la pregunta viaja cifrada a Registro Civil y a la CEA… *[green]* cumple. Documentos copiados: cero.
> Ahora, un funcionario curioso pregunta a Finanzas si esta persona debe predial. *[click → red]* Bloqueado: SEJUVE no tiene fundamento legal para esa pregunta, y quedó registrado en ambas bitácoras.
> ¿Y si alguien borra ese registro? *[click]* La cadena se rompe, la bitácora de la otra dependencia no coincide, y lo detectamos."

**[2:10–2:35] Compliance + tech**
> "Cada consulta genera evidencia de operación para ISO 27001 (control de acceso, bitácoras, criptografía) y aplica en código los principios de finalidad y proporcionalidad de la ley estatal. Lo que pide un auditor se exporta con un botón. Usamos cifrado híbrido post-cuántico, sin blockchain, sin nube, y el directorio central nunca ve un solo dato personal."

**[2:35–3:00] Viability + close**
> "Es software libre: una máquina virtual por dependencia, en el centro de datos del estado, encima de sus bases actuales, sin reescribir nada. Proponemos un piloto de 90 días: SEJUVE y Registro Civil, un programa. Y cada ciudadano puede ver quién consultó sus datos y para qué. Menos copias, menos fugas, menos carga para TI. Verificar sin copiar. Somos Overfitters."

### Demo rules
- One-button demo mode. Nobody types on stage.
- Hot-spare laptop + backup video ready.
- Screen zoom at 150%.
- Keep the replay, rogue-node, enumeration and Wireshark demos for Q&A: *"¿Quieren ver qué pasa si intercepto el tráfico?"*

### Q&A owners
| Topic | Owner |
|---|---|
| Crypto / PQ / keys | DS1 |
| Network / mTLS / attacks / deployment | Robotics |
| Policy / legal / pseudonyms | DS2 |
| ISO / evidence / anomalies | DS3 |
| Architecture / scope / cost | CS |

---

## 6. Checklist for the first 30 minutes

- [ ] `python --version` on all 5 laptops → 3.12
- [ ] Wheelhouse + vendored JS on a USB stick
- [ ] Roles assigned (DS1, DS2, DS3, CS, Robotics)
- [ ] DS2: JSON schemas frozen in the repo
- [ ] DS1: `crypto.py` stub delivered + kyber-py order test run
- [ ] Robotics: CA + 2 nodes over mTLS
- [ ] DS3: current state law PDF downloaded
- [ ] Someone books 10 minutes with an auditor mentor to review `soa_extract.html` tonight
