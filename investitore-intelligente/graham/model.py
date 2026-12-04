"""Dati di un'azienda normalizzati: serie annuali per anno fiscale, prezzo e dividendi."""
from dataclasses import dataclass, field

# Campi annuali usati dai criteri. Valori monetari nella valuta di bilancio (currency),
# valori per azione già rettificati per i frazionamenti (split).
ANNUAL_FIELDS = (
    "revenue", "eps", "net_income", "assets", "current_assets", "current_liabilities",
    "liabilities", "long_term_debt", "equity", "goodwill", "intangibles", "preferred", "shares",
    "total_debt", "cash_sti", "receivables", "interest_income",
)


@dataclass
class Company:
    ticker: str
    name: str
    market: str                 # "USA" o "Europa"
    sector: str = ""
    industry: str = ""
    country: str = ""
    indices: str = ""
    kind: str = "industriale"   # "industriale", "utility" o "finanziaria" (banche, assicurazioni, immobiliari)
    currency: str = "USD"       # valuta di bilancio
    price: float | None = None  # ultimo prezzo convertito nella valuta di bilancio
    price_local: float | None = None
    price_currency: str = ""    # valuta di quotazione (es. GBp)
    price_date: str = ""
    price_avg24: float | None = None  # prezzo medio 24 mesi, valuta di bilancio
    sub_industry: str = ""            # sottosettore GICS (USA) o industria Yahoo (Europa)
    shares: float | None = None # azioni in circolazione più recenti
    usd_rate: float = 1.0       # 1 unità di valuta di bilancio = usd_rate dollari
    annual: dict = field(default_factory=dict)        # anno -> {campo: valore}
    dividend_years: dict = field(default_factory=dict) # anno solare -> (numero pagamenti, totale per azione in valuta di quotazione)
    dividend_ttm: float = 0.0   # dividendi degli ultimi 12 mesi, valuta di quotazione
    dividend_first_year: int | None = None
    source: str = ""
    notes: list = field(default_factory=list)

    def years(self, fld):
        """Anni (crescenti) che hanno un valore per il campo."""
        return sorted(y for y, row in self.annual.items() if row.get(fld) is not None)

    def series(self, fld):
        return [(y, self.annual[y][fld]) for y in self.years(fld)]

    def latest(self, fld):
        ys = self.years(fld)
        return self.annual[ys[-1]][fld] if ys else None

    def latest_year(self):
        ys = self.years("eps") or self.years("net_income")
        return ys[-1] if ys else None
