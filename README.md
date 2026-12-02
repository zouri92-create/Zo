# Libro in Pratica

App web che trasforma un libro in un percorso di lezioni quotidiane per applicarlo nella vita di tutti i giorni.

- **Carica** un libro in formato EPUB, PDF (con testo selezionabile), TXT o Markdown.
- Il libro viene diviso in lezioni seguendo i capitoli; **Claude** ne ricava tesi e principi.
- Ogni lezione: idea chiave, spiegazione, citazione, 3 applicazioni concrete (lavoro, relazioni, te stesso…), **sfida del giorno**, errore da evitare.
- **Diario** serale con feedback del coach e **chat** per chiedere come applicare l'idea a situazioni reali.
- Sezione **"Su di me"** per personalizzare gli esempi; progressi e giorni consecutivi.

Il file `index.html` è pubblicato come Artifact su claude.ai (usa le capacità `sample`, `db` e `user`).
Il testo del libro resta nel browser (IndexedDB); lezioni e progressi sono salvati nell'account.

---

# ZO – Modelli Mentali

`zo.html`: biblioteca **offline** di modelli mentali (465: 87 iniziali, 141 dal PDF dei 169 — vedi `zo-src/elenco-169.md` — 44 da Farnam Street Decision-Making e Business — vedi `zo-src/fs-decision-making.md` e `zo-src/fs-business.md` — e 193 insegnamenti scelti dagli altri articoli di Farnam Street — vedi `zo-src/fs-tutti-gli-insegnamenti.md`). La versione precedente con 272 modelli resta in `zo-v272.html`, per impararli uno a settimana e usarli nella vita di tutti i giorni. Non serve internet né un account: tutto il contenuto è dentro il file e i progressi restano nel browser.

- **Il tuo piano**: modello della settimana (giorno X di 7), esercizio e domanda del giorno, progresso per area, prossime settimane.
- **Flashcard**: ogni giorno un modello del giorno su cui riflettere (con riflessione serale nel diario) e 6 carte di ripasso veloce. Entrambi girano in ordine casuale tra tutti i modelli senza ripetizioni nel giro; le carte «Non lo sapevo» tornano il giorno dopo.
- **Domande «Quale modello?»**: create dagli esempi e dai segnali delle schede, mescolate nel ripasso e nell'allenamento libero. Nel ripasso si scrive prima con parole proprie cosa si ricorda.
- **Tre livelli per frequenza d'uso** (`zo-src/data/15-livelli.js`): 119 frequenti (compresi i 30 essenziali), 193 meno frequenti, 153 rari. Il piano studia a fondo prima gli essenziali, poi i frequenti, poi i meno frequenti; i rari restano nelle flashcard e si possono studiare dalla Biblioteca.
- **Per uso** (`zo-src/data/16-usi.js`): in Biblioteca il filtro principale è «A cosa ti serve?» con 12 usi pratici (produttività e tempo, risolvere problemi, decidere meglio, lavoro e carriera, attività e strategia, soldi, persone e relazioni, comunicare e convincere, imparare e abitudini, benessere e vita, pensiero critico, capire il mondo). Un modello può avere più usi; area, frequenza e stato sono in «Altri filtri».
- **Ritmo**: 1, 2 o 3 modelli a settimana (predefinito 3, cioè 2 giorni per modello), da Impostazioni.
- **Ripasso automatico**: i modelli completati o con il quiz fatto tornano a intervalli crescenti (1, 3, 7, 14, 30, 60 giorni); prima si prova a ricordare, poi una domanda.
- **Ho una decisione da prendere**: descrivi la situazione o scegli il tipo di problema, ZO suggerisce 5 modelli con le loro domande e salva la decisione nel diario.
- **Biblioteca**: 465 schede complete, con ricerca e filtri per area e per stato. Ogni scheda ha lettura Rapida o Approfondita, segnali per riconoscere il modello, esempi quotidiani, 3 esercizi da spuntare, domande da farsi, l'errore da evitare, un quiz e i modelli della stessa area.
- **Applicalo a una tua situazione**: una scheda guidata (situazione, risposte alle domande del modello, cosa farò) che finisce nel diario.
- **Ripasso** con quiz dai modelli completati e **Diario** di note e schede.
- **Impostazioni**: nome, ordine del percorso, copia di sicurezza dei dati, azzera progressi.

I sorgenti sono in `zo-src/`: le schede in `zo-src/data/` (un file per area), l'elenco in `models.js`, l'app in `app.js`.
Dopo una modifica, rigenera il file unico con `python3 zo-src/build.py`.
