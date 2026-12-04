"""Scrive pagina/dati.json, letto dalla pagina su claude.ai."""
import json
from datetime import date, datetime, timezone

from . import config as C
from .analysis import rules_catalog, to_record


def build(results, errors, bond_yield=C.AA_BOND_YIELD):
    recs = [to_record(r) for r in results]
    recs.sort(key=lambda r: (-r["ok"], -(r["val"]["dgn"] if r["val"]["dgn"] is not None else -9)))
    return {
        "aggiornato": datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M UTC"),
        "anno_dividendi": date.today().year - 1,
        "rendimento_aa": bond_yield,
        "soglie": {
            "vendite_min_usd": C.MIN_SALES_USD, "attivo_utility_min_usd": C.MIN_UTILITY_ASSETS_USD,
            "cap_min_usd": C.MIN_MARKET_CAP_USD, "pe_max": C.DEF_MAX_PE, "pb_max": C.DEF_MAX_PB,
            "pe_x_pb_max": C.DEF_MAX_PE_X_PB,
        },
        "regole": rules_catalog(results[0]) if results else {},
        "titoli": recs,
        "errori": errors,
    }


def write(payload, path=None):
    path = path or (C.PAGE_DIR / "dati.json")
    path.parent.mkdir(parents=True, exist_ok=True)
    txt = json.dumps(payload, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    path.write_text(txt, encoding="utf-8")
    return path, len(txt)
