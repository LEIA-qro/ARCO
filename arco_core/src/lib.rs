//! arco_core: the part of ARCO that touches keys and plaintext, in Rust (#29).
//! Python imports it from common/crypto.py and common/jws.py and falls back to the pure Python
//! version when it isn't installed. Both produce the same bytes; the interop tests check it.

pub mod core;

#[cfg(feature = "python")]
mod python;
