# ZO – Istruzioni per chi modifica l'app (persona o intelligenza artificiale)

Questo file spiega com'è fatta ZO e come modificarla senza romperla.
Va letto per intero prima di toccare qualsiasi file.

## Cos'è ZO

ZO è un'app in italiano per imparare e usare i **modelli mentali**: 465 schede in tutto.
- **Offline.** Funziona senza internet e senza account.
- **Un solo file.** Tutta l'app sta in `zo.html`, che si apre in qualsiasi browser.
- **Dati salvati nel browser.** I progressi restano nel `localStorage`.

Il cuore dell'app è la **sessione guidata di oggi**: circa 10 minuti, una schermata alla volta.
1. **Ripasso.** Si richiamano a memoria i modelli già visti, a intervalli di 1, 3, 7, 14, 30 e 60 giorni.
2. **Lavoro sul modello in corso.** Una delle tre sessioni, a seconda del punto in cui si è arrivati:
   - **lezione**: prova a indovinare, una storia da ricordare, l'idea, esempi, segnali per riconoscerlo, verifica, la regola personale «quando… mi chiedo…»;
   - **pratica**: richiamo a memoria (con la storia come indizio), approfondimento, «quale modello?», applicazione a un caso vero;
   - **allenamento**.
3. **Missione.** Un compito da fare nella giornata, con un controllo la sera.

Le altre sezioni (la barra in basso) sono: Oggi, Flashcard, Biblioteca, Progressi, Opzioni.

## Regola d'oro: si modificano i sorgenti, non `zo.html`

`zo.html` è **generato**: non va modificato a mano.
1. Modifica i file nella cartella `zo-src/`.
2. Rigenera l'app:
   ```
   python3 zo-src/build.py
   ```
3. Lo script scrive il nuovo `zo.html` nella cartella principale e ne stampa la dimensione (circa 1,6 MB).
4. Consegna il nuovo `zo.html` aggiornato e anche i file di `zo-src/` che hai cambiato.

Lo script incolla in un unico file, in quest'ordine:
1. `head.html`;
2. `const LIB = [];`;
3. i file di `data/`, in ordine di numero iniziale;
4. `models.js`;
5. `app.js`;
6. `session.js`.

Tutto finisce in un unico `<script>`. Per questo:
- le variabili dichiarate in un file sono visibili negli altri;
- **l'avvio dell'app (`load(); route();`) deve restare in fondo a `session.js`**.

## I file

| File | Cosa contiene |
|---|---|
| `zo-src/head.html` | Titolo, **tutto il CSS** (colori chiari e scuri come variabili in `:root`), intestazione e barra di navigazione in basso. |
| `zo-src/models.js` | Le 9 aree (`CATS`, `SHORT`) e i primi 87 modelli (`RAW`: area, titolo, frase breve). |
| `zo-src/data/*.js` | Il **contenuto** di ogni scheda (vedi il formato più sotto). |
| `zo-src/data/15-livelli.js` | `LIVELLI`: quali titoli sono di uso frequente e quali rari. Tutti gli altri sono «meno frequenti». |
| `zo-src/data/17-plus.js` | `PLUS`: per ogni modello la storia da ricordare, su cosa si basa, un esercizio di trasferimento e i collegamenti con altri modelli (vedi più sotto). |
| `zo-src/data/16-usi.js` | `USI`: a cosa serve ogni modello. Chiavi: `p` produttività, `r` problemi, `d` decidere, `l` lavoro, `b` attività e strategia, `s` soldi, `e` persone, `c` comunicare, `i` imparare e abitudini, `v` benessere, `k` pensiero critico, `m` capire il mondo. |
| `zo-src/app.js` | Elenco dei modelli, dati salvati, percorso, ripasso, navigazione e le pagine Progressi, Biblioteca, Scheda del modello, Ripasso libero, Decisione, Flashcard, Diario, Opzioni. |
| `zo-src/session.js` | La **sessione guidata**, la pagina **Oggi** (`renderPlan`), la pagina **Le mie regole**, la padronanza e l'avvio dell'app. |
| `zo-src/build.py` | Lo script che genera `zo.html`. |
| `zo-src/*.md` | Appunti sulle fonti dei modelli. Non servono per far funzionare l'app. |

