# Gelateria Miki — sito ufficiale

Sito vetrina e ordini a domicilio per **Bar Gelateria Miki**, Via Tommaso Bottaro 10,
Santa Margherita Ligure (GE).

HTML, CSS e JavaScript statici. Nessun build, nessun framework, nessuna dipendenza
da installare: si copiano i file su un hosting e il sito è online.

👉 **Per aggiornare gusti, orari e testi leggi [CONTENUTI.md](CONTENUTI.md).**
Quel file è scritto per chi gestisce il locale, non per sviluppatori, e contiene
anche le **quattro cose da sistemare prima di pubblicare**.

---

## Cosa fa

- **Sei lingue** — italiano, inglese, tedesco, francese, spagnolo e arabo.
  L'arabo gira l'intera interfaccia da destra a sinistra (RTL). La lingua si
  rileva dal browser, si può forzare con `?lang=de` e resta memorizzata.
- **Ordine a domicilio via WhatsApp** — il cliente sceglie i gusti dalla vetrina
  e i formati (coni, coppe, vaschette da 250 g a 1 kg), lascia i suoi dati e
  parte un messaggio WhatsApp già scritto. Nessun backend, nessun pagamento
  online, nessun costo di gestione.
- **Aperto / chiuso in tempo reale** — calcolato sull'ora di Roma, quindi
  corretto anche per un turista che guarda dal telefono con il fuso di casa.
  Gestisce le chiusure oltre la mezzanotte (sabato fino alle 2).
- **Animazioni a tema gelateria** — cono con le palline che cadono a catena,
  gocce che colano, il mare ligure che scorre, zuccherini che salgono, il
  sigillo del logo che ruota, nastro dei gusti, comparse allo scroll.
- **Accessibile** — navigabile da tastiera, focus sempre visibile, contrasti
  AA, etichette per screen reader, e `prefers-reduced-motion` che spegne
  tutto il movimento mostrando subito lo stato finale.

## Le sezioni della home

Hero · gusti in evidenza (4 card colorate) · componi la tua coppa (4 passaggi) ·
i più richiesti · vetrina completa con filtri · il bar · il locale · recensioni ·
orari · trova il negozio · banda ordine WhatsApp · footer.

Il colore di ogni card si ricava dal colore del gusto: si cambia un gusto in
`data.js` e la card si ritinge da sola.

## Struttura

```
index.html               tutta la pagina + libreria di icone SVG + dati strutturati
assets/css/style.css     design system e stili
assets/js/data.js        ⭐ gusti, orari, recapiti — il file da modificare
assets/js/i18n.js        ⭐ tutti i testi nelle 6 lingue
assets/js/app.js         logica (lingue, ordine, orari, animazioni)
assets/img/              logo e foto, in più misure e formati
CONTENUTI.md             guida per il proprietario
gioco/                   Tempesta Undici, il calcio-RPG del sito (vedi gioco/README.md)
```

## Il gioco

In `gioco/` c'è **Tempesta Undici**, un calcio-RPG a turni con tecniche
speciali, elementi e un torneo in quattro tappe ambientato nel Tigullio. Stessa
palette del sito, stessa regola: HTML, CSS e JavaScript, niente dipendenze.
Vive per conto suo su `gioco/index.html` e non è collegato dalla home: per
metterlo in vetrina basta un link a `gioco/`. I dettagli sono in
[gioco/README.md](gioco/README.md).

## Come guardarlo in locale

Serve un server, non basta aprire il file: le immagini `<picture>` e il
`localStorage` non funzionano da `file://`.

```bash
python3 -m http.server 8000
# poi apri http://localhost:8000
```

## Come pubblicarlo

Il sito è statico, quindi va ovunque. Le due strade più semplici:

**Netlify o Vercel** — trascina la cartella nella loro pagina, oppure collega
questo repository. Certificato HTTPS e dominio inclusi.

**GitHub Pages** — Settings → Pages → Branch: `main`, cartella `/ (root)`.

In entrambi i casi, dopo la pubblicazione sostituisci `https://gelateriamiki.it/`
in `index.html` con l'indirizzo reale (compare nel `canonical`, negli `hreflang`
e nel blocco dati strutturati).

## Scelte tecniche, e perché

**Niente framework.** Un sito vetrina di una pagina non ha bisogno di React: il
risultato è più veloce, non invecchia, e fra tre anni si aprirà ancora con un
editor di testo senza dover reinstallare nulla.

**Animazioni solo con `transform` e `opacity`.** Sono le due proprietà che il
browser anima sulla GPU senza ricalcolare il layout: restano fluide anche su un
telefono di fascia bassa sotto il sole di agosto. Le comparse sono gestite da
`IntersectionObserver`, non da eventi di scroll.

**Palette campionata dal logo.** Il petrolio `#1F4D67` è il colore vero del
sigillo, letto pixel per pixel dall'immagine. Tutto il resto — le forme ondulate,
i bordi che colano, il timbro sulle foto — nasce dal bordo a dodici lobi del logo.

**Il logo è stato ripulito.** L'originale era uno screenshot su fondo grigio: è
stato ritagliato in cerchio, reso trasparente e salvato in PNG e WebP a più misure.

**Nessuna recensione inventata.** La sezione "Dicono di noi" esiste come
componente, ma i tre riquadri contengono un promemoria a incollare recensioni
vere. Scrivere finte testimonianze per un locale reale non è una scelta di
design: è materiale falso pubblicato a nome di clienti che non esistono.

**Niente `aggregateRating` nei dati strutturati.** Il 3,7 su 429 recensioni è di
Google: ripubblicarlo come voto proprio nello schema viola le linee guida di
Google sui rich result. Sul sito è mostrato con l'attribuzione esplicita
"Recensioni Google", che è corretto.

## Compatibilità

Chrome, Safari, Firefox ed Edge aggiornati, su desktop e mobile. Usa
`inset-inline`, `clamp()`, `:focus-visible`, `text-wrap: balance` e `color-mix()`:
tutto supportato dal 2023 in poi. Su browser più vecchi il sito resta leggibile
e usabile, perde qualche rifinitura.

## Cose note, da fare

- [ ] Verificare che il numero WhatsApp sia registrato su WhatsApp Business
- [ ] Confermare l'orario del giovedì
- [ ] Sostituire le tre recensioni segnaposto con recensioni vere da Google
- [ ] Sostituire l'elenco gusti con la vetrina reale
- [ ] Inserire partita IVA e dati fiscali nel footer
- [ ] Aggiungere foto e video del locale
- [ ] Verificare l'elenco allergeni con chi prepara il gelato
