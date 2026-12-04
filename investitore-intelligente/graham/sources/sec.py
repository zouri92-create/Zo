"""Bilanci delle società USA dalla SEC (EDGAR companyfacts, dati XBRL dal 2009 circa)."""
import json
import time
import threading
import urllib.request
from datetime import date

from .. import cache
from ..config import SEC_USER_AGENT

URL = "https://data.sec.gov/api/xbrl/companyfacts/CIK{cik}.json"
ANNUAL_FORMS = {"10-K", "10-K/A", "10-KT", "20-F", "40-F"}

# Per ogni campo, i tag XBRL in ordine di preferenza (le aziende cambiano tag negli anni).
FLOW_TAGS = {
    "revenue": ["Revenues", "RevenueFromContractWithCustomerExcludingAssessedTax", "SalesRevenueNet",
                "RevenueFromContractWithCustomerIncludingAssessedTax", "SalesRevenueGoodsNet",
                "RevenuesNetOfInterestExpense", "OperatingRevenue"],
    "eps": ["EarningsPerShareDiluted", "EarningsPerShareBasicAndDiluted", "EarningsPerShareBasic"],
    "net_income": ["NetIncomeLoss", "NetIncomeLossAvailableToCommonStockholdersBasic", "ProfitLoss"],
    "shares": ["WeightedAverageNumberOfDilutedSharesOutstanding", "WeightedAverageNumberOfSharesOutstandingBasic"],
    # interessi attivi (reddito non ammesso secondo la Shari'a)
    "interest_income": ["InvestmentIncomeInterest", "InvestmentIncomeInterestAndDividend", "InterestIncomeOther"],
}
INSTANT_TAGS = {
    "assets": ["Assets"],
    "current_assets": ["AssetsCurrent"],
    "current_liabilities": ["LiabilitiesCurrent"],
    "liabilities": ["Liabilities"],
    "ltd_nc": ["LongTermDebtNoncurrent", "LongTermDebtAndCapitalLeaseObligations",
               "LongTermDebtAndFinanceLeaseObligationsNoncurrent"],
    "ltd_all": ["LongTermDebt"],                        # include la parte in scadenza entro l'anno
    "debt_current": ["DebtCurrent"],                    # debito a breve totale
    "ltd_current": ["LongTermDebtCurrent", "LongTermDebtAndCapitalLeaseObligationsCurrent"],
    "st_borrowings": ["ShortTermBorrowings", "CommercialPaper", "OtherShortTermBorrowings"],
    "cash": ["CashAndCashEquivalentsAtCarryingValue", "CashCashEquivalentsRestrictedCashAndRestrictedCashEquivalents", "Cash"],
    "st_investments": ["ShortTermInvestments", "MarketableSecuritiesCurrent",
                       "AvailableForSaleSecuritiesDebtSecuritiesCurrent", "OtherShortTermInvestments"],
    "lt_investments": ["MarketableSecuritiesNoncurrent", "AvailableForSaleSecuritiesDebtSecuritiesNoncurrent"],
    "receivables": ["AccountsReceivableNetCurrent", "ReceivablesNetCurrent"],
    "equity": ["StockholdersEquity", "StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest"],
    "goodwill": ["Goodwill"],
    "intangibles": ["IntangibleAssetsNetExcludingGoodwill", "FiniteLivedIntangibleAssetsNet"],
    "preferred": ["PreferredStockValue"],
    "liab_and_equity": ["LiabilitiesAndStockholdersEquity"],
    "equity_total": ["StockholdersEquityIncludingPortionAttributableToNoncontrollingInterest"],
}
PER_SHARE = {"eps"}

_lock = threading.Lock()
_last = [0.0]


def _throttle():
    # La SEC chiede al massimo 10 richieste al secondo: ne facciamo al massimo 5.
    with _lock:
        wait = 0.2 - (time.time() - _last[0])
        if wait > 0:
            time.sleep(wait)
        _last[0] = time.time()


def fetch_facts(cik, max_age_s=7 * 86400):
    cik = str(cik).zfill(10)
    hit = cache.get("sec", cik, max_age_s)
    if hit is not None:
        return hit
    for attempt in range(4):
        _throttle()
        req = urllib.request.Request(URL.format(cik=cik), headers={"User-Agent": SEC_USER_AGENT,
                                                                   "Accept-Encoding": "identity"})
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                raw = json.loads(r.read())
            break
        except urllib.error.HTTPError as e:
            if e.code == 404:
                return None
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)
        except (urllib.error.URLError, TimeoutError):
            if attempt == 3:
                raise
            time.sleep(2 ** attempt)
    slim = _slim(raw)
    return cache.put("sec", cik, slim)


def _days(a, b):
    return (date.fromisoformat(b) - date.fromisoformat(a)).days


