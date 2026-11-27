//! cargo test: the Rust core against vectors made by the Python implementation (make_vectors.py),
//! plus round trips and tampering on the Rust side alone.

use arco_core::core::{self, b64, ub64, Envelope};
use serde_json::Value;

fn vectors() -> Value {
    serde_json::from_str(include_str!("vectors.json")).expect("vectors.json is valid JSON")
}

fn bytes(v: &Value) -> Vec<u8> {
    ub64(v.as_str().expect("base64 string")).expect("valid base64")
}

fn text(v: &Value) -> String {
    v.as_str().expect("string").to_owned()
}

fn envelope(v: &Value) -> Envelope {
    Envelope {
        v: v["v"].as_i64().expect("v"),
        alg: text(&v["alg"]),
        from: text(&v["from"]),
        to: text(&v["to"]),
        epk: text(&v["epk"]),
        kem_ct: text(&v["kem_ct"]),
        nonce: text(&v["nonce"]),
        ct: text(&v["ct"]),
    }
}

fn flip_last(s: &str) -> String {
    let mut raw = ub64(s).unwrap();
    let last = raw.len() - 1;
    raw[last] ^= 1;
    b64(&raw)
}

#[test]
fn opens_python_envelopes() {
    for case in vectors()["envelopes"].as_array().unwrap() {
        let env = envelope(&case["env"]);
        let me = text(&case["me"]);
        let pt = core::open(&env, &bytes(&case["x_sk"]), &bytes(&case["dk"]), &me).expect("opens");
        assert_eq!(pt, bytes(&case["pt"]));
    }
}

#[test]
fn rejects_tampered_python_envelopes() {
    let v = vectors();
    let case = &v["envelopes"][0];
    let (x_sk, dk, me) = (bytes(&case["x_sk"]), bytes(&case["dk"]), text(&case["me"]));
    let good = envelope(&case["env"]);
    let mut variants = Vec::new();
    for field in ["ct", "nonce", "epk", "kem_ct"] {
        let mut env = good.clone();
        let target = match field {
            "ct" => &mut env.ct,
            "nonce" => &mut env.nonce,
            "epk" => &mut env.epk,
            _ => &mut env.kem_ct,
        };
        *target = flip_last(target);
        variants.push(env);
    }
    variants.push(Envelope { from: "finanzas".into(), ..good.clone() });
    variants.push(Envelope { v: 2, ..good.clone() });
    variants.push(Envelope { alg: "STUB-NONE".into(), ..good.clone() });
    variants.push(Envelope { epk: b64(&[0u8; 32]), ..good.clone() });
    for env in &variants {
        assert!(core::open(env, &x_sk, &dk, &me).is_err(), "{env:?} should not open");
    }
    assert!(core::open(&good, &x_sk, &dk, "cea").is_err(), "wrong recipient");
    let re_addressed = Envelope { to: "cea".into(), ..good.clone() };
    assert!(core::open(&re_addressed, &x_sk, &dk, "cea").is_err(), "re-addressed header");
}

#[test]
fn signs_exactly_like_python_and_verifies_its_tokens() {
    for case in vectors()["jws"].as_array().unwrap() {
        let (seed, vk, payload, token) = (bytes(&case["seed"]), bytes(&case["vk"]), bytes(&case["payload"]), text(&case["token"]));
        assert_eq!(core::sign(&payload, &seed).unwrap(), token);
        assert_eq!(core::verify(&token, &vk).unwrap(), payload);
        assert_eq!(core::ed25519_public(&seed).unwrap(), vk);
    }
}

#[test]
fn rejects_bad_tokens() {
    let v = vectors();
    let case = &v["jws"][0];
    let (vk, token) = (bytes(&case["vk"]), text(&case["token"]));
    let parts: Vec<&str> = token.split('.').collect();
    let bad = [
        format!("{}.{}.{}", parts[0], b64(br#"{"aud":"finanzas"}"#), parts[2]),
        format!("{}.{}.{}", b64(br#"{"alg":"none","typ":"JWT"}"#), parts[1], parts[2]),
        format!("{}.{}.{}", parts[0], parts[1], flip_last(parts[2])),
        format!("{token}.extra"),
        String::new(),
        "STUB-UNSIGNED.e30".into(),
    ];
    for t in &bad {
        assert!(core::verify(t, &vk).is_err(), "{t} should not verify");
    }
    let other = core::ed25519_public(&[7u8; 32]).unwrap();
    assert!(core::verify(&token, &other).is_err());
}

#[test]
fn hashes_match_python() {
    let v = vectors();
    let eh = &v["envelope_hash"];
    assert_eq!(core::envelope_hash(&bytes(&eh["data"])), text(&eh["hash"]));
    let sc = &v["subject_commit"];
    assert_eq!(core::subject_commit(&bytes(&sc["salt"]), &bytes(&sc["data"])), text(&sc["commit"]));
}

#[test]
fn rust_round_trip_with_rust_keys() {
    let (x_sk, x_pub) = core::x25519_keygen();
    let (ek, dk) = core::kem_keygen();
    assert_eq!(ek.len(), core::EK_LEN);
    assert_eq!(dk.len(), core::DK_LEN);
    assert_eq!(&dk[1152..1152 + core::EK_LEN], ek.as_slice());
    let env = core::seal(b"hola", &x_pub, &ek, "sejuve", "cea").unwrap();
    assert_eq!(core::open(&env, &x_sk, &dk, "cea").unwrap(), b"hola");
    let again = core::seal(b"hola", &x_pub, &ek, "sejuve", "cea").unwrap();
    assert_ne!(env.ct, again.ct);
    assert!(core::seal(b"x", &x_pub[..31], &ek, "a", "b").is_err());
    assert!(core::seal(b"x", &x_pub, &ek[..1000], "a", "b").is_err());
    assert!(core::seal(b"x", &[0u8; 32], &ek, "a", "b").is_err(), "low-order recipient key");
}
