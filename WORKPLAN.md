# Plan de trabajo: ARCO

Viernes 27 nov, 16:00 → freeze sábado 08:00. Cada tarea es un issue con dueño. Diseño completo en [BLUEPRINT.md](BLUEPRINT.md).

## Arrancar

```powershell
pip install -r requirements.txt
```
```powershell
python run_all.py
```
Abre http://127.0.0.1:8787. Tests:
```powershell
pytest -q
```

El esqueleto ya corre el flujo completo: SEJUVE → Registro Civil / CEA / Finanzas → hub → UI. Cada quien reemplaza su pieza sin bloquear a los demás. **No cambien las firmas de las funciones stub ni `common/schemas.py` sin avisar.**

## Qué es real y qué es stub

| Pieza | Archivo | Estado | Dueño |
|---|---|---|---|
| Contratos (schemas, validación estricta) | `common/schemas.py` | ✅ real, **congelado** | Alondra |
| Cifrado del sobre | `common/crypto.py` | 🟡 stub (sin cifrado, `alg: STUB-NONE`) | Santiago |
| Firmas JWS | `common/jws.py` `sign`/`verify` | 🟡 stub (sin firma) | Santiago |
| Chequeos de claims + `subject_commit` | `common/jws.py` | ✅ real (C13, C20) | Santiago |
| `req_hash` sobre el sobre | `common/crypto.py` | ✅ real (C8) | Santiago |
| Políticas | `config/policies.json` | 🟡 JSON sin firmar | Alondra |
| Predicados sobre BD de solo lectura | `node/predicates.py` | ✅ real, sin oráculo de existencia | Alondra |
| Rechazos, anti-replay | `node/app.py` | ✅ real | Alondra |
| Bitácora encadenada | `common/audit.py` | 🟡 cadena sí, firma no | Perea |
| Transporte entre nodos | `node/peers.py`, `node/main.py` | 🟡 HTTP sin mTLS | Diego Pasaye |
| Hub (SSE + proxy) | `hub/app.py` | ✅ real | Felipe |
| UI | `web/` (ver `web/STACK.md`; compilar con `npm run build`) | 🔴 stack listo, sin pantallas | Felipe |
| Datos sintéticos | `data/seed.py` | ✅ real (CURPs `XX…`) | todos |

## Tareas

### Santiago, DS1 (crypto)
- [ ] **17:00 go/no-go ML-KEM.** [#11](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/11) Cifrado real del sobre
- [ ] [#12](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/12) Firmas EdDSA reales

### Alondra, protocolo (ITC)
- [ ] [#13](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/13) Registro + `global_config` firmado 2-de-3
- [ ] [#14](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/14) Rate limit por funcionario + alertas
- [ ] *Should:* [#15](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/15) `expedientes_activos` · [#16](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/16) Login TOTP + roles

### Diego Perea, DS3 (auditoría, cumplimiento y pitch)
- [ ] [#17](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/17) Bitácora firmada + `verify.py` con conciliación
- [ ] [#18](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/18) `evidencia.zip`
- [ ] [#19](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/19) Pitch cronometrado y ensayos
- [ ] Analítica y cifras con las que abre el pitch (con fuente). La presentación en sí la arma Felipe dentro de la web

### Diego Pasaye, robótica / sistemas
- [ ] [#20](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/20) PKI + mTLS
- [ ] [#21](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/21) Cabeceras de seguridad
- [ ] [#22](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/22) Scripts de ataque + `pentest_report`
- [ ] *Should:* [#23](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/23) Video de respaldo + laptop de repuesto

### Felipe, UI
- [ ] Página de inicio y **presentación del pitch dentro de la web** (motor, escenas y animación). Las cifras y el análisis con que abre el pitch los entrega Diego Perea; ver `web/STACK.md`
- [ ] [#24](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/24) Visualizador de red
- [ ] [#25](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/25) Pantalla del funcionario + Modo demo
- [ ] *Should:* [#26](https://github.com/LEIA-qro/hackaton-cripto-2026/issues/26) Rastreador ciudadano

## Horario

| Hora | Meta |
|---|---|
| **17:00** | Go/no-go de ML-KEM (Santiago). Cada quien con su primer PR abierto |
| **21:00** | **M1:** cifrado + firmas reales, mTLS, bitácora firmada, UI v1 con el mapa |
| **01:00** | **M2:** todo el Must: 2-de-3, rate limit, verify + conciliación, evidencia.zip, ataques, cabeceras. La demo de 3 minutos corre dos veces seguidas sin fallar |
| 01:00–05:00 | Turnos de sueño (3–4 h cada quien; Perea duerme 5 h por el pitch). Should solo si M2 está verde |
| 05:00–08:00 | Pulir, grabar el video de respaldo |
| **08:00** | **Feature freeze.** Solo ramas `fix/` |
| 08:00–12:00 | Ensayos del pitch (10+), Q&A, prueba en la laptop de presentación |

## Reglas
- Una rama por issue: `<rol>/<tema>`, y en el PR pon `Closes #N`.
- Merge en cuanto el CI esté en verde ([CONTRIBUTING.md](CONTRIBUTING.md)).
- Si tu cambio toca el área de otra persona, avísale en el chat.
