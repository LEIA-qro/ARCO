"""Scripted attacks against a running ARCO demo, with evidence (issue #22, C28).

Run the demo first (python run_all.py), then:

    python -m attacks.run                 # all attacks
    python -m attacks.run --only replay   # one attack

Every attack records attack, time, expected and observed result plus the audit log
entries that prove it into data/pentest_report.json + .html, which evidence/export.py
(#18) packs into evidencia.zip. Enumeration runs last: it spends the demo officer quota.

The explicitly authorized, unauthenticated public mode is documented in attacks/README.md.
"""
