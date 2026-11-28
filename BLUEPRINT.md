# ARCO: Blueprint (Overfitters, Hackathon Querétaro Digital 2026)

**Project:** **ARCO** (Arquitectura de Resguardo y Consulta Oficial): minimal-disclosure verification, a federated connector between Querétaro state agencies.
**Tagline:** *Verificar sin copiar.*
**On the name:** "ARCO" is also the standard acronym for the *derechos ARCO* (Acceso, Rectificación, Cancelación, Oposición; LPDPPSO Qro Arts. 37–51). In this document, **ARCO** is the project and the rights are always written **derechos ARCO**. The pitch uses the overlap on purpose (§5).
**Status:** v3.2. Includes Neon's review (C1–C7), Perea's red-team after verification (C8–C19), four design fixes from the plan audit (C20–C23), the follow-ups from verifying them (C24–C26) and the STI mentor session of 2026-11-27 15:00 (C27–C34; transcript in `doc/mentoria_2026-11-27_150057.md`). Verification notes: [doc/qa/red-team-perea-verdict.md](doc/qa/red-team-perea-verdict.md).

---

## 0. Corrections since v1 (read this first)

| # | Problem | Fix |
|---|---|---|
| C1 | The browser can't open SSE to nodes on `https://localhost:900x`: the CA is self-signed and the nodes require a client certificate | A **hub** at `http://127.0.0.1:8787` receives metadata events from the nodes (`POST /internal/event`) and serves **one** SSE stream to the browser |
| C2 | The officer UI has the same problem: it can't reach a node that requires client certs | **Each node has two listeners**: a peer API (mTLS, for other nodes) and a local API (`127.0.0.1`, plain HTTP, for the officer UI only). The hub proxies `/api/officer/*` to SEJUVE's local API. The browser talks to one origin: no CORS, no certificate prompts. |
| C3 | The wheelhouse only works for one exact Python version and OS | Everyone uses **Python 3.12 on Windows** (check now with `python --version`). Anyone on another version or OS installs directly while the Wi-Fi still works. |
| C4 | The tamper demo is weak without an anchor ("root just recomputes the chain") | Minimal **two-sided reconciliation on `tx_id`** moves to **Must** (about 45 min, it's a join in the verifier). Periodic checkpoints stay Should. |
| C5 | kyber-py's `encaps` return order has changed between versions | Run the 5-line test in §2.Q4 before writing any crypto code |
| C6 | The pitch claims post-quantum | If the PQ spike fails at T+1h, **remove the PQ sentence from the pitch**. The pitch must match what ships. |
| C7 | Node → hub events could take down the verification flow | Events are **fire-and-forget** (timeout around 200 ms, errors swallowed). If the dashboard dies, verification keeps working. |
| C8 | `req_hash` was undefined. If it were SHA-256 of the plaintext request, the CURP could be brute-forced from the exported log (Perea) | `req_hash = SHA-256(envelope bytes as sent)`. Both sides hold the identical bytes, so reconciliation still works, and the hash reveals nothing (§2.Q5) |
| C9 | The response's `sub` was a requester-side pseudonym the custodian can't compute (Perea) | `sub` removed from the assertion. Binding is `in_reply_to` + `req_hash`; the requester attaches its own pseudonym locally (§2.Q6) |
| C10 | Schema was missing the CEA input and the deny contract (Perea) | `cuenta_cea` added for CEA (the `declared_address` field was dropped again in C22); frozen deny response (§2.Q6) |
| C11 | SEJUVE kept only `assertion_hash`, so nobody could later prove what the custodian answered (Perea) | SEJUVE keeps the **full signed assertion** in the trámite file. After C9 it carries no CURP (§2.Q2) |
| C12 | 2-of-3 signatures covered policies but not the `nodes:` block with the public keys (Perea) | The **whole** `global_config.yaml` (nodes + policies) is one signed document; any change needs 2-of-3 (§2.Q3) |
| C13 | JWS claims weren't cross-checked against the envelope (Perea) | `env.from == iss`, `env.to == aud == me`, `0 < exp − iat ≤ 60`, `iat` not in the future (§2.Q4) |
| C14 | A rogue cert dies in uvicorn's TLS layer before FastAPI runs, so `incidentes.json` stays empty (Perea) | Two demos: bad/no cert → TLS refusal in the attack console; **revoked node** (valid CA cert, key not in the signed config) → rejected and logged by the app (§2.Q1) |
| C15 | A reused folio lets one officer query many citizens (Perea) | `expedientes_activos(folio, status, purpose_code, subject_pseudonym)`: one OPEN folio = one citizen |
| C16 | `domicilio_con_servicio_activo_en_qro` accepted any typed address, which is weaker than today's paper bill (Perea) | The predicate takes the **CEA account number** instead of a typed address (final form in C22: `cuenta_activa_en_municipio`). Knowing the account number ≈ holding the bill. No match → manual review |
| C17 | Legal articles were blank | Verified against the state law text. Perea's 63 and 64 fr. II are right; principles are Arts. 10–24 and the EIPD is Arts. 68–72 (§4) |
| C18 | Scope too large (Perea) | Cut: ML-DSA, median/MAD stats, Wireshark, 2nd laptop, interactive 2-of-3 UI, 30 s checkpoint daemon, on-stage TOTP enrollment. kyber-py go/no-go moves to T+1h (§3) |
| C19 | SQLite under concurrent node + verifier access (Perea) | `PRAGMA journal_mode=WAL` per DB file. Python's `sqlite3` already waits 5 s on a locked DB by default (§2.Q5) |
| C20 | After C9 the assertion named no subject, and `req_hash` covers an envelope the requester can't open. Nobody could later prove **which citizen** a signed "sí" was about | **Subject commitment:** `subject_commit = HMAC-SHA256(subject_salt, canon(subject))` with a fresh 32-byte salt per request. Salt and commitment travel in the request; the custodian recomputes the commitment, rejects a mismatch and echoes it in the signed assertion. The requester keeps the salt in the trámite file (§2.Q6) |
| C21 | Two-sided reconciliation (C4) assumes the two logs have different administrators, but STI operates every node (#17), so one root could rewrite both sides | Signed checkpoints also go to an **external witness outside STI's administration** (the Órgano Interno de Control / Contraloría). The verifier checks each log against the last witnessed head (§2.Q5) |
| C22 | `cuenta_activa_y_domicilio_coincide` made CEA process a typed address, although the program only needs "lives in Querétaro" | Predicate becomes **`cuenta_activa_en_municipio(cuenta_cea)`** with the municipality list fixed in the policy. No address travels and no free-text matching is needed (§2.Q6) |
| C23 | "The requester never stores the CURP" was not credible: SEJUVE holds the CURP of its own applicants | Claim corrected everywhere: the CURP stays in the trámite file where it already is; **the connector adds no new copy** and never writes it to its logs (#3, §4) |
| C24 | CEA doesn't serve San Juan del Río: the state water law gives that municipality its own operator (JAPAM). No CEA predicate covers the state's second-largest city | Stated as a coverage limit next to Registro Civil's (#11). San Juan del Río residents fall back to document review; a JAPAM node is the production path (§1) |
| C25 | The witness (C21) only protects what a checkpoint has already covered; entries after the last witnessed head can still be rewritten unnoticed | Stated as an explicit window in §2.Q5. Checkpoints after every deny and before every verify/export (C18) keep it short |
| C26 | The prepared Q&A answer on CEA in the Perea verdict still mentioned the typed address | Answer updated to C22's predicate in `doc/qa/red-team-perea-verdict.md`, marked as superseded |
| C27 | Mentor: the real blocker in government is that agencies won't share because "if it leaks, they blame whoever shared". The pitch argued savings and leaks, not that fear | New Q&A row #18 and pitch lines: the custodian never hands over the data, co-signs the policy, and gets **signed proof** of exactly what it answered, to whom and under which article. That proof is its legal backing after an incident (§1, §5) |
| C28 | Mentor: "si dices que ya lo probaste, ¿dónde están las evidencias?" The attack scripts left no evidence | The attack runner writes `pentest_report.html` + `.json` into `evidencia.zip`: attack, time, expected result, observed result, log entry that recorded it (§3, §4, Must) |
| C29 | Mentor: brute force, dictionary and enumeration/IDOR are the most common attacks, and CURPs are structured enough to enumerate | Officer login: 5 failed attempts → 5-minute lockout, logged. Query API: per-officer rate limit moves to Must. **No existence oracle**: the custodian answers the same `false` for "no such person" and "predicate false". **No sequential IDs**: folios, `tx_id` and evidence IDs are random, and every local-API object read checks the officer's authorization (§1 row 19) |
| C30 | Mentor: sanitize inputs, no special characters | Pydantic models with `extra="forbid"` and strict patterns for CURP, `cuenta_cea` and folio, enforced before any crypto or DB call; SQL stays parameterized (§1 row 19, Must) |
| C31 | Mentor: security headers on by default | Middleware on the hub and local APIs: `Content-Security-Policy: default-src 'self'`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Cache-Control: no-store` on API responses; `Strict-Transport-Security` on TLS listeners (Must, ~10 lines) |
| C32 | Mentor recommends CAPTCHA | **MFA + lockout stay the main control** on the officer login; a CAPTCHA only adds friction against cheap automation. The first decision kept it off the login, mainly because the offline demo can't load a third-party CAPTCHA. #91 extends it: a **self-hosted** CAPTCHA, generated and checked by the node with the standard library (no third party, works offline), goes on the officer login (`/acceso`) and on the citizen identification (`/mis-datos`). The challenge is an image grid: 3 × 3 pictures and "Selecciona todas las imágenes con …", 2 to 4 of them right, exact set required (a blind guess is right 1 time in 246). Every picture is a PNG the node draws for that challenge and never reuses, all nine padded to the same size, so nothing but the pixels gives the answer away; a vision model can still name the objects. Challenges expire after 2 minutes, work once and only for their purpose (login or tracker), and carry no citizen data: the CURP and folio never go into a CAPTCHA request. The server checks the CAPTCHA first; a wrong one is rejected before the password is checked and doesn't count as a failed login. Accessible alternative: a short arithmetic question in words instead of the pictures. A bot answers it every time, so the server gives it a stricter rate limit. Limits are per client (the hub vouches for the browser's address; forwarded headers count only from a proxy named in `ARCO_TRUSTED_PROXIES`), each client holds at most 10 pending challenges, and a flood evicts the flooder's own challenges instead of denying everyone. What it doesn't do: stop a vision model or a paid person, or stop someone who solves 5 CAPTCHAs from locking another officer's account for 5 minutes (the lockout is per account). The project's own automation (`attacks/`, tests) uses an explicit exemption, off by default and turned on only by `ARCO_CAPTCHA_AUTOMATION=1` in the environment of `run_all.py`; since `run_all.py` inherits the terminal's environment, that variable must not be left set there (`run_all.py` warns when it is on). The web has no way around it either way. The tracker backend doesn't exist yet (#26): the one-time pass it will check is built and tested, nothing consumes it today (§1 row 19, `doc/qa/captcha-modelo-amenaza.md`) |
| C33 | Mentor: "aterricen qué dato van a pedir y a quién", don't try to cover every trámite (SAT example) | Explicit **predicate catalog** in §2.Q3: three predicates, one custodian each, nothing else. The citizen tracker is pitched as the readable alternative to a privacy notice nobody reads (the mentor's "términos y condiciones" point) |
| C34 | In the mentor session the team said "CFE", described "a node that distributes the requests" and "changing the whole database". All three contradict the design | Words to avoid on stage (§5): state agencies only; no central node in the data path (the registry is a directory, queries go node to node); ARCO sits on top of the existing databases |
| C35 | The team wants the most important parts in Rust | Only the **crypto core** moves to Rust (`arco_core`, PyO3): envelope, JWS, `subject_commit`, `envelope_hash`, optionally chain verification. Nodes, hub, UI and storage stay in Python/JS. The Python implementation is built first and stays as the fallback, with interop tests between both. Gates at 18:00 (toolchain + PyO3 import on Windows) and 01:00 (interop passes), otherwise the demo runs on Python and the pitch doesn't mention Rust (WORKPLAN.md, #29) |

---

## 1. Red-team critique: what the auditor and the security judge will ask

Train every answer to fit in 20 seconds, using the pattern *"Correcto, en la demo… en producción…"*.

| # | Attack in Q&A | Why it's real | How to neutralize it |
|---|---|---|---|
| 1 | **"Software can't be ISO 27001 compliant."** | ISO 27001 certifies an ISMS, not a product | Say: *"El conector genera evidencia de operación para controles del Anexo A dentro del SGSI de cada dependencia."* Know the basics: 93 controls in 4 themes (5 Organizational, 6 People, 7 Physical, 8 Technological); clause 6.1.3 (SoA), 9.1 (monitoring). |
| 2 | **"It's not blind."** | The custodian learns that citizen X applied to a SEJUVE program, and that metadata is personal data. Real blind queries (PIR/PSI) are out of scope. | Blind **for the requester**, which never sees the data. The custodian already holds the data; it only learns that a query happened, and that fact is logged and visible to the citizen. Name: **"Verificación de Mínima Divulgación"**. |
| 3 | **"How does the custodian find the citizen without the CURP?"** | It can't. Also, a CURP has low entropy (derived from name, birth date and state), so a plain SHA-256 can be brute-forced. | The CURP travels **only inside the E2EE envelope, only to the custodian that already has it**. The requester already holds it in the applicant's trámite file; **the connector adds no new copy** and never writes it to its logs (C23). Logs use `HMAC-SHA256(k_node_local, CURP)` with a **different key per node**, so cross-agency joins are impossible without the keys. `req_hash` is computed over the encrypted envelope, never over plaintext (C8). |
| 4 | **"A corrupt SEJUVE officer looks up their ex."** (insider fishing) | "Purpose" is just a string | Layers: (a) purpose authorized in the signed policy for the requester→custodian→predicate tuple; (b) mandatory folio bound to one citizen (`expedientes_activos`, C15); (c) per-officer rate limit; (d) statistical anomaly flags; (e) officer identity logged on both sides; (f) citizen tracker *"¿Quién consultó mis datos?"* (Estonia does this). Deterrence through attribution. |
| 5 | **"The Trust Registry is the new crown jewel."** | Compromise it and you can inject rogue keys or policies | Signed, versioned global config (X-Road model) covering node keys **and** policies. Any change needs **2-of-3 signatures** (STI + requester DPO + custodian DPO). Nodes verify and cache it, so they keep working while the registry is down, until the config expires. |
| 6 | **"A hash chain is useless if root rewrites it."** | Correct, an unanchored chain is theater | (a) **Two-sided reconciliation**: requester and custodian log the same `tx_id` + `req_hash`, so a deletion on one side shows up. (b) Signed checkpoints to the registry, the peers and an **external witness that STI does not administer** (the agency's Órgano Interno de Control or the Contraloría). Reconciliation alone only helps when the two logs have different administrators; with STI running every node, the witness is what stops a single root from rewriting both sides (C21). The design is close to Certificate Transparency, without consensus or tokens. |
| 7 | **"Where are your private keys?"** | In the demo, local key files on disk | Demo: unencrypted local key files (gitignored). On POSIX every private file (node keys, `hmac.key`, `audit_ed25519.key`, `auth.db`, demo credentials and enrollment URIs, `hub/internal.key`, CA/TLS keys in `pki/out/`, `registry/demo.py` signer keys) is created `0o600` from the first byte (`common/util.write_private`, no chmod-after-write window) inside `0o700` directories (`data/<node>/`, `pki/out/`), whatever the umask (#113, KEY-01). On Windows chmod protects nothing: the files rely on the user profile's ACL, so a demo laptop must not be shared between users. 100% synthetic data. Production: USB HSM / PKCS#11 (SoftHSM2 / Nitrokey-class) or OpenBao, with rotation and revocation through the registry. Say it before they ask. |
| 8 | **"Post-quantum is buzzword padding."** | Pure-Python ML-KEM is not constant-time; Harvest Now, Decrypt Later only threatens confidentiality | *"The request carries a CURP plus a purpose; who applied for which social program is sensitive for decades. That's what the hybrid KEM protects. Signatures only need to be unforgeable today: Ed25519 with an `alg` field for agility toward ML-DSA. The pure-Python version is a demo; production uses liboqs / OpenSSL 3.5."* |
| 9 | **"What's the legal basis? Do you need consent?"** | Both directions are transfers between responsables: SEJUVE sends the CURP, the custodian sends back a verdict | **Art. 64 fr. II** LPDPPSO Qro (same exception in Art. 16 fr. II): no consent needed when the data is used for powers "propias, compatibles o análogas" with the original purpose. **Art. 60**: formalize with a convenio (not needed when exercising expressly conferred powers). **Art. 63**: the transferring party communicates its aviso de privacidad to the receiver. **Art. 61**: the receiver may use the data only for the transferred purpose (the legal anti-hoarding duty). **Arts. 68–70**: any system with transfers is "tratamiento intensivo" (Art. 69 fr. III), so an EIPD goes to the Comisión **30 days** before go-live. The guarantor named in the law is the Comisión de Transparencia y Acceso a la Información Pública (Infoqro). Its post-2025 status is unconfirmed, so don't name a successor. |
| 10 | **"CEA water contracts are in the parents' name."** | A young person living with their parents isn't the account holder | The applicant gives the **CEA account number** printed on the bill. CEA answers `cuenta_activa_en_municipio: true` when the account is active and its service address is in one of the municipalities fixed in the policy. Knowing the account number is roughly what holding the bill proves today, without uploading it. No address is typed or transferred: the program needs "lives in Querétaro", not the exact address (C22). `false` → manual review, never rejection. CEA's aviso de privacidad must list this transfer (Art. 63). |
| 11 | **"Registro Civil Qro only has people registered in Querétaro."** | RENAPO is federal (excluded) | Clear scope: *"Pilot coverage: people registered in Querétaro. Everyone else falls back to today's process, and we still remove most of the copies."* Same for residence: CEA serves every municipality except **San Juan del Río**, which has its own water operator (JAPAM). Residents there fall back to document review until a JAPAM node joins (C24). |
| 12 | **"`false` auto-rejects a young person."** | Automated adverse decision | `false` **never** rejects; it sends the case to manual review. Rectification happens at the source (derechos ARCO), and fixing it once fixes it everywhere. |
| 13 | **"Your dashboard sees everything, so it's a honeypot."** | The demo visualizer watches every node | **Metadata only** (pseudonyms, purpose, decision; never values). In production each agency sees its own node, and STI sees aggregates. UI label: *"Vista de demostración: solo metadatos."* |
| 14 | **"Why not just deploy X-Road?"** | It's open source | *"X-Road moves data; we move assertions. Our contribution is the minimal-assertion layer, purpose enforcement, automatic ISO evidence and the citizen tracker, and it could run on top of X-Road in production. X-Road needs a central server, security servers, TSA and OCSP; that's heavy for a 3-person IT team."* |
| 15 | **"Legacy DB integration is where breaches happen."** | A connector with SQL access is attack surface | Read-only user on a **column-restricted view**. Named, parameterized predicates. No SQL passthrough. |
| 16 | **"Custodian offline means the trámite stops."** | P2P availability | Fallback to the current manual process, idempotent requests (by `jti`), SLA monitoring. Never worse than today. |
| 17 | **"A 3-person IT team can't run a VM, mTLS and an HSM per agency."** | Real operational load | STI deploys and operates standardized nodes in the State Data Center. The agency exposes one read-only SQL view, and its DPO holds a policy-signing key. Honest limit: STI admins with root on a node VM are a trusted party, as they are today; 2-of-3 signing stops them from changing policies alone, and the external witness of log checkpoints (C21) stops them from rewriting history unnoticed. Confirm with the STI mentors where agency systems run today. |
| 18 | **"¿Por qué la CEA le compartiría datos a SEJUVE? Si hay una fuga, la culpan a ella."** | The blocker the STI mentor named (C27): agencies are closed because whoever shares gets the blame | The CEA **doesn't share data**: it answers sí/no and keeps custody. It co-signs the policy that allows the question, so nothing is asked without its consent, and every answer is signed evidence of what it handed over, to whom and under which article (64 fr. II). If SEJUVE leaks, the CEA can prove it only ever sent a boolean. ARCO turns sharing from a liability into a documented, defensible act. |
| 19 | **"¿Qué pasa con fuerza bruta o enumeración de CURPs?"** | Mentor's top attacks; CURPs are structured | Officer login: MFA + 5 failed attempts → 5-minute lockout. Queries: per-officer rate limit, one folio = one citizen, deterministic alerts. The custodian returns the same `false` whether the person doesn't exist or the predicate is false, so there's no existence oracle. No sequential IDs anywhere; each object read checks authorization (IDOR). Strict input validation, security headers. A self-hosted CAPTCHA on the officer login and on the citizen identification adds friction against cheap automated attempts; it is an extra layer, not the main control. It runs on our node, receives no citizen data, and each challenge expires and works once. A vision model can still recognise the pictures, a bot answers the accessible text alternative every time (hence its stricter limit), and solving 5 of them is enough to lock someone else's account for 5 minutes (C29–C32). *"¿Quieren verlo?"* → run `enumerate.py`. |
| 20 | **"Dicen que lo probaron. ¿Dónde está la evidencia?"** | The mentor's exact question | Open `pentest_report.html` from `evidencia.zip`: every attack with its time, expected and observed result, and the log entry that recorded it (C28). |
| 21 | **"¿Por qué Rust? ¿Y por qué no todo en Rust?"** | Only if `arco_core` ships (C35) | The code that touches keys and plaintext is in Rust: memory safety and constant-time RustCrypto implementations, which matters most there. Everything that only moves metadata stays in Python, where the team is fastest and the code is easiest for a 3-person IT team to maintain. The two implementations share one wire format and are tested against each other. Honest limit: the RustCrypto crates have no formal certification (FIPS 140-3); production would use a validated module or an HSM. |

---

## 2. The 7 design questions

### Q1. Node hardening

| Layer | Production (say it) | Demo (build it) |
|---|---|---|
| Network | Interop VLAN for the peer API; officer API on the internal LAN; egress only to peers + registry | Peer API on `:900x` (mTLS); local API on `127.0.0.1:800x` (**A.8.22 segregation of networks**) |
| Transport | mTLS with a state internal CA; TLS 1.3 | ✅ mTLS with a local CA (`pki/make_ca.py`) |
| Runtime | Rootless container, read-only filesystem, non-root user, seccomp | Local Python processes orchestrated by `run_all.py` (no Docker required offline). |
| Data | Read-only DB user on a view | ✅ Each node has its own SQLite "legacy DB" + a separate audit DB |
| Keys | HSM / PKCS#11 / OpenBao | Unencrypted local demo key files (`data/<node>/*.key`, `pki/out/*.key`, gitignored; on POSIX all private files are born `0o600` in `0o700` directories, #113; on Windows only the profile ACL protects them) + synthetic data |
| Abuse | Rate limiting per officer and per peer; anomaly alerts | ✅ Token bucket in memory |
| Time | NTP from the State DC (A.8.17); optionally RFC 3161 TSA | Local clock; mention NTP |

**uvicorn gotcha:** uvicorn **doesn't expose the client certificate** in the ASGI scope. mTLS gates the channel (only certs from the state CA get in), and the **app-layer signature binds identity**: the signed `iss` must match the node's key in the registry.

**Consequence for the rogue-node demo (C14):** a bad certificate dies in the TLS handshake before FastAPI runs, so the node app never logs it. Show two cases: (1) no cert or a self-signed cert → the attack console shows the TLS refusal; (2) **revoked node**: valid CA cert, but its key was removed from the signed config → the app rejects it and writes it to `incidentes.json`. Case 2 is also the realistic scenario (a decommissioned or compromised agency node).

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
3. **Assertions expire for use:** `exp` is about 10 min, so a leaked assertion can't be replayed into another trámite. The requester keeps the **full signed assertion** in the trámite file as evidence (C11). It carries no CURP, and an expired signature still proves what the custodian said. Together with the stored `subject_salt` it also proves **about whom** (C20).
4. **The law backs it:** Art. 61 LPDPPSO Qro obliges the receiver to use transferred data only for the purpose it was transferred for.

### Q3. Permission matrix and legal purpose

**Deny by default.** A row in the signed registry config:

```yaml
- policy_id: POL-SEJUVE-RC-001
  requester: sejuve
  custodian: registro_civil
  purpose_code: SEJUVE-JUVENTUDES-2026
  legal_basis: "LPDPPSO-Qro arts. 16 fr. II, 63, 64 fr. II ; Reglas de Operación Programa __ ; Convenio SEJUVE-RC __ (art. 60)"
  predicates: [{name: edad_en_rango, params: {min: 18, max: 29}}]   # fixed params
  roles: [operador_tramite]
  requires_folio: true
  folio_binding: one_subject   # expedientes_activos: 1 OPEN folio = 1 citizen
  rate_limit: {per_officer_per_hour: 30}
  valid: {from: 2026-01-01, to: 2026-12-31}
  signatures: [sti, dpo_sejuve, dpo_rc]   # 2-of-3 required
```

- Enforced on **both** sides. The requester fails fast; the **custodian is authoritative**.
- Predicates are named functions implemented by the custodian, with whitelisted parameters. Never free-form SQL.
- Denial reason codes: `POLICY_NO_PURPOSE`, `PREDICATE_NOT_ALLOWED`, `RATE_LIMIT`, `FOLIO_MISSING`. Logged on both sides.
- Production: OPA or Cedar. Demo: a Python dict loaded from the signed YAML.
- Policy rows **and** the `nodes:` block (public keys `x_pub`, `kem_ek`, `ed25519_vk`) live in **one** signed document; any change needs 2-of-3 (C12). Otherwise compromising the registry could swap in an attacker's `kem_ek`.
- Demo: a pre-signed `global_config.yaml` plus a `bad_policy_1sig.yaml` that the nodes reject live. No interactive signing UI.

**Predicate catalog (C33, closed list).** ARCO answers these questions and nothing else:

| Predicate | Custodian | Input (inside the envelope) | Output | Requester / purpose | Legal basis |
|---|---|---|---|---|---|
| `edad_en_rango(min=18, max=29)` | Registro Civil | `curp` | boolean | SEJUVE / SEJUVE-JUVENTUDES-2026 | Arts. 16 fr. II, 64 fr. II |
| `cuenta_activa_en_municipio(municipios=[…])` | CEA | `cuenta_cea` | boolean | SEJUVE / SEJUVE-JUVENTUDES-2026 | Arts. 16 fr. II, 64 fr. II |
| `adeudo_refrendo_vehicular` | Finanzas | `curp` | none: **no policy exists**, always denied | (demo of the insider attack) | none (Arts. 12, 19) |

A new question means a new signed policy row, never a free-form query.

### Q4. Transport and E2EE crypto

**Classical mTLS transport + a hybrid envelope at the application layer.** The envelope keeps the payload opaque across proxies, load balancers and WAFs that terminate TLS.

| Option | Windows | Verdict |
|---|---|---|
| `cryptography` (X25519, Ed25519, AES-GCM, HKDF) | ✅ | **Use for everything classical** |
| `liboqs-python` | ⚠️ Needs CMake + MSVC | **Avoid** (unless someone has WSL already working) |
| `pqcrypto` | ❓ Wheels vary by version | Second option |
| `kyber-py` / `dilithium-py` (pure Python) | ✅ | **Safe default for the demo.** Not constant-time; say so. |
| `cryptography` ML-KEM API (OpenSSL 3.5) | ❓ Depends on version | Check with `pip show cryptography` |

**Decision rule:** if hybrid ML-KEM isn't working at **T+1h**, ship classical X25519 with an `alg` field, say "PQ-ready by design" and **remove the PQ sentence from the pitch** (C6). ML-DSA is cut (C18).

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

**JWS checks after opening (C13), in `common/jws.py`:** signature valid under the `iss` key from the signed config · `env.from == iss` · `env.to == aud == MY_NODE_ID` · `0 < exp − iat ≤ 60` for requests · `iat ≤ now + 30 s` · `exp > now` · `jti` not seen before · on requests (custodian side): `subject_commit == HMAC-SHA256(subject_salt, canon(subject))` · on assertions (requester side): the echoed `subject_commit` equals the one it sent (C20). Any failure → deny + incident.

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

**`req_hash` = SHA-256 of the envelope bytes as sent (C8).** Never hash the plaintext request: a CURP is enumerable, so a plaintext hash in an exported log can be reversed offline. The envelope contains a random nonce and an ephemeral key, and both sides hold the identical bytes, so reconciliation still works.

**SQLite (C19):** run `PRAGMA journal_mode=WAL` once per DB file so the verifier and export can read while the node writes. Python's `sqlite3` already waits 5 s on a locked DB by default. Use one connection per request or thread.

**Verifier (`verify.py` + UI button):**
1. Recompute the chain and check each signature, reporting `OK` or `BREAK at seq N`.
2. **Reconciliation (Must, C4):** join the requester and custodian logs on `tx_id`. Flag any entry that exists on only one side or whose `req_hash` differs.
3. (Should) Check signed checkpoints `{node, seq, head_hash, ts}`, emitted on demand (before verify/export and after every deny) rather than by a 30 s daemon (C18).
4. (Should, C21) **External witness.** Each checkpoint is also delivered to a party STI does not administer. The verifier checks that every node's log still contains the last witnessed `(seq, head_hash)`; a log rewritten after that checkpoint fails even if both sides were rewritten consistently. Production: the agency's Órgano Interno de Control or the Contraloría receives them (confirm with the STI mentors which body fits). Demo: a `testigo/checkpoints.jsonl` file that the nodes only append to, labeled as a stand-in.

**What each mechanism covers.** Chain + signatures: an edit by someone without the node key. Reconciliation: one side deleting or changing an entry. Witness: the same administrator rewriting both sides, **up to the last witnessed checkpoint**. Entries written after it are only protected once the next checkpoint goes out, which is why checkpoints follow every deny and precede every verify/export (C25). Say this split in Q&A instead of calling the log "inalterable".

**Derechos ARCO:** logs hold pseudonyms, not PII. Retention follows the legal period, then purge. With blockchain you couldn't delete anything.

### Q6. Payload schema

**JWS/JWT with EdDSA** (PyJWT or joserfc), inside the envelope. SD-JWT / W3C VC is the future citizen-wallet direction; don't build it.

**Request (signed by the requester, sealed to the custodian):**
```json
{
  "iss": "sejuve", "aud": "registro_civil",
  "jti": "9f1c…", "iat": 1764259200, "exp": 1764259260,
  "purpose_code": "SEJUVE-JUVENTUDES-2026", "policy_id": "POL-SEJUVE-RC-001",
  "folio": "SEJ-2026-3f9a1c7e5b2d",
  "officer_ref": "sejuve:op:7f3a",
  "subject": {"curp": "…"},
  "subject_salt": "b64url(32 random bytes)",
  "subject_commit": "hmac-sha256:…",
  "predicates": [{"name": "edad_en_rango", "params": {"min": 18, "max": 29}}]
}
```
`subject.curp` exists only inside the E2EE envelope. For CEA the subject is `{"cuenta_cea": "…"}` and the predicate is `{"name": "cuenta_activa_en_municipio", "params": {"municipios": ["…"]}}`, with the municipality list fixed in the policy (C22). Each custodian receives only the fields its predicate needs (C10, C16).

**Subject commitment (C20).** `subject_salt` is 32 fresh random bytes per request (one per custodian, never reused). `subject_commit = HMAC-SHA256(key=subject_salt, msg=canon(subject))`. The custodian recomputes it over the subject it actually evaluated and denies with `SUBJECT_COMMIT_MISMATCH` if it differs. Because the salt is random, the commitment reveals nothing about the CURP and can't be brute-forced or linked across requests.

**Response assertion (signed by the custodian, sealed back to the requester):**
```json
{
  "iss": "registro_civil", "aud": "sejuve",
  "jti": "a77e…", "in_reply_to": "9f1c…", "req_hash": "sha256:…",
  "subject_commit": "hmac-sha256:…",
  "iat": 1764259201, "exp": 1764259801,
  "status": "allow",
  "purpose_code": "SEJUVE-JUVENTUDES-2026",
  "result": {"edad_en_rango_18_29": true},
  "source": "registro_civil:actas", "data_as_of": "2026-11-26"
}
```

No `sub`: the custodian can't compute the requester's pseudonym (C9). The assertion is bound to its request by `in_reply_to` + `req_hash`, and to the citizen by `subject_commit` (C20). The requester stores `subject_salt` next to the signed assertion in the trámite file. To prove later that this "sí" was about this person, it shows the subject, the salt and the assertion: anyone can recompute the HMAC and check the custodian's signature, without the custodian and without opening the envelope. The salt is never logged and never sent to the hub.

**Deny response (signed and sealed like an assertion, C10):**
```json
{"iss": "finanzas", "aud": "sejuve", "jti": "…", "in_reply_to": "…", "req_hash": "sha256:…",
 "iat": 1764259201, "status": "deny", "code": "POLICY_NO_PURPOSE", "tx_id": "…"}
```
Codes: `POLICY_NO_PURPOSE`, `PREDICATE_NOT_ALLOWED`, `SUBJECT_FIELDS_NOT_ALLOWED`, `FOLIO_MISSING`, `FOLIO_SUBJECT_MISMATCH`, `SUBJECT_COMMIT_MISMATCH`, `RATE_LIMIT`, `REPLAY`, `EXPIRED`, `BAD_CLAIMS`, `BAD_SIGNATURE`, `UNKNOWN_NODE`. The frozen list lives in `common/schemas.py`.

**Anti-replay:** the custodian caches `jti` values; request `exp` ≤ 60 s; a repeated `jti` is rejected.

**Hub event (metadata only, C1/C7):**
```json
{"ts": "…", "node": "registro_civil", "kind": "query_in|query_out|deny|attack|verify",
 "peer": "sejuve", "purpose_code": "…", "decision": "allow|deny", "reason": "…",
 "tx_id": "…", "iso": ["A.5.14", "A.8.15"]}
```

### Q7. Officer authentication and UI

**Demo:** password (argon2/bcrypt) + **TOTP with `pyotp`** on the real login path, plus the self-hosted CAPTCHA on the credentials step (C32, sent once with the login, not asked again for the code). On stage, Demo Mode uses pre-authenticated sessions with a role switcher clearly labeled "Modo demo". Nobody enrolls a QR code live (C18). **Production:** state IdP via OIDC (Keycloak) + MFA, ideally WebAuthn/FIDO2.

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
**Python 3.12 on everyone's laptop** · crypto core in **Rust** (`arco_core`, PyO3 + maturin; Python fallback, C35) · FastAPI + uvicorn · httpx · cryptography · PyJWT · pydantic · pyotp + qrcode · Faker (es_MX) · kyber-py · SQLite · frontend: plain HTML/JS + **Cytoscape.js or vis-network, vendored locally** · SSE served **only by the hub**.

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
Browser ──http──> Hub 127.0.0.1:8787   (dashboard + officer UI + attack buttons + 1 SSE stream)
                    └─ /api/officer/* ──proxy──> SEJUVE local API 127.0.0.1:8001
Nodes ──POST metadata (fire-and-forget, ~200 ms timeout)──> Hub /internal/event
Peer API  :9001 SEJUVE · :9002 Registro Civil · :9003 CEA · :9004 Finanzas   ←── mTLS between nodes only
Local API :8001–8004 (127.0.0.1, officer/admin)
Registry  :8000  (signed config; the signature gives integrity, so TLS is optional)
```

### Repo layout
```
hackaton-cripto-2026/
  arco_core/ Rust + PyO3 crypto core (X25519+ML-KEM-768, Ed25519, subject_commit)
  common/    crypto.py  jws.py  audit.py  schemas.py  pseudonym.py  headers.py  events.py  config.py  keys.py  internal.py  native.py  util.py
  config/    global_config.yaml  nodes.json  trust_roots.json
  registry/  app.py (:8000)  sign_config.py  trust.py  demo.py
  node/      app.py  main.py (dual listener)  auth.py  client.py  peers.py  policy.py  predicates.py  ratelimit.py  alerts.py  expedientes.py
  hub/       app.py (:8787: UI static + SSE + /internal/event + officer proxy)
  web/       Next.js 16 static export (web/out/) — /, /acceso, /panel/*, /mis-datos, /auditoria, /pitch
  pki/       make_ca.py → ca + 1 cert per node
  data/      seed.py (synthetic, Censo 2020)  curp.py  cuentas.py  keys.py
  attacks/   run.py  report.py  unauthorized_purpose.py  tamper_log.py  replay.py  rogue_node.py  enumerate.py
  evidence/  export.py → evidencia_<fecha>.zip
  verify.py
  run_all.py
```
One generic node codebase launched via `python -m node.main <node_id>`, reading ports from `config/nodes.json` and data path from `ARCO_DATA_DIR`.

### Request flow
1. Officer logs in through the hub (proxied to SEJUVE's local API), enters folio + CURP + CEA account number.
2. The SEJUVE node checks its cached signed policy, signs the request, seals it to each custodian, and POSTs over mTLS to the peer API.
3. The custodian checks mTLS, opens the envelope, verifies the signature, `jti`/`exp`, the policy (authoritative) and the rate limit, runs the predicate on its read-only view, signs the assertion, seals it back, and logs the transaction.
4. SEJUVE verifies the assertion (including that `subject_commit` matches what it sent), logs `decision` + `assertion_hash`, and files the full signed assertion + `subject_salt` in the trámite file (C11, C20). Both nodes emit metadata events to the hub, which animates the UI.

### Work split

| Person | Owns | First deliverable (T+1h) |
|---|---|---|
| **UI + hub: Felipe Pacheco** | Hub (SSE + proxy + event endpoint), UI, officer screen, "Hoy vs. Conector" tab, one-click demo mode | Static mock of the screen + hub emitting fake events |
| **Robotics / Systems: Diego Pasaye** | PKI, mTLS, dual listener, `run_all.ps1`, rate limiter, **attack scripts** (incl. revoked node and `bad_policy_1sig.yaml`), docker-compose, backup laptop + video | CA + certs + two nodes talking over mTLS |
| **DS1, crypto: Santiago Saldaña** | `crypto.py`, `jws.py`, kyber-py test, PQ spike, unit tests | **`crypto.py` stub** (identity functions) for DS2 in the first hour; PQ go/no-go by T+1h |
| **Protocol (ITC): Alondra Landín** | `peer_app.py`/`local_app.py`, `policy.py`, predicates, synthetic DBs, pseudonyms, `expedientes_activos`, registry with 2-of-3 signatures over nodes + policies | **JSON schemas frozen in the repo** + walking skeleton SEJUVE→RC over plain HTTP |
| **DS3, audit + compliance + pitch: Diego Perea** | `audit.py`, `verify.py` with reconciliation, evidence export, deterministic alert rules (rate limit, unauthorized purpose, folio mismatch), static blast-radius table, ISO/legal mapping, pitch, Q&A drills | Hash chain + verifier on a fake log; **current state law PDF downloaded** |

**Integration rule:** the schemas in §2.Q6 are frozen at T+1h. Everyone codes against them.

### Timeline (T0 ≈ Friday 14:00)

| Window | Milestone |
|---|---|
| T+0–1 | Python check, wheelhouse, schemas frozen, crypto stub, **kyber-py go/no-go**, mTLS spike |
| T+1–5 | **M1, ~19:00:** walking skeleton SEJUVE→RC→answer→hub→UI, plain HTTP |
| T+5–10 | **M2, ~midnight:** mTLS + signatures + envelope + policy deny + hash chain + verifier with reconciliation + 2 attacks |
| T+10–14 | Evidence export, TOTP, citizen tracker, checkpoints, replay/rate-limit. **Sleep rotation starts** (3–4 h shifts; the pitcher gets 5 h). |
| T+14–17 | Polish, static blast-radius table, **record the backup video** |
| **T+18 (~08:00 Sat)** | **FEATURE FREEZE.** Bug fixes only. |
| T+18–23 | Rehearse 10+ times with a timer, Q&A drills, test on the presentation laptop + hot spare |

### Priorities (MoSCoW, frozen)

- **Must:** 4 nodes + registry · mTLS on peer ports · signed + sealed envelope with `subject_commit` (C20, ~10 lines in `jws.py`) · policy deny · hash chain + verifier **with `tx_id` reconciliation** · hub + visualizer · officer screen through the hub · 2 attacks (Finanzas refrendo vehicular request blocked; log tampering detected) · `evidencia.zip` with `pentest_report` (C28) · per-officer rate limit (C29) · strict input validation + security headers (C30, C31) · random IDs and no existence oracle (C29, design rules, zero extra code)
- **Should** (only after the 3-minute flow runs **twice in a row without failing**): `expedientes_activos` folio binding · hybrid ML-KEM · TOTP + roles + login lockout (not enrolled on stage) · on-demand signed checkpoints + witness file (C21) · citizen tracker · replay + revoked-node + enumeration attacks
- **Could:** static blast-radius table · median/MAD anomaly stats
- **Won't:** write operations, citizen wallet/VC, real IdP, live Docker, blockchain, ML-DSA, Wireshark on stage, second laptop, interactive 2-of-3 signing UI, checkpoint daemon

> A flawless demo with 2 real attacks beats 6 half-working features.

### DLC 1: breach blast radius
**Not a simulation.** A static HTML table whose numbers come from a small script over the synthetic seed data (about 1 h, DS3, after M2, Could):

| If the SEJUVE node is breached | Today (copied PDFs) | With the Conector |
|---|---|---|
| Records exposed | N full files | N verdicts + pseudonyms |
| Fields per person | Official ID scan, CURP, address, photo, signature… (~20) | 1 boolean + 1 pseudonym that can't be linked |
| Usable for identity theft | Yes | No |
| Who must be notified | Unknown | Exact list by recomputing `HMAC(k_node, CURP)` over the custodian's DB (or, at SEJUVE, matching `subject_pseudonym` in `expedientes.db` to the `folio` pointing to the trámite case file) |

Label it: *"datos sintéticos, supuestos explícitos"*.

---

## 4. ISO/IEC 27001:2022 + LPDPPSO Qro mapping

### Annex A controls with live evidence

| Control | What the code does | Evidence |
|---|---|---|
| **A.5.14** Information transfer | Sealed envelope under a policy | Transfer log with policy_id |
| **A.5.15** Access control | Deny by default; custodian authoritative | Policy snapshot + denial records |
| **A.5.18** Access rights | Role → purpose | **Access review report** (role, last used, unused rights) |
| **A.5.3** Segregation of duties | Disjoint operator / DPO / admin roles | Role matrix |
| **A.5.17 / A.8.5** Authentication | Password + TOTP; node keys | Login log |
| **A.5.31** Legal requirements | `legal_basis` mandatory | Policy ↔ article table |
| **A.5.34** Privacy and protection of PII | Predicates only, keyed pseudonyms, no CURP in connector logs and no new copy of it | Fields transferred = 0 |
| **A.8.3** Information access restriction | Read-only views, whitelisted predicates | Predicate catalog |
| **A.8.11** Data masking | HMAC pseudonyms in logs and UI | Sample log lines |
| **A.8.12** Data leakage prevention | Minimal assertions, short TTL | TTL config |
| **A.8.15** Logging | Hash chain, signed, two-sided | `audit_log.jsonl` + `chain_verification.json` |
| **A.8.16** Monitoring activities | Rate limits + anomaly flags | Alerts |
| **A.8.17** Clock synchronization | Timestamps + NTP | Clock-skew check |
| **A.8.20 / A.8.22** Network security / segregation | mTLS on the peer API; local API on 127.0.0.1; peer allowlist | Rejected-handshake log |
| **A.8.24** Use of cryptography | Documented suite, `alg` field | Crypto profile |
| **A.8.33** Test information | **Synthetic data only** | Seed script + statement |
| **A.8.26** Application security requirements | Security headers, no sequential IDs, no existence oracle | Header config + design rules |
| **A.8.28** Secure coding | Strict input validation before crypto/DB; parameterized SQL | Pydantic models |
| **A.8.29** Security testing in development and acceptance | Scripted attacks run against the demo, results recorded | `pentest_report.html` / `.json` |
| **A.5.28** Collection of evidence | Signed evidence pack | The zip |

### LPDPPSO principles → code

| Principle / duty | LPDPPSO Qro | In code |
|---|---|---|
| Licitud (lawfulness) | Art. 11 | No `legal_basis` + policy → no query |
| Finalidad (purpose) | Art. 12 | `purpose_code` signed and checked by the custodian |
| Lealtad (fairness) | Art. 13 | No hidden queries: each one is logged and visible to the citizen |
| Consentimiento and exceptions | Arts. 14–16 (16 fr. II) | Each policy records the consent exception it relies on |
| Calidad (quality) and retention | Arts. 17–18 | Authoritative source; `data_as_of`; documented purge procedure |
| Proporcionalidad (minimization) | Art. 19 ("estrictamente necesarios") | Booleans; fixed parameters; each custodian gets only its predicate's fields |
| Información (notice) | Arts. 20–22 | Privacy-notice link per purpose in the UI |
| Responsabilidad; by design and by default | Arts. 23–24 (fr. VII–VIII) | Signed logs, evidence pack, access reviews; minimization is the default |
| Security measures in a **sistema de gestión** | Arts. 25–28 | mTLS, E2EE, MFA, keys. Art. 28 requires the measures to be documented in a management system: the legal hook for an ISO 27001 ISMS |
| Documento de seguridad | Arts. 29–30 | The evidence pack feeds its inventory, risk-analysis and monitoring sections |
| Vulneraciones (breaches) | Arts. 31–35 (33 bitácora, 34 notice) | `incidentes.json` is the Art. 33 bitácora; recomputing `HMAC(k_node, CURP)` over the custodian's DB — or, at SEJUVE, matching `subject_pseudonym` in `expedientes.db` (which exists only on SEJUVE and stores pseudonyms, not CURPs) to the `folio` pointing to the trámite case file — identifies who to notify under Art. 34 (HMAC is not invertible) |
| Derechos ARCO | Arts. 37–51 | Access → citizen tracker; Rectification → at the custodian |
| Transferencias | Arts. 59–64 (60 convenio, 61 receiver duty, 63 notice, 64 fr. II) | Each query logged as a transfer with its legal basis |
| EIPD | Arts. 68–72 (69 fr. III; 70: file 30 days before go-live) | The architecture and audit design are the EIPD input; the pilot plan includes the 30 days |

> Source: the text published by the Querétaro Legislature's library (original publication 26/01/2018 in *La Sombra de Arteaga*, last reform 30/09/2021). Only the printed gazette is official, and the state law may not yet be harmonized with the new General Law (DOF 20/03/2025). Confirm with the STI mentors before the pitch.

### "Paquete de Evidencia" button
`evidencia_2026-11-28.zip`: `audit_log.jsonl` · `chain_verification.json` (signed) · `reconciliation.json` · `checkpoints.json` · `policy_snapshot.yaml` (with signatures) · `access_review.csv` · `soa_extract.html` (control → status → evidence link) · `incidentes.json` (the Art. 33 bitácora de vulneraciones) · `pentest_report.html` + `.json` (C28). Printable HTML, no PDF generation.

**Show `soa_extract.html` to the auditor mentors tonight** (Luis Madero, Gustavo Rangel or Alberto Uribe) and ask what evidence a state auditor would add.

---

## 5. 3-minute pitch (Spanish, ~380 words)

Time it. If it runs long, cut the crypto sentence. If the PQ spike failed, **remove "post-cuántico"** (C6).

**[0:00–0:25] Hook (presenter, eye contact)**
> "Para inscribirnos a este hackathon, los cinco subimos identificación oficial, CURP y comprobante de domicilio en un PDF. Una pregunta: ¿cuántas copias de su identificación oficial tiene hoy el gobierno del estado? Nadie lo sabe. Y cada copia es una fuga esperando ocurrir."

**[0:25–0:50] Problem**
> "Cada trámite pide los mismos documentos. Viajan por correo, se quedan en carpetas de cuatro dependencias. Si una cae, caen todas. Y ante la Ley de Protección de Datos del estado, la responsable es la dependencia, con equipos de TI de tres personas. Por eso hoy ninguna dependencia quiere compartir con otra: si hay una fuga, la culpa es de quien compartió."

**[0:50–1:10] Solution**
> "Les presentamos ARCO: Arquitectura de Resguardo y Consulta Oficial. La idea es verificar sin copiar. Cuando SEJUVE necesita saber si un joven tiene entre 18 y 29 años y vive en Querétaro, no pide documentos: le pregunta a la dependencia que ya tiene el dato, con un fundamento legal registrado, y recibe solo una respuesta: 'sí', firmada criptográficamente. El dato nunca sale de su dueño."

**[1:10–2:10] Live demo (second person clicks; demo mode pre-loaded)**
> "Estas son cuatro dependencias corriendo en nuestras laptops, sin internet. La funcionaria de SEJUVE captura el folio… *[click]* la pregunta viaja cifrada a Registro Civil y a la CEA… *[green]* cumple. Documentos copiados: cero.
> Ahora, un funcionario curioso pregunta a Finanzas si esta persona debe el refrendo vehicular. *[click → red]* Bloqueado: SEJUVE no tiene fundamento legal para esa pregunta, y quedó registrado en ambas bitácoras.
> ¿Y si alguien borra ese registro? *[click]* La cadena se rompe, la bitácora de la otra dependencia no coincide, y lo detectamos."

**[2:10–2:35] Compliance + tech**
> "Cada consulta genera evidencia de operación para ISO 27001 (control de acceso, bitácoras, criptografía) y aplica en código los principios de finalidad y proporcionalidad de la ley estatal. Si hay un incidente, cada dependencia puede demostrar qué entregó, a quién y con qué fundamento, y lo exporta con un botón. Usamos cifrado híbrido post-cuántico, sin blockchain, sin nube, y el directorio central nunca ve un solo dato personal."

**[2:35–3:00] Viability + close**
> "Es software libre: una máquina virtual por dependencia, en el centro de datos del estado, encima de sus bases actuales, sin reescribir nada. Proponemos un piloto de 90 días: SEJUVE y Registro Civil, un programa. Y cada ciudadano puede ver quién consultó sus datos y para qué: sus derechos ARCO se ejercen ante una sola fuente, sin perseguir copias. Menos copias, menos fugas, menos carga para TI. ARCO: verificar sin copiar. Somos Overfitters."

### If a judge asks about the name
> "Sí, es a propósito. Hoy un ciudadano no puede ejercer sus derechos ARCO sobre copias que no sabe que existen. Con ARCO el dato vive en una sola fuente y hay una bitácora de quién lo consultó."

Never say "ARCO garantiza los derechos ARCO". It supports Acceso and Rectificación directly; Cancelación and Oposición are still handled by each agency's own process.

### Words to avoid on stage (C34)
| Don't say | Say |
|---|---|
| "CFE", "INE", any federal agency | Only state agencies: SEJUVE, Registro Civil, CEA, Finanzas |
| "un nodo central que distribuye las solicitudes" | "Las consultas van directo de dependencia a dependencia; el directorio solo publica llaves y políticas" |
| "cambiar la base de datos" | "Se monta encima de las bases que ya existen, con una vista de solo lectura" |
| "cumple ISO 27001" | "genera evidencia de operación para controles del Anexo A" |
| "inalterable" | "cualquier alteración se detecta" |

### Demo rules
- One-button demo mode. Nobody types on stage.
- Hot-spare laptop + backup video ready.
- Screen zoom at 150%.
- Keep the replay, rogue-node, enumeration and Wireshark demos for Q&A: *"¿Quieren ver qué pasa si intercepto el tráfico?"*

### Q&A owners
| Topic | Owner |
|---|---|
| Crypto / PQ / keys | DS1, Santiago |
| Network / mTLS / attacks / deployment | Robotics, Diego Pasaye |
| Policy / legal / pseudonyms | Felipe |
| ISO / evidence / anomalies | DS3, Diego Perea |
| Architecture / scope / cost | Alondra |

---

## 6. Checklist for the first 30 minutes

- [ ] `python --version` on all 5 laptops → 3.12
- [ ] Wheelhouse + vendored JS on a USB stick
- [x] Roles assigned: DS1 Santiago (crypto), Alondra (protocol), DS3 Diego Perea (audit + pitch), Felipe (UI), Robotics Diego Pasaye. Tasks: WORKPLAN.md
- [ ] DS2: JSON schemas frozen in the repo
- [ ] DS1: `crypto.py` stub delivered + kyber-py go/no-go
- [ ] Robotics: CA + 2 nodes over mTLS
- [x] State law articles verified (§4)
- [ ] Someone books 10 minutes with an auditor mentor to review `soa_extract.html` tonight
