//! PyO3 bindings. Every failure becomes ValueError; common/crypto.py and common/jws.py map it to
//! EnvelopeError / ClaimError exactly like the Python path does. The GIL is released while hashing,
//! encapsulating and encrypting.

use pyo3::exceptions::PyValueError;
use pyo3::prelude::*;
use pyo3::types::{PyBool, PyBytes, PyDict};

use crate::core::{self, Envelope, Error};

fn value_error(err: Error) -> PyErr {
    PyValueError::new_err(err.0)
}

#[pyfunction]
fn seal<'py>(py: Python<'py>, pt: &[u8], rcpt_x_pub: &[u8], rcpt_kem_ek: &[u8], sender: &str, rcpt: &str)
             -> PyResult<Bound<'py, PyDict>> {
    let env = py.allow_threads(|| core::seal(pt, rcpt_x_pub, rcpt_kem_ek, sender, rcpt)).map_err(value_error)?;
    let out = PyDict::new(py);
    out.set_item("v", env.v)?;
    out.set_item("alg", env.alg)?;
    out.set_item("from", env.from)?;
    out.set_item("to", env.to)?;
    out.set_item("epk", env.epk)?;
    out.set_item("kem_ct", env.kem_ct)?;
    out.set_item("nonce", env.nonce)?;
    out.set_item("ct", env.ct)?;
    Ok(out)
}

#[pyfunction]
#[pyo3(name = "open_")]
fn open_envelope<'py>(py: Python<'py>, env: &Bound<'py, PyDict>, my_x_priv: &[u8], my_kem_dk: &[u8], me: &str)
                      -> PyResult<Bound<'py, PyBytes>> {
    let bad = || PyValueError::new_err("envelope does not open");
    let field = |key: &str| -> PyResult<Bound<'py, PyAny>> { env.get_item(key)?.ok_or_else(bad) };
    let text = |key: &str| -> PyResult<String> { field(key)?.extract::<String>().map_err(|_| bad()) };
    let v = field("v")?;
    // bool is an int in Python, but canon(True) is "true", so the Python path never opens v=True.
    if v.is_instance_of::<PyBool>() {
        return Err(bad());
    }
    let envelope = Envelope {
        v: v.extract::<i64>().map_err(|_| bad())?,
        alg: text("alg")?,
        from: text("from")?,
        to: text("to")?,
        epk: text("epk")?,
        kem_ct: text("kem_ct")?,
        nonce: text("nonce")?,
        ct: text("ct")?,
    };
    let pt = py.allow_threads(|| core::open(&envelope, my_x_priv, my_kem_dk, me)).map_err(value_error)?;
    Ok(PyBytes::new(py, &pt))
}

#[pyfunction]
fn sign(payload: &[u8], sk: &[u8]) -> PyResult<String> {
    core::sign(payload, sk).map_err(value_error)
}

#[pyfunction]
fn verify<'py>(py: Python<'py>, token: &str, vk: &[u8]) -> PyResult<Bound<'py, PyBytes>> {
    let payload = core::verify(token, vk).map_err(value_error)?;
    Ok(PyBytes::new(py, &payload))
}

#[pyfunction]
fn envelope_hash(canon_env: &[u8]) -> String {
    core::envelope_hash(canon_env)
}

#[pyfunction]
fn subject_commit(salt: &[u8], canon_subject: &[u8]) -> String {
    core::subject_commit(salt, canon_subject)
}

#[pyfunction]
fn kem_keygen<'py>(py: Python<'py>) -> (Bound<'py, PyBytes>, Bound<'py, PyBytes>) {
    let (ek, dk) = py.allow_threads(core::kem_keygen);
    (PyBytes::new(py, &ek), PyBytes::new(py, &dk))
}

#[pyfunction]
fn x25519_keygen<'py>(py: Python<'py>) -> (Bound<'py, PyBytes>, Bound<'py, PyBytes>) {
    let (sk, pk) = core::x25519_keygen();
    (PyBytes::new(py, &sk), PyBytes::new(py, &pk))
}

#[pyfunction]
fn x25519_public<'py>(py: Python<'py>, sk: &[u8]) -> PyResult<Bound<'py, PyBytes>> {
    Ok(PyBytes::new(py, &core::x25519_public(sk).map_err(value_error)?))
}

#[pyfunction]
fn ed25519_public<'py>(py: Python<'py>, sk: &[u8]) -> PyResult<Bound<'py, PyBytes>> {
    Ok(PyBytes::new(py, &core::ed25519_public(sk).map_err(value_error)?))
}

#[pymodule]
fn arco_core(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(seal, m)?)?;
    m.add_function(wrap_pyfunction!(open_envelope, m)?)?;
    m.add_function(wrap_pyfunction!(sign, m)?)?;
    m.add_function(wrap_pyfunction!(verify, m)?)?;
    m.add_function(wrap_pyfunction!(envelope_hash, m)?)?;
    m.add_function(wrap_pyfunction!(subject_commit, m)?)?;
    m.add_function(wrap_pyfunction!(kem_keygen, m)?)?;
    m.add_function(wrap_pyfunction!(x25519_keygen, m)?)?;
    m.add_function(wrap_pyfunction!(x25519_public, m)?)?;
    m.add_function(wrap_pyfunction!(ed25519_public, m)?)?;
    m.add("ALG", core::ALG)?;
    m.add("__version__", env!("CARGO_PKG_VERSION"))?;
    Ok(())
}
