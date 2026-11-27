//! Plain Rust core. Same bytes on the wire as common/crypto.py and common/jws.py:
//! - envelope: X25519 + ML-KEM-768 -> HKDF-SHA256 -> AES-256-GCM, header as AAD and in the HKDF info
//! - JWS: compact EdDSA with the fixed header {"alg":"EdDSA","typ":"JWT"} over caller-supplied bytes
//! Canonical JSON of claims and subjects stays in Python (common/util.canon); this side only sees bytes.

use aes_gcm::aead::{Aead, KeyInit, Payload};
use aes_gcm::{Aes256Gcm, Key, Nonce};
use base64::engine::general_purpose::URL_SAFE_NO_PAD;
use base64::Engine;
use ed25519_dalek::{Signature, Signer, SigningKey, VerifyingKey};
use hkdf::Hkdf;
use hmac::{Hmac, Mac};
use ml_kem::kem::{Decapsulate, Encapsulate};
use ml_kem::{Ciphertext, Encoded, EncodedSizeUser, KemCore, MlKem768};
use rand_core::{OsRng, RngCore};
use sha2::{Digest, Sha256};
use x25519_dalek::{EphemeralSecret, PublicKey, StaticSecret};
use zeroize::Zeroizing;

pub const ALG: &str = "X25519+ML-KEM-768/HKDF-SHA256/AES-256-GCM";
const KDF_INFO: &[u8] = b"ARCO-envelope-v1\0";
/// canon({"alg": "EdDSA", "typ": "JWT"}) in Python.
const JWS_HEADER_JSON: &[u8] = br#"{"alg":"EdDSA","typ":"JWT"}"#;
pub const X_LEN: usize = 32;
pub const EK_LEN: usize = 1184;
pub const DK_LEN: usize = 2400;
pub const KEM_CT_LEN: usize = 1088;
pub const NONCE_LEN: usize = 12;

type Ek = <MlKem768 as KemCore>::EncapsulationKey;
type Dk = <MlKem768 as KemCore>::DecapsulationKey;

/// One error type with a short reason. Python turns every one of them into the same exception.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Error(pub &'static str);

impl std::fmt::Display for Error {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(self.0)
    }
}

impl std::error::Error for Error {}

/// The eight fields of the frozen Envelope schema (common/schemas.py).
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Envelope {
    pub v: i64,
    pub alg: String,
    pub from: String,
    pub to: String,
    pub epk: String,
    pub kem_ct: String,
    pub nonce: String,
    pub ct: String,
}

pub fn b64(data: &[u8]) -> String {
    URL_SAFE_NO_PAD.encode(data)
}

pub fn ub64(text: &str) -> Result<Vec<u8>, Error> {
    URL_SAFE_NO_PAD.decode(text).map_err(|_| Error("bad base64"))
}

fn hex(data: &[u8]) -> String {
    data.iter().map(|b| format!("{b:02x}")).collect()
}

/// Same bytes as Python's canon() of the header: sorted keys, no spaces, non-ASCII kept as is.
/// serde_json's default map is a BTreeMap, so the keys come out sorted.
fn header_aad(v: i64, alg: &str, from: &str, to: &str, epk: &str, kem_ct: &str) -> Vec<u8> {
    let mut map = serde_json::Map::new();
    map.insert("v".into(), v.into());
    map.insert("alg".into(), alg.into());
    map.insert("from".into(), from.into());
    map.insert("to".into(), to.into());
    map.insert("epk".into(), epk.into());
    map.insert("kem_ct".into(), kem_ct.into());
    serde_json::to_vec(&serde_json::Value::Object(map)).expect("a map of strings always serializes")
}

fn kdf(ss: &[u8], aad: &[u8]) -> Zeroizing<[u8; 32]> {
    let mut info = Vec::with_capacity(KDF_INFO.len() + aad.len());
    info.extend_from_slice(KDF_INFO);
    info.extend_from_slice(aad);
    let mut key = Zeroizing::new([0u8; 32]);
    Hkdf::<Sha256>::new(None, ss).expand(&info, key.as_mut()).expect("32 bytes is a valid HKDF length");
    key
}

