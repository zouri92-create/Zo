"""Test dei criteri di Graham su un'azienda inventata, con i conti fatti a mano."""
import sys
import pathlib
from datetime import date

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent.parent))

from graham import criteria as K  # noqa: E402
from graham.model import Company  # noqa: E402
from graham.sources import yahoo  # noqa: E402
from graham.sources.sec import build_annual, split_factor_after  # noqa: E402

TODAY = date(2026, 12, 4)


def solida(**kw):
    """Azienda che supera tutti i criteri difensivi."""
    c = Company(ticker="TEST", name="Test S.p.A.", market="USA", sector="Industrials", currency="USD")
    for i, y in enumerate(range(2013, 2026)):  # 13 anni, utile da 2,00 a 3,20
        c.annual[y] = {"eps": 2.0 + 0.1 * i, "revenue": 2e9, "net_income": (2.0 + 0.1 * i) * 1e8}
    c.annual[2025].update({"current_assets": 1000.0e6, "current_liabilities": 400.0e6, "liabilities": 700.0e6,
                           "long_term_debt": 300.0e6, "equity": 2000.0e6, "assets": 2700.0e6})
    c.shares = 100e6  # valore contabile 20 per azione
    c.price = 30.0    # utile medio 2023-25 = (3,0+3,1+3,2)/3 = 3,1 -> P/E 9,68 ; P/B 1,5
    c.price_local, c.price_currency = 30.0, "USD"
    c.dividend_years = {y: (4, 1.0) for y in range(1990, 2026)}
    c.dividend_first_year = 1990
    c.dividend_ttm = 1.0
    for k, v in kw.items():
        setattr(c, k, v)
    return c


def by_id(lst):
    return {x.id: x for x in lst}


def test_tutti_superati():
    d = by_id(K.defensive(solida(), TODAY))
    assert {k: v.status for k, v in d.items()} == {
        "dimensione": "ok", "solidita": "ok", "stabilita": "ok", "dividendi": "ok",
        "crescita": "ok", "pe": "ok", "pb": "ok"}
    assert K.verdict(K.defensive(solida(), TODAY))[0] == "supera"


def test_valori_calcolati_a_mano():
    c = solida()
    assert abs(K.eps_avg(c, 3) - 3.1) < 1e-9
    assert abs(K.pe_avg3(c) - 30 / 3.1) < 1e-9
    assert abs(K.pb(c) - 1.5) < 1e-9
    g, beg, end = K.eps_growth_10y(c)
    # media 2013-2015 = 2,1 ; media 2023-2025 = 3,1 -> +47,6%
    assert abs(g - (3.1 / 2.1 - 1)) < 1e-9 and beg == "2013-2015" and end == "2023-2025"
    v = K.valuation(c, 0.05)
    assert abs(v.earnings_yield - 3.1 / 30) < 1e-9
    assert abs(v.graham_number - (22.5 * 3.1 * 20) ** 0.5) < 1e-9


def test_prezzo_troppo_alto():
    c = solida(price=60.0)  # P/E 19,4 e P/B 3
    d = by_id(K.defensive(c, TODAY))
    assert d["pe"].status == "ko" and d["pb"].status == "ko"
    assert K.verdict(K.defensive(c, TODAY))[0] == "caro"


def test_pb_alto_compensato_da_pe_basso():
    c = solida(price=40.0)  # P/B 2,0 ; P/E 12,9 ; prodotto 25,8 > 22,5 -> ko
    assert by_id(K.defensive(c, TODAY))["pb"].status == "ko"
    c = solida(price=32.0)  # P/B 1,6 ; P/E 10,3 ; prodotto 16,5 -> ok anche se P/B > 1,5
    assert by_id(K.defensive(c, TODAY))["pb"].status == "ok"


def test_una_perdita_esclude():
    c = solida()
    c.annual[2019]["eps"] = -0.5
    d = by_id(K.defensive(c, TODAY))
    assert d["stabilita"].status == "ko" and "2019" in d["stabilita"].value


