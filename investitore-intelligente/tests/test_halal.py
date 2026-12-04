"""Test del filtro halal (AAOIFI, standard 21)."""
import sys
import pathlib

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from graham import halal as H  # noqa: E402
from graham.model import Company  # noqa: E402


def azienda(sub="Application Software", debt=100.0, cash=50.0, interest=1.0, ticker="TEST", **kw):
    c = Company(ticker=ticker, name="Test", market="USA", sector="Information Technology", sub_industry=sub)
    c.annual[2025] = {"revenue": 1000.0, "total_debt": debt, "cash_sti": cash, "interest_income": interest}
    c.shares, c.price, c.price_avg24 = 10.0, 120.0, 100.0  # capitalizzazione media 1000
    for k, v in kw.items():
        setattr(c, k, v)
    return c


def stati(r):
    return {x.id: x.status for x in r.checks}


def test_azienda_conforme():
    r = H.check(azienda())
    assert r.status == "halal" and stati(r) == {"debito": "ok", "liquidita": "ok", "redditi": "ok"}
    assert abs(r.purification - 0.001) < 1e-12  # 1 / 1000


def test_usa_la_capitalizzazione_media_24_mesi():
    # debito 290 su capitalizzazione media 1000 = 29% -> ok, anche se al prezzo di oggi (1200) sarebbe più basso
    assert H.check(azienda(debt=290)).status == "halal"
    assert H.check(azienda(debt=300)).status == "no"  # 30% non è "inferiore al 30%"


def test_liquidita_e_interessi():
    assert H.check(azienda(cash=310)).status == "no"
    assert H.check(azienda(interest=60)).status == "no"  # 6% dei ricavi


def test_interessi_non_pubblicati_tetto_prudente():
    c = azienda(cash=200)
    del c.annual[2025]["interest_income"]
    r = H.check(c)
    assert stati(r)["redditi"] == "ok" and abs(r.purification - 0.01) < 1e-12  # 200 × 5% / 1000
    c = azienda(cash=290)
    c.annual[2025]["revenue"] = 100.0  # tetto 14,5% -> non si può concludere
    del c.annual[2025]["interest_income"]
    assert stati(H.check(c))["redditi"] == "nd"


def test_attivita_vietate_e_dubbie():
    assert H.check(azienda(sub="Diversified Banks")).status == "no"
    assert H.check(azienda(sub="Beverages - Brewers")).status == "no"
    assert H.check(azienda(sub="Tobacco")).status == "no"
    assert H.check(azienda(sub="Aerospace & Defense")).status == "dubbio"
    assert H.check(azienda(sub="Restaurants")).status == "dubbio"
    assert H.check(azienda(ticker="HRL", sub="Packaged Foods & Meats")).status == "no"


def test_dati_mancanti():
    c = azienda()
    del c.annual[2025]["total_debt"]
    assert H.check(c).status == "verificare"
    # attività vietata resta "no" anche se mancano dati
    c = azienda(sub="Regional Banks")
    del c.annual[2025]["total_debt"]
    assert H.check(c).status == "no"
