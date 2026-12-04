"""Soglie e impostazioni. Ogni soglia riporta il capitolo del libro da cui viene."""
import os
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA_DIR = ROOT / "data"
CACHE_DIR = ROOT / ".cache"
PAGE_DIR = ROOT / "pagina"

# La SEC chiede uno User-Agent che identifichi chi scarica. Si può impostare il proprio contatto con
# la variabile d'ambiente SEC_USER_AGENT; il valore predefinito non contiene dati personali.
SEC_USER_AGENT = os.environ.get("SEC_USER_AGENT", "InvestitoreIntelligente/1.0 research-tool")

# Rendimento delle obbligazioni di alta qualità (AA) usato per il margine di sicurezza (cap. 14 e 20).
# Valore di partenza; la pagina permette di cambiarlo.
AA_BOND_YIELD = float(os.environ.get("AA_BOND_YIELD", "0.05"))

# Cap. 14, criterio 1: "non meno di 100 milioni di dollari di vendite annue" (dollari del 1971)
# e "50 milioni di attivo totale" per le utility. Rivalutati con l'inflazione USA 1971-2026 (circa ×8).
INFLATION_1971 = 8.0
MIN_SALES_USD = 100e6 * INFLATION_1971
MIN_UTILITY_ASSETS_USD = 50e6 * INFLATION_1971
# Commento di Zweig al cap. 14: evitare titoli con capitalizzazione sotto i 2 miliardi di dollari.
MIN_MARKET_CAP_USD = 2e9

# Cap. 14 (investitore difensivo)
DEF_CURRENT_RATIO = 2.0          # attività correnti almeno il doppio delle passività correnti
DEF_EARNINGS_YEARS = 10          # utili positivi in ognuno degli ultimi 10 anni
DEF_DIVIDEND_YEARS = 20          # dividendi senza interruzioni per almeno 20 anni
DEF_EPS_GROWTH = 1 / 3           # crescita di almeno un terzo in 10 anni (medie di 3 anni)
DEF_MAX_PE = 15.0                # prezzo non oltre 15 volte gli utili medi degli ultimi 3 anni
DEF_MAX_PB = 1.5                 # prezzo non oltre 1,5 volte il valore contabile...
DEF_MAX_PE_X_PB = 22.5           # ...oppure prodotto P/E × P/B non oltre 22,5
UTILITY_MAX_DEBT_TO_EQUITY = 2.0 # utility: debito non oltre il doppio del patrimonio

# Cap. 15 (investitore intraprendente)
ENT_CURRENT_RATIO = 1.5
ENT_MAX_DEBT_TO_NCA = 1.10       # debito non oltre il 110% del capitale circolante netto
ENT_NO_LOSS_YEARS = 5
ENT_MAX_PRICE_TO_TANGIBLE = 1.20 # prezzo sotto il 120% del patrimonio tangibile
ENT_MAX_PE = 9.0                 # "multipli di nove o meno" degli utili recenti

# Cap. 7 e 15: titoli "net-net" comprati a non più di due terzi del capitale circolante netto
NETNET_MAX_FRACTION = 2 / 3

USER_AGENT_WEB = "Mozilla/5.0 (compatible; InvestitoreIntelligente/1.0)"