def _slim(raw):
    """Tiene solo i valori annuali utili, così la cache resta piccola."""
    gaap = raw.get("facts", {}).get("us-gaap", {})
    out = {"name": raw.get("entityName", ""), "flow": {}, "instant": {}, "shares_out": []}
    wanted_flow = {t for ts in FLOW_TAGS.values() for t in ts}
    wanted_inst = {t for ts in INSTANT_TAGS.values() for t in ts}
    for tag, body in gaap.items():
        if tag not in wanted_flow and tag not in wanted_inst:
            continue
        for unit, items in body.get("units", {}).items():
            if not (unit.startswith("USD") or unit == "shares"):
                continue
            rows = []
            for x in items:
                if x.get("form") not in ANNUAL_FORMS:
                    continue
                if tag in wanted_flow:
                    if "start" not in x or not 330 <= _days(x["start"], x["end"]) <= 400:
                        continue
                rows.append([x["end"], x["val"], x["filed"]])
            if rows:
                (out["flow"] if tag in wanted_flow else out["instant"])[tag] = rows
    dei = raw.get("facts", {}).get("dei", {}).get("EntityCommonStockSharesOutstanding", {})
    for items in dei.get("units", {}).values():
        out["shares_out"] = [[x["end"], x["val"], x["filed"]] for x in items]
    return out


def _latest_by_end(rows):
    """Per ogni data di chiusura tiene il valore depositato più di recente (i bilanci successivi
    riportano i dati precedenti già rettificati, per esempio dopo un frazionamento)."""
    best = {}
    for end, val, filed in rows:
        if end not in best or filed > best[end][1]:
            best[end] = (val, filed)
    return best


def split_factor_after(splits, when):
    """Prodotto dei frazionamenti avvenuti dopo la data 'when' (stringa ISO)."""
    f = 1.0
    for d, ratio in splits:
        if d > when and ratio and ratio > 0:
            f *= ratio
    return f


def build_annual(slim, splits):
    """Restituisce {anno: {campo: valore}} e le azioni in circolazione più recenti."""
    # 1. Le date di chiusura dell'esercizio vengono dagli utili annuali.
    ends = set()
    for tag in FLOW_TAGS["net_income"] + FLOW_TAGS["eps"]:
        for end, _v, _f in slim["flow"].get(tag, []):
            ends.add(end)
    # Tiene una sola chiusura per anno fiscale. Gli esercizi di 52/53 settimane che chiudono nei primi
    # giorni di gennaio appartengono all'anno precedente (es. 2016-01-03 = esercizio 2015).
    by_year = {}
    for e in sorted(ends):
        y = int(e[:4])
        if e[5:7] == "01" and int(e[8:10]) <= 10:
            y -= 1
        by_year[y] = e
    annual = {y: {} for y in by_year}

    def fill(field, tags, source):
        for tag in tags:
            best = _latest_by_end(source.get(tag, []))
            for y, end in by_year.items():
                if annual[y].get(field) is not None:
                    continue
                if end in best:
                    val, filed = best[end]
                    if field in PER_SHARE:
                        val = val / split_factor_after(splits, filed)
                    elif field == "shares":
                        val = val * split_factor_after(splits, filed)
                    annual[y][field] = val

    for f, tags in FLOW_TAGS.items():
        fill(f, tags, slim["flow"])
    for f, tags in INSTANT_TAGS.items():
        fill(f, tags, slim["instant"])
    # Debito: per Graham conta quello a lungo termine; per il filtro halal tutto il debito con interessi.
    for row in annual.values():
        nc, alld = row.pop("ltd_nc", None), row.pop("ltd_all", None)
        cur_all, cur_ltd, stb = row.pop("debt_current", None), row.pop("ltd_current", None), row.pop("st_borrowings", None)
        row["long_term_debt"] = nc if nc is not None else alld
        if nc is not None:
            current = cur_all if cur_all is not None else (cur_ltd or 0) + (stb or 0)
            row["total_debt"] = nc + current
        elif alld is not None:
            row["total_debt"] = alld + (stb or 0)
        elif cur_all is not None or cur_ltd is not None or stb is not None:
            row["total_debt"] = cur_all if cur_all is not None else (cur_ltd or 0) + (stb or 0)
        cash, sti, lti = row.pop("cash", None), row.pop("st_investments", None), row.pop("lt_investments", None)
        if cash is not None or sti is not None:
            # AAOIFI: liquidità e investimenti fruttiferi, anche quelli a lungo termine
            row["cash_sti"] = (cash or 0) + (sti or 0) + (lti or 0)
    # Passività totali mancanti: totale passivo meno patrimonio.
    for row in annual.values():
        if row.get("liabilities") is None and row.get("liab_and_equity") is not None:
            eq = row.get("equity_total") or row.get("equity")
            if eq is not None:
                row["liabilities"] = row["liab_and_equity"] - eq
        row.pop("liab_and_equity", None)
        row.pop("equity_total", None)

    # Utile per azione mancante in qualche anno: utile netto diviso azioni medie dello stesso anno.
    for row in annual.values():
        if row.get("eps") is None and row.get("net_income") is not None and row.get("shares"):
            row["eps"] = row["net_income"] / row["shares"]

    shares_now = None
    if slim["shares_out"]:
        last_end = max(r[0] for r in slim["shares_out"])
        same = [r for r in slim["shares_out"] if r[0] == last_end]
        # più classi di azioni alla stessa data: si sommano (es. classi A e B)
        latest_filed = max(r[2] for r in same)
        shares_now = sum(r[1] for r in same if r[2] == latest_filed)
        shares_now *= split_factor_after(splits, latest_filed)
    return annual, shares_now
