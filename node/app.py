"""One generic node: a peer API (other nodes) and a local API (officer UI, via the hub)."""
from datetime import date
from contextlib import asynccontextmanager

import httpx
from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import ValidationError

from common import config, crypto, events, headers, jws, keys, relay
from common.audit import AuditLog
from common.pseudonym import node_key, pseudonym
from common.schemas import Assertion, Deny, Envelope, QueryRequest, VerifyRequest
from common.util import new_id, now
from registry.trust import ConfigError, ConfigStore

from . import policy, predicates
from .alerts import ALERT_CODES, emit_alert
from .auth import Auth, Login, current_officer
from .captcha import (AUTOMATION_HEADER, Captcha, CaptchaVerifyRequest, ChallengeRequest,
                      FailureThrottle, setup_automation)
from .client import query_custodian
from .expedientes import ExpedienteUnavailable, Expedientes, FolioError
from .ratelimit import OfficerRateLimiter


class Node:
    def __init__(self, node_id: str):
        self.id = node_id
        self.audit = AuditLog(node_id)
        self.hmac_key = node_key(node_id)
        self.seen_jti: dict[str, int] = {}  # anti-replay cache
        self.rate_limiter = OfficerRateLimiter()
        self.registry = ConfigStore(config.GLOBAL_CONFIG, config.TRUST_ROOTS,
                                    config.node_dir(node_id) / "global_config.cache.yaml")
        self.keys = keys.load(node_id)
        self._check_published_keys()
        self.expedientes = Expedientes(node_id)

    def _check_published_keys(self) -> None:
        """Fail at startup, not on the first query, if data/<node>/ doesn't match the registry."""
        try:
            published = self.registry.snapshot()["nodes"].get(self.id) or {}
        except ConfigError:
            return  # an expired registry already blocks every request with a logged incident
        mine = self.keys.public()
        if {k: published.get(k) for k in mine} != mine:
            raise keys.MissingKeys(f"Las llaves de {self.id} no coinciden con el registro firmado "
                                   f"({config.GLOBAL_CONFIG}). Corre: python -m data.keys --force")

    async def refresh_registry(self) -> bool:
        try:
            async with httpx.AsyncClient(timeout=2) as client:
                resp = await client.get(config.REGISTRY_URL + "/global_config.yaml")
                resp.raise_for_status()
            self.registry.install(resp.content)
            return True
        except httpx.HTTPError:
            code = "CONFIG_UNAVAILABLE"
        except ConfigError as exc:
            code = exc.code
        # An invalid update never replaces a still valid cached configuration.
        self.audit.append({"direction": "in", "decision": "incident", "reason": code,
                           "peer": "registry"})
        events.emit(node=self.id, kind="incident", peer="registry", reason=code,
                    iso=["A.5.15", "A.8.15"])
        return False

    def remember(self, jti: str, exp: int) -> bool:
        t = now()
        self.seen_jti = {k: v for k, v in self.seen_jti.items() if v > t}
        if jti in self.seen_jti:
            return False
        self.seen_jti[jti] = exp
        return True


def _bind_registry(app: FastAPI, node: Node) -> None:
    @app.middleware("http")
    async def verified_configuration(request, call_next):
        token = config.active_registry.set(node.registry)
        try:
            if request.url.path not in {"/api/registry/refresh", "/api/auth/login",
                                        "/api/auth/session", "/api/auth/logout",
                                        "/api/captcha/challenge", "/api/captcha/verify"}:
                snapshot = node.registry.snapshot()  # expired config cannot authorize queries
                if node.id not in snapshot["nodes"]:
                    raise ConfigError("CONFIG_NODE_REVOKED")
            return await call_next(request)
        except ConfigError as exc:
            node.audit.append({"direction": "in", "decision": "incident", "reason": exc.code,
                               "peer": "registry"})
            events.emit(node=node.id, kind="incident", peer="registry", reason=exc.code,
                        iso=["A.5.15", "A.8.15"])
            return JSONResponse({"detail": exc.code}, status_code=503)
        finally:
            config.active_registry.reset(token)


