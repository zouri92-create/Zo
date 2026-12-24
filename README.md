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

`zo.html`: biblioteca **offline** di modelli mentali (465: 87 iniziali, 141 dal PDF dei 169 — vedi `zo-src/elenco-169.md` — 44 da Farnam Street Decision-Making e Business — vedi `zo-src/fs-decision-making.md` e `zo-src/fs-business.md` — e 193 insegnamenti scelti dagli altri articoli di Farnam Street — vedi `zo-src/fs-tutti-gli-insegnamenti.md`). Serve a impararli un po' alla volta e a usarli nella vita di tutti i giorni. Le versioni precedenti restano disponibili: `zo-v21.html` (prima degli obiettivi e del tutor AI), `zo-bianco-nero.html` (il design semplice in bianco e nero, con un colore per area), `zo-v20.html` (prima del check della sera), `zo-v19.html` (prima di ZO 2), `zo-precedente.html` (prima della sessione guidata) e `zo-v272.html` (272 modelli). Non serve internet né un account: tutto il contenuto è dentro il file e i progressi restano nel browser. Solo il tutor AI risponde quando l'app è aperta su claude.ai.

- **Sessione guidata di oggi** (circa 10 minuti, una schermata alla volta): ripasso dei modelli già visti richiamandoli a memoria, poi la sessione del modello in corso, poi una missione da fare nella giornata; la sera ZO chiede com'è andata. Ogni modello ha una *lezione* (indovina prima di leggere, una storia da ricordare, l'idea e la frase da ricordare, «ti è mai capitato?» con un esempio tuo, i segnali per riconoscerlo e la trappola, una verifica, la tua regola «quando… mi chiedo…»), una *pratica* (richiamo a memoria, approfondimento, «quale modello?», applicazione a un caso tuo) e, con ritmo 1 o 2, degli *allenamenti*. Codice in `zo-src/session.js`.
- **Storie da ricordare e «Su cosa si basa»** (ZO 2, `zo-src/data/17-plus.js`): ogni modello ha una breve storia vera, o dichiarata come aneddoto («si racconta»), che lo fa ricordare. Compare nella scheda, nella lezione e come indizio nel ripasso. Ogni scheda dice anche su cosa si basa il modello: matematica e logica, scienza consolidata, analogia dalla scienza, ricerca solida, ricerca discussa, regola empirica, strumento pratico, saggezza e filosofia.
- **Atlante visivo** (ZO 2): dalla Biblioteca si aprono 465 diagrammi, uno per modello, e 66 simulatori da muovere con i cursori, per esempio «Crescita composta» o «Il dilemma del prigioniero». Nella scheda del modello compaiono il diagramma prima del testo e, quando c'è, la sezione «Provalo».
- **Palestra del ragionamento** (ZO 2): dalla Biblioteca si fanno 465 esercizi di trasferimento, uno alla volta. Si legge una situazione nuova, si scrive una risposta con parole proprie (non viene salvata), poi si scopre il modello e si segna se è stato capito. Ci sono anche 44 casi avanzati, situazioni inventate con numeri in cui servono più modelli insieme: prima si risponde alle domande, poi si legge una soluzione svolta passo per passo.
- **Reticolo mentale** (ZO 2): dalla Biblioteca si esplorano i 1.040 collegamenti tra i modelli (si somigliano, si combinano o fanno da contrappeso) e 12 percorsi di sei passi che attraversano più aree, per esempio «Decidere con poche informazioni». Ogni scheda ha la sezione «Come si collega», che porta al reticolo del modello.
- **Laboratorio Feynman** (ZO 2, `zo-src/gym-laboratori.js`): da ogni modello, «Mettilo alla prova» apre una spiegazione scritta con parole tue, come a qualcuno che non conosce l'argomento. Una lista di controlli segnala cosa manca (un esempio personale, il meccanismo, il limite, la decisione che cambieresti); la nota resta nel browser.
- **Tutor socratico** (ZO 2): fa domande una alla volta, costruite dai campi del modello, senza dare risposte; a fine dialogo il riepilogo va nel diario. Con «Con un'altra chat (ChatGPT)» prepara un testo da copiare in un'altra chat, senza invii automatici.
- **Percorso per chi parte da zero** (ZO 2, `#percorso`): sette giorni con i primi sette modelli essenziali, uno al giorno. La home lo propone finché non c'è ancora nessun progresso.
- **Le mie regole**: il manuale personale con tutte le regole «quando… mi chiedo…» scritte nelle lezioni; compaiono anche nei ripassi e nelle schede.
- **Sistemi** (ZO 2, `zo-src/gym-sistemi.js`, `#sistemi`): azioni piccole da ripetere ogni settimana, ognuna con la sua area (Salute, Soldi, Lavoro, Conoscenza, Sbagliare meno, Relazioni, Ordine, Altro), il suo obiettivo (il risultato che si vuole), un momento preciso, quante volte a settimana e una versione da due minuti per i giorni difficili. Si segnano giorno per giorno su una griglia della settimana o da Oggi. Il **check della sera** (`#sera`, circa 3 minuti) mette ogni giorno gli obiettivi contro i sistemi: per ogni sistema chiede «l'hai fatto?» e «ti sta avvicinando all'obiettivo?», poi cosa ha funzionato, cosa ha frenato e una sola cosa da cambiare domani. Dalle risposte degli ultimi 7 giorni ogni sistema ha uno stato: funziona, da cambiare (lo fai ma non ti avvicina), da rendere più facile (non riesci a farlo) o da guardare. La modifica decisa la sera ricompare il giorno dopo in Oggi e nel check del mattino; le risposte tornano nella revisione della domenica. Il **check del mattino** (`#mattino`) fa dieci domande da dieci modelli (Pareto, Compromessi, Inversione, Fallacia della pianificazione, Margine di sicurezza, Lavoro profondo, Colli di bottiglia, Inerzia, Secondo ordine, Rasoio di Hanlon) e mostra le risposte in Oggi. La **revisione settimanale** (`#revisione`) ha cinque passi in 30 minuti (conta, cosa ha funzionato, cosa si è inceppato, una sola modifica, prepara la settimana), un blocco mensile e lo storico dei numeri di ogni settimana. I sistemi restano anche quando si azzerano i progressi.
- **I miei obiettivi** (`zo-src/obiettivi.js`, `#obiettivi`): quattro obiettivi principali, Salute, Soldi, Conoscenza e Sbagliare meno. Per ognuno si scrive un traguardo concreto (un numero e una data); sotto ci sono i sistemi di quell'area con il loro stato della settimana, «Aggiungi un sistema» (il modulo si apre con l'area già scelta e le idee giuste in cima) e sei modelli utili. In Oggi una scheda mostra i quattro obiettivi, colorati secondo lo stato dei loro sistemi; la revisione della domenica rilegge i traguardi.
- **Tutor AI** (`zo-src/tutor.js`): il pulsante in basso a destra (in alto durante la sessione) apre una chat per qualsiasi dubbio: un modello non capito, come si usa una pagina, un consiglio sui propri obiettivi. Quando ZO è aperto come artifact su claude.ai risponde Claude con il tuo account (al primo uso chiede il permesso; niente chiavi e niente costi in più). Vede la pagina aperta, i progressi, i traguardi, i sistemi con il loro stato, l'ultimo check della sera e le ultime note del diario. Può proporre un sistema o un traguardo, che si salva solo premendo il pulsante; i nomi dei modelli e delle pagine nelle risposte diventano link. Fuori da claude.ai prepara un testo con la domanda e tutto il contesto, da copiare in una chat. La conversazione resta nel browser.
- **Serie di giorni** e **Padronanza** (in Progressi): studiati, ricordati, usati nella vita, padroneggiati.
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

