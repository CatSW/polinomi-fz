# Bozza Nuovo Piano alias CubicPlusPlus

## Definizione dei task di M1
<task tid="1.0">
1.0 - Definizione dei task di M1

---

# M1 miglioramenti funzionali su vista 3D

## T1.N - release da rilasciare v3.1 - Ottimizzazione algoritmo di autorange (RPG e quota |f|)

### 1. Contesto e obiettivo

L'obiettivo è rivedere la funzione di **autorange** che scatta quando viene definito o modificato il polinomio $f(z)$, affinché calcoli valori più equilibrati e leggibili per il **Range sul piano di Gauss (RPG)** e, in modo coerente, per la **quota del modulo $\vert{}f\vert{}$** (il piano orizzontale parallelo al piano di Gauss che mostra la sezione di livello sulla superficie 3D).

---

### 2. Situazione attuale (As-Is) — Descrizione del problema visivo

Dall'analisi di un caso concreto ($z^3 - 1$ iniziale vs modifica a $z^2 - 1$), quando l'autorange si innesca dopo il cambio del polinomio si verifica quanto segue:

* **RPG troppo ristretto per polinomi a crescita più lenta:** nel passaggio da $z^3 - 1$ a $z^2 - 1$ (dove le radici restano a raggio $1$, ma il grado scende da 3 a 2), l'autorange assegna un RPG troppo aderente alle radici. Le radici $z = \pm 1$ finiscono molto vicine al bordo esterno del dominio sul piano di Gauss, lasciando poco margine per apprezzare la risalita della superficie $\vert{}f(z)\vert{}$, il piano di sezione in magenta e le curve reali/immaginarie attorno agli zeri.


* **Curva di intersezione a quota $\vert{}f\vert{}$ troncata ai bordi:** poiché la quota $\vert{}f\vert{}$ (es. `1.85` nel caso di $z^2 - 1$) risulta alta rispetto all'RPG ristretto selezionato automaticamente, il piano orizzontale interseca la superficie quasi sul bordo superiore del dominio. Il risultato è una curva di livello aperta/spezzata ai bordi invece di un profilo chiuso e continuo, con una parte superiore poco espressiva.


* **Comportamento desiderato (confronto manuale):** allargando manualmente il solo RPG e mantenendo la quota $\vert{}f\vert{}$ invariata a `1.85` su $z^2 - 1$, entrambe le radici hanno respiro verso l'esterno, il piano di sezione mostra chiaramente l'andamento della funzione e la curva di intersezione a quota `1.85` si chiude in un anello completo e continuo ben contenuto dentro il dominio.

---

### 3. Requisiti di modifica (To-Be)

1. **Audit preliminare della funzione di autorange esistente:**
* Individuare la funzione attuale che gestisce l'innesco dell'autorange al cambio/definizione di $f(z)$ e verificare **come calcola oggi l'RPG** e **se/come aggiorna già la quota $\vert{}f\vert{}$** (e l'eventuale scala verticale/altezza).
* Mantenere invariati i casi particolari intenzionali in cui oggi l'autorange *non* deve scattare.


2. **Nuova euristica per l'RPG (Range Piano di Gauss):**
* Non dimensionare l'RPG solo a ridosso del raggio massimo delle radici ($R_{\max}$). Introdurre un margine di respiro più generoso (moltiplicativo e/o additivo) attorno all'estensione delle radici.
* Tenere conto del **grado del polinomio** (a parità di posizione delle radici, polinomi di grado inferiore come $z^2 - 1$ crescono più lentamente verso l'esterno rispetto a $z^3 - 1$ o gradi superiori e necessitano di un dominio proporzionalmente un po' più ampio per mostrare bene sia le radici che la curva di risalita).

3. **Coerenza della quota $\vert{}f\vert{}$ con il nuovo RPG:**
* Verificare che la quota $\vert{}f\vert{}$ calcolata dall'autorange sia sempre coerente con l'RPG appena scelto, garantendo che il piano orizzontale intersechi la superficie in una regione **interna e leggibile** (evitando che il taglio risulti troppo alto/schiacciato o troncato sui bordi del dominio come accade oggi con $z^2 - 1$ a `1.85` su RPG stretto).