## Formato di una scheda (`data/*.js`)

Ogni file chiama `LIB.push({...}, {...}, ...)`. Ogni scheda ha questi campi:

| Campo | Contenuto |
|---|---|
| `t` | Titolo. Deve essere unico: l'app lo usa per riconoscere il modello. |
| `c` | Area (`rag`, `fis`, `evo`, `sis`, `qua`, `eco`, `com`, `lav`, `app`). Serve solo per i modelli che non sono in `RAW` in `models.js`. |
| `tg` | La «frase da ricordare», una riga. Stessa regola di `c`. |
| `d` | Difficoltà, da 1 a 3. |
| `sp` | Spiegazione breve (lettura Rapida). |
| `ap` | `[come funziona, come usarlo e i suoi limiti]`: due paragrafi. |
| `ri` | Esattamente 3 segnali per riconoscerlo: `[[segnale breve, spiegazione], …]`. |
| `es` | Esattamente 2 esempi di vita quotidiana: `[[ambito, racconto], …]`. |
| `ex` | Esattamente 3 esercizi o missioni (testo). |
| `q` | Esattamente 3 domande da farsi quando si decide. |
| `er` | L'errore da evitare, una frase. |
| `qz` | Esattamente 2 domande di quiz: `[domanda, [4 opzioni], indice della risposta giusta (da 0), spiegazione]`. |

**Il numero di elementi conta.** La sessione guidata usa `ri[0..2]`, `es[0..1]`, `ex[0..2]`, `q[0..2]`, `qz[0..1]` e `ap[0..1]`. Se manca un elemento, l'app si rompe.

**Per aggiungere un modello:**
1. Aggiungi la scheda completa in un file di `data/`, con `c` e `tg`.
2. Se serve, aggiungi il titolo in `15-livelli.js` (frequenti o rari) e in `16-usi.js` (almeno un uso).
3. Il numero «465» scritto nei testi si aggiorna da solo, perché il codice usa `MODELS.length`.

## Storie, basi e collegamenti (`data/17-plus.js`)

`PLUS` è un oggetto con una voce per ogni modello. La chiave è il **titolo esatto** del modello.

```
"Titolo del modello": {ev: "r", st: "La storia…", tr: "Nuovo ambito: …", l: [["Altro titolo", "s"], …]},
```

| Campo | Contenuto |
|---|---|
| `st` | La storia da ricordare: 35–75 parole, italiano semplice. La mostrano la scheda, la lezione e l'indizio del ripasso. |
| `ev` | Su cosa si basa: `m` matematica e logica, `s` scienza consolidata, `a` analogia dalla scienza, `r` ricerca solida, `d` ricerca discussa, `e` regola empirica, `p` strumento pratico, `f` saggezza e filosofia. Le frasi che spiegano ogni livello sono in `EV`, in `app.js`. |
| `tr` | Un esercizio di trasferimento in un ambito nuovo. Per ora non è mostrato: servirà alla Palestra. |
| `l` | Collegamenti con altri modelli: `s` si somiglia, `c` si combina, `o` fa da contrappeso. Valgono nei due sensi. Per ora non sono mostrati: serviranno al Reticolo. |

**Regole per le storie:**
- Fatti veri, con date e numeri controllati. Se un aneddoto è incerto, dillo («si racconta che…»).
- Non ripetere l'esempio o l'aneddoto già presenti nella scheda (`sp`, `ap`, `es`, `ex`), né la storia di un altro modello.
- Se la ricerca su cui si basa è stata messa in dubbio, usa `ev: "d"`.

## Dati salvati (da non rompere)

- **Dove.** Tutto è nella chiave `localStorage` `"zo-offline-v1"`, nell'oggetto `S`.
- **Identificativo dei modelli.** Lo `slug` del titolo, generato da `slugify(t)`.
- **Campi principali di `S`:**

