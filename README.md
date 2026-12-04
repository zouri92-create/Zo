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

# L'Investitore Intelligente (cartella `investitore-intelligente/`)

Screener che applica **solo i criteri di Benjamin Graham** a circa 800 grandi aziende di USA ed Europa,
con scheda di studio per titolo, analisi di Claude e piano personale da investitore difensivo.
Pubblicato come Artifact su claude.ai (capacità `sample`, `db` e `user`); i dati vengono rigenerati con
`python -m graham esporta`. Dettagli in `investitore-intelligente/README.md`.