* L'obiettivo visivo di riferimento è ottenere un anello/profilo di intersezione ben visibile e contenuto all'interno del cerchio/quadrato del dominio sul piano di Gauss.

---

#### Punti aperti / verifiche da fare sul codice prima dell'implementazione

* **Logica attuale sulla quota $\vert{}f\vert{}$:** confermare nel codice se l'autorange modifica già la quota $\vert{}f\vert{}$ in automatico o se la lascia al valore precedente / usa un valore fisso non accoppiato all'RPG.
* **Test di regressione su più polinomi:** dopo la modifica, verificare il risultato visivo almeno su:
* $z^3 - 1$ (riferimento iniziale già equilibrato),

* $z^2 - 1$ (caso critico riscontrato, da confrontare con il risultato manuale a quota `1.85` e RPG più ampio),

* polinomi di grado alto (es. grado 5–8) per assicurarsi che l'aumento di margine sull'RPG non faccia esplodere eccessivamente i valori di $\vert{}f\vert{}$ sul bordo.

---

## T1.N - release da rilasciare v3.2 - Espansione opzioni visualizzazione vista 3D

### 1. Commutazione componente sulla sezione in vista 3D

* **Stato attuale:** nella vista 3D è già presente la sezione con il profilo del modulo (linea continua blu) e la componente reale (linea tratteggiata rossa), oltre ai controlli di declutter per nascondere la sezione e lasciare solo superficie modulo + fase. La componente immaginaria (linea punteggiata verde) è invece visibile solo nella terza vista (sezione 2D).
* **Nuovo requisito:** aggiungere nei controlli di configurazione/declutter della vista 3D la possibilità di commutare o affiancare la componente immaginaria (linea punteggiata verde, con lo stesso stile della vista 2D) al posto o insieme al tratteggio rosso della parte reale.

### 2. Modalità alternativa: fasci di sezioni parallele al posto di modulo + fase

* **Nuovo requisito:** aggiungere una modalità/opzione per spegnere la superficie principale (modulo + fase) nella vista 3D e mostrare al suo posto un insieme di $N$ piani/sezioni paralleli rispetto al piano di sezione scelto (con passo/incremento in positivo e in negativo).
* **Selezione della curva sulle sezioni parallele:** poter scegliere se tracciare lungo questi piani paralleli le curve della componente reale (tratteggio rosso) oppure quelle della componente immaginaria (punteggiato verde), mantenendo coerenza stilistica con la vista 2D.

### 3. Riorganizzazione dei pannelli di configurazione (Controlli Vista 3D)

* **Stato attuale:** il pannello `Controlli Vista 3D` è strutturato su **3 schede** (`Vista`, `Dettaglio`, `Rendering`). Su schermi mobile lo spazio è già saturo e diversi pannelli costringono allo scroll; aggiungere una 4ª scheda o nuove righe fisse dentro `Dettaglio` rischierebbe di rendere le etichette troppo piccole o il pannello sovraccarico.


* **Nuovo requisito (in valutazione):** ripensare la suddivisione organica dei controlli tra le sottopagine. Due opzioni sul tavolo:
* **Opzione A (4 schede):** ridistribuire le voci esistenti e le nuove su 4 tab brevi e coerenti (es. *Vista*, *Superficie*, *Sezioni*, *Rendering*), tollerando un minimo di scroll dove un gruppo di controlli è logicamente inseparabile.
* **Opzione B (Menu indice / drill-down):** all'apertura dell'ingranaggio mostrare una schermata iniziale con una riga per sezione dotata di **icona/simbolo distintivo**, **titolo** e **descrizione breve**. Entrando nella sottopagina, l'header include un pulsante per tornare all'indice (es. `← Sezioni`) e uno per chiudere subito il pannello (`✕`), scalando agevolmente anche a 5–6+ sottopagine per le versioni successive (`v3.1` illuminazione, `v3.2` raytracing, `v3.3` export video).

