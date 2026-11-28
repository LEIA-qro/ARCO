# arco_core

Núcleo criptográfico de ARCO en Rust: `seal`/`open_` (X25519 + ML-KEM-768 + HKDF-SHA256 + AES-256-GCM), `sign`/`verify` (JWS EdDSA), `envelope_hash` y `subject_commit`. Produce los mismos bytes que `common/crypto.py` y `common/jws.py`, que lo usan si está instalado y si no siguen en Python. `ARCO_PURE_PYTHON=1` fuerza la versión en Python.

Crates de RustCrypto/dalek: `x25519-dalek`, `ed25519-dalek`, `ml-kem`, `hkdf`, `hmac`, `sha2`, `aes-gcm`. PyO3 0.23 con `abi3-py312`, así que una sola wheel sirve para Python 3.12 en adelante.

## Instalar en una laptop (sin Rust)

Con la wheel ya compilada (ver abajo). Quien tiene acceso de escritura al repo puede bajar la de la versión 0.1.0 con `gh release download arco_core-v0.1.0` (es un release en borrador, no público). Después:

```powershell
pip install arco_core-0.1.0-cp312-abi3-win_amd64.whl
```
```powershell
python -c "from common import native; print(native.BACKEND)"
```
Debe decir `rust (arco_core 0.1.0)`. `python run_all.py` también lo imprime al arrancar.

## Compilar

```powershell
cd arco_core; cargo test; maturin build --release
```
La wheel queda en `arco_core/target/wheels/`. Las pruebas de interoperabilidad están en `tests/test_arco_core.py` (Python ↔ Rust en los dos sentidos) y en `arco_core/tests/interop.rs` (Rust contra `vectors.json`, que genera `make_vectors.py` con la versión en Python).
