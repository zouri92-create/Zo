# Libro in Pratica

App web che trasforma un libro in un percorso di lezioni quotidiane per applicarlo nella vita di tutti i giorni.

- **Carica** un libro in formato EPUB, PDF (con testo selezionabile), TXT o Markdown.
- Il libro viene diviso in lezioni seguendo i capitoli; **Claude** ne ricava tesi e principi.
- Ogni lezione: idea chiave, spiegazione, citazione, 3 applicazioni concrete (lavoro, relazioni, te stesso…), **sfida del giorno**, errore da evitare.
- **Diario** serale con feedback del coach e **chat** per chiedere come applicare l'idea a situazioni reali.
- Sezione **"Su di me"** per personalizzare gli esempi; progressi e giorni consecutivi.

Il file `index.html` è pubblicato come Artifact su claude.ai (usa le capacità `sample`, `db` e `user`).
Il testo del libro resta nel browser (IndexedDB); lezioni e progressi sono salvati nell'account.

# Avatar Studio

App web (`avatar-studio/index.html`) per creare avatar AI e video pubblicitari verticali 9:16 per TikTok, usando il connettore **HeyGen**.

1. **Avatar**: scegli tra i tuoi avatar o la libreria HeyGen, oppure creane uno nuovo da una descrizione (genere, età, stile, ambientazione).
2. **Copione**: Claude scrive 3 varianti (hook, corpo, call to action e didascalia con hashtag) partendo da prodotto, pubblico e offerta.
3. **Voce**: voce predefinita dell'avatar, oppure una voce HeyGen o una tua nella lingua del copione.
4. **Genera**: video 9:16 con sottotitoli; lo stato si aggiorna da solo in "I miei video", con il link per scaricare l'MP4.

Pubblicata come Artifact su claude.ai (capacità `mcp` per HeyGen, `sample`, `db`, `user`). Copioni e video sono salvati privatamente nel tuo account.
