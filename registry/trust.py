"""Ed25519 quorum verification and an expiring, rollback-resistant per-node cache."""
import copy
import json
import os
import tempfile
import threading
from pathlib import Path
from typing import Literal

import yaml
from cryptography.exceptions import InvalidSignature
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PublicKey
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from common.util import canon, now, ub64
from common.schemas import NodeId, Predicate

DOMAIN = b"ARCO-global-config-v1\x00"
MAX_DOCUMENT_BYTES = 1_048_576


class ConfigError(ValueError):
    def __init__(self, code: str):
        super().__init__(code)
        self.code = code


class UniqueLoader(yaml.SafeLoader):
    """Reject duplicate YAML keys rather than silently taking the last value."""


def _mapping(loader, node, deep=False):
    result = {}
    for key_node, value_node in node.value:
        key = loader.construct_object(key_node, deep=deep)
        if not isinstance(key, str) or key in result:
            raise ConfigError("CONFIG_BAD_FORMAT")
        result[key] = loader.construct_object(value_node, deep=deep)
    return result


UniqueLoader.add_constructor(yaml.resolver.BaseResolver.DEFAULT_MAPPING_TAG, _mapping)


def parse_document(raw: bytes) -> dict:
    if len(raw) > MAX_DOCUMENT_BYTES:
        raise ConfigError("CONFIG_BAD_FORMAT")
    try:
        doc = yaml.load(raw, Loader=UniqueLoader)
        # Only JSON types are part of the canonical signing format (no YAML dates/aliases).
        canon(doc)
        if not isinstance(doc, dict):
            raise ValueError
        return doc
    except (ValueError, TypeError, RecursionError, yaml.YAMLError):
        raise ConfigError("CONFIG_BAD_FORMAT") from None


class NodeConfig(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    peer_port: int = Field(ge=1024, le=65535)
    local_port: int = Field(ge=1024, le=65535)
    ed25519_vk: str
    x_pub: str
    kem_ek: str | None = None


class RateLimit(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    per_officer_per_hour: int = Field(ge=1, le=30)


class PolicyConfig(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    policy_id: str = Field(min_length=1, max_length=64)
    requester: NodeId
    custodian: NodeId
    purpose_code: str = Field(min_length=1, max_length=64)
    legal_basis: str = Field(min_length=1, max_length=2048)
    predicates: list[Predicate] = Field(min_length=1, max_length=4)
    subject_fields: list[Literal["curp", "cuenta_cea"]] = Field(min_length=1, max_length=2)
    roles: list[str] = Field(min_length=1)
    requires_folio: bool
    rate_limit: RateLimit


class GlobalConfig(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)
    version: int = Field(ge=1)
    issued_at: int
    expires_at: int
    nodes: dict[NodeId, NodeConfig] = Field(min_length=1)
    policies: list[dict]


def verify_document(doc: dict, roots: dict, at: int | None = None, *, check_time: bool = True) -> dict:
    """Verify exact payload bytes, distinct pinned signers, each local 2-of-3 quorum and TTL."""
    try:
        if set(doc) != {"config", "signatures"} or not isinstance(doc["signatures"], list):
            raise ConfigError("CONFIG_BAD_FORMAT")
        payload = doc["config"]
        data = DOMAIN + canon(payload)
        verified, used_keys = set(), set()
        for sig in doc["signatures"]:
            if set(sig) != {"signer", "alg", "signature"} or sig["alg"] != "Ed25519":
                raise ConfigError("CONFIG_BAD_SIGNATURE")
            signer = sig["signer"]
            if signer in verified or signer not in roots["signers"]:
                raise ConfigError("CONFIG_BAD_SIGNATURE")
            raw_key = ub64(roots["signers"][signer])
            if raw_key in used_keys:  # one key under two names is still one signer
                raise ConfigError("CONFIG_BAD_SIGNATURE")
            Ed25519PublicKey.from_public_bytes(raw_key).verify(ub64(sig["signature"]), data)
            verified.add(signer)
            used_keys.add(raw_key)
        for group in roots["quorums"]:
            if len(set(group)) != 3 or len(verified.intersection(group)) < 2:
                raise ConfigError("CONFIG_QUORUM")
        if not roots["quorums"]:
            raise ConfigError("CONFIG_QUORUM")
        cfg = GlobalConfig.model_validate(payload)
        t = now() if at is None else at
        if check_time and cfg.issued_at > t + 30:
            raise ConfigError("CONFIG_NOT_YET_VALID")
        if (check_time and cfg.expires_at <= t) or cfg.expires_at <= cfg.issued_at:
            raise ConfigError("CONFIG_EXPIRED")
        for node in cfg.nodes.values():
            if len(ub64(node.ed25519_vk)) != 32 or len(ub64(node.x_pub)) != 32:
                raise ConfigError("CONFIG_BAD_FORMAT")
            if node.kem_ek is not None and len(ub64(node.kem_ek)) != 1184:  # ML-KEM-768 ek
                raise ConfigError("CONFIG_BAD_FORMAT")
        required = {"policy_id", "requester", "custodian", "purpose_code", "legal_basis",
                    "predicates", "subject_fields", "roles", "requires_folio", "rate_limit"}
        ids = set()
        for pol in cfg.policies:
            PolicyConfig.model_validate(pol)
            if (not required.issubset(pol) or not pol["legal_basis"] or pol["policy_id"] in ids
                    or pol["requester"] not in cfg.nodes or pol["custodian"] not in cfg.nodes):
                raise ConfigError("CONFIG_BAD_FORMAT")
            group = {"sti", f"dpo_{pol['requester']}", f"dpo_{pol['custodian']}"}
            if group not in [set(g) for g in roots["quorums"]]:
                raise ConfigError("CONFIG_QUORUM")
            ids.add(pol["policy_id"])
        return copy.deepcopy(payload)
    except ConfigError:
        raise
    except InvalidSignature:
        raise ConfigError("CONFIG_BAD_SIGNATURE") from None
    except (KeyError, TypeError, ValueError, ValidationError):
        raise ConfigError("CONFIG_BAD_FORMAT") from None


class ConfigStore:
    def __init__(self, source: Path, roots_path: Path, cache: Path):
        self.roots = json.loads(roots_path.read_text(encoding="utf-8"))
        self.cache = cache
        self._lock = threading.RLock()
        # A persisted cache is authoritative on restart; never fall back to an older seed.
        path = cache if cache.exists() else source
        self._document = parse_document(path.read_bytes())
        # Keep a verified but expired cache so a newer signed version can recover it.
        verify_document(self._document, self.roots, check_time=False)

    def snapshot(self) -> dict:
        with self._lock:
            return verify_document(self._document, self.roots)

    def install(self, raw: bytes) -> dict:
        candidate = parse_document(raw)
        payload = verify_document(candidate, self.roots)
        with self._lock:
            previous = self._document["config"]
            if payload["version"] < previous["version"]:
                raise ConfigError("CONFIG_ROLLBACK")
            if payload["version"] == previous["version"] and canon(payload) != canon(previous):
                raise ConfigError("CONFIG_EQUIVOCATION")
            self.cache.parent.mkdir(parents=True, exist_ok=True)
            fd, temp = tempfile.mkstemp(dir=self.cache.parent, suffix=".tmp")
            try:
                with os.fdopen(fd, "w", encoding="utf-8") as stream:
                    json.dump(candidate, stream, ensure_ascii=False)
                os.replace(temp, self.cache)
            finally:
                Path(temp).unlink(missing_ok=True)
            self._document = copy.deepcopy(candidate)
        return payload
