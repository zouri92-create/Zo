"""Filtro di conformità alla Shari'a (azioni halal).

Standard di riferimento: AAOIFI, Shari'a Standard n. 21 ("Financial Papers: Shares and Bonds"), il riferimento
internazionale della finanza islamica, in due passaggi:

1. Attività dell'azienda: escluse le società la cui attività principale è vietata (banche, assicurazioni e
   credito convenzionali basati sugli interessi, alcolici, carne di maiale, tabacco, gioco d'azzardo,
   intrattenimento per adulti). Alcune attività sono trattate diversamente dagli studiosi e dagli indici
   islamici (armi, intrattenimento e musica, alberghi, ristoranti, supermercati che vendono alcolici e maiale):
   le segnaliamo come "dubbie", senza decidere al posto dell'utente.
2. Rapporti di bilancio (AAOIFI):
   - debito con interessi < 30% della capitalizzazione;
   - liquidità e investimenti fruttiferi < 30% della capitalizzazione;
   - redditi non ammessi (qui: interessi attivi) < 5% dei ricavi.
   Come negli indici Dow Jones Islamic, la capitalizzazione è quella media degli ultimi 24 mesi, così il
   giudizio non cambia con gli umori di Mr. Market.

Purificazione: la quota del dividendo corrispondente ai redditi non ammessi va data in beneficenza.

Questo è un filtro automatico su dati pubblici: per una decisione definitiva serve il parere di uno studioso
qualificato o di un servizio di screening certificato.
"""
from dataclasses import dataclass, field

from .model import Company

MAX_DEBT = 0.30
MAX_CASH = 0.30
MAX_IMPURE_INCOME = 0.05
ASSUMED_RATE = 0.05  # tasso prudente usato solo per stimare un tetto agli interessi attivi quando mancano

# ------------------------------------------------------------------ attività (USA: sottosettore GICS)
VIETATO = {
    "Diversified Banks": "banca convenzionale: presta e raccoglie a interesse (riba)",
    "Regional Banks": "banca convenzionale: presta e raccoglie a interesse (riba)",
    "Consumer Finance": "credito al consumo a interesse (riba)",
    "Commercial & Residential Mortgage Finance": "mutui a interesse (riba)",
    "Specialized Finance": "finanza basata sugli interessi (riba)",
    "Diversified Financial Services": "servizi finanziari basati sugli interessi (riba)",
    "Asset Management & Custody Banks": "gestione e custodia di attività finanziarie convenzionali",
    "Investment Banking & Brokerage": "banca d'investimento e intermediazione convenzionale",
    "Life & Health Insurance": "assicurazione convenzionale (gharar e riba)",
    "Multi-line Insurance": "assicurazione convenzionale (gharar e riba)",
    "Property & Casualty Insurance": "assicurazione convenzionale (gharar e riba)",
    "Reinsurance": "riassicurazione convenzionale (gharar e riba)",
    "Insurance Brokers": "intermediazione di assicurazioni convenzionali",
    "Multi-Sector Holdings": "holding con attività prevalente assicurativa e finanziaria",
    "Mortgage REITs": "società immobiliare che investe in mutui a interesse",
    "Distillers & Vintners": "produzione di alcolici",
    "Brewers": "produzione di birra (alcolici)",
    "Tobacco": "tabacco",
    "Casinos & Gaming": "gioco d'azzardo",
}
DUBBIO = {
    "Aerospace & Defense": "armi e difesa: escluse da diversi indici islamici (Dow Jones Islamic, MSCI Islamic), ammesse da altri; verifica la quota militare dei ricavi",
    "Hotels, Resorts & Cruise Lines": "alberghi e viaggi: possibili ricavi da alcolici",
    "Hotel & Resort REITs": "immobili alberghieri: possibili ricavi da alcolici",
    "Movies & Entertainment": "intrattenimento, cinema e musica: esclusi da diversi standard islamici",
    "Broadcasting": "media e intrattenimento: esclusi da diversi standard islamici",
    "Cable & Satellite": "media e intrattenimento: esclusi da diversi standard islamici",
    "Advertising": "pubblicità: esclusa dallo standard S&P Shariah",
    "Restaurants": "ristorazione: possibili ricavi da alcolici o carne di maiale",
    "Food Retail": "supermercati: vendono alcolici e carne di maiale, di solito sotto il 5% dei ricavi",
    "Consumer Staples Merchandise Retail": "grande distribuzione: vende alcolici e carne di maiale, di solito sotto il 5% dei ricavi",
    "Financial Exchanges & Data": "borse e dati finanziari: servizi legati anche a strumenti con interessi",
}

