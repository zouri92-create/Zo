# ZO – Istruzioni per chi modifica l'app (persona o intelligenza artificiale)

Questo file spiega com'è fatta ZO e come modificarla senza romperla.
Va letto per intero prima di toccare qualsiasi file.

## Cos'è ZO

ZO è un'app in italiano per imparare e usare i **modelli mentali**: 465 schede in tutto.
- **Offline.** Funziona senza internet e senza account. L'unica eccezione è il tutor AI, che risponde solo quando l'app è aperta come artifact su claude.ai; altrove prepara un testo da copiare in una chat.
- **Un solo file.** Tutta l'app sta in `zo.html`, che si apre in qualsiasi browser.
- **Dati salvati nel browser.** I progressi restano nel `localStorage`.
- **Atlante visivo** (ZO 2): 465 diagrammi e 66 simulatori, in Biblioteca e nelle schede dei modelli. Vedi «Diagrammi e simulatori» più avanti.
- **Palestra del ragionamento** (ZO 2): 465 esercizi di trasferimento e 44 casi avanzati, dalla Biblioteca. Vedi «Palestra del ragionamento» più avanti.
- **Reticolo mentale** (ZO 2): 1.040 collegamenti tra i modelli e 12 percorsi di sei passi, dalla Biblioteca. Vedi «Reticolo mentale e percorsi» più avanti.
- **Laboratorio Feynman** (ZO 2, `gym-laboratori.js`): da ogni modello, «Mettilo alla prova» apre la spiegazione scritta con parole proprie e una lista di controlli. Vedi «Laboratori e percorso iniziale» più avanti.
- **Tutor socratico** (ZO 2): domande una alla volta, senza risposte date; modalità «Con un'altra chat (ChatGPT)» con testo da copiare. Vedi «Laboratori e percorso iniziale» più avanti.
- **Percorso per chi parte da zero** (ZO 2, `#percorso`): sette giorni con i primi sette modelli essenziali. Vedi «Laboratori e percorso iniziale» più avanti.
- **Sistemi** (ZO 2, `gym-sistemi.js`, `#sistemi`): sistemi personali con il loro obiettivo e la griglia della settimana, il check del mattino, il check della sera (obiettivi contro sistemi) e la revisione settimanale con lo storico dei numeri. Vedi «Sistemi, check del mattino e revisione settimanale» più avanti.
- **I miei obiettivi** (`obiettivi.js`, `#obiettivi`): i quattro obiettivi principali (Salute, Soldi, Conoscenza, Sbagliare meno), ognuno con il suo traguardo, i suoi sistemi e sei modelli. Vedi «I miei obiettivi» più avanti.
- **Tutor AI** (`tutor.js`): una chat per qualsiasi domanda sull'app, sui modelli e sui propri obiettivi. Vedi «Tutor AI» più avanti.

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
3. Lo script scrive il nuovo `zo.html` nella cartella principale e ne stampa la dimensione (circa 2,1 MB).
4. Consegna il nuovo `zo.html` aggiornato e anche i file di `zo-src/` che hai cambiato.

