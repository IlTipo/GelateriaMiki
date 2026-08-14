# Guida per aggiornare il sito

Questa guida è per chi gestisce la gelateria, non per programmatori.
Tutto quello che si cambia normalmente sta in **due file**:

| Cosa vuoi cambiare | File da aprire |
|---|---|
| Gusti, orari, telefono, numero WhatsApp, indirizzo | `assets/js/data.js` |
| Testi del sito (titoli, descrizioni) nelle 6 lingue | `assets/js/i18n.js` |
| Foto | cartella `assets/img/` |

Regola d'oro: **cambia solo quello che sta fra le virgolette**. Virgolette, virgole
e parentesi devono restare dove sono.

---

## ⚠️ Quattro cose da sistemare prima di pubblicare

### 1. Il numero WhatsApp

In `assets/js/data.js` c'è questa riga:

```js
whatsapp: '390185293296',
```

Al momento c'è il **numero fisso** del locale. Il pulsante "Invia su WhatsApp"
funziona **solo se quel numero è registrato su WhatsApp Business**.

- Se avete già WhatsApp Business sul fisso: non toccate niente.
- Se usate un **cellulare** per gli ordini: scrivete quel numero al posto di
  questo, in formato internazionale, **solo cifre, senza `+` e senza spazi**.
  Esempio: il numero `333 123 4567` si scrive `393331234567`.

Finché non è sistemato, chi preme "Invia su WhatsApp" vede una pagina di errore.

### 2. L'orario del giovedì

Nell'elenco che avete mandato il giovedì era vuoto. Ho messo **07:30 – 01:00**
(uguale al venerdì). Se è sbagliato, in `data.js` cercate:

```js
4: [[HM(7, 30), HM(25, 0)]],    /* giovedì   07:30 – 01:00  ← DA CONFERMARE */
```

`HM(7, 30)` vuol dire "le 7 e 30". Per un orario dopo mezzanotte si somma 24:
l'una di notte è `HM(25, 0)`, le 2 di notte `HM(26, 0)`.
Va corretto anche il blocco `openingHoursSpecification` in `index.html`
(è quello che legge Google).

### 3. Le recensioni sono segnaposto

La sezione "Dicono di noi" mostra tre riquadri con scritto *"Incolla qui una
recensione vera dei tuoi clienti"*. È voluto: **non ho inventato recensioni**,
perché pubblicare finte recensioni su un locale vero è scorretto e vietato.

Prima di andare online: apri la pagina Google della gelateria, copia tre
recensioni reali e mettile in `assets/js/data.js`, in fondo al file:

```js
const REVIEWS = [
  { t: 'Il pistacchio migliore della riviera.', a: 'Giulia P.', stars: 5 },
  { t: null, a: null, stars: 5 },
  { t: null, a: null, stars: 4 }
];
```

`t` è il testo, `a` il nome di chi l'ha scritta, `stars` il numero di stelle.
Il voto 3,7 su 429 accanto al titolo invece è quello vero e si aggiorna in
`CONFIG` (`rating` e `reviews`).

### 4. I gusti sono un elenco realistico, non il vostro

Avete scelto "niente prezzi, solo i gusti", quindi ho scritto 29 gusti tipici di
una gelateria ligure. **Non sono la vostra vetrina reale.** Vanno confrontati con
quello che fate davvero: si aggiungono, si tolgono e si rinominano in `data.js`
(vedi sotto).

---

## Cambiare i gusti

In `assets/js/data.js`, dentro `FLAVOURS`, ogni gusto è un blocco così:

```js
{ id:'pistacchio', n:'Pistacchio', c:'#A9C06B', g:'creme', top:true, d:{
  it:'Pistacchi veri, senza coloranti.', en:'Real pistachios, no colouring.',
  de:'Echte Pistazien, ohne Farbstoffe.', fr:'De vraies pistaches, sans colorant.',
  es:'Pistachos de verdad, sin colorantes.', ar:'فستق حقيقي، بلا ألوان صناعية.' }},
```

