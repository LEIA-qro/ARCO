"""The Rust crypto core (arco_core, #29) when it's installed; None means the pure Python path.

ARCO_PURE_PYTHON=1 forces the Python path, which stays as the reference and the fallback.
Build the wheel with maturin (arco_core/README.md), then: pip install arco_core-<version>-cp312-abi3-win_amd64.whl
"""
import os

try:
    import arco_core as core
except ImportError:
    core = None

# Without the wheel, the arco_core/ source folder at the repo root imports as an empty namespace package.
if not hasattr(core, "seal"):
    core = None

if os.environ.get("ARCO_PURE_PYTHON") == "1":
    core = None

BACKEND = f"rust (arco_core {core.__version__})" if core else "python"
