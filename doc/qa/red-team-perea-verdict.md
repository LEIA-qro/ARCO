# Verdict on Perea's red-team (`red-team-perea-neon.md`)

Each claim was checked against the blueprint and, for legal claims, against the text of the state law. Accepted fixes are in `BLUEPRINT.md` v3 as **C8–C19**. Perea's file is unchanged.

**Summary:** the technical findings hold up. All of them except the SQLite one (partly) are valid, and most were real holes. Of the legal article numbers, two are right and two are wrong. Two claims (secreto fiscal, "Llave Qro") couldn't be verified and stay out of the pitch.

---

## 1. Technical claims

| # | Claim | Verdict | Notes | Fix |
|---|---|---|---|---|
| 1.1 | CURP can be brute-forced offline from `req_hash` | **Valid risk** | The blueprint never defined `req_hash`. If it were SHA-256 of the plaintext JSON, it would be reversible. On entropy: with name, birth date, sex and state known, only the homoclave character is unknown and the check digit is computable, so it takes tens of tries, not 100. Drop "HMAC con clave efímera" from the Q&A answer: the other node can't recompute an ephemeral-key HMAC, which would break reconciliation. | C8 |
| 1.2 | Custodian can't compute the requester-side `sub` | **Valid** | A real contradiction in Q6 | C9 |
| 2.1 | Schema lacks CEA input and deny contract | **Valid** | Adopted, with an account-number predicate instead of address only (see 5.1) | C10 |
| 2.2 | SQLite without WAL will throw `database is locked` | **Partly valid** | "Will throw" is overstated: Python's `sqlite3` already waits up to 5 s on a lock, and write volume is tiny. WAL is still cheap and lets readers avoid blocking the writer, so it's adopted. | C19 |
| 3.1 | Discarding the response JWT loses non-repudiation | **Valid** | `assertion_hash` alone proves nothing without the assertion. Keeping the full JWT is fine for minimization once `sub` is removed. | C11 |
| 3.2 | 2-of-3 must also cover the `nodes:` block | **Valid** | Swapping a `kem_ek` is as dangerous as a rogue policy. "Checkpoint on DENY" adopted as on-demand checkpoints. | C12 |
| 4.1 | `open_()`/JWS cross-checks missing | **Valid** | Also added `iat` not in the future and `exp > now` | C13 |
| 4.2 | Rogue cert never reaches `incidentes.json` | **Valid** | The TLS handshake fails inside uvicorn. Adopted both demos: TLS refusal + revoked node | C14 |
| 4.3 | Folio reuse enables fishing | **Valid** | `expedientes_activos` adopted as Should | C15 |

## 2. CEA predicate (5.1)

**Valid:** a typed address is weaker evidence than today's paper bill.

Perea proposed `contrato_activo_coincide_apellido_o_titular`. Adopted instead: **`cuenta_activa_y_domicilio_coincide(cuenta_cea, declared_address)`**. The account number is printed on the bill, so knowing it is roughly what holding the bill proves today. A surname match fails for many households (grandparents, renters, remarried parents) and makes CEA process the applicant's surnames. Keep it as an optional second signal at most. CEA's aviso de privacidad must list this transfer (Art. 63).

## 3. Legal claims (checked against the law text)

Source: *Ley de Protección de Datos Personales en Posesión de Sujetos Obligados del Estado de Querétaro*, version published by the Legislature's library (original publication 26/01/2018, last reform 30/09/2021). Only the printed *La Sombra de Arteaga* is official.

| Perea's claim | Verdict | What the text says |
|---|---|---|
| Principles in **Arts. 16–22** | **Wrong** | **Art. 10** lists the principles; **Arts. 11–24** develop them (11 licitud, 12 finalidad, 13 lealtad, 14–16 consentimiento, 17–18 calidad, 19 proporcionalidad, 20–22 información/aviso, 23–24 responsabilidad). Art. 16 is the list of consent exceptions. |
| **Art. 63**: communicate the aviso de privacidad | **Correct** | In every transfer, the transferring party communicates its aviso de privacidad to the receiver |
| **Art. 64**: transfers without consent for compatible powers | **Correct** | **Fr. II**: between responsables, for powers "propias, compatibles o análogas". The same exception is in **Art. 16 fr. II**; **Art. 59** is the general consent rule; **Art. 60** requires a convenio unless the transfer exercises expressly conferred powers. |
| SEJUVE's outgoing request is also a transfer | **Correct reading** | Both directions are transfers between responsables |
| EIPD in **Art. 71+** | **Wrong** | **Arts. 68–72.** Art. 69 fr. III makes any system with transfers "tratamiento intensivo", so ours requires an EIPD. **Art. 70**: file it with the Comisión **at least 30 days** before go-live. Art. 71 covers the Comisión's non-binding recommendations. |
| New LGPDPPSO, DOF 20-mar-2025 | **Confirmed** | SCJN copy of the DOF edition |
| Local guarantor in transition | **Not confirmed** | The state law names the *Comisión de Transparencia y Acceso a la Información Pública* (Infoqro). Infoqro published a 2025 report, and a press note anticipated its extinction. No source found for a successor or date, so don't name one in the pitch. |
| Finanzas is bound by **secreto fiscal** | **Not verified** | Couldn't find the article in the *Código Fiscal del Estado de Querétaro*. Don't cite it. The predial-denial demo stands on Arts. 12 and 19 (no purpose, not necessary) anyway. |
| Citizen tracker should use **Llave Qro** | **Not found** | No source for a state digital ID with that name; Llave MX is federal. Say "autenticación fuerte (OTP al contacto registrado en la dependencia, e.firma o presencial)". |