def test_pochi_anni_dati_insufficienti():
    c = solida()
    for y in range(2013, 2021):
        del c.annual[y]
    d = by_id(K.defensive(c, TODAY))
    assert d["stabilita"].status == "nd" and d["crescita"].status == "nd"


def test_dividendi_interrotti():
    c = solida()
    c.dividend_years = {y: (4, 1.0) for y in range(1990, 2026) if y != 2015}
    assert by_id(K.defensive(c, TODAY))["dividendi"].status == "ko"


def test_dividendo_spostato_di_anno_non_e_interruzione():
    c = solida()
    c.dividend_years = {y: (1, 1.0) for y in range(1990, 2026) if y != 2015}
    c.dividend_years[2016] = (2, 2.0)
    assert by_id(K.defensive(c, TODAY))["dividendi"].status == "ok"


def test_storico_europeo_corto_e_dati_insufficienti():
    c = solida(market="Europa")
    c.dividend_years = {y: (1, 1.0) for y in range(2010, 2026)}
    c.dividend_first_year = 2010
    assert by_id(K.defensive(c, TODAY))["dividendi"].status == "nd"


def test_indice_corrente_e_debito():
    c = solida()
    c.annual[2025]["current_liabilities"] = 600e6  # indice 1,67 < 2
    assert by_id(K.defensive(c, TODAY))["solidita"].status == "ko"
    c = solida()
    c.annual[2025]["long_term_debt"] = 700e6       # debito > capitale circolante 600
    assert by_id(K.defensive(c, TODAY))["solidita"].status == "ko"


def test_banca_non_applicabile_e_utility():
    c = solida(kind="finanziaria")
    assert by_id(K.defensive(c, TODAY))["solidita"].status == "na"
    c = solida(kind="utility")
    c.annual[2025]["long_term_debt"] = 5000e6  # 2,5 volte il patrimonio
    assert by_id(K.defensive(c, TODAY))["solidita"].status == "ko"


def test_dimensione():
    c = solida()
    for row in c.annual.values():
        row["revenue"] = 100e6
    assert by_id(K.defensive(c, TODAY))["dimensione"].status == "ko"
    c = solida(shares=10e6)  # capitalizzazione 300 mln < 2 mld
    assert by_id(K.defensive(c, TODAY))["dimensione"].status == "ko"


def test_net_net():
    c = solida(price=1.5)  # NCAV/azione = (1000-700)/100 = 3 ; 1,5/3 = 50% <= 66,7%
    assert K.net_net(c).status == "ok"
    c = solida(price=2.5)
    assert K.net_net(c).status == "ko"


def test_intraprendente():
    c = solida(price=25.0)  # P/E ultimo anno 25/3,2 = 7,8 ; prezzo/tangibile 1,25 -> ko (>=1,20)
    e = by_id(K.enterprising(c))
    assert e["e_pe"].status == "ok" and e["e_tangibile"].status == "ko"
    c = solida(price=23.0)
    assert all(x.status == "ok" for x in K.enterprising(c))


def test_split_su_bilanci_sec():
    splits = [("2020-08-31", 4.0)]
    assert split_factor_after(splits, "2019-10-30") == 4.0
    assert split_factor_after(splits, "2021-10-29") == 1.0
    slim = {"flow": {"EarningsPerShareDiluted": [["2019-09-28", 11.89, "2019-10-30"]],
                     "NetIncomeLoss": [["2019-09-28", 55e9, "2019-10-30"]]},
            "instant": {}, "shares_out": []}
    annual, _ = build_annual(slim, splits)
    assert abs(annual[2019]["eps"] - 11.89 / 4) < 1e-9


def test_esercizio_53_settimane():
    slim = {"flow": {"NetIncomeLoss": [["2016-01-03", 1, "2016-02-20"], ["2017-01-01", 2, "2017-02-20"]]},
            "instant": {}, "shares_out": []}
    annual, _ = build_annual(slim, [])
    assert set(annual) == {2015, 2016}


def test_pence_e_cambi():
    assert yahoo.fx_rate("GBp", "GBP") == 0.01
    assert yahoo.fx_rate("GBP", "GBp") == 100
    assert yahoo.fx_rate("EUR", "EUR") == 1.0