fn array32(data: &[u8], what: &'static str) -> Result<[u8; 32], Error> {
    data.try_into().map_err(|_| Error(what))
}

pub fn seal(pt: &[u8], rcpt_x_pub: &[u8], rcpt_kem_ek: &[u8], sender: &str, rcpt: &str) -> Result<Envelope, Error> {
    let x_pub = PublicKey::from(array32(rcpt_x_pub, "recipient keys have the wrong length")?);
    if rcpt_kem_ek.len() != EK_LEN {
        return Err(Error("recipient keys have the wrong length"));
    }
    let ek_bytes = Encoded::<Ek>::try_from(rcpt_kem_ek).map_err(|_| Error("recipient keys have the wrong length"))?;
    let ek = Ek::from_bytes(&ek_bytes);

    let eph = EphemeralSecret::random_from_rng(OsRng);
    let epk = PublicKey::from(&eph);
    let ss_x = eph.diffie_hellman(&x_pub);
    // Python's cryptography refuses an all-zero X25519 result (low-order key); do the same.
    if !ss_x.was_contributory() {
        return Err(Error("low-order recipient key"));
    }
    let (kem_ct, ss_k) = ek.encapsulate(&mut OsRng).map_err(|_| Error("ML-KEM encapsulation failed"))?;

    let epk_b64 = b64(epk.as_bytes());
    let kem_ct_b64 = b64(&kem_ct);
    let aad = header_aad(1, ALG, sender, rcpt, &epk_b64, &kem_ct_b64);
    let mut ss = Zeroizing::new(Vec::with_capacity(64));
    ss.extend_from_slice(ss_x.as_bytes());
    ss.extend_from_slice(&ss_k);
    let key = kdf(&ss, &aad);

    let mut nonce = [0u8; NONCE_LEN];
    OsRng.fill_bytes(&mut nonce);
    let ct = Aes256Gcm::new(Key::<Aes256Gcm>::from_slice(&key[..]))
        .encrypt(Nonce::from_slice(&nonce), Payload { msg: pt, aad: &aad })
        .map_err(|_| Error("encryption failed"))?;
    Ok(Envelope {
        v: 1,
        alg: ALG.into(),
        from: sender.into(),
        to: rcpt.into(),
        epk: epk_b64,
        kem_ct: kem_ct_b64,
        nonce: b64(&nonce),
        ct: b64(&ct),
    })
}

pub fn open(env: &Envelope, my_x_priv: &[u8], my_kem_dk: &[u8], me: &str) -> Result<Vec<u8>, Error> {
    const FAIL: Error = Error("envelope does not open");
    if env.to != me || env.alg != ALG || env.v != 1 {
        return Err(Error("wrong recipient/alg"));
    }
    let aad = header_aad(env.v, &env.alg, &env.from, &env.to, &env.epk, &env.kem_ct);
    let epk = ub64(&env.epk).map_err(|_| FAIL)?;
    let kem_ct = ub64(&env.kem_ct).map_err(|_| FAIL)?;
    let nonce = ub64(&env.nonce).map_err(|_| FAIL)?;
    let ct = ub64(&env.ct).map_err(|_| FAIL)?;
    if epk.len() != X_LEN || kem_ct.len() != KEM_CT_LEN || nonce.len() != NONCE_LEN {
        return Err(FAIL);
    }
    if my_kem_dk.len() != DK_LEN {
        return Err(FAIL);
    }

    let sk = StaticSecret::from(array32(my_x_priv, "envelope does not open")?);
    let ss_x = sk.diffie_hellman(&PublicKey::from(array32(&epk, "envelope does not open")?));
    if !ss_x.was_contributory() {
        return Err(FAIL);
    }
    let dk_bytes = Encoded::<Dk>::try_from(my_kem_dk).map_err(|_| FAIL)?;
    let dk = Dk::from_bytes(&dk_bytes);
    let kem_ct = Ciphertext::<MlKem768>::try_from(kem_ct.as_slice()).map_err(|_| FAIL)?;
    // Implicit rejection: a bad kem_ct gives a wrong key, and then GCM fails.
    let ss_k = dk.decapsulate(&kem_ct).map_err(|_| FAIL)?;

    let mut ss = Zeroizing::new(Vec::with_capacity(64));
    ss.extend_from_slice(ss_x.as_bytes());
    ss.extend_from_slice(&ss_k);
    let key = kdf(&ss, &aad);
    Aes256Gcm::new(Key::<Aes256Gcm>::from_slice(&key[..]))
        .decrypt(Nonce::from_slice(&nonce), Payload { msg: &ct, aad: &aad })
        .map_err(|_| FAIL)
}

