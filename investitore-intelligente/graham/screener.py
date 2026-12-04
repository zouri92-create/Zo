"""Esegue l'analisi su tutto l'universo di titoli."""
import csv
import sys
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

from .analysis import analyze, build_company
from .config import DATA_DIR

MERCATI = {"usa": "universe_usa.csv", "europa": "universe_europa.csv"}


def load_universe(markets=("usa", "europa"), only=None):
    rows = []
    for m in markets:
        with open(DATA_DIR / MERCATI[m], encoding="utf-8") as f:
            rows += list(csv.DictReader(f))
    if only:
        wanted = {t.upper() for t in only}
        rows = [r for r in rows if r["ticker"].upper() in wanted]
    return rows


def run(rows, workers=4, bond_yield=None, log=sys.stderr):
    results, errors = [], []
    t0 = time.time()

    def one(row):
        return analyze(build_company(row), bond_yield)

    with ThreadPoolExecutor(max_workers=workers) as ex:
        futs = {ex.submit(one, r): r for r in rows}
        for i, f in enumerate(as_completed(futs), 1):
            r = futs[f]
            try:
                results.append(f.result())
            except Exception as e:  # un titolo che fallisce non ferma gli altri
                errors.append({"t": r["ticker"], "n": r.get("nome", ""), "err": f"{type(e).__name__}: {e}"[:200]})
            if log and (i % 25 == 0 or i == len(rows)):
                print(f"  {i}/{len(rows)} titoli, {len(errors)} errori, {time.time() - t0:.0f}s", file=log, flush=True)
    return results, errors
