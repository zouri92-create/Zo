"""I criteri numerici di Benjamin Graham, "L'investitore intelligente" (ed. 1973).

Ogni funzione restituisce un Criterion con esito:
  "ok"  superato
  "ko"  non superato
  "nd"  dati insufficienti per giudicare (non si stima mai ciò che manca)
  "na"  non applicabile (es. indice corrente per banche e assicurazioni, cap. 14)
"""
from dataclasses import dataclass, field
from datetime import date
from statistics import mean

from . import config as C
from .model import Company


@dataclass
class Criterion:
    id: str
    label: str
    status: str
    value: str          # cosa abbiamo misurato, in parole e numeri
    rule: str           # la regola di Graham
    chapter: str
    why: str = ""       # perché Graham la chiede (breve)


def _fmt(x, d=1):
    if x is None:
        return "n.d."
    return f"{x:,.{d}f}".replace(",", "X").replace(".", ",").replace("X", ".")


def _pct(x, d=0):
    return "n.d." if x is None else _fmt(100 * x, d) + "%"


def _money(x, ccy):
    if x is None:
        return "n.d."
    a = abs(x)
    if a >= 1e9:
        return f"{_fmt(x / 1e9)} mld {ccy}"
    if a >= 1e6:
        return f"{_fmt(x / 1e6)} mln {ccy}"
    return f"{_fmt(x, 2)} {ccy}"


# ---------------------------------------------------------------- valori derivati

def eps_avg(c: Company, n=3, end=None):
    """Media degli utili per azione di n anni consecutivi che terminano in 'end' (default: ultimo)."""
    s = dict(c.series("eps"))
    if not s:
        return None
    end = end if end is not None else max(s)
    ys = list(range(end - n + 1, end + 1))
    if not all(y in s for y in ys):
        return None
    return mean(s[y] for y in ys)


def shares_now(c: Company):
    return c.shares or c.latest("shares")


def book_value_ps(c: Company, tangible=False):
    eq, sh = c.latest("equity"), shares_now(c)
    if eq is None or not sh:
        return None
    if tangible:
        y = c.years("equity")[-1]
        row = c.annual[y]
        eq = eq - (row.get("goodwill") or 0) - (row.get("intangibles") or 0)
    pref = c.latest("preferred") or 0
    return (eq - pref) / sh


def pe_avg3(c: Company):
    e = eps_avg(c, 3)
    if c.price is None or e is None:
        return None
    return c.price / e if e > 0 else float("inf")


def pb(c: Company):
    b = book_value_ps(c)
    if c.price is None or b is None or b <= 0:
        return None
    return c.price / b


def ncav_ps(c: Company):
    """Capitale circolante netto per azione 'alla Graham': attività correnti meno TUTTE le passività
    e le azioni privilegiate (cap. 7 e 15)."""
    y = c.years("current_assets")
    if not y:
        return None
    row = c.annual[y[-1]]
    ca, li = row.get("current_assets"), row.get("liabilities")
    sh = shares_now(c)
    if ca is None or li is None or not sh:
        return None
    return (ca - li - (row.get("preferred") or 0)) / sh


def latest_balance_row(c: Company):
    ys = c.years("current_assets") or c.years("equity")
    return c.annual[ys[-1]] if ys else {}


def eps_growth_10y(c: Company):
    """Crescita dell'utile per azione in 10 anni con medie di 3 anni all'inizio e alla fine (cap. 14).
    Restituisce (crescita, anni_inizio, anni_fine) oppure (None, ...) se mancano dati."""
    ys = c.years("eps")
    if not ys:
        return None, None, None
    end = ys[-1]
    a_end, a_beg = eps_avg(c, 3, end), eps_avg(c, 3, end - 10)
    span = (f"{end - 12}-{end - 10}", f"{end - 2}-{end}")
    if a_end is None or a_beg is None:
        return None, *span
    if a_beg <= 0:
        return float("nan"), *span
    return a_end / a_beg - 1, *span