| Campo | Contenuto |
|---|---|
| `order` | Ordine del percorso. |
| `ritmo` | 1, 2 o 3 modelli a settimana. |
| `current` | Il modello in corso. |
| `done` | Modelli completati. |
| `prog` | Quante sessioni sono state fatte per ogni modello. |
| `rev` | Ripasso: `{box, due, n}` per ogni modello. |
| `rules` | Regole personali: `{when, ask, es}`. |
| `day` | Stato di oggi: sessioni fatte, missioni, controllo serale. |
| `streak` | La serie di giorni. |
| `quiz`, `ex`, `fc`, `startedAt` | Quiz, esercizi, flashcard e date di inizio. |
| `journal` | Il diario. |
| `nome`, `introSeen` | Il nome dell'utente e se ha già visto la spiegazione iniziale. |

**Le regole:**
- Non rinominare la chiave e non cambiare il significato dei campi esistenti, altrimenti gli utenti perdono i progressi.
- Per un dato nuovo, aggiungi un campo nuovo a `S`.
- Se il nuovo campo è un oggetto, aggiungilo anche all'elenco in `normalize()`.
- **Cambiare un titolo** cambia il suo `slug` e fa perdere i progressi di quel modello. Evitalo, oppure aggiorna anche `LIVELLI`, `USI`, `ESSENTIAL` e `DECISIONS`, che usano i titoli.

## Regole di stile e di prodotto

1. **Semplice prima di tutto.** L'utente ha chiesto più volte un'app semplice:
   - poche cose per schermata;
   - testi brevi e chiari, in italiano corretto, con il «tu»;
   - niente parole tecniche.
2. **Deve restare offline e in un solo file.**
   - Niente librerie esterne, niente chiamate a internet, niente account.
   - L'unica cosa esterna è il font di Google; se manca, l'app funziona lo stesso.
3. **Deve funzionare sul telefono.**
   - Larghezza minima 360–400 px, nessuno scorrimento orizzontale.
   - Pulsanti grandi.
4. **Colori.**
   - Usa le variabili CSS già presenti (`--teal`, `--orange`, `--ink`, `--muted`, `--paper`, `--line`…).
   - Controlla che tutto si legga sia in modalità chiara sia in modalità scura.
5. **Codice.**
   - Mantieni lo stile esistente: JavaScript semplice, funzioni `renderXxx()` che scrivono l'HTML in `app.innerHTML`.
   - Scrivi in `esc(...)` ogni testo che viene dai dati o dall'utente.
6. **Pagine nuove.**
   - Ogni pagina ha un indirizzo con `#` (per esempio `#regole`), gestito in `route()`.
   - Per aggiungere una pagina, aggiungi un caso in `route()` e una funzione `renderNuovaPagina()`.
7. **Non toccare il metodo di studio senza motivo.** Richiamo a memoria, ripasso a intervalli, regola «quando… mi chiedo…» e missione sono la parte che fa funzionare l'apprendimento.

## Come controllare che funzioni

1. Esegui `python3 zo-src/build.py`.
   - Deve stampare `zo.html` e la dimensione, senza errori.
2. Se c'è Node.js, controlla la sintassi del JavaScript:
   ```
   python3 -c "import re;h=open('zo.html').read();open('/tmp/zo.js','w').write(re.search(r'<script>(.*)</script>',h,re.S).group(1))" && node --check /tmp/zo.js
   ```
3. Apri `zo.html` nel browser e prova:
   - la pagina Oggi;
   - **Inizia**, fino alla fine della sessione;
   - Biblioteca, una scheda (deve mostrare «La storia» e «Su cosa si basa»), Progressi, Le mie regole e Opzioni.
4. Apri la console del browser: non devono esserci errori, tranne quello del font se sei offline.

## Prompt pronto da incollare in ChatGPT

> Ti allego `zo-app.zip`: è la mia app ZO per imparare i modelli mentali. Prima leggi per intero `ISTRUZIONI-PER-AI.md` e seguilo. Modifica solo i file in `zo-src/`, poi esegui `python3 zo-src/build.py` per rigenerare `zo.html`. Non rompere i dati salvati e mantieni l'app semplice, in italiano e funzionante offline. Alla fine dammi da scaricare il nuovo `zo.html` e uno zip aggiornato di tutta la cartella, e spiegami in poche righe cosa hai cambiato.
>
> La modifica che voglio: **[scrivi qui cosa vuoi cambiare]**
