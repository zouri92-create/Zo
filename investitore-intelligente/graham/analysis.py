"""Costruisce un'azienda dalle fonti e la analizza con tutti i criteri di Graham."""
from collections import defaultdict
from dataclasses import asdict
from datetime import date, datetime, timedelta

from . import criteria as K
from . import halal as H
from .model import Company
from .sources import sec, yahoo

FIN_SECTORS = {"financials", "financial services", "real estate", "financial", "banks", "insurance"}
UTIL_SECTORS = {"utilities", "utility"}

SETTORI = {
    "communication services": "Comunicazioni", "consumer discretionary": "Beni voluttuari",
    "consumer staples": "Beni di prima necessità", "energy": "Energia", "financials": "Finanza",
    "financial services": "Finanza", "health care": "Salute", "healthcare": "Salute",
    "industrials": "Industria", "information technology": "Tecnologia", "technology": "Tecnologia",
    "materials": "Materiali", "basic materials": "Materiali", "real estate": "Immobiliare",
    "utilities": "Servizi pubblici", "consumer cyclical": "Beni voluttuari", "consumer defensive": "Beni di prima necessità",
}


def _kind(sector):
    s = (sector or "").lower()
    if s in UTIL_SECTORS:
        return "utility"
    if s in FIN_SECTORS or "bank" in s or "insur" in s:
        return "finanziaria"
    return "industriale"


def _dividends(c: Company, divs, today):
    years = defaultdict(lambda: [0, 0.0])
    for d, amt in divs:
        y = int(d[:4])
        years[y][0] += 1
        years[y][1] += amt
    c.dividend_years = {y: (n, a) for y, (n, a) in years.items()}
    c.dividend_first_year = min(years) if years else None
    cutoff = (today - timedelta(days=365)).isoformat()
    c.dividend_ttm = sum(a for d, a in divs if d > cutoff)


def _splits_after_year_end(splits, year):
    return sec.split_factor_after(splits, f"{year}-12-31")


def _eps_from_net_income(c: Company, tk):
    """Società con più classi di azioni (es. Berkshire, Visa, Hershey): la SEC non pubblica un unico
    utile per azione, ma l'utile netto sì. In quel caso l'utile per azione di ogni anno è l'utile netto
    diviso per le azioni "economiche" di oggi (capitalizzazione ÷ prezzo). La crescita che ne risulta è
    quella dell'utile totale, che non tiene conto dei riacquisti di azioni: un'approssimazione prudente."""
    eps_years = [y for y, r in c.annual.items() if r.get("eps") is not None]
    ni_years = [y for y, r in c.annual.items() if r.get("net_income") is not None]
    if len(eps_years) >= 10 or len(ni_years) < len(eps_years) + 3:
        return
    inf = yahoo.info(tk) or {}
    mk = yahoo.market(tk) or {}
    cap, px = inf.get("marketCap"), mk.get("price")
    if not cap or not px:
        return
    econ = cap / px
    for r in c.annual.values():
        r["eps"] = r["net_income"] / econ if r.get("net_income") is not None else None
        r["shares"] = None
    c.shares = econ
    c.notes.append("utile per azione = utile netto ÷ azioni attuali (più classi di azioni)")
    c.source += "; utile per azione ricavato dall'utile netto (più classi di azioni)"