def dividend_record(c: Company, years=C.DEF_DIVIDEND_YEARS, today=None):
    """Anni consecutivi (fino all'ultimo anno solare concluso) con almeno un dividendo.
    Un anno senza pagamenti non conta come interruzione se l'anno vicino ne ha due o più
    (semplice spostamento di data del pagamento)."""
    today = today or date.today()
    last = today.year - 1
    paid = {y: n for y, (n, _amt) in c.dividend_years.items()}
    recent = sorted(n for y, n in paid.items() if y >= last - 25 and n > 0)
    usual = recent[len(recent) // 2] if recent else 1  # pagamenti in un anno normale (mediana)
    streak = 0
    y = last
    while True:
        if paid.get(y, 0) >= 1:
            streak += 1
        elif paid.get(y - 1, 0) > usual or paid.get(y + 1, 0) > usual:
            streak += 1  # pagamento spostato all'anno accanto, che infatti ne ha uno in più
        else:
            break
        y -= 1
        if streak > 200:
            break
    return streak


def usd(c: Company, x):
    return None if x is None else x * c.usd_rate


# ---------------------------------------------------------------- investitore difensivo (cap. 14)

def def_size(c: Company):
    rule = (f"Azienda grande: vendite ≥ {_money(C.MIN_SALES_USD, 'USD')} (i 100 mln $ del 1971 rivalutati), "
            f"oppure per le utility attivo ≥ {_money(C.MIN_UTILITY_ASSETS_USD, 'USD')}; "
            f"capitalizzazione ≥ {_money(C.MIN_MARKET_CAP_USD, 'USD')} (commento di Zweig)")
    why = "Le aziende piccole sono più esposte alle avversità; il difensivo compra solo società importanti."
    cap = usd(c, c.price * shares_now(c)) if c.price and shares_now(c) else None
    if c.kind == "utility":
        base, need, what = usd(c, c.latest("assets")), C.MIN_UTILITY_ASSETS_USD, "attivo"
    else:
        base, need, what = usd(c, c.latest("revenue")), C.MIN_SALES_USD, "vendite"
    if c.kind == "finanziaria" and base is None:
        base, need, what = usd(c, c.latest("assets")), C.MIN_UTILITY_ASSETS_USD, "attivo"
    val = f"{what} {_money(base, 'USD')}, capitalizzazione {_money(cap, 'USD')}"
    if base is None or cap is None:
        return Criterion("dimensione", "Dimensione adeguata", "nd", val, rule, "cap. 14", why)
    ok = base >= need and cap >= C.MIN_MARKET_CAP_USD
    return Criterion("dimensione", "Dimensione adeguata", "ok" if ok else "ko", val, rule, "cap. 14", why)


def def_financial(c: Company):
    why = "Un'azienda finanziata in modo prudente supera le crisi senza dover chiedere soldi a condizioni cattive."
    row = latest_balance_row(c)
    if c.kind == "finanziaria":
        return Criterion("solidita", "Condizione finanziaria solida", "na",
                         "Banche, assicurazioni e immobiliari non hanno attività/passività correnti confrontabili",
                         "Per le società finanziarie Graham applica gli stessi limiti su prezzo/utili e prezzo/valore contabile",
                         "cap. 14", why)
    if c.kind == "utility":
        debt, eq = row.get("long_term_debt"), row.get("equity")
        rule = "Utility: debito non superiore al doppio del patrimonio netto (a valore contabile)"
        if debt is None or eq is None or eq <= 0:
            return Criterion("solidita", "Condizione finanziaria solida", "nd",
                             f"debito {_money(debt, c.currency)}, patrimonio {_money(eq, c.currency)}", rule, "cap. 14", why)
        r = debt / eq
        return Criterion("solidita", "Condizione finanziaria solida", "ok" if r <= C.UTILITY_MAX_DEBT_TO_EQUITY else "ko",
                         f"debito/patrimonio = {_fmt(r, 2)}", rule, "cap. 14", why)
    ca, cl, ltd = row.get("current_assets"), row.get("current_liabilities"), row.get("long_term_debt") or 0
    rule = (f"Attività correnti almeno {_fmt(C.DEF_CURRENT_RATIO, 0)} volte le passività correnti, "
            "e debito a lungo termine non superiore al capitale circolante netto")
    if ca is None or cl is None or cl <= 0:
        return Criterion("solidita", "Condizione finanziaria solida", "nd", "attività/passività correnti non disponibili",
                         rule, "cap. 14", why)
    ratio, nca = ca / cl, ca - cl
    ok = ratio >= C.DEF_CURRENT_RATIO and ltd <= nca
    val = (f"indice corrente {_fmt(ratio, 2)}; debito a lungo {_money(ltd, c.currency)} "
           f"contro capitale circolante {_money(nca, c.currency)}")
    return Criterion("solidita", "Condizione finanziaria solida", "ok" if ok else "ko", val, rule, "cap. 14", why)


def def_earnings_stability(c: Company):
    rule = f"Utili positivi in ognuno degli ultimi {C.DEF_EARNINGS_YEARS} anni"
    why = "Un'azienda che non ha mai perso soldi in dieci anni ha dimostrato di reggere i periodi difficili."
    s = c.series("eps") or c.series("net_income")
    last = s[-C.DEF_EARNINGS_YEARS:]
    losses = [y for y, v in last if v <= 0]
    if losses:
        return Criterion("stabilita", "Stabilità degli utili", "ko",
                         "perdite nel " + ", ".join(map(str, losses)), rule, "cap. 14", why)
    if len(last) < C.DEF_EARNINGS_YEARS:
        return Criterion("stabilita", "Stabilità degli utili", "nd",
                         f"utili positivi in tutti i {len(last)} anni disponibili (ne servono {C.DEF_EARNINGS_YEARS})",
                         rule, "cap. 14", why)
    return Criterion("stabilita", "Stabilità degli utili", "ok",
                     f"utili positivi dal {last[0][0]} al {last[-1][0]}", rule, "cap. 14", why)


def def_dividends(c: Company, today=None):
    rule = f"Dividendi pagati senza interruzioni da almeno {C.DEF_DIVIDEND_YEARS} anni"
    why = "Una lunga storia di dividendi è uno dei segni più convincenti di qualità."
    if not c.dividend_years:
        return Criterion("dividendi", "Storia dei dividendi", "ko", "nessun dividendo registrato", rule, "cap. 14", why)
    streak = dividend_record(c, today=today)
    first = c.dividend_first_year
    val = f"{streak} anni consecutivi" + (f" (storico disponibile dal {first})" if first else "")
    if streak >= C.DEF_DIVIDEND_YEARS:
        return Criterion("dividendi", "Storia dei dividendi", "ok", val, rule, "cap. 14", why)
    # Se la serie arriva fino all'inizio dello storico disponibile, potrebbe essere più lunga di quanto vediamo.
    last = (today or date.today()).year - 1
    if first is not None and streak >= last - first + 1 and c.market == "Europa":
        return Criterion("dividendi", "Storia dei dividendi", "nd",
                         val + ": lo storico gratuito non va abbastanza indietro", rule, "cap. 14", why)
    return Criterion("dividendi", "Storia dei dividendi", "ko", val, rule, "cap. 14", why)


def def_growth(c: Company):
    rule = "Utile per azione cresciuto di almeno un terzo in 10 anni, confrontando le medie di 3 anni"
    why = "Senza un minimo di crescita l'azienda arretra in termini di profitto per ogni dollaro investito."
    g, beg, end = eps_growth_10y(c)
    if g is None:
        ys = c.years("eps")
        if not ys:
            msg = "utili non disponibili"
        else:
            need = set(range(ys[-1] - 12, ys[-1] + 1))
            miss = sorted(need - set(ys))
            msg = (f"servono gli utili {ys[-1] - 12}-{ys[-1]}; mancano: "
                   + (", ".join(map(str, miss)) if len(miss) <= 4 else f"{len(miss)} anni"))
        return Criterion("crescita", "Crescita degli utili", "nd", msg, rule, "cap. 14", why)
    if g != g:  # nan: media iniziale negativa o nulla
        return Criterion("crescita", "Crescita degli utili", "ko",
                         f"media {beg} non positiva: non si può parlare di crescita stabile", rule, "cap. 14", why)
    return Criterion("crescita", "Crescita degli utili", "ok" if g >= C.DEF_EPS_GROWTH else "ko",
                     f"{'+' if g >= 0 else ''}{_pct(g)} (media {end} contro media {beg})", rule, "cap. 14", why)


def def_pe(c: Company):
    rule = f"Prezzo non oltre {_fmt(C.DEF_MAX_PE, 0)} volte gli utili medi degli ultimi 3 anni"
    why = "Pagare troppo gli utili lascia il risultato in mano agli umori del mercato; la media di 3 anni evita di farsi ingannare da un anno eccezionale."
    pe, e = pe_avg3(c), eps_avg(c, 3)
    if pe is None:
        return Criterion("pe", "Prezzo/utili moderato", "nd", "utili di 3 anni o prezzo non disponibili", rule, "cap. 14", why)
    if pe == float("inf"):
        return Criterion("pe", "Prezzo/utili moderato", "ko", "utili medi di 3 anni non positivi", rule, "cap. 14", why)
    return Criterion("pe", "Prezzo/utili moderato", "ok" if pe <= C.DEF_MAX_PE else "ko",
                     f"P/E medio 3 anni = {_fmt(pe)} (utile medio {_fmt(e, 2)} {c.currency})", rule, "cap. 14", why)


def def_pb(c: Company):
    rule = (f"Prezzo non oltre {_fmt(C.DEF_MAX_PB)} volte il valore contabile; oppure P/E × P/B "
            f"non oltre {_fmt(C.DEF_MAX_PE_X_PB)}")
    why = "Il valore contabile dà un appoggio al prezzo indipendente dalle quotazioni di borsa."
    p, pe = pb(c), pe_avg3(c)
    if p is None:
        eq = c.latest("equity")
        st = "ko" if eq is not None and eq <= 0 else "nd"
        return Criterion("pb", "Prezzo/patrimonio moderato", st,
                         "patrimonio netto negativo" if st == "ko" else "patrimonio o azioni non disponibili",
                         rule, "cap. 14", why)
    prod = p * pe if pe not in (None, float("inf")) else None
    ok = p <= C.DEF_MAX_PB or (prod is not None and prod <= C.DEF_MAX_PE_X_PB)
    val = f"P/B = {_fmt(p, 2)}" + (f"; P/E × P/B = {_fmt(prod)}" if prod is not None else "")
    return Criterion("pb", "Prezzo/patrimonio moderato", "ok" if ok else "ko", val, rule, "cap. 14", why)


def defensive(c: Company, today=None):
    return [def_size(c), def_financial(c), def_earnings_stability(c), def_dividends(c, today),
            def_growth(c), def_pe(c), def_pb(c)]


# ---------------------------------------------------------------- investitore intraprendente (cap. 15)

def enterprising(c: Company):
    out = []
    row = latest_balance_row(c)
    ca, cl, ltd = row.get("current_assets"), row.get("current_liabilities"), row.get("long_term_debt") or 0

    rule = f"Attività correnti almeno {_fmt(C.ENT_CURRENT_RATIO)} volte le passività correnti"
    if c.kind == "finanziaria":
        out.append(Criterion("e_corrente", "Indice corrente", "na", "non applicabile a banche e assicurazioni", rule, "cap. 15"))
    elif ca is None or not cl:
        out.append(Criterion("e_corrente", "Indice corrente", "nd", "dati non disponibili", rule, "cap. 15"))
    else:
        r = ca / cl
        out.append(Criterion("e_corrente", "Indice corrente", "ok" if r >= C.ENT_CURRENT_RATIO else "ko",
                             f"{_fmt(r, 2)}", rule, "cap. 15"))

    rule = f"Debito non oltre il {_pct(C.ENT_MAX_DEBT_TO_NCA)} del capitale circolante netto"
    if c.kind == "finanziaria":
        out.append(Criterion("e_debito", "Debito", "na", "non applicabile a banche e assicurazioni", rule, "cap. 15"))
    elif ca is None or cl is None:
        out.append(Criterion("e_debito", "Debito", "nd", "dati non disponibili", rule, "cap. 15"))
    else:
        nca = ca - cl
        ok = nca > 0 and ltd <= C.ENT_MAX_DEBT_TO_NCA * nca
        out.append(Criterion("e_debito", "Debito", "ok" if ok else "ko",
                             f"debito {_money(ltd, c.currency)}, capitale circolante {_money(nca, c.currency)}", rule, "cap. 15"))

    rule = f"Nessuna perdita negli ultimi {C.ENT_NO_LOSS_YEARS} anni"
    s = (c.series("eps") or c.series("net_income"))[-C.ENT_NO_LOSS_YEARS:]
    if any(v <= 0 for _, v in s):
        out.append(Criterion("e_stabilita", "Stabilità degli utili", "ko",
                             "perdite nel " + ", ".join(str(y) for y, v in s if v <= 0), rule, "cap. 15"))
    elif len(s) < C.ENT_NO_LOSS_YEARS:
        out.append(Criterion("e_stabilita", "Stabilità degli utili", "nd", f"solo {len(s)} anni disponibili", rule, "cap. 15"))
    else:
        out.append(Criterion("e_stabilita", "Stabilità degli utili", "ok", f"utili positivi {s[0][0]}-{s[-1][0]}", rule, "cap. 15"))

    rule = "Paga attualmente qualche dividendo"
    out.append(Criterion("e_dividendo", "Dividendo attuale", "ok" if c.dividend_ttm > 0 else "ko",
                         "sì" if c.dividend_ttm > 0 else "nessun dividendo negli ultimi 12 mesi", rule, "cap. 15"))

    rule = "Utile dell'ultimo anno superiore a quello di 4 anni prima"
    e = dict(c.series("eps"))
    if e:
        last = max(e)
        if last - 4 in e:
            ok = e[last] > e[last - 4]
            out.append(Criterion("e_crescita", "Crescita degli utili", "ok" if ok else "ko",
                                 f"{last}: {_fmt(e[last], 2)} contro {last - 4}: {_fmt(e[last - 4], 2)}", rule, "cap. 15"))
        else:
            out.append(Criterion("e_crescita", "Crescita degli utili", "nd", "anni insufficienti", rule, "cap. 15"))
    else:
        out.append(Criterion("e_crescita", "Crescita degli utili", "nd", "utili non disponibili", rule, "cap. 15"))

    rule = f"Prezzo sotto il {_pct(C.ENT_MAX_PRICE_TO_TANGIBLE)} del patrimonio tangibile per azione"
    t = book_value_ps(c, tangible=True)
    if c.price is None or t is None:
        out.append(Criterion("e_tangibile", "Prezzo/patrimonio tangibile", "nd", "dati non disponibili", rule, "cap. 15"))
    elif t <= 0:
        out.append(Criterion("e_tangibile", "Prezzo/patrimonio tangibile", "ko", "patrimonio tangibile negativo", rule, "cap. 15"))
    else:
        r = c.price / t
        out.append(Criterion("e_tangibile", "Prezzo/patrimonio tangibile", "ok" if r < C.ENT_MAX_PRICE_TO_TANGIBLE else "ko",
                             f"{_pct(r)} del patrimonio tangibile", rule, "cap. 15"))

    rule = f"Prezzo non oltre {_fmt(C.ENT_MAX_PE, 0)} volte gli utili dell'ultimo anno"
    le = c.latest("eps")
    if c.price is None or le is None:
        out.append(Criterion("e_pe", "Prezzo/utili basso", "nd", "dati non disponibili", rule, "cap. 15"))
    elif le <= 0:
        out.append(Criterion("e_pe", "Prezzo/utili basso", "ko", "ultimo anno in perdita", rule, "cap. 15"))
    else:
        pe = c.price / le
        out.append(Criterion("e_pe", "Prezzo/utili basso", "ok" if pe <= C.ENT_MAX_PE else "ko", f"P/E = {_fmt(pe)}", rule, "cap. 15"))
    return out


def net_net(c: Company):
    rule = "Prezzo non oltre i due terzi del capitale circolante netto (attività correnti meno tutte le passività)"
    why = "Si paga meno della sola cassa e merci, e zero per fabbriche e marchi: l'affare più evidente secondo Graham."
    if c.kind == "finanziaria":
        return Criterion("netnet", "Titolo net-net", "na", "non applicabile a banche e assicurazioni", rule, "cap. 7 e 15", why)
    n = ncav_ps(c)
    if c.price is None or n is None:
        return Criterion("netnet", "Titolo net-net", "nd", "dati non disponibili", rule, "cap. 7 e 15", why)
    if n <= 0:
        return Criterion("netnet", "Titolo net-net", "ko",
                         f"capitale circolante netto negativo ({_fmt(n, 2)} {c.currency} per azione)", rule, "cap. 7 e 15", why)
    r = c.price / n
    return Criterion("netnet", "Titolo net-net", "ok" if r <= C.NETNET_MAX_FRACTION else "ko",
                     f"prezzo = {_pct(r)} del capitale circolante netto per azione ({_fmt(n, 2)} {c.currency})",
                     rule, "cap. 7 e 15", why)


# ---------------------------------------------------------------- margine di sicurezza e valutazioni

@dataclass
class Valuation:
    earnings_yield: float | None = None   # utile medio 3 anni / prezzo
    bond_yield: float = C.AA_BOND_YIELD
    excess_10y: float | None = None       # (E/P - rendimento obbligazioni) × 10 anni, in % del prezzo (cap. 20)
    graham_number: float | None = None    # √(22,5 × EPS medio × valore contabile per azione)
    discount_to_gn: float | None = None   # 1 - prezzo / numero di Graham
    formula_value: float | None = None    # EPS × (8,5 + 2g), cap. 11
    formula_g: float | None = None
    worst_drop: float | None = None       # cap. 13: calo massimo dell'utile rispetto alla media dei 3 anni precedenti
    notes: list = field(default_factory=list)


def valuation(c: Company, bond_yield=C.AA_BOND_YIELD):
    v = Valuation(bond_yield=bond_yield)
    e3 = eps_avg(c, 3)
    if c.price and e3 is not None:
        v.earnings_yield = e3 / c.price
        v.excess_10y = (v.earnings_yield - bond_yield) * 10
    b = book_value_ps(c)
    if e3 and e3 > 0 and b and b > 0:
        v.graham_number = (22.5 * e3 * b) ** 0.5
        if c.price:
            v.discount_to_gn = 1 - c.price / v.graham_number
    g, _, _ = eps_growth_10y(c)
    if e3 and e3 > 0 and g is not None and g == g:
        annual = (1 + g) ** (1 / 10) - 1 if g > -1 else -1
        gp = max(0.0, min(annual * 100, 15.0))
        v.formula_g = gp
        v.formula_value = e3 * (8.5 + 2 * gp)
    s = c.series("eps")[-13:]
    drops = []
    for i in range(3, len(s)):
        prev = mean(x for _, x in s[i - 3:i])
        if prev > 0:
            drops.append(min(0.0, s[i][1] / prev - 1))
    if drops:
        v.worst_drop = min(drops)
    return v


# ---------------------------------------------------------------- segnali d'allarme (cap. 12 e 17)

def warnings(c: Company):
    out = []
    sh = c.series("shares")
    if len(sh) >= 6 and sh[-6][1] > 0:
        g = sh[-1][1] / sh[-6][1] - 1
        if g > 0.20:
            out.append(("diluizione", f"Azioni in circolazione aumentate del {_pct(g)} in 5 anni: gli utili si dividono su più azioni (cap. 12 e 19)."))
    row = latest_balance_row(c)
    gw, assets = row.get("goodwill"), row.get("assets")
    if gw and assets and gw / assets > 0.30:
        out.append(("avviamento", f"L'avviamento pesa il {_pct(gw / assets)} dell'attivo: segno di molte acquisizioni pagate care (cap. 17, aziende 'conglomerato')."))
    e = c.series("eps")
    e3 = eps_avg(c, 3)
    if e and e3 and e3 > 0 and e[-1][1] > 1.5 * e3:
        out.append(("anno_eccezionale", "L'ultimo anno è molto sopra la media dei 3 anni: Graham avverte di non prendere sul serio un singolo anno (cap. 12)."))
    eq = c.latest("equity")
    if eq is not None and eq <= 0:
        out.append(("patrimonio_negativo", "Patrimonio netto negativo: i debiti superano le attività contabili."))
    if c.kind == "industriale":
        ltd, eqv = row.get("long_term_debt"), row.get("equity")
        if ltd and eqv and eqv > 0 and ltd > eqv:
            out.append(("debito", "Il debito a lungo termine supera il patrimonio netto: per un'industria Graham vuole il contrario (cap. 5, almeno metà del capitale in azioni)."))
    return out


# ---------------------------------------------------------------- sintesi

def verdict(defn):
    """Giudizio in parole sul profilo difensivo."""
    by = {x.id: x.status for x in defn}
    quality = ["dimensione", "solidita", "stabilita", "dividendi", "crescita"]
    price = ["pe", "pb"]
    q_ok = all(by[k] in ("ok", "na") for k in quality)
    q_ko = [k for k in quality if by[k] == "ko"]
    p_ok = all(by[k] == "ok" for k in price)
    if q_ok and p_ok:
        return "supera", "Supera tutti i criteri dell'investitore difensivo"
    if q_ok and not p_ok:
        return "caro", "Azienda solida secondo Graham, ma oggi il prezzo è troppo alto"
    if not q_ko and p_ok:
        return "verificare", "Prezzo interessante, ma alcuni dati di qualità non sono verificabili"
    if not q_ko:
        return "incompleto", "Dati insufficienti per un giudizio completo"
    if p_ok:
        return "debole", "Prezzo basso, ma l'azienda non ha la qualità che Graham chiede al difensivo"
    return "escluso", "Non adatto all'investitore difensivo"
