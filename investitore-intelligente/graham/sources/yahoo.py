"""Prezzi, dividendi, frazionamenti, cambi e (per l'Europa) bilanci da Yahoo Finance tramite yfinance."""
import logging
import math
import time

from .. import cache

logging.getLogger("yfinance").setLevel(logging.CRITICAL)

DAY = 86400


def _yf():
    import yfinance as yf  # import lento: solo quando serve
    return yf


def _retry(fn, tries=4):
    err = None
    for i in range(tries):
        try:
            return fn()
        except Exception as e:  # yfinance solleva tipi diversi a seconda dell'errore
            err = e
            time.sleep(2 * (i + 1))
    raise err


def _num(v):
    try:
        f = float(v)
    except (TypeError, ValueError):
        return None
    return None if math.isnan(f) or math.isinf(f) else f


def market(ticker, max_age_s=DAY):
    """Ultimo prezzo, valuta di quotazione, storico dividendi e frazionamenti."""
    hit = cache.get("yprice", ticker, max_age_s)
    if hit is not None:
        return hit

    def load():
        import pandas as pd
        t = _yf().Ticker(ticker)
        h = t.history(period="max", auto_adjust=False, actions=True)
        if h is None or h.empty:
            return None
        meta = getattr(t, "history_metadata", {}) or {}
        close = h["Close"].dropna()
        divs = h["Dividends"] if "Dividends" in h else None
        spl = h["Stock Splits"] if "Stock Splits" in h else None
        last = close.index[-1]
        recent = close[close.index >= last - pd.Timedelta(days=730)]
        return {
            "price": float(close.iloc[-1]),
            "avg24": float(recent.mean()),   # prezzo medio degli ultimi 24 mesi (per i rapporti halal)
            "date": close.index[-1].strftime("%Y-%m-%d"),
            "currency": meta.get("currency", ""),
            "dividends": [[d.strftime("%Y-%m-%d"), float(v)] for d, v in divs.items() if v and v > 0] if divs is not None else [],
            "splits": [[d.strftime("%Y-%m-%d"), float(v)] for d, v in spl.items() if v and v > 0] if spl is not None else [],
        }

    data = _retry(load)
    return cache.put("yprice", ticker, data) if data else None


def info(ticker, max_age_s=7 * DAY):
    hit = cache.get("yinfo", ticker, max_age_s)
    if hit is not None:
        return hit

    def load():
        i = _yf().Ticker(ticker).info or {}
        keep = ["longName", "shortName", "sector", "industry", "country", "financialCurrency", "currency",
                "sharesOutstanding", "marketCap", "quoteType"]
        return {k: i.get(k) for k in keep}

    return cache.put("yinfo", ticker, _retry(load))


# Righe dei bilanci Yahoo -> campi del modello (in ordine di preferenza)
INCOME_ROWS = {
    "revenue": ["Total Revenue", "Operating Revenue"],
    "net_income": ["Net Income Common Stockholders", "Net Income"],
    "eps": ["Diluted EPS", "Basic EPS"],
    "shares": ["Diluted Average Shares", "Basic Average Shares"],
    "interest_income": ["Interest Income", "Interest Income Non Operating"],
}
BALANCE_ROWS = {
    "assets": ["Total Assets"],
    "current_assets": ["Current Assets"],
    "current_liabilities": ["Current Liabilities"],
    "liabilities": ["Total Liabilities Net Minority Interest"],
    "long_term_debt": ["Long Term Debt", "Long Term Debt And Capital Lease Obligation"],
    "equity": ["Stockholders Equity", "Common Stock Equity"],
    "goodwill": ["Goodwill"],
    "intangibles": ["Other Intangible Assets"],
    "preferred": ["Preferred Stock"],
    "shares_end": ["Ordinary Shares Number", "Share Issued"],
    "cash_sti": ["Cash Cash Equivalents And Short Term Investments", "Cash And Cash Equivalents"],
    "receivables": ["Accounts Receivable", "Receivables"],
    "current_debt": ["Current Debt"],
    "ltd_for_total": ["Long Term Debt"],
    "total_debt_row": ["Total Debt"],
}


def statements(ticker, max_age_s=7 * DAY):
    """Bilanci annuali (circa 4-5 anni) nella valuta di bilancio: {anno: {campo: valore}}."""
    hit = cache.get("ystmt", ticker, max_age_s)
    if hit is not None:
        return {int(k): v for k, v in hit.items()}

    def load():
        t = _yf().Ticker(ticker)
        out = {}
        for frame, rows in ((t.income_stmt, INCOME_ROWS), (t.balance_sheet, BALANCE_ROWS)):
            if frame is None or frame.empty:
                continue
            for col in frame.columns:
                y = int(col.year)
                row = out.setdefault(y, {})
                for fld, names in rows.items():
                    if row.get(fld) is not None:
                        continue
                    for n in names:
                        if n in frame.index:
                            v = _num(frame.at[n, col])
                            if v is not None:
                                row[fld] = v
                                break
        for row in out.values():
            if row.get("shares") is None and row.get("shares_end"):
                row["shares"] = row["shares_end"]
            if row.get("eps") is None and row.get("net_income") is not None and row.get("shares"):
                row["eps"] = row["net_income"] / row["shares"]
            row.pop("shares_end", None)
            if row.get("current_debt") is not None or row.get("ltd_for_total") is not None:
                row["total_debt"] = (row.get("current_debt") or 0) + (row.get("ltd_for_total") or 0)
            elif row.get("total_debt_row") is not None:
                row["total_debt"] = row["total_debt_row"]  # include anche i leasing: stima prudente
            row.pop("current_debt", None)
            row.pop("ltd_for_total", None)
            row.pop("total_debt_row", None)
        # Yahoo a volte aggiunge una colonna quasi vuota per un anno vecchio: la togliamo.
        return {y: r for y, r in out.items() if len(r) >= 3}

    data = _retry(load)
    cache.put("ystmt", ticker, {str(k): v for k, v in data.items()})
    return data


def fx_rate(src, dst, max_age_s=DAY):
    """Quante unità di dst vale 1 unità di src. Gestisce GBp/GBX (pence) e ZAc."""
    factor = 1.0
    if src in ("GBp", "GBX"):
        src, factor = "GBP", 0.01
    if src == "ZAc":
        src, factor = "ZAR", 0.01
    if dst in ("GBp", "GBX"):
        dst, factor = "GBP", factor * 100
    if not src or not dst or src == dst:
        return factor
    key = f"{src}{dst}"
    hit = cache.get("fx", key, max_age_s)
    if hit is None:
        def load():
            h = _yf().Ticker(f"{src}{dst}=X").history(period="10d")
            return float(h["Close"].dropna().iloc[-1])
        hit = cache.put("fx", key, _retry(load))
    return hit * factor
