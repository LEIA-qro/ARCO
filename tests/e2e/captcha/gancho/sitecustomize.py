"""Test hook of the end-to-end harness (tests/e2e/captcha/run.mjs). Never part of the product.

Python imports `sitecustomize` at startup only if its folder is on the path. The harness puts
this folder in PYTHONPATH for the `run_all.py` it launches (the nodes inherit it), together with
ARCO_CAPTCHA_TEST_ANSWERS=<file in its temp dir>. Then, and only in those processes, it wraps
node.captcha.Captcha.issue so every challenge appends one JSON line to that file (0600):
    {"challenge_id", "purpose", "kind", "answer"}
A plain `python run_all.py` never has this folder on its path, so there is nothing to turn on:
node/ has no test hook at all.
"""
import importlib.abc
import importlib.util
import json
import os
import sys

VARIABLE = "ARCO_CAPTCHA_TEST_ANSWERS"
_PATH = os.environ.get(VARIABLE)


def _patch(module) -> None:
    original = module.Captcha.issue

    def issue(self, purpose, kind, client):
        result = original(self, purpose, kind, client)
        entry = self._challenges.get(module._digest(result["challenge_id"]))
        if entry is not None:
            fd = os.open(_PATH, os.O_WRONLY | os.O_CREAT | os.O_APPEND, 0o600)
            os.fchmod(fd, 0o600) if hasattr(os, "fchmod") else None
            with os.fdopen(fd, "a", encoding="utf-8") as stream:
                stream.write(json.dumps({"challenge_id": result["challenge_id"], "purpose": purpose,
                                         "kind": kind, "answer": entry.answer.decode()}) + "\n")
        return result

    module.Captcha.issue = issue


class _Finder(importlib.abc.MetaPathFinder):
    def find_spec(self, name, path, target=None):
        if name != "node.captcha":
            return None
        sys.meta_path.remove(self)
        try:
            spec = importlib.util.find_spec(name)
        finally:
            sys.meta_path.insert(0, self)
        if spec is None or spec.loader is None:
            return spec
        run = spec.loader.exec_module

        def exec_module(module):
            run(module)
            _patch(module)

        spec.loader.exec_module = exec_module
        return spec


if _PATH:
    sys.meta_path.insert(0, _Finder())
    print(f"AVISO: gancho de prueba del CAPTCHA activo en este proceso ({VARIABLE}).",
          file=sys.stderr, flush=True)