def build_company(row, today=None):
    today = today or date.today()
    tk = row["ticker"]
    usa = bool(row.get("cik"))
    c = Company(ticker=tk, name=row.get("nome", tk), market="USA" if usa else "Europa",
                sector=row.get("settore", ""), indices=row.get("indici", ""),
                sub_industry=row.get("sottosettore", "") or "")
    mk = yahoo.market(tk)
    if not mk:
        raise LookupError("prezzo non trovato su Yahoo")
    splits = [(d, r) for d, r in mk["splits"]]
    c.price_local, c.price_currency, c.price_date = mk["price"], mk["currency"], mk["date"]
    _dividends(c, mk["dividends"], today)

    if usa:
        c.country = "Stati Uniti"
        slim = sec.fetch_facts(row["cik"])
        if slim:
            c.annual, c.shares = sec.build_annual(slim, splits)
        # Dopo una riorganizzazione societaria i bilanci storici restano sotto il vecchio codice CIK.
        old = (row.get("cik_storico") or "").strip()
        if old and len([y for y in c.annual if c.annual[y].get("eps") is not None]) < 10:
            hist = sec.fetch_facts(old)
            if hist:
                h_annual, h_shares = sec.build_annual(hist, splits)
                for y, r in h_annual.items():
                    c.annual.setdefault(y, {})
                    for k, v in r.items():
                        c.annual[y].setdefault(k, v)
                c.shares = c.shares or h_shares
        if c.annual:
            c.currency, c.source = "USD", "SEC EDGAR (bilanci) + Yahoo Finance (prezzi e dividendi)"
            _eps_from_net_income(c, tk)
    if not c.annual:
        inf = yahoo.info(tk) or {}
        c.name = inf.get("longName") or c.name
        c.sector = inf.get("sector") or (c.sector if c.sector != "nan" else "")
        c.industry = inf.get("industry") or ""
        c.sub_industry = c.sub_industry or c.industry
        c.country = c.country or inf.get("country") or ""
        c.currency = inf.get("financialCurrency") or mk["currency"]
        if c.currency in ("GBp", "GBX"):
            c.currency = "GBP"
        c.shares = inf.get("sharesOutstanding")
        st = yahoo.statements(tk)
        for y, r in st.items():
            f = _splits_after_year_end(splits, y)
            if f != 1.0:
                if r.get("eps") is not None:
                    r["eps"] /= f
                if r.get("shares") is not None:
                    r["shares"] *= f
        c.annual = st
        c.source = "Yahoo Finance (bilanci, prezzi e dividendi)"
        if not c.sector and c.annual:
            c.sector = inf.get("sector") or ""
    if not c.annual:
        raise LookupError("bilanci non disponibili")

    c.kind = _kind(c.sector)
    if c.kind == "finanziaria":
        # Graham esenta dal test di solidità le società finanziarie perché non hanno attività e passività
        # correnti confrontabili. Chi le pubblica (pagamenti, borse, gestori) viene trattato come un'industria.
        ys = c.years("current_assets")
        if ys and c.annual[ys[-1]].get("current_liabilities"):
            c.kind = "industriale"
    c.price = c.price_local * yahoo.fx_rate(c.price_currency, c.currency)
    if mk.get("avg24"):
        c.price_avg24 = mk["avg24"] * yahoo.fx_rate(c.price_currency, c.currency)
    # Filtro halal: alcune società (es. immobiliari) registrano alla SEC il debito in voci che non leggiamo.
    # Per prudenza confrontiamo debito, liquidità e interessi attivi con l'ultimo bilancio Yahoo e teniamo il
    # valore più alto: meglio escludere un titolo per eccesso che approvarlo per difetto.
    if usa and c.annual:
        last = max(c.annual)
        row_l = c.annual[last]
        try:
            ys = yahoo.statements(tk)
        except Exception:
            ys = {}
        near = [y for y in ys if last - 1 <= y <= last + 1]
        if near:
            yy = max(near)
            for f in ("total_debt", "cash_sti", "interest_income"):
                v = ys[yy].get(f)
                if v is not None and (row_l.get(f) is None or v > row_l[f]):
                    row_l[f] = v
    c.usd_rate = yahoo.fx_rate(c.currency, "USD")
    return c


def analyze(c: Company, bond_yield=None, today=None):
    defn = K.defensive(c, today)
    ent = K.enterprising(c)
    nn = K.net_net(c)
    val = K.valuation(c, bond_yield) if bond_yield is not None else K.valuation(c)
    warn = K.warnings(c)
    vcode, vtext = K.verdict(defn)
    return {"company": c, "defensive": defn, "enterprising": ent, "netnet": nn,
            "valuation": val, "warnings": warn, "verdict": (vcode, vtext), "halal": H.check(c)}