def create_peer_app(node_id: str, node: Node | None = None) -> FastAPI:
    node = node or Node(node_id)
    app = FastAPI(title=f"ARCO peer · {node_id}")
    headers.add_security_headers(app, hsts=True, api_prefixes=("/v1", "/api"))  # mTLS listener (node/main.py)
    _bind_registry(app, node)

    def reply(requester: str, body: dict) -> dict:
        pub = keys.peer(requester)
        return crypto.seal(jws.sign(body, node.keys.ed25519).encode(), pub["x_pub"], pub["kem_ek"],
                           node_id, requester)

    @app.post("/v1/query")
    async def query(env: Envelope) -> dict:
        raw = env.model_dump(by_alias=True)
        req_hash = crypto.envelope_hash(raw)
        sender = raw["from"]

        def incident(reason: str, peer: str, iso: list[str]) -> HTTPException:
            node.audit.append({"direction": "in", "decision": "incident", "reason": reason,
                               "peer": peer, "req_hash": req_hash})
            events.emit(node=node_id, kind="incident", peer=peer, reason=reason, iso=iso)
            return HTTPException(400, reason)  # can't seal a reply to an unproven sender

        if sender not in config.snapshot()["nodes"]:
            raise incident("UNKNOWN_NODE", sender, ["A.8.20", "A.8.15"])
        try:
            token = crypto.open_(raw, node.keys.x25519, node.keys.mlkem768, node_id).decode()
            # Checked with the sender's Ed25519 key from the signed registry, never from the token (C13).
            claims = jws.verify(token, keys.peer(sender)["ed25519_vk"])
        except Exception:
            raise incident("BAD_SIGNATURE", sender, ["A.5.24", "A.8.15"]) from None

        requester = claims.get("iss")
        if requester != sender:
            raise incident("UNKNOWN_NODE", str(requester), ["A.8.20", "A.8.15"])

        tx_id = claims.get("jti") if isinstance(claims.get("jti"), str) else new_id()
        # Claims aren't validated yet: only a purpose from the signed policies reaches logs and the hub.
        purpose = claims.get("purpose_code")
        known = {p["purpose_code"] for p in config.policies()}
        log = {"tx_id": tx_id, "direction": "in", "peer": requester, "req_hash": req_hash,
               "purpose_code": purpose if isinstance(purpose, str) and purpose in known else None,
               "policy_id": claims.get("policy_id"),
               "officer_ref": claims.get("officer_ref")}

        def deny(code: str) -> dict:
            node.audit.append({**log, "decision": "deny", "reason": code,
                               "alert": code in ALERT_CODES})
            events.emit(node=node_id, kind="deny", peer=requester, purpose_code=log["purpose_code"],
                        decision="deny", reason=code, tx_id=tx_id, iso=["A.5.15", "A.8.15"])
            emit_alert(node_id, code, tx_id=tx_id, peer=requester, purpose_code=log["purpose_code"])
            body = Deny(iss=node_id, aud=requester, jti=new_id(), in_reply_to=tx_id,
                        req_hash=req_hash, iat=now(), code=code, tx_id=tx_id)
            return reply(requester, body.model_dump())

        try:
            req = QueryRequest.model_validate(claims)
        except ValidationError:
            return deny("BAD_CLAIMS")
        try:
            jws.check_request(claims, raw, node_id)
        except jws.ClaimError as err:
            return deny(err.code)
        if not node.remember(req.jti, req.exp):
            return deny("REPLAY")
        pol, code = policy.authorize(req, node_id)
        if code:
            return deny(code)

        subject = req.subject.model_dump(exclude_none=True)
        log["subject_pseudonym"] = pseudonym(node.hmac_key, next(iter(subject.values())))
        log["predicates"] = [p.name for p in req.predicates]
        today = date.today()
        db = predicates.open_readonly(node_id)
        try:
            result = {predicates.result_key(p.name, p.params):
                      predicates.CATALOG[node_id][p.name](db, subject, p.params, today)
                      for p in req.predicates}
        finally:
            db.close()

        t = now()
        assertion = Assertion(iss=node_id, aud=requester, jti=new_id(), in_reply_to=req.jti,
                              req_hash=req_hash, subject_commit=req.subject_commit, iat=t, exp=t + 600,
                              purpose_code=req.purpose_code, result=result,
                              source=f"{node_id}:legacy", data_as_of=today.isoformat())
        body = assertion.model_dump()
        node.audit.append({**log, "decision": "allow", "assertion_hash": crypto.envelope_hash(body)})
        events.emit(node=node_id, kind="query_in", peer=requester, purpose_code=req.purpose_code,
                    decision="allow", tx_id=tx_id, iso=["A.5.14", "A.5.34", "A.8.15"])
        return reply(requester, body)

    return app


