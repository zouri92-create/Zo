"""Cache su disco: evita di riscaricare dati che cambiano lentamente (i bilanci escono ogni tre mesi)."""
import hashlib
import json
import time

from .config import CACHE_DIR


def _path(kind, key):
    h = hashlib.sha1(key.encode()).hexdigest()[:16]
    safe = "".join(ch if ch.isalnum() else "_" for ch in key)[:40]
    return CACHE_DIR / kind / f"{safe}_{h}.json"


def get(kind, key, max_age_s):
    p = _path(kind, key)
    if not p.exists():
        return None
    try:
        blob = json.loads(p.read_text())
    except (OSError, ValueError):
        return None
    if time.time() - blob.get("t", 0) > max_age_s:
        return None
    return blob.get("v")


def put(kind, key, value):
    p = _path(kind, key)
    p.parent.mkdir(parents=True, exist_ok=True)
    tmp = p.with_suffix(".tmp")
    tmp.write_text(json.dumps({"t": time.time(), "v": value}))
    tmp.replace(p)
    return value
