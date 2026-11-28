"""Shared harness for issue #113: loopback-only targets, findings and secret-safe evidence."""
from __future__ import annotations

import ipaddress
import json
import subprocess
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable, Literal
from urllib.parse import urlsplit

import httpx
import pyotp

from common import config
from common.util import new_id
from pki import paths as pki_paths

from . import report as report_module

Status = Literal["protected", "vulnerable", "inconclusive"]


@dataclass
class Outcome:
    status: Status
    observed: str
    detail: dict = field(default_factory=dict)

    @property
    def passed(self) -> bool:
        return self.status == "protected"


@dataclass(frozen=True)
class Case:
    id: str
    name: str
    expected: str
    run: Callable[["TrustContext"], Outcome]
    severity: str
    cwe: str
    owasp: str
    remediation: str


@dataclass
class TrustContext:
    data_dir: Path = config.DATA_DIR
    pki_dir: Path = pki_paths.pki_dir()
    hub_url: str = "http://127.0.0.1:8787"
    repo_root: Path = config.ROOT

    def __post_init__(self):
        self.data_dir = Path(self.data_dir)
        self.pki_dir = Path(self.pki_dir)
        self.repo_root = Path(self.repo_root)
        parsed = urlsplit(self.hub_url)
        host = parsed.hostname or ""
        loopback = host == "localhost"
        try:
            loopback |= ipaddress.ip_address(host).is_loopback
        except ValueError:
            pass
        if parsed.scheme not in ("http", "https") or not loopback or parsed.path not in ("", "/"):
            raise ValueError("La suite #113 solo admite un origen loopback")
        self.hub_url = self.hub_url.rstrip("/")
        self.client = httpx.Client(timeout=10, follow_redirects=False)
        self.sessions: dict[tuple[str, str], str] = {}
        self.marker = "trust113-" + new_id()[:12]

    def credentials(self, node_id: str = "sejuve") -> dict:
        path = self.data_dir / node_id / "credenciales-demo.json"
        return json.loads(path.read_text(encoding="utf-8"))

    def login(self, account: str = "pentest", node_id: str = "sejuve") -> str:
        key = (node_id, account)
        if key in self.sessions:
            return self.sessions[key]
        credential = self.credentials(node_id)[account]
        url = (self.hub_url + "/api/officer/auth/login" if node_id == "sejuve"
               else f"http://127.0.0.1:{config.CONFIG['nodes'][node_id]['local_port']}/api/auth/login")
        step_left = 30 - (time.time() % 30)
        if step_left < 3:
            time.sleep(step_left + 0.5)
        response = None
        for attempt in range(2):
            response = self.client.post(url, json={"username": credential["username"],
                                                   "password": credential["password"],
                                                   "totp": pyotp.TOTP(credential["totp_secret"]).now()})
            if response.status_code == 200:
                break
            if response.status_code == 401 and attempt == 0:
                time.sleep(30 - (time.time() % 30) + 0.5)
        if response.status_code != 200:
            raise RuntimeError(f"login_{node_id}_{account}_http_{response.status_code}")
        token = response.json()["access_token"]
        self.sessions[key] = token
        return token

    @staticmethod
    def auth(token: str) -> dict:
        return {"authorization": "Bearer " + token}

    def close(self):
        self.client.close()


def source_revision(root: Path = config.ROOT) -> str:
    try:
        return subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=root, text=True,
                                       stderr=subprocess.DEVNULL).strip()
    except (OSError, subprocess.CalledProcessError):
        return "unknown"


def execute(case: Case, context: TrustContext, rep: report_module.Report) -> None:
    try:
        outcome = case.run(context)
    except Exception as exc:
        outcome = Outcome("inconclusive", f"{type(exc).__name__}: la comprobación no pudo completarse.",
                          {"error_type": type(exc).__name__})
    rep.add(case.id, case.name, expected=case.expected, observed=outcome.observed,
            passed=outcome.passed, priority="trust-113", status=outcome.status,
            severity=case.severity if outcome.status == "vulnerable" else "none",
            cwe=case.cwe, owasp=case.owasp, remediation=case.remediation, detail=outcome.detail)
    print(f"[{outcome.status}] {case.id}: {outcome.observed}")


def run_cases(cases: tuple[Case, ...], context: TrustContext, out_dir: Path) -> tuple[int, report_module.Report]:
    rep = report_module.Report(Path(out_dir), target=context.hub_url,
                               source_commit=source_revision(context.repo_root))
    try:
        for case in cases:
            execute(case, context, rep)
    finally:
        context.close()
    paths = rep.save()
    vulnerable = sum(entry.get("status") == "vulnerable" for entry in rep.entries)
    inconclusive = sum(entry.get("status") == "inconclusive" for entry in rep.entries)
    print(f"Resultado: {vulnerable} vulnerable(s), {inconclusive} inconcluso(s). "
          f"Reporte: {paths['json']} y {paths['html']}")
    return (1 if vulnerable else 0), rep


def secret_hits(artifacts: dict[str, bytes], secrets: dict[str, bytes]) -> list[dict]:
    """Return only artifact/secret labels, never values, for private-material comparisons."""
    hits = []
    for artifact, content in artifacts.items():
        for label, secret in secrets.items():
            if len(secret) >= 8 and secret in content:
                hits.append({"artifact": artifact, "secret_type": label})
    return hits


def private_material(context: TrustContext) -> dict[str, bytes]:
    """Load local synthetic secrets solely for negative leak checks; callers must not report values."""
    secrets: dict[str, bytes] = {}
    for node_id in config.NODE_IDS:
        for name in ("ed25519.key", "x25519.key", "mlkem768.key", "hmac.key", "audit_ed25519.key"):
            path = context.data_dir / node_id / name
            if path.exists():
                secrets[f"{node_id}/{name}"] = path.read_bytes()
        credentials_path = context.data_dir / node_id / "credenciales-demo.json"
        if credentials_path.exists():
            for account, credential in context.credentials(node_id).items():
                secrets[f"{node_id}/{account}/password"] = credential["password"].encode()
                secrets[f"{node_id}/{account}/totp"] = credential["totp_secret"].encode()
    hub_key = context.data_dir / "hub" / "internal.key"
    if hub_key.exists():
        secrets["hub/internal.key"] = hub_key.read_bytes()
    for path in self_or_empty(context.pki_dir):
        if path.is_file() and path.suffix == ".key":
            secrets[f"pki/{path.name}"] = path.read_bytes()
    return secrets


def self_or_empty(path: Path):
    return path.iterdir() if path.exists() else ()