| Voce | Cosa fa |
|---|---|
| `id` | Nome interno. Deve essere unico, tutto minuscolo, senza spazi né accenti. |
| `n` | Il nome che si vede. **Resta in italiano in tutte le lingue**: è il nome del prodotto. |
| `c` | Il colore della pallina sul sito, in formato `#RRGGBB`. |
| `g` | Categoria: `creme`, `frutta` oppure `speciali`. Decide sotto quale filtro appare. |
| `top` | Metti `top:true` se è fra i più richiesti (compare l'etichetta e il filtro "Più richiesti"). Se non lo è, togli tutta la scritta `top:true,`. |
| `sorbetto` | Metti `sorbetto:true` se è un sorbetto a base d'acqua, senza latte. |
| `d` | La descrizione breve nelle 6 lingue. Tienila corta: una riga. |

**Per togliere un gusto**: cancella tutto il blocco, dalla `{` alla `}}`, virgola compresa.

**Per aggiungerne uno**: copia un blocco esistente, incollalo sotto e cambia i valori.

### Quali gusti finiscono in evidenza

In fondo a `data.js` ci sono due elenchi che decidono cosa appare nelle sezioni
grandi della home. Basta scriverci dentro gli `id` dei gusti:

```js
const FEATURED = ['pistacchio', 'fragola', 'fondente', 'limone'];   /* le 4 card grandi */
const SELLERS  = ['crema-miki', 'stracciatella', 'nocciola', 'basilico', 'amarena'];
```

Per le quattro card grandi conviene scegliere gusti di **colori diversi fra
loro**: il colore della card si ricava da solo dal colore della pallina.

**Se non sai tradurre in tutte le lingue**: scrivi il testo italiano in tutte e sei.
Meglio un italiano leggibile che una traduzione sbagliata.

### Colori consigliati per le palline

`#FBF5E8` panna · `#C9975E` nocciola · `#A9C06B` pistacchio · `#4A2C1E` cioccolato
`#E4738A` fragola · `#F4E58A` limone · `#8C4A6B` frutti di bosco · `#86C9B4` menta

---

## Cambiare gli orari

Sempre in `data.js`. Ci sono due tabelle: `HOURS_SHOP` (gelateria) e
`HOURS_DELIVERY` (consegne). I numeri a sinistra sono i giorni:
**0 = domenica, 1 = lunedì, 2 = martedì … 6 = sabato.**

```js
3: [[HM(7, 30), HM(24, 30)]],   /* mercoledì 07:30 – 00:30 */
```

- **Giorno chiuso**: metti le parentesi quadre vuote → `2: [],`
- **Doppio turno** (es. 07:00–14:00 e 16:00–24:00):
  `1: [[HM(7,0), HM(14,0)], [HM(16,0), HM(24,0)]],`
- **Chiusura dopo mezzanotte**: somma 24 alle ore.
  Mezzanotte e mezza = `HM(24,30)`, l'una = `HM(25,0)`, le due = `HM(26,0)`.

Il cartello "Aperto ora / Chiuso ora" e il giorno evidenziato nella tabella si
aggiornano da soli, sull'ora italiana, anche se chi guarda è all'estero.

---

## Cambiare i testi

In `assets/js/i18n.js`. Il file è diviso in sei blocchi, uno per lingua
(`it:`, `en:`, `de:`, `fr:`, `es:`, `ar:`). Dentro, ogni riga è così:

```js
'hero.t1': 'Un cono, il mare,',
```

La parte a sinistra dei due punti (`'hero.t1'`) è l'etichetta: **non si tocca mai**.
Si cambia solo il testo a destra.

Se cambi una frase in italiano, cerca la stessa etichetta negli altri cinque
blocchi e cambia anche lì, altrimenti resta la versione vecchia.

Se dentro il testo ti serve un apostrofo, usa quello curvo `’` (non `'`),
altrimenti la riga si rompe.

---

## Cambiare le foto

Nella cartella `assets/img/`:

| File | Dove appare |
|---|---|
| `logo-miki.png` | Sigillo grande (hero, timbro sulle foto) |
| `logo-miki-sm.png` | Logo piccolo in alto e nel footer |
| `favicon.png` | Icona nella linguetta del browser |
| `coppa-gelato-*.jpg/webp` | La foto della coppa |
| `dehors-*.jpg/webp` | La facciata del locale |

Per sostituire una foto servono le versioni ridotte (480 e 800 pixel di larghezza)
in `.jpg` e in `.webp`: è quello che rende il sito veloce da telefono.
Se non sai come farle, sostituisci il file `.jpg` grande e chiedi a chi ti segue il
sito di rigenerare le altre.

**Che foto servono** (in ordine di utilità):
1. La vetrina dei gusti, dall'alto, con le vaschette piene
2. Due o tre coni in mano, con il porto sullo sfondo
3. L'interno del bar e il bancone
4. Chi ci lavora
5. Un video breve, verticale, della pallina che viene servita

---

## Altre cose

**Aggiungere Instagram o Facebook**: in `data.js`, compila
`instagram: ''` e `facebook: ''` con l'indirizzo completo del profilo.

**Partita IVA e dati fiscali**: sono obbligatori nel footer. Al momento c'è un
segnaposto. Si cambia in `i18n.js`, chiave `'footer.credit'`, in tutte e sei le lingue.

**Il dominio**: quando il sito sarà online sostituisci `https://gelateriamiki.it/`
in `index.html` (compare nelle righe `canonical`, `hreflang` e nel blocco
`application/ld+json`) con l'indirizzo vero.

**Le recensioni (3,7 · 429)**: sono scritte in `data.js` (`rating` e `reviews`) e
in `i18n.js` (`hero.v.reviews`). Non si aggiornano da sole: vanno cambiate a mano
ogni tanto, oppure tolte.