def _r(x, d=4):
    if x is None:
        return None
    if isinstance(x, float) and (x != x or x in (float("inf"), float("-inf"))):
        return None
    return round(x, d)


def to_record(res):
    """Forma compatta per la pagina (dati.json)."""
    c: Company = res["company"]
    row = K.latest_balance_row(c)
    shares = K.shares_now(c)
    v = res["valuation"]
    last_div_year = date.today().year - 1
    divs = [[y, c.dividend_years.get(y, (0, 0.0))[1]] for y in range(last_div_year - 24, last_div_year + 1)]
    while divs and divs[0][1] == 0:
        divs.pop(0)
    eps = [[y, _r(x)] for y, x in c.series("eps")[-15:]]
    rev = [[y, _r(x * c.usd_rate / 1e6, 1)] for y, x in c.series("revenue")[-15:]]
    defn = res["defensive"]
    return {
        "t": c.ticker, "n": c.name, "m": c.market, "paese": c.country,
        "settore": SETTORI.get((c.sector or "").lower(), c.sector or "Altro"),
        "tipo": c.kind, "idx": c.indices,
        "ccy": c.currency, "pccy": c.price_currency, "px": _r(c.price_local), "pxf": _r(c.price), "pxd": c.price_date,
        "usd": _r(c.usd_rate, 6),
        "mcap": _r(c.price * shares * c.usd_rate / 1e6, 0) if c.price and shares else None,
        "eps": eps, "rev": rev, "div": [[y, _r(a)] for y, a in divs], "dttm": _r(c.dividend_ttm),
        "dy": _r(c.dividend_ttm / c.price_local) if c.price_local else None,
        "bal": {"anno": (c.years("current_assets") or c.years("equity") or [None])[-1],
                "ca": row.get("current_assets"), "cl": row.get("current_liabilities"), "li": row.get("liabilities"),
                "ltd": row.get("long_term_debt"), "eq": row.get("equity"), "gw": row.get("goodwill"), "att": row.get("assets")},
        "e3": _r(K.eps_avg(c, 3)), "bv": _r(K.book_value_ps(c)), "tbv": _r(K.book_value_ps(c, True)), "ncav": _r(K.ncav_ps(c)),
        "pe3": _r(K.pe_avg3(c), 2), "pb": _r(K.pb(c), 3),
        "def": [[x.id, x.status, x.value] for x in defn],
        "ok": sum(1 for x in defn if x.status in ("ok",)),
        "na": sum(1 for x in defn if x.status == "na"),
        "nd": sum(1 for x in defn if x.status == "nd"),
        "ent": [[x.id, x.status, x.value] for x in res["enterprising"]],
        "nn": [res["netnet"].status, res["netnet"].value],
        "val": {"ey": _r(v.earnings_yield), "gn": _r(v.graham_number), "dgn": _r(v.discount_to_gn),
                "fv": _r(v.formula_value), "fg": _r(v.formula_g, 1), "wd": _r(v.worst_drop)},
        "warn": [[a, b] for a, b in res["warnings"]],
        "ver": list(res["verdict"]),
        "halal": {"st": res["halal"].status, "att": list(res["halal"].activity),
                  "r": [[x.id, x.status, x.value] for x in res["halal"].checks],
                  "pur": _r(res["halal"].purification)},
        "sub": c.sub_industry,
        "src": c.source,
    }


def rules_catalog(res):
    """Testo delle regole (uguale per tutti i titoli), messo una sola volta in dati.json."""
    out = {}
    for x in res["defensive"] + res["enterprising"] + [res["netnet"]]:
        out[x.id] = {"label": x.label, "rule": x.rule, "cap": x.chapter, "why": x.why}
    for x in res["halal"].checks:
        out["h_" + x.id] = {"label": x.label, "rule": x.rule, "cap": "AAOIFI, standard 21", "why": ""}
    return out
