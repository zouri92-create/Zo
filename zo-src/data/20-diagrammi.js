/* Atlante visivo, parte 1 di 3: [titolo del modello, forma, etichette].
   Forme: ciclo, flusso, scala, imbuto, piramide, matrice, bersaglio, contrasto, venn, centro,
   curva, linea, colonne, albero, triangolo, elenco, strati, formula, T, rete.
   Le etichette sono in ordine: vedi atlas-1.js e atlas-2.js per il significato di ciascuna forma. */
const DIAG = [];
DIAG.push(["La mappa non è il territorio", "contrasto", ["Mappa: semplifica, quindi lascia fuori", "Territorio: la realtà intera", "≠"]]);
DIAG.push(["Il cerchio di competenza", "bersaglio", ["Cerchio di competenza", "Ciò che conosci in parte", "Ciò che non conosci"]]);
DIAG.push(["Il pensiero di secondo ordine", "linea", ["Azione", "Prima conseguenza", "Conseguenze delle conseguenze"]]);
DIAG.push(["L'inversione", "flusso", ["Vuoi ottenere un risultato?", "Chiediti cosa lo farebbe fallire", "Evita quelle cose"]]);
DIAG.push(["Il rasoio di Occam", "contrasto", ["Poche ipotesi: preferibile", "Molte ipotesi: più fragile", "a parità di spiegazione"]]);
DIAG.push(["Correlazione e causalità", "centro", ["Causa comune", "Fatto A", "Fatto B"]]);
DIAG.push(["I cinque perché", "scala", ["Problema", "Perché?", "Perché?", "Perché?", "Perché?", "Causa radice"]]);
DIAG.push(["Le due liste di Buffett", "contrasto", ["I 5 più importanti: perseguili", "Gli altri 20: evitali", "vs"]]);
DIAG.push(["Il test CRAAP per le fonti", "elenco", ["Attualità", "Rilevanza", "Autorità", "Accuratezza", "Scopo"]]);
DIAG.push(["Dividere e affrontare", "albero", ["Problema grande", "Parte A", "Parte B", "Parte C"]]);
DIAG.push(["Pensiero veloce e lento", "contrasto", ["Sistema 1: veloce, intuitivo", "Sistema 2: lento, riflessivo", "vs"]]);
DIAG.push(["Avversione alla perdita", "curva", ["perdita", "Guadagno di 100", "Perdita di 100"]]);
DIAG.push(["Il processo decisionale WRAP", "flusso", ["Allarga le opzioni", "Verifica le ipotesi", "Prendi distanza", "Preparati a sbagliare"]]);
DIAG.push(["L'errore fondamentale di attribuzione", "contrasto", ["Gli altri: colpa del carattere", "Noi: colpa delle circostanze", "vs"]]);
DIAG.push(["L'effetto Dunning-Kruger", "contrasto", ["Poca competenza: sovrastima sé stessi", "Molta competenza: si sottovaluta un po'", "vs"]]);
DIAG.push(["Il ragionamento motivato", "ciclo", ["Ho una convinzione", "Cerco le prove che la confermano", "Respingo quelle contrarie", "Mi sento sicuro"]]);
DIAG.push(["Relatività", "contrasto", ["Osservatore fermo", "Osservatore in movimento", "≠"]]);
DIAG.push(["Termodinamica", "flusso", ["Energia in ingresso", "Ordine temporaneo", "Disordine senza energia"]]);
DIAG.push(["Catalizzatori", "curva", ["barriera", "Senza catalizzatore", "Con catalizzatore"]]);
DIAG.push(["Equilibrio", "curva", ["equilibrio", "Torna allo stato stabile", "Spinto troppo, cambia stato"]]);
DIAG.push(["Colli di bottiglia", "imbuto", ["Richieste in arrivo", "Il passaggio più lento", "Risultati"]]);
DIAG.push(["Ricambio", "ciclo", ["Entrano parti nuove", "Il sistema cambia", "Escono le vecchie"]]);
DIAG.push(["Sistemi adattivi complessi", "rete", ["Persone", "Aziende", "Regole", "Tecnologia", "Ambiente"]]);
DIAG.push(["Reazione a catena ed effetto domino", "flusso", ["Primo evento", "Provoca il secondo", "E così via, a catena"]]);
DIAG.push(["Il quadro Cynefin", "elenco", ["Chiaro: applica la pratica consolidata", "Complicato: analizza con gli esperti", "Complesso: prova e osserva", "Caotico: agisci per primo"]]);
DIAG.push(["La legge di Goodhart", "contrasto", ["Misura utile: descrive la realtà", "Obiettivo premiato: la realtà si piega alla misura", "vs"]]);
DIAG.push(["Il modello del formaggio svizzero", "strati", ["Regole", "Controlli", "Formazione", "Procedure"]]);
DIAG.push(["Circuiti di retroazione", "ciclo", ["Stato attuale", "Confronto con l'obiettivo", "Azione correttiva"]]);