# ------------------------------------------------------------------ attività (Europa: industria Yahoo)
VIETATO_Y = {
    "Banks - Diversified": VIETATO["Diversified Banks"], "Banks - Regional": VIETATO["Regional Banks"],
    "Asset Management": VIETATO["Asset Management & Custody Banks"], "Capital Markets": VIETATO["Investment Banking & Brokerage"],
    "Credit Services": VIETATO["Consumer Finance"], "Mortgage Finance": VIETATO["Commercial & Residential Mortgage Finance"],
    "Financial Conglomerates": "conglomerato finanziario basato sugli interessi (riba)",
    "Insurance - Diversified": VIETATO["Multi-line Insurance"], "Insurance - Life": VIETATO["Life & Health Insurance"],
    "Insurance - Property & Casualty": VIETATO["Property & Casualty Insurance"], "Insurance - Reinsurance": VIETATO["Reinsurance"],
    "Insurance - Specialty": VIETATO["Multi-line Insurance"], "Insurance Brokers": VIETATO["Insurance Brokers"],
    "Beverages - Brewers": VIETATO["Brewers"], "Beverages - Wineries & Distilleries": VIETATO["Distillers & Vintners"],
    "Tobacco": VIETATO["Tobacco"], "Gambling": VIETATO["Casinos & Gaming"], "Resorts & Casinos": VIETATO["Casinos & Gaming"],
}
DUBBIO_Y = {
    "Aerospace & Defense": DUBBIO["Aerospace & Defense"], "Lodging": DUBBIO["Hotels, Resorts & Cruise Lines"],
    "Entertainment": DUBBIO["Movies & Entertainment"], "Broadcasting": DUBBIO["Broadcasting"],
    "Advertising Agencies": DUBBIO["Advertising"], "Restaurants": DUBBIO["Restaurants"],
    "Grocery Stores": DUBBIO["Food Retail"], "Department Stores": "grandi magazzini: vendono anche alcolici",
    "Discount Stores": DUBBIO["Consumer Staples Merchandise Retail"], "Financial Data & Stock Exchanges": DUBBIO["Financial Exchanges & Data"],
    "Shell Companies": "società holding: la conformità dipende dalle partecipazioni",
}

# ------------------------------------------------------------------ casi noti che le categorie non colgono
PER_TICKER = {
    "HRL": ("vietato", "carne di maiale: attività principale (Hormel)"),
    "TSN": ("vietato", "carne di maiale oltre il 5% dei ricavi (segmento Pork)"),
    "KHC": ("dubbio", "prodotti a base di maiale (Oscar Mayer): verifica la quota dei ricavi"),
    "CCL": ("vietato", "crociere: casinò e bar a bordo sono una parte importante dei ricavi"),
    "RCL": ("vietato", "crociere: casinò e bar a bordo sono una parte importante dei ricavi"),
    "NCLH": ("vietato", "crociere: casinò e bar a bordo sono una parte importante dei ricavi"),
    "MC.PA": ("vietato", "vini e liquori (Moët Hennessy) oltre il 5% dei ricavi"),
    "CPR.MI": ("vietato", "produzione di alcolici (Campari)"),
    "RI.PA": ("vietato", "produzione di alcolici (Pernod Ricard)"),
    "DGE.L": ("vietato", "produzione di alcolici (Diageo)"),
    "BRK-B": ("vietato", "holding con attività prevalente assicurativa"),
    # rami finanziari che prestano a interesse (credito auto e macchine) oltre il 5% dei ricavi:
    # i dati gratuiti non separano questi ricavi, quindi li indichiamo qui
    "F": ("vietato", "ramo finanziario (Ford Credit) che presta a interesse: oltre il 5% dei ricavi"),
    "GM": ("vietato", "ramo finanziario (GM Financial) che presta a interesse: oltre il 5% dei ricavi"),
    "DE": ("vietato", "ramo finanziario (John Deere Financial) che presta a interesse: oltre il 5% dei ricavi"),
    "CAT": ("vietato", "ramo finanziario (Cat Financial) che presta a interesse: oltre il 5% dei ricavi"),
    "PCAR": ("vietato", "ramo finanziario (PACCAR Financial) che presta a interesse: oltre il 5% dei ricavi"),
    "BMW.DE": ("vietato", "ramo finanziario (BMW Financial Services) che presta a interesse: oltre il 5% dei ricavi"),
    "MBG.DE": ("vietato", "ramo finanziario (Mercedes-Benz Mobility) che presta a interesse: oltre il 5% dei ricavi"),
    "VOW3.DE": ("vietato", "ramo finanziario (Volkswagen Financial Services) che presta a interesse: oltre il 5% dei ricavi"),
    "COIN": ("dubbio", "scambio di criptovalute e prodotti finanziari: giudizi diversi tra gli studiosi"),
    "MKS.L": ("dubbio", "vende anche alcolici e carne di maiale"),
    "CPG.L": ("dubbio", DUBBIO["Restaurants"]),
}
FONDI_UK = ("Ord",)  # investment trust quotati a Londra (es. "Scottish Mortgage Ord")