Lo script incolla in un unico file, in quest'ordine:
1. `head.html`;
2. `const LIB = [];`;
3. i file di `data/`, in ordine di numero iniziale;
4. `models.js`;
5. `app.js`;
6. `atlas-*.js` e `sim-*.js` (l'Atlante visivo);
7. `gym*.js` (la Palestra del ragionamento, il Laboratorio Feynman, il Tutor socratico e i Sistemi);
8. `reticolo*.js` (il Reticolo mentale);
9. `obiettivi*.js` (I miei obiettivi);
10. `tutor*.js` (il Tutor AI);
11. `session.js`.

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
| `zo-src/data/20-diagrammi.js` … `zo-src/data/37-diagrammi.js` | `DIAG`: i diagrammi dell'Atlante, uno per modello (vedi «Diagrammi e simulatori»). |
| `zo-src/atlas-1.js` | Aiuti per il disegno (testo, scatole, frecce) e le forme più semplici (`DG.ciclo`, `DG.flusso`, …). |
| `zo-src/atlas-2.js` | Le altre forme (`DG.curva`, `DG.albero`, `DG.rete`, …) e `diagramSVG`, che disegna un diagramma. |
| `zo-src/atlas-3.js` | La pagina Atlante visivo (`renderAtlas`), e il diagramma e il simulatore nella scheda del modello. |
| `zo-src/sim-1.js` … `zo-src/sim-7.js` | `SIMS`: i 66 simulatori (comandi, testo e calcolo). Ogni file è una parte per tema, indicata nella prima riga del file. |
| `zo-src/data/18-casi-1.js` … `18-casi-4.js` | `CASI`: i 44 casi della Palestra del ragionamento (vedi più sotto). |
| `zo-src/gym.js` | La Palestra del ragionamento (`renderGym`): esercizi, casi e i progressi in `S.pal`. |
| `zo-src/gym-laboratori.js` | Il percorso per chi parte da zero, il Laboratorio Feynman e il Tutor socratico (vedi «Laboratori e percorso iniziale»). |
| `zo-src/gym-sistemi.js` | I Sistemi, il check del mattino, il check della sera e la revisione settimanale, salvati in `S.sys` (vedi «Sistemi, check del mattino e revisione settimanale»). |
| `zo-src/data/19-percorsi-1.js`, `zo-src/data/19-percorsi-2.js` | `PERCORSI`: i 12 percorsi del Reticolo mentale, ognuno con 6 passi (vedi «Reticolo mentale e percorsi»). |
| `zo-src/reticolo.js` | Il Reticolo mentale (`renderReticolo`): percorsi, collegamenti di ogni modello e ricerca. Costruisce `RET` dai collegamenti di `PLUS`. |
| `zo-src/obiettivi.js` | I quattro obiettivi principali (`OBJ`), la pagina `#obiettivi`, la scheda in Oggi e i traguardi nella revisione, salvati in `S.obj` (vedi «I miei obiettivi»). |
| `zo-src/tutor.js` | Il Tutor AI: il pulsante, il pannello della chat, il contesto mandato a Claude e le proposte (vedi «Tutor AI»). |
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
4. Se serve anche un diagramma o un simulatore, vedi «Diagrammi e simulatori».

## Storie, basi e collegamenti (`data/17-plus.js`)

`PLUS` è un oggetto con una voce per ogni modello. La chiave è il **titolo esatto** del modello.

```
"Titolo del modello": {ev: "r", st: "La storia…", tr: "Nuovo ambito: …", l: [["Altro titolo", "s"], …]},
```

| Campo | Contenuto |
|---|---|
| `st` | La storia da ricordare: 35–75 parole, italiano semplice. La mostrano la scheda, la lezione e l'indizio del ripasso. |
| `ev` | Su cosa si basa: `m` matematica e logica, `s` scienza consolidata, `a` analogia dalla scienza, `r` ricerca solida, `d` ricerca discussa, `e` regola empirica, `p` strumento pratico, `f` saggezza e filosofia. Le frasi che spiegano ogni livello sono in `EV`, in `app.js`. |
| `tr` | Un esercizio di trasferimento in un ambito nuovo. Lo mostra la Palestra del ragionamento, uno alla volta (vedi più sotto). |
| `l` | Collegamenti con altri modelli: `s` si somiglia, `c` si combina, `o` fa da contrappeso. Valgono nei due sensi. Sono mostrati nel Reticolo mentale (vedi più sotto). |

**Regole per le storie:**
- Fatti veri, con date e numeri controllati. Se un aneddoto è incerto, dillo («si racconta che…»).
- Non ripetere l'esempio o l'aneddoto già presenti nella scheda (`sp`, `ap`, `es`, `ex`), né la storia di un altro modello.
- Se la ricerca su cui si basa è stata messa in dubbio, usa `ev: "d"`.

## Diagrammi e simulatori (Atlante visivo)

Ogni modello ha un **diagramma** nell'Atlante; per molti c'è anche un **simulatore**. Il simulatore non è obbligatorio: un modello può averne uno o nessuno.

**Diagramma.** Una riga in uno dei file da `zo-src/data/20-diagrammi.js` a `zo-src/data/37-diagrammi.js`:
```
DIAG.push(["Titolo esatto del modello", "forma", ["etichetta", "etichetta", "…"]]);
```
Le forme sono in `atlas-1.js` e `atlas-2.js`. Ecco come si leggono le etichette:

| Forma | Etichette |
|---|---|
| `ciclo` | passi in tondo; il primo è evidenziato |
| `flusso` | passi in sequenza: in riga fino a 3, a serpente con 4, in colonna da 5 |
| `scala` | gradini: l'ultimo è il più alto; etichette brevi, una o due parole |
| `imbuto` | livelli dal più largo al più stretto; il centrale è evidenziato |
| `piramide` | il messaggio in cima, le ragioni sotto |
| `matrice` | le 4 caselle (alto-sinistra, alto-destra, basso-sinistra, basso-destra), poi l'asse x e l'asse y |
| `bersaglio` | il centro, poi le fasce verso l'esterno; ogni etichetta è collegata al suo anello |
| `contrasto` | due lati a confronto, poi un legame facoltativo: se è breve («≠») va al centro, altrimenti sotto |
| `venn` | solo a sinistra, solo a destra, al centro (facoltativa) |
| `centro` | l'elemento al centro, poi quelli intorno |
| `curva` | prima il tipo di curva (`campana`, `coda`, `perdita`, `barriera`, `equilibrio`, `salita`, `kano`, `antifragile`); le altre etichette sono annotazioni, o la legenda se le curve sono più di una |
| `linea` | punti su una retta; l'ultimo è evidenziato |
| `colonne` | una colonna per stato, per esempio «Da fare», «In corso», «Fatto» |
| `albero` | la radice, poi le sue parti |
| `triangolo` | tre vertici: in alto, in basso a sinistra, in basso a destra |
| `elenco` | righe numerate, una per punto |
| `strati` | livelli sovrapposti dall'alto in basso |
| `formula` | la formula, poi le sue parti |
| `T` | la barra in alto (ampiezza), poi il gambo (profondità) |
| `rete` | tutti gli elementi, ciascuno collegato agli altri |

**Simulatore.** Una voce in uno dei file da `zo-src/sim-1.js` a `zo-src/sim-7.js` (per tema, come indicato nella prima riga di ciascun file):
```
SIMS.push({
  id: "nome-unico", m: "Titolo esatto del modello", t: "Titolo del simulatore",
  intro: "Due righe su cosa si muove.",
  ctl: [{ k: "r", l: "Tasso annuo", min: 1, max: 15, step: 1, v: 7, fmt: (v) => v + "%" }],
  run: ({ r }) => simChart(…) + simStats(…)
});
```
- `ctl`: di solito 1 o 2 cursori. `k` è il nome con cui il valore arriva a `run`, `v` il valore iniziale, `fmt` come si scrive.
- `run(valori, stato)` restituisce HTML: `simChart` per i grafici, `simBars` per le barre, `simStats` per i numeri; `fmtN`, `fmtP` ed `fmtE` formattano le cifre.
- Se il risultato dipende dal caso, metti `rand: true`: compare il pulsante «Nuova simulazione» e il generatore usa `seeded(stato.seed * 7919 + 13)`, come in «Regressione verso la media». Così il risultato non cambia a ogni movimento del cursore.

**Regole:**
- `DIAG` e `SIMS` si leggono quando si apre una pagina, non all'avvio: l'ordine dei file non conta. Non usarli in variabili di primo livello in `app.js` o `models.js`.
- Il titolo in `DIAG` e in `m` deve essere quello esatto della scheda, altrimenti il diagramma o il simulatore non compare. L'`id` di ogni simulatore deve essere unico.
- I numeri «465 diagrammi» e «66 simulatori» nelle pagine si aggiornano da soli.
- Le etichette devono stare nei riquadri, anche a 390 px: in `piramide` e `colonne` al massimo due righe; in `centro` e `ciclo` al massimo tre; in `flusso` in colonna (da 5 passi) una riga, massimo 40 caratteri.

## Palestra del ragionamento (esercizi e casi)

Si apre dalla Biblioteca (`#palestra`, `renderGym` in `zo-src/gym.js`). Ha due schede, scelte con i pulsanti in alto:

- **Esercizi** (465): uno alla volta, nello stesso ordine ogni volta. Il testo è il campo `tr` di `PLUS` (`data/17-plus.js`). L'utente scrive una risposta libera, che non viene salvata; «Mostra il modello» rivela titolo, `tag` e `sp`; poi «L'ho capito» (segna il modello in `S.pal.ex`) o «Non ancora, avanti».
- **Casi** (44): ogni caso è una voce in `zo-src/data/18-casi-1.js` … `18-casi-4.js`, con questa forma:

```
CASI.push({ id: "c45", t: "Titolo", st: "La situazione…", q: ["Domanda 1?", "Domanda 2?"], m: ["Titolo esatto di un modello", "Un altro"], sol: "Primo paragrafo.\n\nSecondo paragrafo." });
```

| Campo | Contenuto |
|---|---|
| `id` | Unico, per esempio `"c45"`. |
| `t` | Il titolo del caso. |
| `st` | La situazione, in tono narrativo: 55–90 parole circa, italiano semplice. |
| `q` | Due o tre domande per chi legge. |
| `m` | Da 2 a 4 titoli di modelli, **esatti** (come in `BY_T`). Un titolo sbagliato fa sparire il link. |
| `sol` | Lo svolgimento passo per passo, con i numeri: almeno cinque paragrafi separati da una riga vuota (`\n\n`). Ogni paragrafo è un passo («Passo 1 – …»), l'ultimo è la «Conclusione». Mostra come si applicano i modelli e i calcoli, senza una sola risposta giusta. |

**Regole:**
- Ogni caso è **inventato**, e la pagina lo dichiara («Caso inventato»). Non attribuire situazioni a persone reali.
- `S.pal` contiene `i` (esercizio in corso), `ex` (modelli segnati come capiti) e `cs` (casi letti). `pal` è nell'elenco di `normalize()`.
- Le risposte scritte negli esercizi non vengono salvate.

## Reticolo mentale e percorsi

Si apre dalla Biblioteca (`#reticolo`) oppure dalla scheda di un modello: la sezione «Come si collega» porta a `#r-<slug>`. `renderReticolo` in `zo-src/reticolo.js` ha due schede, scelte con i pulsanti in alto:

- **Percorsi** (12): sei modelli di aree diverse, in ordine, ciascuno con la ragione del passo. Ogni percorso ha un'introduzione e una domanda finale. Il testo è in `zo-src/data/19-percorsi-1.js` e `zo-src/data/19-percorsi-2.js`.
- **Legami**: il modello al centro, con i suoi collegamenti raggruppati per relazione («Si somiglia a», «Si combina con», «Fa da contrappeso a»). Una ricerca trova un modello; toccando un collegamento il centro si sposta.

I collegamenti vengono dal campo `l` di `PLUS` (vedi «Storie, basi e collegamenti»). Ogni collegamento compare due volte in `PLUS`, una per modello. `reticolo.js` li unisce all'avvio in `RET`, nei due sensi: se A è collegato a B, B è collegato ad A. Il numero che la pagina mostra è quello delle coppie. Il Reticolo non salva nessun dato.

Formato di un percorso:

```
PERCORSI.push({
  id: "p13", t: "Titolo del percorso", intro: "Una frase sul tema.", fine: "Una domanda finale.",
  s: [{ m: "Titolo esatto di un modello", why: "Perché questo passo viene qui." }, …]
});
```

**Regole:**
- Ogni percorso ha **6 passi**, senza modelli ripetuti, e tocca **almeno 3 aree** diverse.
- Ogni `m` è il **titolo esatto** di un modello (come in `BY_T`). Un titolo sbagliato fa sparire quel passo dalla pagina: controllalo nel browser (vedi «Come controllare che funzioni»).
- Un passo può non avere legami con gli altri passi del suo percorso: in quel caso la riga «Legami nel percorso» non compare.

## Laboratori e percorso iniziale

Tutto è in `zo-src/gym-laboratori.js`, offline.

- **Laboratorio Feynman** (`#feynman` per scegliere il modello, `#fey-<slug>` per aprirlo; `renderFeynman`): spiegazione scritta per un modello, più i controlli (`FEY_CHECKS`). Salva in `S.fey[slug]`.
- **Tutor socratico** (`#tutor`, `#tut-<slug>`; `renderTutor`, `drawTutor`): una domanda alla volta, costruite dai campi del modello (`tutorQuestions`); nessuna risposta è data. A fine dialogo il riepilogo va nel diario come nota. La modalità «Con un'altra chat (ChatGPT)» prepara il testo da copiare (`tutorPrompt`), senza chiamate esterne.
- **Percorso iniziale** (`#percorso`; `renderPercorso`): i primi sette modelli di `ESSENTIAL`, uno al giorno (`PERCORSO_GIORNI = 7`). La home lo propone finché non c'è progresso (`noProgress()`).

## Sistemi, check del mattino e revisione settimanale

Tutto è in `zo-src/gym-sistemi.js`, offline. I dati sono in `S.sys` (vedi «Dati salvati»): `sysRec()` li ripara se mancano o sono rovinati, ed è chiamata da `normalize()`.

- **I miei sistemi** (`#sistemi`; `renderSistemi`): un sistema ha un obiettivo, cioè il risultato che si vuole (`obiettivo`), e un'azione piccola con un momento preciso (`cosa`, `quando`), quante volte a settimana (`volte`, da 1 a 7) e una versione da due minuti per i giorni difficili (`mini`). Il vecchio campo «Perché lo fai» (`perche`) non si mostra più: per i sistemi scritti prima fa da obiettivo iniziale (`sysFix`). Nella scheda di ogni sistema ci sono l'obiettivo, la griglia, sotto la griglia la linea delle risposte della sera (`sysVersoRow`: verde ti avvicina, arancio così così, rosso no) e lo stato (`sysDiag`). Sulla griglia della settimana, da lunedì a domenica, si tocca un giorno per segnarlo (`sysToggle`); i giorni futuri e quelli prima della creazione (`creato`) non si possono segnare. Se un sistema quotidiano è saltato ieri, compare l'avviso «Mai saltare due volte di fila» (`sysWarn`). Al massimo `SYS_MAX = 10` sistemi attivi; quelli in pausa (`on: false`) escono da Oggi ma tengono i giorni segnati.
- **Aree** (`SYS_AREE`): Salute, Soldi, Lavoro, Conoscenza, Sbagliare meno, Relazioni, Ordine, Altro. Le prime cinque portano ai quattro obiettivi principali (Soldi e Lavoro vanno entrambe a «Soldi»). La vecchia area «Mente» diventa «Conoscenza» (`sysFix`).
- **Aggiungi o modifica** (`#sis-nuovo`, `#sis-<id>`; `renderSisForm`): 15 idee pronte (`SYS_IDEE`), ognuna con il suo obiettivo. `#sis-nuovo~<obiettivo>` (per esempio `#sis-nuovo~soldi`, da «I miei obiettivi») apre il modulo con l'area già scelta, l'obiettivo preso dal traguardo e le idee di quell'obiettivo in cima. Quattro idee si segnano da sole (`auto`): «Il check del mattino» quando si salva il check, «Il check della sera» quando si salva quello della sera (e non viene chiesto nel check stesso), «La revisione della settimana» quando si salva la revisione, «La sessione di ZO» alla fine della sessione guidata (`sysAuto`, chiamata anche da `finishSession` in `session.js`). Eliminare un sistema cancella i suoi giorni segnati; le revisioni salvate tengono i loro numeri.
- **Check del mattino** (`#mattino`; `renderMattino`): dieci domande in quattro passi (`SYS_MATTINO`), ognuna con il collegamento al suo modello, e quattro campi: le cose che contano, a cosa dico di no, il blocco di lavoro profondo, il primo passo. I campi si salvano mentre si scrive; «Salva il check» li segna come fatti e Oggi li mostra nella scheda «Oggi conta». Il promemoria in Oggi compare fino alle 15 (`SYS_MATTINO_FINO`) e si può nascondere (`nascondi`). Si tengono gli ultimi 90 giorni. Se la sera prima si è decisa una modifica, compare in alto.
- **Check della sera** (`#sera`; `renderSera`): obiettivi contro sistemi, ogni giorno. Per ogni sistema (`sysSeraList`) due domande: «l'hai fatto?» (Sì, Versione da 2 minuti, No, e «Non toccava» per chi non è quotidiano: `SYS_FATTO`) e «ti sta avvicinando all'obiettivo?» (Sì, Così così, No: `SYS_VERSO`). Poi tre domande sulla giornata con il loro modello (`SYS_SERA_DOM`: Pareto, I cinque perché, Test A/B). «Fatto» ha una sola fonte, `log`: la risposta lo aggiorna (`sysFatto` legge entrambi). Se un sistema non ha obiettivo, il campo per scriverlo compare lì. Per salvare servono le due risposte di ogni sistema. Lo stato (`sysDiag`) guarda gli ultimi 7 giorni, solo quelli di cui si sa qualcosa: non lo fai (almeno due «no», e meno della metà delle volte previste) → «Da rendere più facile»; lo fai ma non ti avvicina (tre «no» di fila, o almeno due «no» e non meno dei «sì») → «Da cambiare»; almeno due «sì» e più dei «no» → «Funziona»; altrimenti «Da guardare». Si apre su oggi; fino a mezzogiorno (`SYS_SERA_IERI_FINO`) su ieri, se ieri sera mancava. In Oggi il promemoria compare dalle 17 (`SYS_SERA_DA`), o la mattina per quello di ieri, e si può nascondere (`nascondiSera`); dopo il salvataggio c'è il riepilogo con i sistemi da cambiare e la modifica per domani, che il giorno dopo ricompare nei sistemi di oggi e nel check del mattino. Si tengono gli ultimi 120 giorni.
- **Revisione settimanale** (`#revisione`; `renderRevisione`): cinque passi (conta, cosa ha funzionato, cosa si è inceppato, cambia una sola cosa, prepara la settimana), un blocco mensile aperto nella prima revisione del mese e lo storico (`sysHistRow`). Riprende le risposte delle sere: quanti check della sera sono stati fatti, cosa ha funzionato e cosa ha frenato giorno per giorno («Dalle tue sere»), e i sistemi che «lo fai, ma non ti avvicina». Si sceglie tra la settimana scorsa e questa; da lunedì a mercoledì si apre la scorsa, se non è ancora fatta. Il sistema «saltato più spesso» tiene conto dei giorni già passati (`sysGap`). «Salva la revisione» fotografa i numeri (`sysSnap`); se poi si segna un giorno di quella settimana, la foto si aggiorna da sola. Se la revisione precedente aveva una modifica decisa, la nuova chiede se ha funzionato (`esito`).
- **In Oggi e in Progressi** (`sysMattinoCard`, `sysTodayCard`, `sysSeraCard`, `sysRevCard`, chiamate da `renderPlan`; `sysProgressHTML`, chiamata da `renderProgress`): il check del mattino oppure «Oggi conta», i sistemi di oggi da segnare, il check della sera oppure il suo riepilogo, il promemoria della revisione la domenica (o da lunedì a mercoledì, se manca quella della settimana scorsa), la sezione «Sistemi» in Progressi.
- **Date**: settimane da lunedì a domenica, con date locali e non UTC (`sysDate`, `sysIso`, `sysPlus`, `sysMonday`). I testi scrivono «dall'8», «l'11» e «1°» (`sysPrep`, `sysRange`).

## I miei obiettivi

Tutto è in `zo-src/obiettivi.js`, offline. I traguardi sono in `S.obj`: `objRec()` li ripara ed è chiamata da `normalize()`.

- **I quattro obiettivi** (`OBJ`): `salute` (Stare in salute, area Salute), `soldi` (Fare più soldi, aree Soldi e Lavoro), `conoscenza` (Conoscenza con i modelli mentali, area Conoscenza), `decisioni` (Sbagliare meno, area Sbagliare meno). Ognuno ha una frase sul perché conta, un esempio di traguardo e sei modelli (titoli esatti: se un titolo cambia, aggiornalo anche qui).
- **La pagina** (`#obiettivi`; `renderObiettivi`): per ogni obiettivo il traguardo scritto con parole proprie (al massimo 200 caratteri, salvato mentre si scrive; svuotato, si cancella), i sistemi attivi delle sue aree con lo stato e i conti della settimana, «Aggiungi un sistema» (`#sis-nuovo~<obiettivo>`), «Chiedi al tutor» e i sei modelli. In fondo come si scrive un buon traguardo e obiettivi contro sistemi.
- **Lo stato di un obiettivo** (`objStato`): il peggiore tra quelli dei suoi sistemi (da cambiare, poi da rendere più facile, poi funziona, poi da guardare); «vuoto» se non ha sistemi.
- **In Oggi** (`objCard`, chiamata da `renderPlan` dopo la sessione): i quattro obiettivi con il traguardo e un colore per lo stato. **Nella revisione** (`objRevHTML`, nel quinto passo): i traguardi da rileggere.

## Tutor AI

Tutto è in `zo-src/tutor.js`. Il pulsante è in basso a destra; durante la sessione è in alto a destra (`aiTopBtn`). Ogni elemento con `data-ai` apre il pannello; con `data-ai-ask` porta una domanda e con `data-ai-send` la manda subito (in Oggi, nelle schede dei modelli, in «I miei obiettivi» e nel Tutor socratico).

- **Chi risponde.** Quando ZO è aperto come artifact su claude.ai e l'artifact dichiara la capacità `sample` (`capabilities: {sample: {}}`), risponde Claude con l'account claude.ai di chi usa l'app: `await window.claude.use("sample")`. La prima domanda fa comparire la richiesta di permesso. Non servono chiavi e non ci sono costi oltre al piano Claude di chi usa l'app. Senza `window.claude` (il file aperto dal browser) o con il permesso negato, il tutor passa alla **modalità copia**: prepara un testo con la domanda e tutto il contesto, da incollare in una chat.
- **Cosa riceve Claude a ogni domanda** (`aiInput`): un primo turno con le regole (`aiRules`: italiano semplice, il «tu», risposte brevi, nessuna forma al maschile o al femminile per chi scrive, consigli concreti, prudenza su salute e soldi), la mappa dell'app (`aiMappa`), l'elenco dei 465 titoli (`aiIndex`), i dati di chi usa l'app (`aiUserCtx`: nome, progressi, traguardi, sistemi con stato e conti, ultimo check della sera, ultime tre note del diario) e la pagina aperta (`aiPageCtx`: per una scheda tutta la scheda, altrimenti il testo visibile). Poi gli ultimi `AI_SEND = 12` messaggi. In tutto circa 20 KB, ben sotto il limite di 256 KiB.
- **Strumenti** (solo se `sample.limits()` li offre): `leggi_modello` (la scheda completa di un modello), `proponi_sistema` e `proponi_traguardo`. Le proposte compaiono come schede con un pulsante e **si salvano solo se si preme** (`aiApply`, che rispetta `SYS_MAX`). Con gli strumenti l'opzione `cache` si omette; senza, è `cache: false`.
- **Risposte sicure** (`aiMd`): tutto passa da `esc()`; poi si riconoscono solo paragrafi, elenchi, `**grassetto**` e `[[Nome]]`, che diventa un link a un modello o a una pagina di ZO. Mai link esterni, mai HTML della risposta.
- **Errori**: si fermano con «Ferma»; `not_granted` e gli altri errori permanenti passano alla modalità copia; `rate_limited`, `refused` e simili rimettono la domanda nel campo; `upstream_error` tiene il pezzo arrivato e offre «Riprova». Il tutor non riprova mai da solo.
- **Conversazione**: nel `localStorage`, chiave `"zo-tutor-v1"` (al massimo `AI_KEEP = 40` messaggi), separata dai dati di `S`. «Nuova» la cancella.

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
| `pal` | Palestra del ragionamento: `i` (esercizio in corso), `ex` (modelli capiti), `cs` (casi letti). |
| `fey` | Laboratorio Feynman: la spiegazione scritta per modello e i controlli spuntati (`checks`). |
| `obj` | I traguardi dei quattro obiettivi: `salute`, `soldi`, `conoscenza`, `decisioni` → `{t, ora}` (testo e data). «Azzera i progressi» non lo tocca. |
| `sys` | Sistemi: `list` (i sistemi, con `id`, `area`, `obiettivo`, `cosa`, `quando`, `mini`, `perche`, `volte`, `on`, `creato`, `auto`), `log` (giorno → sistemi fatti), `mattino` (giorno → risposte del check del mattino), `sera` (giorno → check della sera: `r` con `f` e `v` per ogni sistema, `bene`, `blocco`, `domani`, `fatto`, `ora`), `rev` (lunedì della settimana → revisione con `conti`, `tot`, `max`, le risposte e la `data` del salvataggio), `nascondi`, `nascondiSera`. «Azzera i progressi» non lo tocca. |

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
   - Il tutor AI usa Claude solo attraverso `window.claude` quando l'app è un artifact su claude.ai; fuori da lì deve restare la modalità copia, senza chiamate a internet.
3. **Deve funzionare sul telefono.**
   - Larghezza minima 360–400 px, nessuno scorrimento orizzontale.
   - Pulsanti grandi.
4. **Colori.**
   - Il design è quello della guida tascabile: schede bianche su fondo verde chiaro, accenti verde petrolio e arancio, titoli con grazie (Newsreader) e testo in Figtree.
   - Usa le variabili CSS già presenti (`--teal`, `--orange`, `--ink`, `--muted`, `--paper`, `--line`, `--ok`, `--bad`…).
   - `zo-bianco-nero.html` è una versione con un altro design (bianco e nero, un colore per area): non ha sorgenti separati in `zo-src/`; se serve, quei sorgenti sono nel commit 49c6028.
   - Controlla che tutto si legga sia in modalità chiara sia in modalità scura.
5. **Codice.**
   - Mantieni lo stile esistente: JavaScript semplice, funzioni `renderXxx()` che scrivono l'HTML in `app.innerHTML`.
   - Scrivi in `esc(...)` ogni testo che viene dai dati o dall'utente.
6. **Pagine nuove.**
   - Ogni pagina ha un indirizzo con `#` (per esempio `#regole`, `#percorso`, `#sistemi`, `#fey-<slug>`, `#tut-<slug>`, `#sis-<id>`), gestito in `route()`.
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
   - Biblioteca → Atlante visivo: il conteggio deve dire «465 diagrammi» e «66 simulatori», senza errori. Apri una scheda con simulatore (per esempio «Crescita composta») e muovi i cursori al minimo e al massimo: non deve comparire NaN, Infinity o undefined.
   - Biblioteca → Palestra del ragionamento: un esercizio, «Mostra il modello», «L'ho capito» (il contatore sale e resta dopo un ricaricamento). Poi Casi: apri un caso, «Mostra come ragionare», e prova un link ai modelli.
   - Biblioteca → Reticolo mentale: apri un percorso e controlla i sei passi; poi «Legami»: cerca «cerchio», apri un risultato e cambia centro con un collegamento.
   - Oggi → la scheda «I miei obiettivi»: scrivi un traguardo, ricarica e controlla che resti; «Aggiungi un sistema» deve aprire il modulo con l'area già scelta e, dopo il salvataggio, il sistema compare sotto il suo obiettivo.
   - Il pulsante del tutor (in basso a destra): senza claude.ai deve dire «Copia per la chat» e preparare un testo con la domanda, i traguardi e la pagina aperta.
   - Oggi → «I miei sistemi»: aggiungi un sistema da un'idea e segna un giorno sulla griglia; apri il check del mattino e salvalo (in Oggi compare «Oggi conta»); apri il check della sera, rispondi per ogni sistema e salvalo (in Oggi compare il riepilogo); poi apri la revisione, salvala e controlla che compaia nello storico.
4. Apri la console del browser: non devono esserci errori, tranne quello del font se sei offline.

## Prompt pronto da incollare in ChatGPT

> Ti allego `zo-app.zip`: è la mia app ZO per imparare i modelli mentali. Prima leggi per intero `ISTRUZIONI-PER-AI.md` e seguilo. Modifica solo i file in `zo-src/`, poi esegui `python3 zo-src/build.py` per rigenerare `zo.html`. Non rompere i dati salvati e mantieni l'app semplice, in italiano e funzionante offline. Alla fine dammi da scaricare il nuovo `zo.html` e uno zip aggiornato di tutta la cartella, e spiegami in poche righe cosa hai cambiato.
>
> La modifica che voglio: **[scrivi qui cosa vuoi cambiare]**
