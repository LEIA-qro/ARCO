"""Security headers middleware for the hub and the local APIs (issue #21, C31).

Always on: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
`Referrer-Policy: no-referrer`, and `Cache-Control: no-store` on API responses
(the static UI keeps normal caching). HSTS only on TLS listeners: over plain
HTTP (the local APIs) it would be a lie.

CSP: `default-src 'self'` everywhere, tightened on the hub. The UI is the
static Next export in `web/out` (see web/STACK.md): its inline scripts need the
sha256 hashes that the web build generates (`csp-hashes.txt`). Until that file
ships, `script-src` falls back to `'unsafe-inline'` so the UI keeps working;
with the hashes present the strict policy activates with no code change.
"""
import logging

from fastapi import FastAPI
from fastapi.responses import Response

from common import config

log = logging.getLogger(__name__)

_BASE: dict[str, str] = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "no-referrer",
}
_HSTS = ("Strict-Transport-Security", "max-age=31536000; includeSubDomains")

# Response paths that count as API (no-store); anything else keeps normal caching.
_API_PREFIXES = ("/api", "/internal", "/events")

WEB_OUT = config.ROOT / "web" / "out"
HASHES_FILE = WEB_OUT / "csp-hashes.txt"  # one sha256-… per line, by the web build

_warned = False


def hub_csp() -> str:
    """CSP for the hub, aware of the web build's inline-script hashes (#21, Felipe)."""
    global _warned
    # worker-src: the map plate worker is the same-origin /mapa-worker.js (archivo:doc/team/felipe/*mapa-csp*).
    # style-src keeps 'unsafe-inline': motion writes inline styles. Issue #97, ARCO-LIVE-02.
    directives = ["default-src 'self'", "img-src 'self' data:", "connect-src 'self'",
                  "font-src 'self'", "style-src 'self' 'unsafe-inline'", "worker-src 'self'",
                  "object-src 'none'", "base-uri 'self'", "frame-ancestors 'none'"]
    try:
        hashes = HASHES_FILE.read_text().split()
    except OSError:
        hashes = ["'unsafe-inline'"]
        if WEB_OUT.is_dir() and not _warned:
            _warned = True
            log.warning("web/out existe sin csp-hashes.txt: script-src lleva 'unsafe-inline'. "
                        "Recompila web/ (npm run build) para la CSP estricta")
    directives.insert(1, "script-src 'self' " + " ".join(hashes))
    return "; ".join(directives)


def add_security_headers(app: FastAPI, *, csp: str | None = "default-src 'self'",
                         hsts: bool = False,
                         api_prefixes: tuple[str, ...] = _API_PREFIXES) -> None:
    """Install the C31 middleware. `hsts` only for TLS listeners; `csp=None` skips CSP."""

    @app.middleware("http")
    async def security_headers(request, call_next):
        response: Response = await call_next(request)
        for name, value in _BASE.items():
            response.headers[name] = value
        if request.url.path.startswith(api_prefixes):
            response.headers["Cache-Control"] = "no-store"
        if csp:
            response.headers["Content-Security-Policy"] = csp() if callable(csp) else csp
        if hsts:
            response.headers[_HSTS[0]] = _HSTS[1]
        return response
