# L'Investitore Intelligente — azioni halal scelte con il metodo di Benjamin Graham

Pagina su claude.ai che **cerca, trova e studia** azioni di Stati Uniti ed Europa **conformi alla Shari'a** usando
**solo i criteri** de *L'investitore intelligente* (Graham, ed. 1973, con il commento di Jason Zweig).

## Filtro halal (`graham/halal.py`)

Ogni titolo passa prima il filtro halal, secondo lo standard **AAOIFI n. 21**:

- **Attività**: escluse banche, assicurazioni e credito convenzionali (riba), alcolici, maiale, tabacco, gioco
  d'azzardo, e i rami finanziari che prestano a interesse oltre il 5% dei ricavi. Armi, intrattenimento, alberghi,
  ristoranti e supermercati sono segnalati come **dubbi**, perché studiosi e indici islamici divergono.
- **Bilancio**, sulla capitalizzazione media di 24 mesi: debito con interessi < 30%, liquidità e titoli
  fruttiferi < 30%, interessi attivi < 5% dei ricavi. Per gli USA il debito e la liquidità sono confrontati tra SEC e
  Yahoo e si tiene il valore più alto (scelta prudente).
- **Purificazione**: la quota di dividendo pari alla quota di ricavi da interessi va data in beneficenza.

Nel piano difensivo la parte "obbligazioni" di Graham diventa **sukuk e liquidità senza interessi**.
Il filtro è automatico su dati pubblici e non sostituisce il parere di uno studioso qualificato.

Seguendo il libro, l'app mette al centro l'**investitore difensivo**:

- **Trova**: circa 800 grandi aziende (S&P 500 e principali indici europei) passate al vaglio dei 7 criteri del cap. 14.
  Ogni criterio dà ✓ superato, ✗ non superato, ? dati insufficienti oppure – non applicabile.
- **Scheda**: per ogni titolo il righello del margine di sicurezza (prezzo contro numero di Graham, valore contabile e
  capitale circolante), gli utili anno per anno, 20 anni di dividendi, i criteri spiegati con il capitolo,
  i criteri dell'intraprendente e dei net-net (cap. 15 e 7) e i segnali d'allarme (cap. 12 e 17).
  Il pulsante **Studia con Claude** produce un'analisi che usa solo i dati del titolo e i principi del libro.
- **Il mio piano**: ripartizione azioni/obbligazioni 25–75% con calcolo del ribilanciamento, promemoria ogni 6 mesi,
  piano di accumulo mensile, lista di 10–30 titoli e "contratto con me stesso", salvati nell'account.
- **Chiedi a Graham**: domande libere con risposte basate solo sul libro.

I dati si aggiornano **ogni settimana**, non in tempo reale: per Graham il prezzo di ogni giorno è solo l'offerta di
Mr. Market, e i bilanci cambiano ogni tre mesi.

## Come funziona

```
investitore-intelligente/
  graham/           motore Python
    sources/sec.py    bilanci USA da SEC EDGAR (XBRL, dal 2009 circa)
    sources/yahoo.py  prezzi, dividendi, frazionamenti, cambi e bilanci europei (yfinance)
    criteria.py       i criteri di Graham, funzioni pure con il capitolo di riferimento
    analysis.py       costruisce ogni azienda e la analizza
    screener.py       analizza l'intero elenco di titoli (cache su disco in .cache/)
    export.py         scrive pagina/dati.json
  data/             elenchi dei titoli (generati da scripts/build_universe.py)
  pagina/           la pagina pubblicata su claude.ai (index.html + dati.json)
  tests/            test dei criteri
```

Comandi (da questa cartella):

```bash
pip install -r requirements.txt
python -m graham esporta                 # analizza tutto e aggiorna pagina/dati.json
python -m graham analizza ENI.MI         # scheda di un titolo nel terminale
python -m graham trova --mercati usa --profilo difensivo
python -m pytest -q tests
```

La SEC chiede uno User-Agent identificativo: si può impostare con `SEC_USER_AGENT`.
Il rendimento delle obbligazioni AA di partenza (5%) si cambia con `AA_BOND_YIELD` o dalla pagina.

## Limiti

- Europa: le fonti gratuite hanno circa 5 anni di bilanci, quindi i criteri sui 10 anni (utili e crescita) risultano
  spesso "dati insufficienti". I dati mancanti non vengono mai stimati.
- Banche, assicurazioni e immobiliari non hanno attività/passività correnti confrontabili: per loro il criterio di
  solidità è "non applicabile", come indica il cap. 14.
- Materiale di studio, non consulenza finanziaria.
