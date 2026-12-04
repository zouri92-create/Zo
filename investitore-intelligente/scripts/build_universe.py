"""Costruisce gli elenchi dei titoli (USA ed Europa) dalle pagine Wikipedia degli indici.

Uso: python scripts/build_universe.py
Scrive data/universe_usa.csv e data/universe_europa.csv.
"""
import csv
import io
import pathlib
import urllib.request

import pandas as pd

DATA = pathlib.Path(__file__).resolve().parent.parent / "data"
WIKI = "https://en.wikipedia.org/wiki/"

# indice -> (pagina, colonna ticker, colonna nome, colonna settore, suffisso Yahoo da aggiungere)
EUROPA = [
    ("EURO STOXX 50", "EURO_STOXX_50", "Ticker", "Name", "Sector", ""),
    ("DAX", "DAX", "Ticker", "Company", "Prime Standard Sector", ""),
    ("CAC 40", "CAC_40", "Ticker", "Company", "Sector", ""),
    ("FTSE MIB", "FTSE_MIB", "Ticker", "Company", "ICB Sector", ""),
    ("IBEX 35", "IBEX_35", "Ticker", "Company", "Sector", ""),
    ("AEX", "AEX_index", "Ticker", "Company", "ICB Sector", ""),
    ("SMI", "Swiss_Market_Index", "Ticker", "Name", "Sector", ".SW"),
    ("FTSE 100", "FTSE_100_Index", "Ticker", "Company", None, ".L"),
]


def _get(page):
    req = urllib.request.Request(WIKI + page, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode()


def _table(page, must_have):
    for t in pd.read_html(io.StringIO(_get(page))):
        cols = [str(c) for c in t.columns]
        if all(any(c.startswith(m) for c in cols) for m in must_have) and len(t) >= 15:
            t.columns = cols
            return t
    raise RuntimeError(f"Tabella non trovata in {page}")


def _col(t, prefix):
    for c in t.columns:
        if c.startswith(prefix):
            return t[c]
    raise KeyError(prefix)


def usa():
    t = _table("List_of_S%26P_500_companies", ["Symbol", "CIK"])
    rows = []
    for _, r in t.iterrows():
        rows.append({
            "ticker": str(r["Symbol"]).replace(".", "-"),
            "nome": r["Security"],
            "settore": r["GICS Sector"],
            "sottosettore": r["GICS Sub-Industry"],
            "cik": f"{int(r['CIK']):010d}",
            "indici": "S&P 500",
        })
    return rows


def europa():
    seen = {}
    for indice, page, tcol, ncol, scol, suffix in EUROPA:
        t = _table(page, [tcol, ncol])
        for _, r in t.iterrows():
            tk = str(_col(t, tcol)[_]).strip()
            if not tk or tk == "nan":
                continue
            if suffix == ".L":
                tk = tk.rstrip(".").replace(".", "-") + ".L"
            elif suffix and "." not in tk:
                tk = tk + suffix
            if tk in seen:
                if indice not in seen[tk]["indici"]:
                    seen[tk]["indici"] += "; " + indice
                continue
            seen[tk] = {
                "ticker": tk,
                "nome": str(_col(t, ncol)[_]).strip(),
                "settore": str(_col(t, scol)[_]).strip() if scol else "",
                "sottosettore": "",
                "cik": "",
                "indici": indice,
            }
    return list(seen.values())


# Società riorganizzate: i bilanci storici restano sotto il vecchio CIK (Wikipedia riporta il nuovo).
CIK_STORICO = {"XOM": "0000034088", "APA": "0000006769", "BLK": "0001364742", "MRVL": "0001058057", "APO": "0001411494", "BG": "0001144519"}


def _write(name, rows):
    with open(DATA / name, "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=["ticker", "nome", "settore", "sottosettore", "cik", "indici", "cik_storico"])
        w.writeheader()
        for r in rows:
            r.setdefault("cik_storico", CIK_STORICO.get(r["ticker"], ""))
            w.writerow(r)
    print(name, len(rows), "titoli")


if __name__ == "__main__":
    DATA.mkdir(exist_ok=True)
    _write("universe_usa.csv", usa())
    _write("universe_europa.csv", europa())