@dataclass
class HalalCheck:
    id: str
    label: str
    status: str          # ok, ko, nd
    value: str
    rule: str


@dataclass
class HalalResult:
    status: str                      # halal, dubbio, no, verificare
    activity: tuple                  # (stato, motivo)
    checks: list = field(default_factory=list)
    purification: float | None = None   # quota del dividendo da purificare
    notes: list = field(default_factory=list)


def _pct(x, d=1):
    return "n.d." if x is None else f"{x * 100:.{d}f}%".replace(".", ",")


def activity(c: Company):
    if c.ticker in PER_TICKER:
        return PER_TICKER[c.ticker]
    sub = c.sub_industry or ""
    if sub in VIETATO:
        return "vietato", VIETATO[sub]
    if sub in VIETATO_Y:
        return "vietato", VIETATO_Y[sub]
    if sub in DUBBIO:
        return "dubbio", DUBBIO[sub]
    if sub in DUBBIO_Y:
        return "dubbio", DUBBIO_Y[sub]
    if c.market == "Europa" and c.name.endswith(FONDI_UK):
        return "dubbio", "fondo d'investimento quotato: la conformità dipende dai titoli in portafoglio"
    if c.kind == "finanziaria" and not sub:
        return "vietato", "società finanziaria convenzionale (riba)"
    if not sub and not c.sector:
        return "nd", "attività non classificata: da verificare"
    return "ok", "attività principale ammessa"


def _latest(c: Company, fld):
    for y in sorted(c.annual, reverse=True):
        v = c.annual[y].get(fld)
        if v is not None:
            return y, v
    return None, None


def check(c: Company) -> HalalResult:
    act = activity(c)
    shares = c.shares or c.latest("shares")
    price = c.price_avg24 or c.price
    cap = price * shares if price and shares else None
    checks = []

    rule = "Debito con interessi inferiore al 30% della capitalizzazione media di 24 mesi"
    y, debt = _latest(c, "total_debt")
    if debt is None or not cap:
        checks.append(HalalCheck("debito", "Debito con interessi", "nd", "dati non disponibili", rule))
    else:
        r = debt / cap
        checks.append(HalalCheck("debito", "Debito con interessi", "ok" if r < MAX_DEBT else "ko",
                                 f"{_pct(r)} della capitalizzazione (bilancio {y})", rule))

    rule = "Liquidità e investimenti fruttiferi inferiori al 30% della capitalizzazione media di 24 mesi"
    y, cash = _latest(c, "cash_sti")
    if cash is None or not cap:
        checks.append(HalalCheck("liquidita", "Liquidità e titoli fruttiferi", "nd", "dati non disponibili", rule))
    else:
        r = cash / cap
        checks.append(HalalCheck("liquidita", "Liquidità e titoli fruttiferi", "ok" if r < MAX_CASH else "ko",
                                 f"{_pct(r)} della capitalizzazione (bilancio {y})", rule))

    rule = "Redditi non ammessi (interessi attivi) inferiori al 5% dei ricavi"
    yr, rev = _latest(c, "revenue")
    yi, inte = _latest(c, "interest_income")
    purification = None
    if rev and rev > 0 and inte is not None and yi == yr:
        r = max(inte, 0) / rev
        purification = r
        checks.append(HalalCheck("redditi", "Redditi non ammessi", "ok" if r < MAX_IMPURE_INCOME else "ko",
                                 f"interessi attivi = {_pct(r, 2)} dei ricavi ({yr})", rule))
    elif rev and rev > 0 and cash is not None:
        bound = cash * ASSUMED_RATE / rev  # tetto prudente: tutta la liquidità al 5%
        if bound < MAX_IMPURE_INCOME:
            purification = bound
            checks.append(HalalCheck("redditi", "Redditi non ammessi", "ok",
                                     f"interessi attivi non pubblicati; anche con tutta la liquidità al 5% sarebbero "
                                     f"al massimo il {_pct(bound, 2)} dei ricavi", rule))
        else:
            checks.append(HalalCheck("redditi", "Redditi non ammessi", "nd",
                                     "interessi attivi non pubblicati e liquidità elevata: da verificare", rule))
    else:
        checks.append(HalalCheck("redditi", "Redditi non ammessi", "nd", "dati non disponibili", rule))

    st = act[0]
    if st == "vietato" or any(x.status == "ko" for x in checks):
        status = "no"
    elif st == "dubbio":
        status = "dubbio"
    elif st == "nd" or any(x.status == "nd" for x in checks):
        status = "verificare"
    else:
        status = "halal"
    return HalalResult(status, act, checks, purification)


ETICHETTE = {
    "halal": "Halal secondo i filtri AAOIFI",
    "dubbio": "Dubbio: attività su cui gli studiosi divergono",
    "verificare": "Da verificare: mancano alcuni dati",
    "no": "Non halal",
}