I sorgenti sono in `zo-src/`: le schede in `zo-src/data/` (un file per area), l'elenco in `models.js`, l'app in `app.js`, l'Atlante visivo in `atlas-*.js` e `sim-*.js` (i diagrammi in `data/20-diagrammi.js` fino a `data/37-diagrammi.js`), la Palestra del ragionamento in `gym.js` (i casi in `data/18-casi-1.js`, `18-casi-2.js`, `18-casi-3.js` e `18-casi-4.js`), il Laboratorio Feynman e il Tutor socratico in `gym-laboratori.js`, i Sistemi con il check del mattino e la revisione settimanale in `gym-sistemi.js`, il Reticolo mentale in `reticolo.js` (i percorsi in `data/19-percorsi-1.js` e `data/19-percorsi-2.js`), I miei obiettivi in `obiettivi.js` e il Tutor AI in `tutor.js`.
Dopo una modifica, rigenera il file unico con `python3 zo-src/build.py`.

## Modificare l'app con un'altra intelligenza artificiale

`zo-app.zip` contiene i sorgenti, l'app pronta e `ISTRUZIONI-PER-AI.md`, che spiega struttura, formato delle schede, dati salvati e regole da rispettare, con un prompt pronto da incollare (per esempio in ChatGPT).

## Condividere ZO con un'altra AI

`zo-codice-per-ai.html` è ZO in versione leggera e funzionante (60 schede, tutto il codice delle funzioni, istruzioni in cima). Si rigenera con `node zo-src/versione-ai.js`.

## Diario dei Modelli Mentali (`diario.html`)

Un'app a parte, più semplice di ZO: sei sezioni attorno a un ciclo (capisci, applica, confronta, rifletti) e obiettivi giornalieri con un giudizio chiaro. ZO resta com'è.

- Sorgenti in `diario-src/`; si costruisce con `python3 diario-src/build.py` (servono Python e Node). `libreria.js` prende le 465 schede da `zo-src/`.
- `dati.js`: archivio (localStorage e, su claude.ai, database privato), livelli di padronanza, giudizio sugli obiettivi. `app.js`: pagine, esportazione, importazione anche da ZO. `mappa.js`: mappa delle connessioni. `tutor.js`: Chiedi a Claude. `avvio.js`: navigazione e pulsanti.
- `diario-codice-per-ai.html`: versione leggera (30 schede, istruzioni in cima) da dare a un’altra AI perché crei un’app simile.
- Giudizio di un obiettivo: ultimi 7 giorni, almeno 3 risposte. Fatto meno di metà delle volte: rendilo più piccolo. Utile almeno 6 volte su 10 fra quelle fatte: tienilo. Altrimenti: cambialo.
- Livelli: compreso (spiegato con parole proprie), applicato (una pratica con il risultato), interiorizzato (5 pratiche in 3 settimane diverse, ripasso riuscito 3 volte di fila e spiegazione scritta).