---

#### Punti aperti da definire quando riprenderai il progetto

* **Comportamento della commutazione Re / Im in 3D:** deve essere una scelta esclusiva (o *Re* o *Im*, o *Nessuna*) oppure anche cumulativa (entrambi attivi contemporaneamente), gestita dagli stessi controlli di declutter?
* **Parametri della vista a sezioni parallele:** come vuoi impostare il numero di piani $N$ e l'incremento/distanza $\pm k\Delta$ rispetto al piano di sezione principale (e come distinguere visivamente il piano base dagli altri)?
* **Sincronizzazione con la vista 2D:** quando sei in modalità multi-piano in 3D, la terza vista (sezione 2D) deve restare ancorata al solo piano principale selezionato?
* **Soglia per il menu indice (UI mobile):** decidere se per la `v3.0.1` bastano ancora 3–4 schede dirette ridistribuite, rimandando il menu a sottopagine (con icona + descrizione) alla `v3.1`/`v3.2` quando crescerà il numero di controlli, oppure introdurlo subito.

---

## T1.N - release da rilasciare v3.3 — Sistema di Illuminazione Euristico e Dinamico
* **Attivazione intelligente:** All'attivazione della modalità materiale *lucido*, il sistema accende automaticamente le luci con una calibrazione di base bilanciata.
* **Posizionamento Euristico (Preset iniziale):**
  * Calcolo automatico delle coordinate dei 4 punti luce (2 superiori, 2 inferiori per illuminare correttamente sia l'interno che l'esterno della "scodella" polinomiale) basato sulla geometria della superficie e sulla posizione delle $n$ radici (fino all'8° grado).
* **Override Manuale:**
  * Interfaccia estesa per calibrare manualmente posizione e orientamento delle singole luci nel caso in cui l'euristica non produca il risultato ottimale su geometrie estreme.
* **Condivisione Stato Luci:** Estensione dello schema URL e JSON per includere lo stato delle luci (modalità euristica vs. coordinate custom dell'override manuale).

---

## T1.N - release da rilasciare v3.4 — Rendering Offline in Ray Tracing (Alta Definizione)
* **Workflow Ibrido:** Utilizzo dell'anteprima real-time (WebGL 2) per inquadrare la scena e calibrare le luci, seguito dal comando **"Genera"** per avviare il calcolo ray tracing non real-time con esportazione finale in **PNG ad alta definizione**.
* **Parametri di Inquadratura e Output:**
  * **Aspect Ratio / Form Factor:** Selezione del formato prima del render (es. 16:9, formato nativo del dispositivo target come smartphone/desktop) con anteprima *letterbox* a schermo.
  * **Risoluzione:** Scelta tra Full HD, 4K o risoluzione nativa del display.
* **Materiali Fisici (PBR) e Palette:**
  * Simulazione realistica di superfici fisiche (metallo, marmo, legno, tessuto, ecc.) "verniciate" mantenendo la mappatura cromatica della palette selezionata (visualizzazione della fase).
* **Ambientazione, Scena Studio e Profondità di Campo (DoF):**
  * **Sfondo neutro:** Nero assoluto, bianco o gradiente per isolare il modello.
  * **Scena Studio / Softbox con profondità:** Simulazione di un set fotografico reale con piano d'appoggio ed elementi scenici disposti su più piani (alcuni più vicini, altri più distanti) per dare tridimensionalità.
  * **Profondità di Campo (DoF) e Bokeh:** Simulazione ottica (*thin-lens*) con interfaccia semplice (es. selettore *Off / Leggera / Intensa* o modalità *Tutto il modello a fuoco*). Permette di mantenere nitido l'intero polinomio (o il punto di interesse selezionato) mentre lo scenario di sfondo e gli elementi distanti sfumano con un bokeh naturale, evitando l'effetto "pasticciato" e preservando la leggibilità matematica.
* **Condivisione Progetto di Rendering:** Inclusione dei parametri di scena ray tracing (materiale PBR, studio/sfondo, DoF, inquadratura) nell'URL condivisibile e nel file JSON.

---

## T1.N - release da rilasciare v3.5 — Esportazione Video Turntable 360° (Loop MP4) & Condivisione Virale
* **Concept "Piatto Rotante":** Generazione di una clip video (es. **MP4 a 30 fps**, dimensione file ottimizzata) in cui il polinomio ruota di $360^\circ$ su un supporto/piatto rotante fotografico, mostrando in movimento l'interazione tra geometria, materiali PBR, riflessi del ray tracing e illuminazione.
* **Movimento Camera e Seamless Loop:**
  * **Modalità Fissa:** Inquadratura statica centrata sul piatto rotante.
  * **Modalità Dinamica Sottile (Opzionale):** Leggera variazione fluida dell'inquadratura (piccola traslazione verticale/angolare o micro-carrellata di zoom non invasiva) per valorizzare meglio le radici e la profondità della superficie senza distrarre o risultare grossolana.
  * **Loop senza stacchi:** Sincronizzazione della rotazione ($360^\circ$ esatti) e dell'eventuale movimento di camera (tramite curva sinusoidale/armonica) affinché il fotogramma finale coincida perfettamente con quello iniziale per una riproduzione in loop continuo priva di scatti.
* **Audio di Sottofondo (Opzionale):** Possibilità di allegare una traccia audio/musicale di accompagnamento direttamente in fase di esportazione della clip.
* **Condivisione Completa & Meccanica Contest/Social:**
  * **Preset Video in URL/JSON:** Anche i parametri della clip turntable (tipo di movimento camera, durata/velocità giro, setup ray tracing) vengono salvati nel JSON e codificati nell'URL.
  * **Loop di scoperta (YouTube / Social):** Chi pubblica una clip su YouTube o social può allegare in descrizione il link diretto all'app su GitHub Pages: chi clicca apre esattamente la scena e i parametri pronti per essere esplorati, modificati o ri-renderizzati, favorendo sfide creative tra utenti/studenti ("chi crea la clip più bella").
</task>

---

## Definizione dei task di M2
<task tid="2.0">
2.0 - Definizione dei task di M2

---

Segue una traccia minimale - chiedere all'utente idee su cosa includere e poi proporre anche altre opzioni in modo proattiva.

# M2 - Gamification

## T2.N - release da rilasciare v4.0 (Bozza / Idee Future) — Gamification & Percorso Esplorativo Guidato
* **Obiettivo:** Trasformare l'esplorazione matematica e visiva in un percorso graduale e stimolante per gli studenti, premiando la sperimentazione, l'intuizione geometrica e la padronanza degli strumenti.
* **Sistema di Livelli e Sblocco Progressivo:**
  * Partenza da un livello base con *quest* guidate semplici (es. osservare l'effetto del grado sul numero di radici, esplorare $z^k - 1$, provare palette cromatiche e bacini di Newton).
  * Sblocco progressivo dei livelli superiori al completamento delle sfide precedenti (es. radici multiple/simmetrie, configurazioni di luce efficaci, fino a sfide avanzate su polinomi di grado superiore e composizioni di rendering/clip).
* **Quest, Punti e Medaglie (Badge):**
  * **Punti (XP):** Assegnati completando le quest, sperimentando nuove configurazioni o risolvendo sfide mirate.
  * **Medaglie / Traguardi:** Riconoscimenti simbolici per traguardi specifici (es. esplorazione di diversi gradi polinomiali, uso consapevole di luci/materiali, creazione e condivisione di scene o clip).
* **Sfide Condivisibili e Salvataggio Locale:**
  * Possibilità di condividere una sfida/preset tramite URL o JSON (coerente con la modalità offline/locale) e tenere traccia dei progressi dello studente senza appesantire la modalità libera/sandbox.
</task>