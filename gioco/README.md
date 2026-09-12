# Tempesta Undici

Calcio-RPG a turni per il sito della Gelateria Miki. Tre file, nessuna
dipendenza, nessun build: `index.html`, `game.css`, `game.js`.

Si apre da `gioco/index.html` (serve un server, non `file://`, perché la
carriera usa `localStorage`):

```bash
python3 -m http.server 8000
# poi http://localhost:8000/gioco/
```

## Come funziona una partita

Una partita è una catena di **duelli**. Chi ha la palla sceglie la mossa, chi
difende sceglie la risposta, e vince chi somma più potenza:

```
potenza = statistica + (tecnica × elemento) + vantaggio elementare + tempismo + caso
```

- **Statistica** — dipende dall'azione: dribbling pesa controllo e agilità, il
  passaggio soprattutto controllo, il tiro solo tiro, la parata solo parata.
- **Tecnica** — costa TP e aggiunge potenza. Ogni giocatore ne porta due,
  scelte nello spogliatoio fra quelle sbloccate e compatibili col ruolo.
- **Elemento** — Fiamma › Bosco › Vento › Roccia › Fiamma. In vantaggio la
  tecnica vale 1,25; in svantaggio 0,8. Vale anche per chi gioca senza tecnica,
  con un più o meno sei.
- **Tempismo** — la barra che attraversa lo schermo: al centro vale +16, nella
  fascia larga +8, fuori niente.
- **Caso** — fino a 14 punti per parte, quanto basta perché nessun duello sia
  già deciso in partenza.

Il campo ha quattro zone (difesa, centrocampo, trequarti, area). Ogni duello
vinto in attacco fa avanzare di una zona; dall'area si tira. Il portiere che
para di misura respinge e la palla resta lì; una conclusione vincente di
misura è un palo. Novanta minuti, quattro per azione, TP che rientrano in
parte all'intervallo.

La **Carica Miki** sale a ogni duello vinto: al 100% sblocca il *Tornado
Gelato*, la tecnica di squadra, che consuma tutta la barra.

## Progressione

Quattro squadre in fila. Ogni vittoria nuova sblocca **due tecniche** e vale
**due punti allenamento** (+4 a una statistica). Tutto sta in `localStorage`,
sotto la chiave `miki-tempesta-undici-v1`; il pulsante «Azzera la carriera»
riporta all'inizio.

## Dove mettere le mani

| Cosa | Dove |
|---|---|
| Tecniche speciali | `TECH` in `game.js` — nome, tipo, elemento, potenza, TP |
| Rosa della Miki Eleven | `ROSTER` |
| Squadre del torneo | `OPPONENTS` — base, assi, tecniche, premi |
| Numeri dei duelli | `attackStat`, `defenseStat`, `resolveDuel` |
| Modulo in campo | `FORMATION` e `SPOTS` |

Delle squadre avversarie si scrivono a mano solo gli assi: il resto della rosa
nasce dal valore base, dal ruolo e da un hash del nome, così la stessa
formazione si ripresenta identica a ogni partita.

## Accessibilità

Tasti numerici per le mosse (il numero è stampato su ogni opzione), `Spazio` per fermare la barra, focus sempre
visibile, cronaca in `aria-live`. Con `prefers-reduced-motion` spariscono
pause e animazioni: resta la barra del tempismo, che è la meccanica, ma più
lenta.

## Personaggi

Squadre, giocatori e tecniche sono inventati e ambientati nel Tigullio. È un
omaggio ai calcio-RPG giapponesi scritto da zero: nessun nome, disegno o testo
di altri.
