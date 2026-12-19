---
title: Changelog polinomi-fz
copyright: "© 2026 Stefano Vesco (IK0VCK) - CatSW. All rights reserved."
author: IK0VCK
type: changelog
product: polinomi-fz
license: MIT
updated: 2026-12-19
---
# Changelog Esploratore di Polinomi

Redatto seguendo le convenzioni di [Keep a Changelog](https://keepachangelog.com/it-IT/1.1.0/)

## [3.4] — 2026-12-19

### Modificato
- Il numero di versione passa a 3.4. Il formato JSON e i link di condivisione restano invariati.

### Corretto
- Piano di Gauss, modalità «Sposta radice»: gli indicatori circolari tratteggiati restano centrati sulle rispettive radici anche nella vista a schermo intero (sia in orizzontale sia in verticale) e dopo il trascinamento il canvas WebGL del piano mantiene le proporzioni della finestra.

## [3.3] — 2026-12-17

Perfezionamento del fascio di sezioni parallele nel 3D: profondità più leggibile, linee coperte senza sfarfallio, quota |f| fino a zero e alcune rifiniture.

### Modificato
- Fascio di sezioni parallele: le linee sfumano gradualmente con la distanza. Quelle in primo piano sono disegnate come prima; quelle più lontane diventano via via più sottili, più trasparenti e meno sature, per dare profondità alla scena.
- Vista 3D: il piccolo cono sulla punta positiva dell'asse reale è più piccolo del 60% e ha il colore del piano di sezione (fucsia).
- Quota |f|: lo slider (barra, scheda Vista del pannello e vista piano) arriva fino a 0, mentre prima si fermava a 0,05. Il valore 0 è accettato anche dai link di condivisione e dai file di configurazione.
- Il numero di versione passa a 3.3. Il formato JSON e i link di condivisione restano invariati.

### Corretto
- «Nascondi linee coperte»: eliminato lo sfarfallio (z-fighting) dove le curve di sezione e del fascio si avvicinano o giacciono sulla superficie |f|, per esempio Re f lungo l'asse reale.
- Mobile: all'uscita dalla modalità a schermo intero (3D + Gauss, 3D + Sezione) la pagina torna al 100% di zoom.

## [3.2] — 2026-12-15

Sezioni nel 3D: Re f e Im f cumulabili, fascio di sezioni parallele, visibilità di superficie e piano di quota, linee coperte nascoste e pannello dei controlli su quattro schede.

### Aggiunto
- Vista 3D: Re f(z) e Im f(z) si attivano separatamente o insieme, con lo stesso stile della vista sezione (Re f tratteggio rosso, Im f puntinato verde). Im f si aggiunge alle curve |f| e Re f già disegnate lungo la sezione.
- Fascio di sezioni parallele: ±N piani (N da 5 a 40 con slider, predefinito 15) con passo Δ = R/(N+1), ricalcolato al variare del range R. Con la sezione sull'asse reale, Re f è disegnata sui piani paralleli alla sezione (rosso tratteggiato) e Im f sui piani paralleli all'asse immaginario (verde puntinato, compreso il piano per t = 0). Con una sezione diversa dall'asse reale compaiono solo i piani paralleli alla sezione scelta: Re f in marrone tratteggiato, Im f in grigio puntinato.
- Scheda Sezioni: «Superficie |f|» e «Piano di quota |f|» (con il suo bordo e la curva di livello) si spengono separatamente, per vedere solo le curve.
- «Nascondi linee coperte»: le parti di curva (sezione e fascio) che stanno dietro la superficie non vengono disegnate (prova di profondità).

### Modificato
- Il pannello Controlli Vista 3D è organizzato in quattro schede: Vista, Sup., Sezioni, Render. (il nome esteso compare nel suggerimento al passaggio del mouse). I controlli esistenti hanno solo cambiato scheda; «Sezione di intersezione» e «Curve reali nel 3D» sono ora nella scheda Sezioni.
- La legenda sotto il 3D riporta anche Im f.
- Il numero di versione passa a 3.2. Il formato JSON e i link di condivisione restano invariati; le impostazioni delle sezioni nel 3D (Re f, Im f, fascio, N, visibilità, linee coperte) non vengono salvate e a ogni apertura tornano ai valori iniziali.

## [3.1] — 2026-12-14

Finestra e quota iniziali del 3D più leggibili per ogni nuova f(z).

### Modificato
- Quando si apre una nuova f(z) (conferma dall'editor, esempi, file o link senza vista), il raggio R del dominio ha un margine che dipende dal grado: più ampio per i gradi bassi (z² − 1 si apre su R = 2,0), più stretto per i gradi alti (z⁸ − 1 su R = 1,3).
- La quota |f| iniziale sta sopra tutti i valori critici (1,5 volte fino al grado 2, 1,35 volte oltre): l'insieme |f| = quota è così una sola curva chiusa contenuta nel dominio. Per z² − 1 la quota è 1,5, per z³ − 1 è 1,35.
- Il numero di versione passa a 3.1. Il formato JSON e i link di condivisione restano invariati: i file delle versioni 2.x e 3.0 si caricano come prima.

## [3.0] — 2026-12-08

Suddivisione interna in moduli; nessuna modifica funzionale a parte le due correzioni elencate in «Corretto».

### Modificato
- L'applicazione è formata da più file e va servita via http(s): si usa dall'indirizzo pubblicato oppure in locale con un piccolo server (vedi README). Non si apre più con doppio clic da `file://`; l'HTML singolo delle versioni 2.x resta valido.
- Formato JSON e link condivisi invariati: file e link 2.x si caricano.

### Corretto
- Tacche degli assi: con un intervallo molto più stretto della risoluzione dei valori (ad esempio un intervallo di ampiezza 2 attorno a 1e16) il calcolo non terminava e lanciava «Invalid array length», interrompendo il disegno della sezione; in particolare Undo non compariva dopo l'aggiunta di una radice dal piano. Con estremi non finiti o intervallo vuoto non si disegnano tacche. Difetto presente già nella 2.9.
- Link condivisi con impostazioni di grafica 3D (superficie liscia, luci, materiale): aprendoli, i controlli mostravano i valori del link ma la superficie restava con la grafica predefinita finché non si toccavano i controlli. Ora la vista si apre come salvata. Difetto presente già nella 2.9.

## [2.9] — 2026-11-29

Raffinamento UI. Su PC (dispositivi con hover) nulla cambia rispetto alla 2.8, tranne le cifre della forma fattorizzata nel box f(z).

### Modificato
- Box f(z) in alto, forma fattorizzata: coefficienti a 3 cifre significative arrotondate, ad esempio `(z − (−0.5 + 0.866i))·(z − (−0.5 − 0.866i))·(z − 1)`. I valori interni restano a precisione piena e nella scheda TXT la forma fattorizzata resta estesa (`0.866025404`).
- Su mobile la versione è un prefisso in grassetto («Ver. 2.9 —») prima di «Polinomio fino al grado…»; su PC resta «Guida - Ver. 2.9».
- «Scroll» (scroll lock): il piano di Gauss ora lascia scorrere la pagina come le altre due viste. Il suo canvas WebGL (`planGL`, con `touch-action:none`) non era incluso nel blocco e intercettava il tocco.
- «Condividi»: la copia negli appunti ha ora un ripiego (`execCommand('copy')`) quando `navigator.clipboard` non è disponibile, ad esempio in contesti non sicuri come un file aperto da un allegato di posta. Vale anche per «Condividi» del pannello f(z). Se anche il ripiego fallisce resta il messaggio «Appunti non disponibili, copia il link: …».

### Aggiunto (solo mobile: dispositivi `(hover:none) and (pointer:coarse)`, lo stesso criterio che nasconde la barra «Disposizione»)
- Toolbar in cima alla pagina con pin, «Condividi», «Guida», «Scroll» e due pulsanti solo icona per lo schermo intero 50/50. «Condividi» e «Guida» dell'intestazione sono sostituiti da quelli della toolbar (stesse label; icone solo sotto i 350 px di larghezza).
- Pin: attivo = toolbar ancorata in cima; disattivato = scorre con la pagina e si vede solo tornando in cima.
- «Scroll» (lucchetto): con il blocco attivo le tre viste non intercettano il tocco e la pagina scorre; a schermo intero il blocco non si applica. Lo stato acceso dipende solo da `aria-pressed`, senza hover/focus residui sul touch.
- Schermo intero 50/50: 3D + piano di Gauss e 3D + vista sezione. Stesso meccanismo dei fullscreen singoli (Fullscreen API + landscape), contenitore `#gr`, due metà esatte senza scroll, controlli delle viste mantenuti, didascalie nascoste. Si esce con l'icona di schermo intero già presente su una delle due viste (nessun pulsante aggiuntivo) o con il gesto di sistema. Avviare «Radice dal piano» esce dal 50/50.

### Invariato rispetto alla 2.8
- Didascalia sotto la vista 3D (una riga, icona (i) a sinistra), rendering WebGL, formato JSON e link condivisi (versione maggiore 2).

## [2.8] - 2026-11-15

### Changed
- Rendering lucido/opaco e superficie liscia rivisti sul modello del POC (stile MeshStandard: metalness ≈ 0.40, roughness ≈ 0.22).
- Normali della superficie liscia: gradiente analitico da f′(z) ridotto (×1.05 invece di ×2.2), con smorzamento in scala logaritmica e pendenza limitata a 2.8; fallback verticale se la normale non è finita.
- Luce diffusa: N·L ristretto a max(N·L, 0), senza bleed sul lato opposto; falloff quadratico per i softbox.
- Luci inferiori (spot e softbox): contribuiscono solo se illuminano il lato geometrico inferiore della superficie, con transizione graduale.
- Specular lucido: potenze più basse (spot 48 e 10, softbox 28 e 6).
- Ambiente lucido: Fresnel e riflessi dei softbox attenuati.

### Fixed
- Buco scuro e alone bianco sulle radici: la normale analitica esplodeva per |f| → 0, aggravata da uno specular a potenza troppo alta.
- Macchie scure viste dall'alto: gradienti esagerati e riflessi d'ambiente troppo aggressivi sulle creste.
- Spot e softbox inferiori che illuminavano l'interno della conca: N·L con bias positivo e normale forzata verso la camera.
- Linea di confine netta (scuro/chiaro) con le luci inferiori accese: il test «luce sotto / sopra la normale» era uno step() duro, ora è uno smoothstep.
- Seconda linea netta, residua, nello stesso punto (cono della radice di sinistra con softbox inferiore al massimo, materiale lucido): il termine speculare si accendeva di colpo per N·L > 0.02. Ora sfuma con smoothstep(0, 0.25, N·L), in spot e softbox.

## [2.7] - 2026-11-15

### Changed

- Modalità «Sposta radice»: al posto di «Fine», gestione Annulla / Conferma. All’ingresso è visibile solo Annulla; Conferma compare solo dopo almeno uno spostamento effettivo di una radice.
- L’intera sessione di spostamento (anche su più radici e più trascinamenti) è registrata come una sola operazione nella cronologia Undo/Redo; i singoli trascinamenti non creano livelli intermedi.
- Annulla ripristina f(z) allo stato precedente all’ingresso in modalità e non modifica la cronologia Undo/Redo.
- Alla Conferma, autorange (routine esistente) solo se almeno una radice finale è fuori dal dominio 3D corrente; nessun autorange durante i trascinamenti né su Annulla.
- Zoom e pan del piano di Gauss restano indipendenti dalla vista 3D; invariati conferma del pannello f(z) e comportamento del solo coefficiente globale K.

## [2.6] - 2026-11-15

### Added

- Modalità Wireframe adattivo e Wireframe denso per visualizzare la struttura della superficie.
- Quattro luci indipendenti, con regolazione dell’intensità e indicatori 3D.
- Riquadro richiudibile del coefficiente globale K, con controlli della parte reale e immaginaria e indicazione di modulo e fase.
- Controllo Range PDG disponibile anche nei controlli del piano di Gauss.

### Changed

- Pannello 3D organizzato nelle tre pagine Vista, Dettaglio e Rendering.
- Checkbox della sezione viola sincronizzate tra vista 3D e piano di Gauss.
- Selezione unificata dei materiali Opaco, Lucido, Wireframe adattivo e Wireframe denso, con controlli non applicabili disabilitati nelle modalità wireframe.
- Coefficiente globale rinominato da a′ a K, mantenendo la compatibilità con i file esistenti.
- Etichetta della molteplicità rinominata da «m» a «molt», con aggiornamento dei riferimenti e dei tooltip dei comandi radice.
- Densità della mesh adattiva regolata in base alla variazione di altezza della superficie.

## [2.5] - 2026-11-15

### Added

- **Coefficiente $a'$ globale:** le pagine radice ora sono $\{a, m\}$ ed è presente un unico $a'$ complesso in un blocco separato in cima alla forma a radici. Il coefficiente direttivo coincide con $a'$.
- **Esportazione JSON:** nel file JSON esportato compare `f.ap` e le radici sono strutturate come $\{a, m\}$. I file della versione 2.4 (con $a'$ per singola radice) vengono importati correttamente ponendo $a'$ pari al prodotto.
- **Vista ferma con solo $a'$:**
- Rilevamento del caso solo-$a'$ quando i nuovi coefficienti sono un multiplo complesso $\neq 1$ dei precedenti (applicabile anche modificandoli da forma normale o da testo).
- Viene saltato l'autoView e il `secReset`. Il rebuild avviene con $m_{\max}$ congelato (la superficie 3D cambia pendenza) e $l_v$ non viene più riclampato.
- Congelamento analogo della scala verticale del grafico di sezione.
- In caso di variazione delle radici, l'adeguamento automatico si comporta come in precedenza.

- **Gestione TXT:** aggiunti i radio button per il formato normale (predefinito) e fattorizzato. Il testo fattorizzato è completamente rileggibile dal parser.
- **Addendum - Gestione START e probe:** START è memorizzato separatamente da probe. Viene aggiornato da ogni selezione manuale (piano, 3D, pressione lunga) e dal caricamento di una vista con probe; i passi di Newton aggiornano esclusivamente il probe.
- **Formattazione della forma fattorizzata:**
- Le molteplicità sono gestite come esponenti (es. $(z - 1)^2$) anziché come fattori ripetuti.
- Semplificazione grafica del coefficiente: se $A = 1$ viene omesso, mentre se $A = -1$ viene mostrato solo il segno $-$.

- **Interpretazione testo invariato:** nella forma fattorizzata le radici sono arrotondate a 9 cifre, evitando una re-interpretazione superflua quando si esegue "Interpreta" su un testo non modificato.

### Changed

- **Interazione etichetta $f(z)$:** ora il click apre e chiude il pannello, replicando il comportamento del tasto "toggle-coeffs" in basso (incluso l'avviso sulle modifiche non confermate).
- **Formula nell'intestazione:** il click alterna la visualizzazione tra forma normale e fattorizzata. L'etichetta e la formula costituiscono due zone distinte e l'interazione funziona anche a pannello chiuso.
- **Rimozione funzione:** l'opzione "Tuffati nell'origine" è stata rimossa da entrambi i pannelli (resta invariato "Tuffati nel punto giallo").
- **Indipendenza delle scelte:** la selezione della forma nel TXT e quella dell'intestazione sono indipendenti. Quella del TXT ritorna sullo stato "normale" a ogni nuova apertura dell'editor.
- **Comportamento scala dopo solo-$a'$:** la scala resta invariata rispetto alla precedente fino alla successiva ricostruzione causata da altri fattori ($R$, dominio, centro, altezza), dopodiché riprende a seguire i dati.

### Fixed

- **Undo/Redo:** utilizzano lo stesso percorso e non interferiscono con $R$, centro o zoom. Verificato che un'azione di zoom successiva non viene annullata in modo errato dall'undo.
- **Undo di solo-$a'$ e metà piano:** se l'azione di solo-$a'$ modifica anche lo stato "metà $\text{Im } z \geq 0$" (ad esempio passando $a'$ da reale a complesso e disattivandola), l'operazione di undo ripristina correttamente lo stato precedente, attivando la ricostruzione e la rinormalizzazione.

## [2.4] - 2026-11-15

### Added

- Modalità di cancellazione delle radici direttamente dal piano di Gauss, con riga di stato, X blu sulla radice selezionata e conferma delle coordinate. Sono disponibili i comandi Annulla e Conferma; Esc chiude la modalità.
- Protezione dell’ultima radice: con una sola radice il comando di cancellazione è disabilitato e una nota ne spiega il motivo.

### Changed

- Pannello del piano di Gauss organizzato nelle due pagine Generale e Newton. Generale raccoglie i comandi per le radici, la palette di fase, le bande, la quota, Adatta e il valore critico di |f|; Newton raccoglie bacini, iterazioni, palette dei bacini, Passo, Riporta e tuffi.
- Vista intera disponibile e sempre attiva in entrambe le pagine. Apertura e riapertura del pannello mostrano la pagina coerente con lo stato dei bacini; con i bacini spenti sono disabilitati tutti i controlli subordinati, inclusi Passo e Riporta.
- La cancellazione di una radice multipla ne riduce la molteplicità di un’unità e conserva il coefficiente direttivo. Dopo la conferma, la modifica è annullabile con Ctrl+Z e vengono ricalcolati il raggio R e la quota |f|, come per l’inserimento di una radice dal piano.
- Durante la modalità di cancellazione, il clic sul piano non posiziona il punto di Newton e Ctrl+Z è bloccato. Il comando di cancellazione è disabilitato mentre è aperta una bozza nell’editor f(z), per non scartarla.

### Fixed

- Corretta l’interpretazione degli esponenti decimali nel parser f(z) → Testo: espressioni come z^2.5, (z-1)^2.5, z2.5 e z².5 vengono rifiutate con un errore che indica la posizione, anziché essere interpretate come moltiplicazioni implicite. Il controllo riconosce sia il punto sia la virgola dopo l’esponente.
- Bloccati i valori numerici non finiti già durante la lettura e aggiunti controlli sui risultati di prodotti e somme, evitando che input come 1e400 z + 1 introducano valori infiniti nei calcoli.
- Aggiunto un controllo finale sulle radici per intercettare risultati non finiti generati dall’overflow del risolutore, anche quando i coefficienti iniziali sono finiti ma molto grandi.
- In caso di errore di lettura o calcolo, lo stato precedente resta invariato. Restano supportate le sintassi esistenti, inclusi moltiplicazione implicita, prodotti misti, esponenti Unicode, coefficienti con i/j, notazione scientifica e numeri decimali.

## [2.3] - 2026-11-14

### Changed

- Pagina «Dettaglio» dei controlli 3D: quattro controlli **indipendenti** (nessuno cambia gli altri): **Superficie liscia**, **Materiale** Opaco/Lucido, **Luce superiore**, **Luce inferiore**. Tutto spento = resa identica alla 2.2 (verificato pixel per pixel su piano e vista 3D).
- **Superficie liscia**: colore, marcatori e normali per pixel da f(z) e f′(z); non cambia la mesh. Indipendente da materiale e luci.
- **Luci** ancorate alla scena (non alla camera): ruotano con superficie e assi. Superiore: sopra la quota visualizzata, azimut 120°, orientata a 50° verso la conca. Inferiore: laterale a livello del piano di Gauss, azimut 210°, inclinata di 45° verso l'alto, verso il centro.
- **Lucido** e **luci** funzionano anche sulla superficie sfaccettata (normale piatta per cella); 
- **Illuminazione bilaterale**: la normale si orienta verso l'osservatore, quindi il retro è illuminato come retro; ambiente emisferico minimo per non annerire le zone non raggiunte dalle luci.
- **Ambiente di studio** (legato alla camera) separato in gradiente e softbox: i softbox riflettono solo con incidenza radente (Fresnel); il gradiente pesa meno.
- **Retro, scelta stilizzata**: con la camera sotto il piano, le pareti ripide vedute dal retro riflettono un fondale chiaro (riflessi bianchi sui coni).
- Stato JSON/URL: `graphics = {smooth, upperLight, lowerLight, material}`; default tutto spento. 

## [2.2] - 2026-11-13

### Changed

- Formattazione dei valori nel pannello radici allineata a quella del cursore: massimo quattro decimali per componenti reali e immaginarie, modulo e angolo espresso come multiplo di π; massimo un decimale per gli angoli in gradi. Eliminati gli zeri decimali finali superflui, senza modificare la precisione interna dei calcoli.
- Pulsanti del piano di Gauss più riconoscibili: manina accanto a «Sposta radici» e simbolo più accanto a «Radici dal piano».
- Inserimento con «Radici dal piano» interamente nella vista del piano di Gauss: clic o tap seleziona una radice candidata, trascinabile prima della conferma, con coordinate aggiornate nel box inferiore e comandi «Conferma» e «Annulla».
- Radice candidata evidenziata con una croce rossa con contorno nero e cerchio tratteggiato bianco. Semplificate le istruzioni iniziali di inserimento.

### Fixed

- Eliminata l’apertura automatica del pannello f(z) nella vista 3D durante l’inserimento di radici dal piano, anche quando si annulla l’operazione.

## [2.1] - 2026-11-12

### Added

- Formula f(z) cliccabile anche in cima alla pagina per aprire la modifica del polinomio.
- Aggiunto il selettore «Palette fase» ai controlli della vista 3D.
- Selezione di un punto sul piano di Gauss tramite pressione prolungata su mobile, evidenziato con un pallino giallo. Su mobile quando setti il pallino valorizza anche i dati cursore alla posizione del pallino. In presenza di un mouse invece, nel pannello cursore vengono visulizzati i dati del cursore in hover sulla vista.

### Changed

- Controlli della vista 3D suddivisi in due pagine, «Vista» e «Dettaglio», spostando in «Dettaglio» quota, dominio e curve reali in 3D.
- Didascalie richiudibili per ridurre l'ingombro delle spiegazioni.
- Etichette più esplicite: «Guida» al posto di «Readme» e testo accanto all'icona di condivisione.
- Spostate in basso le informazioni del cursore, delle viste piano di Gauss e della vista di sezione su PC.

### Fixed

- Corretta la formattazione del numero di cifre visualizzate nei valori del cursore.

## [2.0] - 2026-11-09

### Added

- Pan della vista 3D: tasto destro e trascina (cellulare: pressione lunga e trascina) o Maiusc + trascina spostano il centro della finestra nel piano complesso. Il punto afferrato resta sotto il cursore e la superficie viene ricampionata attorno al nuovo centro, quindi si può esplorare qualsiasi zona del piano e non solo l'intorno dell'origine.
- Campo «Centro» (Re, Im) nel pannello «Controlli Vista 3D», con pulsante «0» per tornare all'origine.
- Etichetta «Centro …» in basso a destra nella vista 3D quando il centro non è l'origine.
- Il centro 3D (`view.center3D`: `re`, `im`) viene salvato in JSON e nei link condivisibili, e ripristinato da Annulla/Ripristina.

### Changed

- Con i Bacini di Newton attivi, il tasto destro senza trascinare (cellulare: pressione lunga) continua a posizionare il punto giallo; trascinando si sposta la vista. Sul cellulare, dopo la pressione lunga il punto giallo viene posizionato subito e il trascinamento successivo sposta la vista.
- Con «Metà Im z ≥ 0» il centro resta sull'asse reale (il pan verticale è disattivato e il campo Im è bloccato).
- Assi Re/Im, cerchi di riferimento, radici, punto giallo e percorso di Newton, piano di sezione e curve reali nel 3D sono ora riferiti al piano complesso reale, non al centro della finestra. Gli assi compaiono solo se rientrano nella finestra.
- Con «Metà Im z ≥ 0» la metà inferiore del piano di Gauss è ora molto più distinta: velo del colore di sfondo (82%) con tratteggio diagonale e linea continua sull'asse reale, al posto del grigio al 50%.
- I cerchi di riferimento della scala restano centrati sull'origine del piano complesso e seguono il pan. Con il centro spostato i raggi sono multipli del passo di scala (al massimo 6) che attraversano la finestra, tratteggiati solo dentro la finestra; l'etichetta sta nel punto visibile più vicino all'asse reale positivo.
- «Adatta R alle radici» calcola R rispetto al centro corrente.
- Conferma di una nuova f(z): il centro torna nell'origine prima del calcolo della finestra.
- Versione del formato JSON portata a 2.0. I file e i link delle versioni 1.x si aprono ancora; i file con versione maggiore di 2.x vengono rifiutati.

### Fixed

- Zoom del piano di Gauss: il limite massimo di zoom-out era fisso (8 unità del piano), quindi con R grande non si tornava a ridurre sotto R/8 (con R = 46 non si scendeva sotto 5,8×; con R = 100 si saltava subito a 8). Ora il limite scala con R e il minimo resta 0,2× (≈ 0,225×) come con R = 1,8.
- Zoom del piano di Gauss: scrive il livello di zoom in notazione fissa (prima sopra i 999 scriveva tipo 2.0e+3)
- JSON e link condivisibili non salvavano il range del grafico di sezione (asse reale): né «Zoom radici» né un range impostato a mano con rotella o trascinamento. Ora vengono salvati in `view.sectionView` (`mode`: `auto`, `roots` o `range`, con `center` e `halfWidth`) e ripristinati all'apertura; anche Annulla/Ripristina li considerano. I file senza questo campo (versioni precedenti) lasciano il grafico com'è.
- Formula mostrata nell'interfaccia: i coefficienti erano arrotondati a 2 decimali (−0.024525z² + z appariva come −0.02z² + z, con seconda radice apparente in 50 invece di 40.775). Ora usano 6 cifre significative senza zeri finali superflui, e notazione scientifica (es. 3.2·10⁻⁵) sotto 1e-4 e da 1e7, così un coefficiente non nullo non appare più come 0. Cambia solo il testo mostrato: coefficienti, calcoli, JSON ed export (formula con 9 cifre) restano identici.

### Notes

- Il grafico dell'asse reale e il piano di Gauss hanno finestre proprie e non seguono il centro 3D.
- La scala verticale |f| è normalizzata sul massimo nella finestra, quindi spostando il centro l'altezza del grafico può variare.


## [1.9]

### Changed

- Piano di Gauss a schermo intero: il piano usa tutta l'area dello schermo, senza più il quadrato centrale con bande nere ai lati (o sopra e sotto in verticale). Il lato corto continua a mostrare l'intervallo `scale`, quello lungo mostra di più.
- Il pannello dei dati del piano di Gauss è ancorato al bordo superiore dello schermo; sotto i 560 px di larghezza scende sotto la fila dei pulsanti d'angolo.
- Mappatura piano↔schermo indipendente dal rapporto d'aspetto: shader WebGL2, griglia, anelli e raggi polari, sezione, radici, etichette dei livelli |f|, anteprima durante il trascinamento di una radice, puntatore, pan, zoom, pizzico e scelta punto.

## [1.8] - 2026-11-07

### Added

- «Range pdg» (ex «Finestra R», tooltip «Range Piano di Gauss»): il fondo scala può arrivare a 100. Un clic sull'etichetta, blu e in grassetto come «Attiva la spunta», alterna il fondo scala 10 ↔ 100 senza cambiare il valore né la vista.
- Il valore è ora un input numerico modificabile (frecce e rotella con passo 0,05, valori al centesimo, fino a 100). Oltre 10 la scala estesa si attiva da sola.
- Import da JSON e da link: R fino a 100 rispettato subito. Oltre 10 si sceglie la scala 100, fino a 10 la scala 10.

### Changed

- Con scala 10 attiva e R > 10 (valore digitato o importato), la scala resta estesa: il valore non viene mai troncato. Si può tornare alla scala 10 solo quando R rientra in 0,1–10.
- All'avvio il controllo mostra il valore reale di R (1,8): prima lo slider indicava 2,0 mentre lo stato interno era 1,8.

### Fixed

- Readout del cursore: il separatore «·» alla fine di una riga che va a capo viene nascosto. Vale per il piano di Gauss, la vista sezione e il pannello a schermo intero.
- Importazione di R: il valore era limitato a 10 e arrotondato a 0,1 (vedi causa sotto).

## [1.7] - 2026-11-07

### Added

- Aggiunto nella vista sezione un pannello sovrapposto, visibile in full screen, con tutti i dati del cursore e la stessa formattazione del readout normale.
- Su vista Sezione, aggiunto un pulsante per spostare il pannello della sezione in alto o in basso al centro dell'area del modulo, senza invadere il diagramma della fase e con un controllo utilizzabile anche su mobile.

### Changed

- Differenziato lo sfondo del diagramma della fase da quello del modulo nella vista sezione con una tenue tinta crema, adattata al tema scuro e presente anche in full screen, senza modificare i colori delle curve.
- Spostato il pannello esistente del piano di Gauss in full screen dal basso a sinistra all'alto al centro, mantenendo entrambe le righe con dati del cursore e informazioni tecniche.
- Uniformato lo stile dei pannelli in full screen della sezione e del piano di Gauss: cornice nera sottile, angoli arrotondati, titolo centrato sul bordo superiore e spaziatura compatta. Mantenuti sfondi opachi distinti, grigio molto chiaro per la sezione e bianco per il piano di Gauss, con testo nero in entrambi i temi e visualizzazione sopra gli elementi del grafico.

### Fixed

- Ripristinato il piano di sezione sull'asse reale (offset d = 0 e angolo θ = 0°) alla sostituzione completa della funzione, incluso il caricamento di un esempio, sincronizzando controlli, stato interno e rappresentazione nelle varie viste.
- Preservata la sezione corrente durante l'aggiunta, lo spostamento o la modifica di singole radici, senza interferire con il ripristino di sezioni esplicitamente salvate in viste condivise o importate.

## [1.6] - 2026-11-06

### Added

- Nella vista sezione agiunta la curva Im f(Z) verde puntinata e nel cursore aggiunti Re f(z) e Im f(z) (stessi separatori), aggiunti anche nel cursore del piano di Gauss.
- Nel pannello aperto dall'ingranaggio, aggiunti due checkbox, per defualt marcati, per attivare/disattivare il plot di Re f(z) e Im f(z).
.

## [1.5] - 2026-11-06

### Added

- Lettura dinamica del cursore nella vista sezione, con valore di z complesso, modulo di z, arg di z espressa in gradi, modulo |f(z| e fase arg f(z) espressa in gradi.

### Changed

- Uniformate le letture del cursore della vista sezione e del piano di Gauss nella prima riga delle rispettive didascalie, con prefisso fisso 'Cursore:' e impaginazione stabile.
- Adottato il puntatore a crocetta nel grafico della vista sezione.
- Uniformata la notazione delle etichette comprese quelle accanto alle frecce arancioni e l’etichetta arg f(z) del grafico della fase, senza modificare parametrizzazione o calcoli.

### Fixed

- Corretta la notazione nelle etichette accanto alle frecce della vista sezione: f(z) al posto di f(x).

## [1.4] - 2026-11-06

### Added

- **Vista intersezione piano di sezione** (ex «Vista asse reale»): la terza vista mostra f lungo una retta qualunque del piano di Gauss; il piano di sezione resta ortogonale al piano di Gauss. L'asse reale è il caso d=0, θ=0° (default, identico alla 1.3). Un'icona a ingranaggio apre il pannello di configurazione.
- Geometria condivisa z(t) = u·(t + i·d), con u = e^(iθ): la usano piano di Gauss, vista 3D e grafico di sezione. L'asse orizzontale è etichettato «t — coordinata lungo la sezione»; t=0 è il piede della perpendicolare dall'origine (z₀ = i·d·u), non z=0.
- Modalità A «Offset e angolo»: slider d (da −10 a 10, passo 0,05; l'intervallo si allarga se il valore corrente lo supera) e θ (0°–360°, passo 1°, orientamento geometrico della retta e non fase di f); pulsante «Taglio sull'asse reale (d=0, θ=0°)».
- Modalità B «Due punti»: per ciascuno dei due punti una combo («Punto libero» oppure «Radice k: coordinate») e due slider Re/Im (passo 0,01), disabilitati quando il punto è collegato a una radice. Verso positivo da P₁ a P₂; il pannello mostra t₁, t₂, d e θ derivati. I punti collegati seguono le radici in tempo reale.
- Casi degeneri: con punti coincidenti o numericamente indistinguibili (distanza ≤ 1e-9·(1+|P|)) compare «Servono due punti distinti», viene conservata l'ultima sezione valida e la condizione è segnalata anche nelle altre due viste. Se una radice collegata sparisce o cambia, il punto diventa libero con le ultime coordinate e il pannello lo dice.
- Passaggio tra modalità senza salti: da B ad A gli slider ripartono da d e θ derivati; da A a B si ripristinano i punti precedenti se descrivono ancora lo stesso taglio, altrimenti si creano due punti liberi sulla retta (a t = ∓R/2). Le radici non vengono mai spostate.
- Grafico della fase sotto il grafico principale della terza vista (altezze 3:1, stesso asse t, stesso zoom e panoramica): arg f(z(t)) in [0°, 360°) con atan2. La polilinea si interrompe ai salti 360°↔0° (raccordandosi ai bordi, senza segmenti verticali) e dove la fase non è definita, cioè alle radici note e dove |f| ≤ 1e-9·max|f|; le radici sono segnate con linee rosse punteggiate.
- Piano di Gauss: retta di sezione magenta tratteggiata, ritagliata ai bordi della finestra, con tacchetta «t=0» in z₀.
- Vista 3D: stessa traccia sul piano di Gauss, contorno tratteggiato del piano di sezione ortogonale e tacchetta «t=0».
- Terza vista: pulsante schermo intero a destra di «Zoom radici», con lo stesso comportamento delle altre due viste (espande entrambi i grafici, mantiene il rapporto 3:1).
- Grafico di sezione: i massimi e minimi relativi di Re f compaiono anche quando il polinomio composto lungo la retta ha coefficienti reali (riconosciuti con tolleranza relativa 1e-9, per esempio per θ=180°). Con coefficienti composti complessi non vengono etichettati.
- Editor f(z): tre pulsanti a selezione esclusiva, zⁿ (Forma normale), (z−a) (Forma a radici) e TXT (Testo), con tooltip, nome accessibile, `aria-checked`, bordo verde e segno ✓ sul selezionato.
- Stato: nuovo campo `view.section` (`mode`, `offset`, `angleDeg`, `points` con `root`, `re`, `im`) incluso in salvataggio, «Esporta JSON», «Condividi questa vista» e Annulla/Ripristina.

### Changed

- «Condividi questa vista» è ora un'icona a tre nodi collegati accanto al titolo, a sinistra di «Readme - Ver. x.y», con tooltip; funziona anche con il pannello f(z) chiuso. Il vecchio pulsante nel pannello f(z) è stato rimosso; «Esporta JSON» resta nel pannello in tutte e tre le forme.
- Terza vista: la curva rossa tratteggiata è documentata come Re f(z(t)) (parte reale), non come la funzione complessa; il modulo |f(z(t))| resta blu. Frecce arancioni e pallini rossi seguono la coordinata t; i pallini rossi indicano le radici che appartengono davvero alla retta (tolleranza 1e-9·(1+|z|)).
- Vista 3D: le «Curve reali nel 3D» seguono la retta di sezione e sono limitate al dominio |z| ≤ R (con |d| ≥ R non si disegnano).
- Versione dell'app da 1.3 a 1.4. I file JSON e i link della 1.3 (e precedenti), privi di `view.section`, restano caricabili e ripristinano il taglio sull'asse reale.

### Removed

- Terza vista: pulsante «Auto». L'adattamento automatico dell'intervallo t resta attivo internamente; «Zoom radici» è invariato.

### Known limitations

- Il collegamento di un punto a una radice è per indice, non per identificatore persistente: se le radici vengono rinumerate senza cambiare il loro numero, il punto resta sull'indice.
- Passando da B ad A con un θ non intero lo slider mostra il valore arrotondato; il taglio non salta, ma al primo movimento dello slider l'angolo si aggancia al grado intero.
- Verifiche automatiche eseguite in Chromium headless (desktop e mobile); non eseguite prove su dispositivi reali.

## [1.3] - 2026-11-05

### Added
- Pannello «Controlli piano»: pulsante «Radice dal piano», collegato alla stessa funzione (`startPick`) del pulsante nell'editor f(z). Con l'editor chiuso o in Forma normale/Testo apre l'editor, passa a «Forma a radici» con i gestori esistenti e avvia la scelta sul piano. Resta disabilitato, con tooltip che ne spiega il motivo, se la scelta è già in corso, se il grado totale è già 8 o se f(z) è costante.
- Grafico sull'asse reale, pulsante «Auto» (attivo di default): sceglie l'intervallo x in modo che i valori molto grandi di |f| non schiaccino radici, minimi e massimi. I valori della funzione non vengono alterati; le caratteristiche rimaste fuori intervallo sono elencate sotto il grafico e «Auto» disattivato ripristina [−R, R].
- Grafico sull'asse reale, coefficienti non tutti reali: frecce arancioni verticali nei punti in cui si annulla solo Re f(x), con l'etichetta «Im f(x) = n» sul lato della coda e anti-sovrapposizione tra etichette. Le vere radici reali (Re f = Im f = 0) sono disegnate come punto rosso, senza freccia.
- Box «Punto scelto», con i bacini di Newton attivi: scritta blu in grassetto «Modalità fase», cliccabile (anche da tastiera) per disattivare i bacini.

### Changed
- Pannello f(z) della vista 3D: «Esporta JSON» e «Condividi questa vista» sono in una riga comune (`#ed-act`), esterna alle sezioni che cambiano con la combo, e sono quindi disponibili in Forma normale, Forma a radici e Testo (prima solo in Testo). Stessi id, gestori e stato dei due comandi.
- Editor f(z), «Forma a radici»: il pulsante «Dal piano» è ora «Radice dal piano».
- Versione dell'app da 1.2 a 1.3 (i file JSON della 1.2 restano caricabili).

### Fixed
- Bacini di Newton (shader WebGL): il test di convergenza usava una soglia fissa |f| < 1e-5, inferiore al rumore di arrotondamento fp32 di f(z) dove i termini del polinomio sono grandi (qui vicino alla radice z₅ ≈ 3.94 − 0.46i, con |z| ≈ 4). La soglia è ora max(1e-5, 4e-7·Σ|c_k||z|^k). La zona risultava nera o granulosa a seconda dell'hardware; ora è classificata allo stesso modo ovunque.

## [1.2] - 2026-11-05

### Changed

**Vista 3D accelerata (WebGL2)**
- Superficie, piano di quota e curva di livello |f| = quota sono disegnati con WebGL2. I vertici vengono caricati sulla GPU solo quando cambiano funzione, dominio, R, altezza, scala logaritmica o palette; ruotare, zoomare o spostare il grafico aggiorna solo la camera.
- La geometria resta calcolata in FP64 sulla CPU (radici, punti critici, valori di sella, Newton, grafico reale, colori); alla GPU va una copia FP32 in coordinate normalizzate.
- Profondità reale (z-buffer). Sopra quota «trasparente»: alpha 0,3 con tessere ordinate da lontano a vicino. Assi, scala |f|, curve reali, punto di Newton, cerchi di riferimento e radici restano disegnati in 2D con gli stessi livelli di prima.
- Poligoni concavi (mesh deformata vicino alle radici) triangolati con ear clipping, così non restano buchi nella superficie.
- Buffer di profondità azzerato a ogni disegno (più disegni nello stesso frame, ad esempio all'avvio o trascinando le radici, non si influenzano).
- Senza WebGL2 accelerato (assente, solo software, shader non compilato, contesto perso) la vista usa il disegno Canvas 2D della 1.1 e lo dice sotto la figura.

**Altre ottimizzazioni**
- Un solo ridisegno 3D per frame anche con molti eventi di puntatore/rotella.
- Colori del tema in cache (niente `getComputedStyle` a ogni frame).
- Quota |f| e «Anima |f|» aggiornano solo testo, piano e 3D (non più Newton e grafico reale).
- Ricalcolo delle altezze senza costruire stringhe colore per quad.

**Compatibilità**
- JSON e link espongono versione 1.2; i file della 1.1 si aprono invariati.
- La rotazione automatica resta di 0,008 rad per frame, come nella 1.1 (non dipende dal tempo).

### Fixed

- Piano di Gauss: dopo il cambio di risoluzione dell'anteprima durante il trascinamento di una radice il canvas WebGL viene ridisegnato subito (prima restava vuoto per un frame: lampo bianco).

## [1.1] - 2026-11-02

### Added

- Pubblicazione dell’app su GitHub Pages.
- Pulsante Info con collegamento al README.
- Pulsante “Condividi questa vista” copia nella clipboard di sistema URL con parametri codificati in Base64.

### Changed

- Aggiornamento del manuale con le nuove funzionalità.

### Fixed

- Correzione dei collegamenti all’app nel README.
- Aggiunta di `index.html` con reindirizzamento all’app dall’indirizzo base del sito.

## [1.0] - 2026-10-31

### Added

- Esploratore_di_Polinomi_Ver_1.0.html - App html5 utilizzabile su computer o mobile
- Manuale_Esploratore_polinomi.md
- Cubica.md - alcune note sulla funzione cubica usata come spunto iniziale per la realizzazione di questa app.
- 
- Pubblicazione prima versione pubblica. Sviluppata nei CatSW labs su workstation HAL9000-MK2
  - (versione alpha CR interna prima della pubblicazione 7.8)

---  

[@IK0VCK]: https://github.com/IK0VCK

