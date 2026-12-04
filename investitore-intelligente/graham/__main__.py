"""Riga di comando.

  python -m graham esporta [--mercati usa europa] [--solo AAPL ENI.MI] [--rendimento 0.05]
  python -m graham trova   [--mercati usa] [--profilo difensivo|intraprendente|netnet]
  python -m graham analizza TICKER
"""
import argparse
import json
import sys

from . import config as C
from . import export, screener
from .analysis import analyze, build_company

SIMBOLI = {"ok": "✓", "ko": "✗", "nd": "?", "na": "–"}


def _print_one(res):
    c = res["company"]
    print(f"\n{c.name} ({c.ticker}) — {c.market}, {c.sector}, tipo {c.kind}")
    print(f"Prezzo {c.price_local:.2f} {c.price_currency} al {c.price_date}; bilanci in {c.currency}. Fonte: {c.source}")
    print(f"Giudizio: {res['verdict'][1]}\n\nInvestitore difensivo (cap. 14):")
    for x in res["defensive"]:
        print(f"  {SIMBOLI[x.status]} {x.label}: {x.value}")
    print("\nInvestitore intraprendente (cap. 15):")
    for x in res["enterprising"]:
        print(f"  {SIMBOLI[x.status]} {x.label}: {x.value}")
    nn = res["netnet"]
    print(f"  {SIMBOLI[nn.status]} {nn.label}: {nn.value}")
    v = res["valuation"]
    print("\nMargine di sicurezza (cap. 20):")
    if v.earnings_yield is not None:
        print(f"  rendimento degli utili {v.earnings_yield:.1%} contro obbligazioni AA {v.bond_yield:.1%}")
    if v.graham_number:
        print(f"  numero di Graham {v.graham_number:.2f} {c.currency}; sconto del prezzo {v.discount_to_gn:+.0%}")
    for _, w in res["warnings"]:
        print(f"  ! {w}")


def main(argv=None):
    ap = argparse.ArgumentParser(prog="graham")
    sub = ap.add_subparsers(dest="cmd", required=True)
    e = sub.add_parser("esporta")
    e.add_argument("--mercati", nargs="+", default=["usa", "europa"], choices=list(screener.MERCATI))
    e.add_argument("--solo", nargs="*")
    e.add_argument("--rendimento", type=float, default=C.AA_BOND_YIELD)
    e.add_argument("--workers", type=int, default=4)
    t = sub.add_parser("trova")
    t.add_argument("--mercati", nargs="+", default=["usa", "europa"], choices=list(screener.MERCATI))
    t.add_argument("--profilo", default="difensivo", choices=["difensivo", "intraprendente", "netnet"])
    t.add_argument("--solo", nargs="*")
    a = sub.add_parser("analizza")
    a.add_argument("ticker")
    args = ap.parse_args(argv)

    if args.cmd == "analizza":
        rows = screener.load_universe(only=[args.ticker]) or [{"ticker": args.ticker, "nome": args.ticker}]
        _print_one(analyze(build_company(rows[0])))
        return 0

    rows = screener.load_universe(args.mercati, getattr(args, "solo", None))
    print(f"Analizzo {len(rows)} titoli…", file=sys.stderr)
    results, errors = screener.run(rows, workers=getattr(args, "workers", 4))
    if args.cmd == "esporta":
        payload = export.build(results, errors, args.rendimento)
        path, size = export.write(payload)
        print(f"Scritto {path} ({size / 1e6:.2f} MB): {len(results)} titoli, {len(errors)} non analizzabili.")
        return 0

    def score(r):
        if args.profilo == "difensivo":
            return sum(x.status == "ok" for x in r["defensive"])
        if args.profilo == "intraprendente":
            return sum(x.status == "ok" for x in r["enterprising"])
        return 1 if r["netnet"].status == "ok" else 0
    results.sort(key=lambda r: -score(r))
    for r in results[:40]:
        c = r["company"]
        flags = "".join(SIMBOLI[x.status] for x in (r["defensive"] if args.profilo == "difensivo" else r["enterprising"]))
        print(f"{c.ticker:10} {flags}  {score(r)}  {c.name[:40]:40} {r['verdict'][1]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