### Findings in the law that neither review had
- **Art. 28:** security measures must be documented in a **"sistema de gestión"**. This is the legal hook for an ISO 27001 ISMS, so use it in the pitch and Q&A.
- **Art. 33:** a mandatory **bitácora de vulneraciones**, which is exactly what `incidentes.json` is.
- **Art. 61:** the receiver may use transferred data only for the transferred purpose. This is the legal side of the anti-hoarding argument.
- **Art. 24 fr. VII–VIII:** systems must comply **by design and by default**.
- **Art. 70:** the 30-day EIPD filing belongs in the 90-day pilot plan.

## 4. Scope cuts (section 3 of Perea's file)

| Cut | Verdict |
|---|---|
| ML-DSA; kyber-py go/no-go at T+1h | **Accepted** |
| median/MAD → deterministic rules | **Accepted.** MAD stays a Could; deterministic rules are easier to explain to an auditor. |
| Wireshark + 2nd laptop | **Accepted** |
| Interactive 2-of-3 UI + 30 s checkpoint daemon | **Accepted:** pre-signed config + `bad_policy_1sig.yaml`; checkpoints on demand |
| TOTP with QR on stage → role switcher | **Partly accepted.** TOTP stays on the real login path; only the on-stage enrollment is cut. The demo role switcher must be labeled "Modo demo", or an auditor will ask why anyone can become DPO. |
| Blast radius as a static table | **Accepted.** Numbers come from a script over the seed data, so nobody can say they were invented. |

## 5. Q&A answers (section 4)

1. **CURP from `req_hash`:** accepted, with new wording: *"`req_hash` es el SHA-256 del sobre cifrado, que lleva nonce aleatorio y llave efímera; nunca del JSON en claro. El log exportado es auditable pero no revela la CURP."*
2. **How does CEA prove residence:** *superseded by C22 and C24 in `BLUEPRINT.md`.* Current answer: *"El ciudadano da el número de cuenta de su recibo. CEA responde solo si la cuenta está activa en un municipio del estado; no viaja ningún domicilio. Si no, revisión documental, nunca rechazo. San Juan del Río tiene su propio organismo (JAPAM), así que ahí, por ahora, revisión documental. La transferencia se ampara en el art. 64 fr. II y CEA comunica su aviso conforme al art. 63."*
3. **3-person IT team:** accepted, with an honest caveat: STI admins with root on node VMs are a trusted party, as they are today, and 2-of-3 signing stops them from changing policies alone.

---

**Sources**
- [Ley de Protección de Datos Personales en Posesión de Sujetos Obligados del Estado de Querétaro (Legislature library copy, via Infoqro)](https://portal.infoqro.mx/transparencia/normatividad/leyes/leyeslocales/LEYDEPROTECCIONDEDATOSPERSONALESENPOSESIONDESUJETOSOBLIGADOSDELESTADODEQUERETARO.pdf)
- [LGPDPPSO, DOF 20-mar-2025 (SCJN copy)](https://datos-personales.scjn.gob.mx/sites/default/files/normativa-materia/LGPDPPSO-DOF-20Mar2025.pdf)
- [Infoqro, Informe 2025](https://www.infoqro.mx/informe2025.pdf)
- [Líder Empresarial: Reformas de transparencia, ¿qué cambios habrá en Querétaro?](https://www.liderempresarial.com/reformas-de-transparencia-que-cambios-habra-en-queretaro/)
- [Ley de Gobierno Digital del Estado de Querétaro](https://queretarodigital.queretaro.gob.mx/documentos/01_ley_gobierno_digital.pdf)
