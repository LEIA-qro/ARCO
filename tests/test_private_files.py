"""KEY-01 (#113, CWE-732): every private file is born 0600 and its directory 0700, whatever the umask.

POSIX only: on Windows chmod does not protect anything (BLUEPRINT §1 row 7, §2 Keys row).
"""
import os
import stat
import sys

import pytest

from common import audit, config, internal, keys, pseudonym
from common.util import private_dir, write_private
from data import cuentas
from data import keys as data_keys
from pki import make_ca

pytestmark = pytest.mark.skipif(sys.platform == "win32", reason="chmod no protege en Windows (BLUEPRINT §1)")


def mode(path) -> int:
    return stat.S_IMODE(os.stat(path).st_mode)


@pytest.fixture(params=[0o022, 0o077], ids=["umask022", "umask077"])
def umask(request):
    old = os.umask(request.param)
    yield request.param
    os.umask(old)


@pytest.fixture
def data_dir(tmp_path, monkeypatch, signed_registry):
    target = tmp_path / "data"
    monkeypatch.setattr(config, "DATA_DIR", target)
    internal._cache.clear()
    yield target
    internal._cache.clear()


def test_write_private_narrows_an_existing_wide_file(tmp_path, umask):
    path = tmp_path / "old.key"
    path.write_bytes(b"x")
    os.chmod(path, 0o644)
    write_private(path, b"new")
    assert mode(path) == 0o600 and path.read_bytes() == b"new"
    with pytest.raises(FileExistsError):
        write_private(path, b"again", exclusive=True)


def test_private_dir_narrows_an_existing_directory(tmp_path, umask):
    target = tmp_path / "nodo"
    target.mkdir(mode=0o755)
    os.chmod(target, 0o755)
    assert mode(private_dir(target)) == 0o700


def test_every_generated_private_file_is_0600_and_its_directory_0700(data_dir, tmp_path, umask, monkeypatch):
    data_keys.provision(data_dir)  # data/<node>/{ed25519,x25519,mlkem768}.key, like run_all.py --reset
    for node_id in config.NODE_IDS:
        pseudonym.node_key(node_id)
        audit.load_or_create_signing_key(node_id)
        cuentas.provision(node_id)  # auth.db, credenciales-demo.json, *-enrollment.key (--cuentas)
    internal.ensure()
    pki_dir = tmp_path / "pki" / "out"
    monkeypatch.setenv("ARCO_PKI_DIR", str(pki_dir))
    make_ca.generate(pki_dir)

    private = [*pki_dir.glob("*.key"), data_dir / "hub" / "internal.key"]
    for node_id in config.NODE_IDS:
        node = data_dir / node_id
        private += [node / name for name in (*keys.FILES.values(), "hmac.key", "audit_ed25519.key",
                                             "auth.db", cuentas.FILENAME)]
        private += node.glob("*-enrollment.key")
    assert len(private) > 9 * len(config.NODE_IDS)
    weak = {str(p.relative_to(tmp_path)): oct(mode(p)) for p in private if mode(p) != 0o600}
    assert weak == {}
    directories = [pki_dir, data_dir / "hub", *(data_dir / n for n in config.NODE_IDS)]
    assert {str(d.relative_to(tmp_path)): oct(mode(d)) for d in directories if mode(d) != 0o700} == {}