/// (ek, dk) for ML-KEM-768, in the same 1184/2400-byte layout kyber-py uses.
pub fn kem_keygen() -> (Vec<u8>, Vec<u8>) {
    let (dk, ek) = MlKem768::generate(&mut OsRng);
    (ek.as_bytes().to_vec(), dk.as_bytes().to_vec())
}

/// (private, public) X25519 keys.
pub fn x25519_keygen() -> (Vec<u8>, Vec<u8>) {
    let sk = StaticSecret::random_from_rng(OsRng);
    let pk = PublicKey::from(&sk);
    (sk.to_bytes().to_vec(), pk.as_bytes().to_vec())
}

pub fn x25519_public(sk: &[u8]) -> Result<Vec<u8>, Error> {
    let sk = StaticSecret::from(array32(sk, "X25519 private key must be 32 bytes")?);
    Ok(PublicKey::from(&sk).as_bytes().to_vec())
}

pub fn ed25519_public(sk: &[u8]) -> Result<Vec<u8>, Error> {
    let key = SigningKey::from_bytes(&array32(sk, "Ed25519 seed must be 32 bytes")?);
    Ok(key.verifying_key().as_bytes().to_vec())
}

pub fn jws_header_b64() -> String {
    b64(JWS_HEADER_JSON)
}

/// Compact JWS over payload bytes (Python passes canon(claims)). Ed25519 is deterministic, so the
/// same payload and seed give exactly the token common/jws.py gives.
pub fn sign(payload: &[u8], sk: &[u8]) -> Result<String, Error> {
    let key = SigningKey::from_bytes(&array32(sk, "Ed25519 seed must be 32 bytes")?);
    let signing_input = format!("{}.{}", jws_header_b64(), b64(payload));
    let sig = key.sign(signing_input.as_bytes());
    Ok(format!("{signing_input}.{}", b64(&sig.to_bytes())))
}

/// Returns the payload bytes; Python parses them. Only the exact fixed header is accepted.
pub fn verify(token: &str, vk: &[u8]) -> Result<Vec<u8>, Error> {
    const BAD: Error = Error("BAD_SIGNATURE");
    let mut parts = token.split('.');
    let (Some(header), Some(payload), Some(sig), None) = (parts.next(), parts.next(), parts.next(), parts.next()) else {
        return Err(BAD);
    };
    if header != jws_header_b64() {
        return Err(BAD);
    }
    let vk = VerifyingKey::from_bytes(&array32(vk, "BAD_SIGNATURE")?).map_err(|_| BAD)?;
    let sig: [u8; 64] = ub64(sig).map_err(|_| BAD)?.try_into().map_err(|_| BAD)?;
    let signing_input = &token[..header.len() + 1 + payload.len()];
    vk.verify_strict(signing_input.as_bytes(), &Signature::from_bytes(&sig)).map_err(|_| BAD)?;
    ub64(payload).map_err(|_| BAD)
}

/// req_hash over canon(envelope) bytes (C8).
pub fn envelope_hash(canon_env: &[u8]) -> String {
    format!("sha256:{}", hex(&Sha256::digest(canon_env)))
}

/// HMAC-SHA256(key=salt, msg=canon(subject)) (C20).
pub fn subject_commit(salt: &[u8], canon_subject: &[u8]) -> String {
    let mut mac = <Hmac<Sha256> as Mac>::new_from_slice(salt).expect("HMAC takes keys of any length");
    mac.update(canon_subject);
    format!("hmac-sha256:{}", hex(&mac.finalize().into_bytes()))
}