def create_local_app(node_id: str, node: Node | None = None) -> FastAPI:
    node = node or Node(node_id)

    @asynccontextmanager
    async def lifespan(app):
        await node.refresh_registry()
        yield

    app = FastAPI(title=f"ARCO local · {node_id}", lifespan=lifespan)
    app.state.auth = Auth(node_id)
    app.state.captcha = Captcha(automation_key=setup_automation(node_id))
    app.state.captcha_reports = FailureThrottle()
    relay.relay_key()  # created now if missing, so the hub finds it
    headers.add_security_headers(app)  # plain HTTP on 127.0.0.1: no HSTS here
    _bind_registry(app, node)

    @app.exception_handler(ExpedienteUnavailable)
    async def expediente_unavailable(_request, _exc):
        return JSONResponse({"detail": "EXPEDIENTE_UNAVAILABLE"}, status_code=503)

    @app.exception_handler(RequestValidationError)
    async def invalid_request(_request, exc: RequestValidationError):
        # FastAPI's default 422 echoes each bad value: a password, a TOTP or a CURP. Same shape, no values.
        errors = [{k: e[k] for k in ("type", "loc", "msg") if k in e} for e in exc.errors()]
        return JSONResponse({"detail": errors}, status_code=422)

    def client_key(request: Request) -> str:
        # x-arco-client (the browser's address) counts only when the hub vouches for it with the
        # relay key; any other caller is counted by its own address, whatever it claims (H3).
        if relay.from_hub(request.headers.get(relay.RELAY_HEADER)):
            return "hub|" + request.headers.get(relay.CLIENT_HEADER, "")[:64]
        return "direct|" + (request.client.host if request.client else "?")

    def captcha_failure(exc: HTTPException, request: Request) -> None:
        # Only the code reaches the hub: never the answer, the challenge id or the username. And
        # not every time: FailureThrottle keeps a script from flooding the incident feed (H7).
        if app.state.captcha_reports.should_report(exc.detail, client_key(request)):
            events.emit(node=node_id, kind="incident", reason=exc.detail, iso=["A.8.5"])

    @app.post("/api/captcha/challenge")
    def captcha_challenge(body: ChallengeRequest, request: Request) -> dict:
        # Plain `def`: drawing the PNG is CPU work, so FastAPI runs it in its thread pool and the
        # event loop keeps serving other requests meanwhile.
        return app.state.captcha.issue(body.purpose, body.kind, client_key(request))

    @app.post("/api/captcha/verify")
    async def captcha_verify(body: CaptchaVerifyRequest, request: Request) -> dict:
        try:
            return app.state.captcha.verify(body.challenge_id, body.answer, body.purpose)
        except HTTPException as exc:
            if exc.status_code == 400:
                captcha_failure(exc, request)
            raise

    @app.post("/api/auth/login")
    async def login(body: Login, request: Request) -> dict:
        # CAPTCHA first and consumed whatever happens next. If it fails, no credential is
        # evaluated and the lockout counter is not touched: no oracle, no way around the lockout.
        if not app.state.captcha.automation_ok(request.headers.get(AUTOMATION_HEADER)):
            try:
                app.state.captcha.check(body.captcha_id, body.captcha_answer, "login")
            except HTTPException as exc:
                captcha_failure(exc, request)
                raise
        ref = "login:" + pseudonym(node.hmac_key, body.username)
        try:
            result = app.state.auth.login(body)
        except HTTPException as exc:
            node.audit.append({"direction": "local", "scope": "local", "decision": "incident",
                               "reason": exc.detail, "officer_ref": ref, "mfa": False})
            events.emit(node=node_id, kind="incident", reason=exc.detail, iso=["A.8.5", "A.8.15"])
            raise
        node.audit.append({"direction": "local", "scope": "local", "decision": "auth",
                           "reason": "LOGIN_OK", "officer_ref": result["officer_ref"], "mfa": True})
        return result

    @app.get("/api/auth/session")
    async def session(actor: dict = Depends(current_officer)) -> dict:
        return actor

    @app.post("/api/auth/logout")
    async def logout(request: Request, actor: dict = Depends(current_officer)) -> dict:
        app.state.auth.logout(request.headers["authorization"])
        return {"ok": True}

    def local_denial(code: str, officer: str, purpose: str | None, *, retry_after: int | None = None):
        tx_id = new_id()
        known = {p["purpose_code"] for p in config.policies()}
        safe_purpose = purpose if purpose in known else None
        node.audit.append({"tx_id": tx_id, "direction": "local", "scope": "local",
                           "officer_ref": officer, "purpose_code": safe_purpose,
                           "decision": "deny", "reason": code, "alert": code in ALERT_CODES})
        events.emit(node=node_id, kind="deny", purpose_code=safe_purpose, decision="deny",
                    reason=code, tx_id=tx_id, iso=["A.5.15", "A.8.15"])
        emit_alert(node_id, code, tx_id=tx_id, purpose_code=safe_purpose)
        headers = {"X-ARCO-Tx-Id": tx_id}
        if retry_after is not None:
            headers["Retry-After"] = str(retry_after)
        raise HTTPException(429 if code == "RATE_LIMIT" else 403, code, headers=headers)

    def require_role(actor: dict, *roles: str) -> None:
        if actor["role"] not in roles:
            local_denial("ROLE_FORBIDDEN", actor["officer_ref"], None)

    def charge_query(body: VerifyRequest, actor: dict) -> str:
        require_role(actor, "operador_tramite")
        officer = actor["officer_ref"]
        if body.purpose_code not in actor["purpose_codes"]:
            local_denial("POLICY_NO_PURPOSE", officer, body.purpose_code)
        pols = [p for p in config.policies()
                  if p["requester"] == node_id and p["purpose_code"] == body.purpose_code]
        if any(actor["role"] not in p["roles"] for p in pols):
            local_denial("ROLE_FORBIDDEN", officer, body.purpose_code)
        limits = [p["rate_limit"]["per_officer_per_hour"] for p in pols]
        retry = node.rate_limiter.consume(officer, min(limits, default=30))
        if retry:
            local_denial("RATE_LIMIT", officer, body.purpose_code, retry_after=retry)
        return officer

    def bind_folio(body: VerifyRequest, officer: str) -> None:
        if not any(p["requester"] == node_id and p["purpose_code"] == body.purpose_code
                   for p in config.policies()):
            local_denial("POLICY_NO_PURPOSE", officer, body.purpose_code)
        try:
            account = pseudonym(node.hmac_key, body.cuenta_cea) if body.cuenta_cea else None
            node.expedientes.bind(body.folio, body.purpose_code, pseudonym(node.hmac_key, body.curp),
                                  account)
        except FolioError as exc:
            local_denial(exc.code, officer, body.purpose_code)

    @app.post("/api/registry/refresh")
    async def refresh_registry(actor: dict = Depends(current_officer)) -> dict:
        require_role(actor, "admin_nodo")
        if not await node.refresh_registry():
            raise HTTPException(503, "CONFIG_UPDATE_REJECTED")
        return {"version": node.registry.snapshot()["version"]}

    @app.post("/api/verify")
    async def verify_applicant(body: VerifyRequest, actor: dict = Depends(current_officer)) -> dict:
        officer = charge_query(body, actor)
        pols = [p for p in config.policies()
                if p["requester"] == node_id and p["purpose_code"] == body.purpose_code]
        if not pols:
            local_denial("POLICY_NO_PURPOSE", officer, body.purpose_code)
        bind_folio(body, officer)
        events.emit(node=node_id, kind="verify", purpose_code=body.purpose_code, iso=["A.5.15"])
        results = {}
        for pol in pols:
            subject = {f: getattr(body, f) for f in pol["subject_fields"]}
            if any(v is None for v in subject.values()):
                results[pol["custodian"]] = {"status": "skipped", "reason": "missing input"}
                continue
            results[pol["custodian"]] = await query_custodian(
                me=node_id, custodian=pol["custodian"], purpose_code=body.purpose_code,
                policy_id=pol["policy_id"], predicates=pol["predicates"], subject=subject,
                folio=body.folio, officer_ref=officer, audit=node.audit, hmac_key=node.hmac_key,
                my_keys=node.keys)
        return {"folio": body.folio, "results": results}

    @app.post("/api/demo/unauthorized")
    async def demo_unauthorized(body: VerifyRequest, actor: dict = Depends(current_officer)) -> dict:
        """Demo mode: a tampered client asks Finanzas about refrendo vehicular debt with no policy.
        Skips the local policy check on purpose, so the custodian denies and both sides log it."""
        officer = charge_query(body, actor)
        bind_folio(body, officer)
        events.emit(node=node_id, kind="attack", peer="finanzas", reason="unauthorized_purpose",
                    iso=["A.5.15"])
        return await query_custodian(
            me=node_id, custodian="finanzas", purpose_code=body.purpose_code,
            policy_id="POL-SEJUVE-FIN-NONE", predicates=[{"name": "adeudo_refrendo_vehicular", "params": {}}],
            subject={"curp": body.curp}, folio=body.folio, officer_ref=officer,
            audit=node.audit, hmac_key=node.hmac_key, my_keys=node.keys)

    @app.get("/api/audit")
    async def audit_entries(actor: dict = Depends(current_officer)) -> list[dict]:
        require_role(actor, "dpo", "supervisor_area")
        return node.audit.entries()  # pseudonyms and metadata only

    return app
