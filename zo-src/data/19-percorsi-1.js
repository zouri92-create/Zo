/* Reticolo mentale, percorsi (1 di 2): sei modelli di aree diverse, in ordine, con la ragione di ogni passo. */
const PERCORSI = [];
PERCORSI.push({
  id: "p01", t: "Decidere con poche informazioni",
  intro: "Quando non sai abbastanza, decidere bene vuol dire sapere quanto sai e quanto puoi perdere.",
  fine: "Pensa all'ultima decisione importante che hai preso. Quale di questi passi hai saltato, e che cosa sarebbe cambiato se l'avessi fatto?",
  s: [
    { m: "Il cerchio di competenza", why: "Il primo passo è capire dove finisce ciò che sai davvero. Fuori da quel cerchio, ogni scelta è un'ipotesi." },
    { m: "L'eccesso di fiducia", why: "Quando ci sentiamo sicuri, smettiamo di cercare alternative. Riconoscere questo rischio è il modo più rapido per fermarsi a riflettere." },
    { m: "Il pensiero probabilistico", why: "Invece di chiedersi se una cosa accadrà, ci si chiede con quale probabilità. È il contrappeso naturale alla fiducia cieca." },
    { m: "Rischio e incertezza", why: "Distinguere ciò che si può misurare da ciò che non si può misurare cambia il modo di decidere e quanto margine lasciare." },
    { m: "Il valore atteso", why: "Moltiplicare ogni esito per la sua probabilità permette di confrontare opzioni diverse con un solo numero, senza fidarsi dell'istinto." },
    { m: "Analisi costi-benefici", why: "Mettere in fila costi e benefici, anche quelli difficili da misurare, rende la scelta visibile e discutibile con gli altri." }
  ]
});
PERCORSI.push({
  id: "p02", t: "Il raro che conta di più",
  intro: "Gli eventi rari e gravi pesano più di quanto sembri. Questo percorso mostra come proteggersi senza smettere di muoversi.",
  fine: "Quale rischio raro, nel tuo lavoro o nella tua vita, non hai mai preso sul serio? Che margine potresti costruire già questa settimana?",
  s: [
    { m: "Il cigno nero", why: "Un evento raro e imprevisto può cambiare tutto. Non si può prevedere con precisione, ma si può preparare il terreno." },
    { m: "Margine di sicurezza", why: "Lasciare spazio tra ciò che serve e ciò che si ha è il modo più semplice per assorbire un colpo senza cadere." },
    { m: "L'antifragilità", why: "Alcuni sistemi non si limitano a resistere agli scossoni: ne ricavano forza. Il margine da solo non basta, serve anche imparare." },
    { m: "Il modello del formaggio svizzero", why: "Ogni difesa ha dei buchi. Se ne mettono molte in fila, è raro che i buchi si allineino tutti nello stesso punto." },
    { m: "Reazione a catena ed effetto domino", why: "Quando i buchi si allineano, un problema piccolo può diventare un disastro. Capire come si propaga è il passo successivo." },
    { m: "Il pensiero di secondo ordine", why: "Prima di agire, chiedersi «e poi?», e ancora «e poi?», mostra le conseguenze che il primo effetto nasconde." }
  ]
});
PERCORSI.push({
  id: "p03", t: "Lo stesso schema in campi diversi",
  intro: "Crescita, retroazione ed equilibrio compaiono in economia, biologia e tecnologia. Riconoscere lo schema permette di usare in un campo ciò che hai capito in un altro.",
  fine: "Dove vedi oggi lo stesso schema di crescita o di cambiamento? Che cosa ti insegna, da un altro campo, su come va gestito?",
  s: [
    { m: "Crescita composta", why: "Un guadagno che si reinveste cresce più in fretta di quanto sembri. È lo schema più semplice da vedere, quello dei soldi." },
    { m: "La legge di Moore", why: "Anche la tecnologia ha seguito per anni una crescita che si ripete a intervalli regolari: lo stesso schema, in un altro campo." },
    { m: "Circuiti di retroazione", why: "Quando l'uscita torna in ingresso, il sistema si autoalimenta oppure si corregge. È il meccanismo che sta dietro entrambe le crescite." },
    { m: "Equilibrio", why: "Ogni sistema con retroazione cerca un punto in cui le forze si compensano. Capire dove si trova l'equilibrio dice quanto il sistema è stabile." },
    { m: "Selezione naturale ed estinzione", why: "In biologia ciò che cresce e ciò che scompare dipende da come ci si adatta. Chi resta è spesso chi cambia in tempo." },
    { m: "Distruzione creatrice", why: "In economia le idee nuove sostituiscono quelle vecchie. È la stessa dinamica della selezione, applicata al mercato." }
  ]
});
PERCORSI.push({
  id: "p04", t: "Convincere senza manipolare",
  intro: "Persuadere è legittimo quando chi ascolta può capire e decidere da solo. Qui si vede dove finisce la persuasione e dove comincia la manipolazione.",
  fine: "Pensa a una volta in cui qualcuno ti ha convinto. Hai capito perché, oppure hai seguito la corrente?",
  s: [
    { m: "La retorica di Aristotele", why: "Credibilità, emozione e ragioni: persuadere bene richiede tutti e tre, non uno solo." },
    { m: "Persuadere o costringere", why: "Il confine è chiaro: la persuasione lascia scegliere, la costrizione no. Ogni tecnica va valutata su questo punto." },
    { m: "I sei principi di influenza di Cialdini", why: "Reciprocità, impegno, riprova sociale e altri ancora: meccanismi reali, che proprio per questo si possono usare male." },
    { m: "Come veniamo truffati", why: "Gli stessi principi, usati contro di noi, diventano trappole. Riconoscerle è il primo passo per difendersi." },
    { m: "Vendere è umano", why: "Chi vende bene aiuta l'altro a decidere senza spingerlo. È il modo onesto di usare la stessa conoscenza." },
    { m: "Il prezzo come segnale di qualità", why: "Un prezzo alto può far pensare che il prodotto sia migliore. Anche questo è persuasione, e conviene saperlo." }
  ]
});
PERCORSI.push({
  id: "p05", t: "Lavorare insieme senza litigare",
  intro: "Le squadre migliori non sono quelle senza conflitti, ma quelle in cui si può parlare senza paura.",
  fine: "Nella tua squadra, dove si blocca di più: nella sicurezza di parlare, nella struttura o nel modo di dare riscontri?",
  s: [
    { m: "Sicurezza psicologica", why: "Senza la sicurezza di dire «non so» o «ho sbagliato», nessuna squadra impara. È la base di tutto il resto." },
    { m: "Le cinque fasi di un gruppo", why: "Ogni gruppo attraversa fasi diverse. Conoscerle evita di scambiare un conflitto normale per un fallimento." },
    { m: "Organizzazione gerarchica", why: "Le gerarchie servono a coordinare, ma hanno un costo: le informazioni salgono lentamente e si filtrano per strada." },
    { m: "La microgestione uccide la cultura", why: "Quando chi comanda controlla ogni passo, le persone smettono di prendere iniziative. È il rischio di una struttura troppo stretta." },
    { m: "Il modello SCARF", why: "Status, certezza, autonomia, relazione ed equità: se uno di questi è minacciato, la reazione arriva subito. Capirlo aiuta a non alzare la tensione." },
    { m: "Dare un riscontro utile", why: "Un riscontro chiaro e concreto, sul comportamento e non sulla persona, mantiene la sicurezza e cambia le cose." }
  ]
});
PERCORSI.push({
  id: "p06", t: "Imparare davvero",
  intro: "Imparare bene richiede metodo: richiamare, spiegare, verificare e accettare un po' di fatica.",
  fine: "Quale abilità stai imparando adesso? Quale di questi passi useresti domani, e come verificheresti di aver capito?",
  s: [
    { m: "Recupero distribuito nel tempo", why: "Richiamare un'informazione a intervalli crescenti la fissa più che rileggerla. È la base degli altri metodi." },
    { m: "Il sistema Leitner", why: "Un modo semplice e concreto di applicare il recupero distribuito: carte, scatole e date di ripasso." },
    { m: "La tecnica di Feynman", why: "Spiegare un concetto con parole semplici mostra subito dove la comprensione è vuota." },
    { m: "Le difficoltà desiderabili", why: "Un po' di fatica, se è quella giusta, fa imparare di più. Quella sbagliata, invece, non insegna nulla." },
    { m: "Il metodo scientifico", why: "Trasformare un'idea in un'ipotesi che può essere smentita è il modo di verificare che la comprensione regga." },
    { m: "Pensare come un biologo", why: "Osservare, confrontare e classificare senza dare nulla per scontato. È un modo di guardare che rende i ragionamenti più solidi." }
  ]
});
