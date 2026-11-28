"""Authorized public attack runner: transport is mocked; no public network is touched."""
import json

import httpx
import pytest

from attacks import public
from attacks.run import parse


def target_for(handler) -> public.PublicTarget:
    return public.PublicTarget("https://arco.test", transport=httpx.MockTransport(handler))


def test_target_requires_bare_https_origin():
    for url in ("http://arco.test", "https://arco.test/path", "https://user:pass@arco.test"):
        with pytest.raises(ValueError):
            public.PublicTarget(url)


def test_public_mode_is_explicit_and_only_is_split():
    args = parse(["--target", "https://arco.test", "--authorization-confirmed",
                  "--only", "security_headers,event_injection"])
    assert args.target == "https://arco.test" and args.authorization_confirmed
    assert args.only == ["security_headers", "event_injection"]


def test_public_probe_caps_cannot_be_exceeded():
    calls = []

    def handler(request):
        calls.append(request)
        return httpx.Response(200, json={"ok": True})

    target = target_for(handler)
    with pytest.raises(RuntimeError, match="límite autorizado"):
        for _ in range(2):
            target.request("POST", "/internal/event", json={}, kind="event")
    assert target.counts["event"] == 2
    assert len(calls) == 1  # the second request is refused before transport


def test_transport_and_headers_detect_weak_csp(monkeypatch):
    def handler(request):
        if request.url.scheme == "http":
            return httpx.Response(308, headers={"location": "https://arco.test/"})
        if request.url.path == "/api/officer/auth/session":
            return httpx.Response(401, headers={"cache-control": "no-store"})
        return httpx.Response(200, headers={
            "strict-transport-security": "max-age=31536000",
            "x-content-type-options": "nosniff", "x-frame-options": "DENY",
            "referrer-policy": "no-referrer",
            "content-security-policy": "default-src 'self'; script-src 'self' 'unsafe-inline'"})

    target = target_for(handler)

    def modern_tls(_target, version):
        if version < public.ssl.TLSVersion.TLSv1_2:
            raise public.ssl.SSLError("legacy disabled")
        return True

    monkeypatch.setattr(public, "_tls_version", modern_tls)
    transport = public.transport_security(target)
    headers = public.security_headers(target)
    assert transport.status == "protected"
    assert headers.status == "vulnerable" and "unsafe-inline" in headers.observed


def test_unauthenticated_officer_routes_never_return_success():
    target = target_for(lambda request: httpx.Response(401))
    outcome = public.unauthenticated_officer_api(target)
    assert outcome.status == "protected"
    assert set(outcome.detail["statuses"]) == {
        "GET /api/officer/auth/session", "GET /api/officer/audit", "POST /api/officer/registry/refresh"}


def test_cors_reflection_and_trace_success_are_findings():
    def handler(request):
        if request.method == "OPTIONS":
            return httpx.Response(204, headers={"access-control-allow-origin": "https://attacker.invalid"})
        return httpx.Response(200)

    outcome = public.cors_and_methods(target_for(handler))
    assert outcome.status == "vulnerable"


def test_event_injection_and_disclosure_record_only_safe_metadata(tmp_path):
    published = []

    def handler(request):
        if request.method == "POST":
            published.append(json.loads(request.content))
            return httpx.Response(200, json={"ok": True})
        frames = "".join(f"data: {json.dumps(event)}\n\n" for event in published)
        return httpx.Response(200, headers={"content-type": "text/event-stream"}, content=frames.encode())

    target = target_for(handler)
    injection = public.event_injection(target)
    disclosure = public.event_disclosure(target)
    assert injection.status == disclosure.status == "vulnerable"
    assert disclosure.detail["marker_seen"] and disclosure.detail["events_read"] == 1
    report_target = target_for(handler)
    report_target.marker = target.marker
    rep = public.report_module.Report(tmp_path, target=report_target.base_url, source_commit="synthetic",
                                      pending=["authenticated coverage pending"])
    public.execute(public.BY_ID["event_injection"], report_target, rep)
    paths = rep.save()
    evidence = paths["json"].read_text() + paths["html"].read_text()
    assert target.marker in evidence
    assert "authorized-security-test" not in evidence
    assert published[0]["reason"] not in evidence
    assert "authenticated coverage pending" in evidence


def test_invalid_event_response_is_inconclusive_not_a_bypass():
    target = target_for(lambda request: httpx.Response(422))
    assert public.event_injection(target).status == "inconclusive"
