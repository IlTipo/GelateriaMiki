/* ==========================================================================
   Tempesta Undici — calcio-RPG della Gelateria Miki
   Vanilla JS, nessuna dipendenza. Una partita è una catena di duelli:
   chi ha la palla sceglie la mossa, chi difende sceglie la risposta,
   vince chi somma più potenza fra statistiche, tecnica, elemento e tempismo.
   ========================================================================== */
'use strict';

/* ---------- 1. Utilità ---------- */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const rand = (n) => Math.random() * n;
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** Le pause narrative spariscono se l'utente ha chiesto meno movimento. */
const beat = (ms) => wait(REDUCED ? Math.min(ms, 120) : ms);

/** Hash stabile: due partite generano la stessa rosa avversaria. */
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0);
}

/* ---------- 2. Elementi ---------- */
const ELEMENTS = {
  fiamma: { name: 'Fiamma', color: '#e2573c', beats: 'bosco' },
  bosco:  { name: 'Bosco',  color: '#5f9e52', beats: 'vento' },
  vento:  { name: 'Vento',  color: '#4bb0d8', beats: 'roccia' },
  roccia: { name: 'Roccia', color: '#c08b4e', beats: 'fiamma' },
};

/** 1.25 in vantaggio, 0.8 in svantaggio, 1 fra elementi neutri. */
function elementMult(attacker, defender) {
  if (!attacker || !defender || attacker === defender) return 1;
  if (ELEMENTS[attacker].beats === defender) return 1.25;
  if (ELEMENTS[defender].beats === attacker) return 0.8;
  return 1;
}

/* ---------- 3. Tecniche speciali ---------- */
const TECH = {};
[
  /* Tiri */
  { id: 'meteora',   name: 'Meteora Ardente',      kind: 'tiro', element: 'fiamma', power: 26, tp: 14 },
  { id: 'solare',    name: 'Colpo Solare',         kind: 'tiro', element: 'fiamma', power: 34, tp: 20 },
  { id: 'ciclone',   name: 'Ciclone di Portofino', kind: 'tiro', element: 'vento',  power: 28, tp: 16 },
  { id: 'spirale',   name: 'Spirale del Tigullio', kind: 'tiro', element: 'vento',  power: 36, tp: 22 },
  { id: 'radice',    name: 'Radice Ribelle',       kind: 'tiro', element: 'bosco',  power: 25, tp: 13 },
  { id: 'alloro',    name: 'Frusta di Alloro',     kind: 'tiro', element: 'bosco',  power: 33, tp: 19 },
  { id: 'frana',     name: 'Frana del Monte',      kind: 'tiro', element: 'roccia', power: 30, tp: 18 },
  { id: 'martello',  name: 'Martello di Ardesia',  kind: 'tiro', element: 'roccia', power: 38, tp: 24 },
  /* Dribbling */
  { id: 'onda',      name: "Passo d'Onda",         kind: 'dribbling', element: 'vento',  power: 18, tp: 9 },
  { id: 'mareggiata',name: 'Finta Mareggiata',     kind: 'dribbling', element: 'vento',  power: 25, tp: 14 },
  { id: 'specchio',  name: 'Doppio Specchio',      kind: 'dribbling', element: 'bosco',  power: 20, tp: 11 },
  { id: 'scintilla', name: 'Scatto Scintilla',     kind: 'dribbling', element: 'fiamma', power: 23, tp: 13 },
  { id: 'sasso',     name: 'Spalla di Sasso',      kind: 'dribbling', element: 'roccia', power: 22, tp: 12 },
  /* Contrasti */
  { id: 'muro',      name: "Muro d'Ardesia",       kind: 'contrasto', element: 'roccia', power: 22, tp: 12 },
  { id: 'ancora',    name: 'Ancora di Ferro',      kind: 'contrasto', element: 'roccia', power: 29, tp: 17 },
  { id: 'rete',      name: 'Rete da Pesca',        kind: 'contrasto', element: 'bosco',  power: 24, tp: 14 },
  { id: 'tramontana',name: 'Morso di Tramontana',  kind: 'contrasto', element: 'vento',  power: 26, tp: 15 },
  { id: 'brace',     name: 'Passo di Brace',       kind: 'contrasto', element: 'fiamma', power: 25, tp: 15 },
  /* Parate */
  { id: 'risacca',   name: 'Mani di Risacca',      kind: 'parata', element: 'vento',  power: 26, tp: 13 },
  { id: 'polare',    name: 'Guanto Polare',        kind: 'parata', element: 'bosco',  power: 30, tp: 16 },
  { id: 'panna',     name: 'Muraglia di Panna',    kind: 'parata', element: 'roccia', power: 36, tp: 20 },
  { id: 'fornace',   name: 'Presa Fornace',        kind: 'parata', element: 'fiamma', power: 32, tp: 18 },
  /* Tecnica di squadra: costa la Carica, non i TP */
  { id: 'tornado',   name: 'Tornado Gelato',       kind: 'combo', element: 'vento',  power: 54, tp: 0 },
].forEach((t) => { TECH[t.id] = t; });

const KIND_ROLES = {
  tiro: ['ATT', 'CEN'],
  dribbling: ['ATT', 'CEN', 'DIF'],
  contrasto: ['DIF', 'CEN'],
  parata: ['PT'],
};

/* ---------- 4. Giocatori ---------- */
const ROLE_BIAS = {
  PT:  { tiro: -20, controllo: -8, pressione: -4, agilita: -2, parata: 16 },
  DIF: { tiro: -12, controllo: -3, pressione: 10, agilita: -2, parata: -34 },
  CEN: { tiro: -2,  controllo: 8,  pressione: 2,  agilita: 5,  parata: -34 },
  ATT: { tiro: 11,  controllo: 2,  pressione: -8, agilita: 6,  parata: -34 },
};
const ROLE_NAME = { PT: 'Portiere', DIF: 'Difensore', CEN: 'Centrocampo', ATT: 'Attacco' };

/**
 * Costruisce un giocatore: le statistiche nascono dal valore base, dal ruolo
 * e da una variazione deterministica ricavata dal nome, così la stessa rosa
 * avversaria si ripresenta identica a ogni partita.
 */
function mkPlayer(name, role, element, base, tech = [], number = 0) {
  const bias = ROLE_BIAS[role];
  const seed = hash(name);
  const jitter = (k) => ((seed >>> (k * 3)) % 9) - 4;
  const stats = {};
  ['tiro', 'controllo', 'pressione', 'agilita', 'parata'].forEach((key, i) => {
    stats[key] = clamp(Math.round(base + bias[key] + jitter(i)), 12, 99);
  });
  return {
    id: name.toLowerCase().replace(/[^a-z]/g, ''),
    name, role, element, stats, number: number || 0,
    tech: tech.slice(0, 2),
    tpMax: 34 + Math.round(base / 4),
  };
}

/** La rosa della Miki Eleven: l'unica scritta a mano nome per nome. */
const ROSTER = [
  mkPlayer('Nico Rissetto', 'PT',  'roccia', 67, ['risacca'], 1),
  mkPlayer('Bea Canepa',    'DIF', 'bosco',  60, ['muro'],    4),
  mkPlayer('Otto Bregante', 'DIF', 'roccia', 63, [],          5),
  mkPlayer('Sami Delfino',  'CEN', 'vento',  66, ['onda'],   10),
  mkPlayer('Yuri Bagnasco', 'CEN', 'bosco',  61, [],          8),
  mkPlayer('Lia Ferrando',  'CEN', 'fiamma', 62, [],          7),
  mkPlayer('Teo Amarena',   'ATT', 'fiamma', 70, ['meteora'], 9),
  mkPlayer('Mara Ghio',     'ATT', 'vento',  64, [],         11),
];

const HOME_DEF = {
  id: 'miki', name: 'Miki Eleven', short: 'MIK', color: '#e3a950',
  motto: 'Il campetto dietro la gelateria',
};

/**
 * Le quattro squadre del torneo. Ogni voce elenca solo gli assi con nome e
 * tecnica: il resto della rosa viene generato dal valore base e dal ruolo.
 */
const OPPONENTS = [
  {
    id: 'porto', name: 'Bar del Porto', short: 'POR', color: '#4bb0d8', base: 61,
    motto: 'Pallone fra i tavolini, gioco corto e testardo',
    techChance: 0.3, element: 'vento',
    aces: [
      { name: 'Gigi Pescetto', role: 'PT',  element: 'vento',  bonus: 4, tech: [] },
      { name: 'Rocco Bozzo',   role: 'CEN', element: 'roccia', bonus: 6, tech: ['sasso'] },
      { name: 'Ivan Pontremoli', role: 'ATT', element: 'fiamma', bonus: 7, tech: ['meteora'] },
    ],
    names: ['Toni Isola', 'Cesare Mandelli', 'Nino Prato', 'Aldo Ruffini', 'Piero Costa'],
    reward: ['specchio', 'tramontana'],
  },
  {
    id: 'royal', name: 'Portofino Royal', short: 'ROY', color: '#d8b25a', base: 65,
    motto: 'Eleganza in uscita, coltellata in contropiede',
    techChance: 0.5, element: 'bosco',
    aces: [
      { name: 'Edoardo Mareta', role: 'PT',  element: 'bosco',  bonus: 6, tech: ['risacca'] },
      { name: 'Ludovica Sanna', role: 'CEN', element: 'vento',  bonus: 8, tech: ['mareggiata'] },
      { name: 'Bruno Castelli', role: 'ATT', element: 'bosco',  bonus: 9, tech: ['radice', 'scintilla'] },
    ],
    names: ['Guido Riva', 'Elsa Bonomi', 'Carlo Ansaldo', 'Franco Pini', 'Dario Levanto'],
    reward: ['ciclone', 'polare'],
  },
  {
    id: 'tempesta', name: 'Tempesta Tigullio', short: 'TIG', color: '#c0563f', base: 67,
    motto: 'Pressano come una libecciata di novembre',
    techChance: 0.68, element: 'fiamma',
    aces: [
      { name: 'Ariel Fossati',  role: 'PT',  element: 'fiamma', bonus: 5,  tech: ['fornace'] },
      { name: 'Duccio Rapallo', role: 'DIF', element: 'roccia', bonus: 8,  tech: ['ancora'] },
      { name: 'Kira Bolzaneto', role: 'ATT', element: 'fiamma', bonus: 11, tech: ['solare', 'scintilla'] },
    ],
    names: ['Sasha Merlo', 'Tino Grondona', 'Vera Lusito', 'Momo Saidi', 'Ugo Ferrarin'],
    reward: ['alloro', 'ancora'],
  },
  {
    id: 'monte', name: 'Leggende del Monte', short: 'MON', color: '#5f9e52', base: 68,
    motto: 'Dicono che giochino da prima che aprisse la gelateria',
    techChance: 0.85, element: 'roccia',
    aces: [
      { name: 'Orso Pagana',     role: 'PT',  element: 'roccia', bonus: 6,  tech: ['panna', 'polare'] },
      { name: 'Selva Corniglia', role: 'DIF', element: 'bosco',  bonus: 9,  tech: ['rete', 'ancora'] },
      { name: 'Ettore Vetta',    role: 'CEN', element: 'vento',  bonus: 10, tech: ['spirale', 'mareggiata'] },
      { name: 'Nadia Calvino',   role: 'ATT', element: 'fiamma', bonus: 10, tech: ['solare', 'frana'] },
    ],
    names: ['Gino Semino', 'Rea Baldini', 'Ciro Aveto', 'Lena Storti'],
    reward: ['martello', 'panna'],
  },
];

const FORMATION = ['PT', 'DIF', 'DIF', 'CEN', 'CEN', 'CEN', 'ATT', 'ATT'];

/* Tecniche pescabili dalle riserve avversarie, per tipo. */
const AI_POOL = {
  tiro: ['meteora', 'radice', 'ciclone', 'frana', 'alloro', 'solare', 'spirale', 'martello'],
  dribbling: ['onda', 'specchio', 'sasso', 'scintilla', 'mareggiata'],
  contrasto: ['muro', 'rete', 'brace', 'tramontana', 'ancora'],
  parata: ['risacca', 'polare', 'fornace', 'panna'],
};
const AI_KINDS = { PT: ['parata'], DIF: ['contrasto'], CEN: ['dribbling', 'tiro'], ATT: ['tiro', 'dribbling'] };

/**
 * Anche i gregari avversari devono poter far male: senza una tecnica in canna
 * l'attacco di una squadra intera si riduce ai due o tre assi scritti a mano.
 * Il tetto di potenza cresce col livello della squadra.
 */
function aiTech(role, cap, kind) {
  const list = AI_POOL[kind || pick(AI_KINDS[role])].map((id) => TECH[id]).filter((t) => t.power <= cap);
  return list.length ? [pick(list).id] : [];
}

/** Posizioni sul campo, in percentuale, per la squadra che attacca a destra. */
const SPOTS = {
  PT: [[7, 50]],
  DIF: [[23, 30], [23, 70]],
  CEN: [[41, 18], [41, 50], [41, 82]],
  ATT: [[60, 35], [60, 65]],
};

/* ---------- 5. Salvataggio ---------- */
const SAVE_KEY = 'miki-tempesta-undici-v1';

const defaultSave = () => ({
  beaten: [],                                   // id delle squadre già battute
  unlocked: ['meteora', 'onda', 'muro', 'risacca'],
  equip: {},                                    // idGiocatore -> [idTecnica, idTecnica]
  boost: {},                                    // idGiocatore -> { statistica: punti }
  points: 0,                                    // punti allenamento da spendere
  record: { played: 0, won: 0, drawn: 0, lost: 0, gf: 0, gs: 0 },
});

let SAVE = defaultSave();

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (raw) SAVE = Object.assign(defaultSave(), JSON.parse(raw));
  } catch (err) {
    /* Navigazione privata o storage pieno: si gioca lo stesso, senza carriera. */
    SAVE = defaultSave();
  }
  ROSTER.forEach((p) => { if (!SAVE.equip[p.id]) SAVE.equip[p.id] = p.tech.slice(); });
}

function persist() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (err) { /* ignorato */ }
}

const nextOpponent = () => OPPONENTS.find((o) => !SAVE.beaten.includes(o.id)) || null;

/* ---------- 6. Costruzione squadre ---------- */
function buildHomeTeam() {
  const players = ROSTER.map((base) => {
    const p = JSON.parse(JSON.stringify(base));
    const boost = SAVE.boost[p.id] || {};
    Object.keys(boost).forEach((k) => { p.stats[k] = clamp(p.stats[k] + boost[k], 12, 99); });
    p.tech = (SAVE.equip[p.id] || []).filter((id) => TECH[id]);
    p.tp = p.tpMax;
    return p;
  });
  return makeTeam(HOME_DEF, players, 'home', 0);
}

function buildAwayTeam(def) {
  const players = [];
  const used = { PT: 0, DIF: 0, CEN: 0, ATT: 0 };
  const pool = def.names.slice();

  def.aces.forEach((ace) => {
    players.push(mkPlayer(ace.name, ace.role, ace.element, def.base + ace.bonus, ace.tech));
    used[ace.role]++;
  });
  FORMATION.forEach((role) => {
    if (used[role] >= SPOTS[role].length) return;
    used[role]++;
    const name = pool.shift() || `Riserva ${role}${used[role]}`;
    const el = Object.keys(ELEMENTS)[hash(name) % 4];
    const cap = def.base - 34;
    const tech = role === 'ATT' ? aiTech(role, cap, 'tiro')
      : Math.random() < def.techChance ? aiTech(role, cap) : [];
    players.push(mkPlayer(name, role, el, def.base, tech));
  });
  players.forEach((p, i) => { p.tp = p.tpMax; p.number = i + 1; });
  return makeTeam(def, players, 'away', def.techChance);
}

function makeTeam(def, players, side, techChance) {
  const spotsUsed = { PT: 0, DIF: 0, CEN: 0, ATT: 0 };
  players.forEach((p) => {
    const list = SPOTS[p.role];
    const spot = list[Math.min(spotsUsed[p.role]++, list.length - 1)];
    p.spot = spot;
    p.side = side;
  });
  return {
    side, def, players, techChance,
    name: def.name, short: def.short, color: def.color,
    keeper: players.find((p) => p.role === 'PT'),
    byRole: (role) => players.filter((p) => p.role === role),
  };
}

/* ---------- 7. Navigazione fra schermate ---------- */
const SCREENS = ['menu', 'squad', 'match', 'result'];

function show(name) {
  SCREENS.forEach((s) => { $(`#screen-${s}`).hidden = s !== name; });
  if (name === 'menu') renderMenu();
  if (name === 'squad') renderSquad();
  window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
}

/* ---------- 8. Menu ---------- */
function renderMenu() {
  const ladder = $('#ladder');
  ladder.innerHTML = '';
  const next = nextOpponent();

  OPPONENTS.forEach((o, i) => {
    const done = SAVE.beaten.includes(o.id);
    const isNext = next && next.id === o.id;
    const state = done ? 'done' : isNext ? 'next' : 'locked';
    const li = document.createElement('li');
    li.className = 'ladder__row';
    li.dataset.state = state;
    li.innerHTML = `
      <span class="ladder__badge" style="background:${o.color}">${o.short}</span>
      <span class="ladder__name">${i + 1}. ${o.name}<span class="ladder__motto">${o.motto}</span></span>
      <span class="ladder__state">${done ? 'battuta' : isNext ? 'prossima' : 'bloccata'}</span>`;
    ladder.appendChild(li);
  });

  const r = SAVE.record;
  $('#career-stats').innerHTML = `
    <div><dt>Partite</dt><dd>${r.played}</dd></div>
    <div><dt>Vinte</dt><dd>${r.won}</dd></div>
    <div><dt>Fatti</dt><dd>${r.gf}</dd></div>
    <div><dt>Subiti</dt><dd>${r.gs}</dd></div>`;

  const btn = $('#btn-play');
  if (next) {
    btn.disabled = false;
    btn.textContent = SAVE.beaten.length ? `Sfida ${next.name}` : `Inizia: ${next.name}`;
  } else {
    btn.disabled = false;
    btn.textContent = 'Rigioca la finale';
  }
}

/* ---------- 9. Spogliatoio ---------- */
const STAT_LABEL = { tiro: 'Tiro', controllo: 'Controllo', pressione: 'Pressione', agilita: 'Agilità', parata: 'Parata' };

function renderSquad() {
  $('#tp-points').textContent = SAVE.points;
  const wrap = $('#squad');
  wrap.innerHTML = '';

  ROSTER.forEach((base) => {
    const boost = SAVE.boost[base.id] || {};
    const el = ELEMENTS[base.element];
    const card = document.createElement('article');
    card.className = 'pcard';
    card.style.setProperty('--el', el.color);

    const keys = base.role === 'PT'
      ? ['parata', 'controllo', 'pressione', 'agilita']
      : ['tiro', 'controllo', 'pressione', 'agilita'];

    const bars = keys.map((k) => {
      const up = boost[k] || 0;
      const v = clamp(base.stats[k] + up, 12, 99);
      return `<div class="bar">
          <span class="bar__label">${STAT_LABEL[k]}</span>
          <span class="bar__track"><i class="bar__fill" style="--v:${v}%"></i></span>
          <span class="bar__val">${v}${up ? ' <b>↑</b>' : ''}</span>
        </div>`;
    }).join('');

    const equipped = SAVE.equip[base.id] || [];
    const slots = [0, 1].map((i) => {
      const options = ['<option value="">— nessuna tecnica —</option>'].concat(
        SAVE.unlocked
          .map((id) => TECH[id])
          .filter((t) => t && KIND_ROLES[t.kind] && KIND_ROLES[t.kind].includes(base.role))
          .filter((t) => equipped[1 - i] !== t.id)
          .map((t) => `<option value="${t.id}"${equipped[i] === t.id ? ' selected' : ''}>${t.name} · ${ELEMENTS[t.element].name} · +${t.power} (${t.tp} TP)</option>`)
      ).join('');
      return `<label class="slot">
          <span class="visually-hidden">Tecnica ${i + 1} di ${base.name}</span>
          <select data-player="${base.id}" data-slot="${i}">${options}</select>
        </label>`;
    }).join('');

    card.innerHTML = `
      <header class="pcard__head">
        <span class="pcard__num">${base.number}</span>
        <span>
          <span class="pcard__name">${base.name}</span>
          <span class="pcard__role">${ROLE_NAME[base.role]}</span>
        </span>
        <span class="pcard__el chip chip--${base.element}">${el.name}</span>
      </header>
      <div class="bars">${bars}</div>
      <div class="slots">${slots}</div>
      <button class="btn btn--sm pcard__up" type="button" data-up="${base.id}" ${SAVE.points > 0 ? '' : 'disabled'}>
        Allena +4 (1 punto)
      </button>`;
    wrap.appendChild(card);
  });

  $$('#squad select').forEach((sel) => {
    sel.addEventListener('change', () => {
      const list = (SAVE.equip[sel.dataset.player] || []).slice();
      list[Number(sel.dataset.slot)] = sel.value;
      SAVE.equip[sel.dataset.player] = list.filter(Boolean);
      persist();
      renderSquad();
    });
  });

  $$('#squad [data-up]').forEach((btn) => {
    btn.addEventListener('click', () => trainPlayer(btn.dataset.up));
  });
}

/** L'allenamento spende un punto sulla statistica chiave del ruolo. */
function trainPlayer(playerId) {
  if (SAVE.points <= 0) return;
  const base = ROSTER.find((p) => p.id === playerId);
  const key = { PT: 'parata', DIF: 'pressione', CEN: 'controllo', ATT: 'tiro' }[base.role];
  SAVE.boost[playerId] = SAVE.boost[playerId] || {};
  SAVE.boost[playerId][key] = (SAVE.boost[playerId][key] || 0) + 4;
  SAVE.points -= 1;
  persist();
  renderSquad();
}

/* ---------- 10. Stato della partita ---------- */
let M = null;                 // partita in corso
let pendingAsk = null;        // scelta a schermo, da annullare se si abbandona

const ZONE_LABEL = ['Rimessa dalla difesa', 'Centrocampo', 'Trequarti', 'Area di rigore'];
const ROLE_BY_PROGRESS = ['DIF', 'CEN', 'CEN', 'ATT'];
const MARKER_BY_PROGRESS = ['ATT', 'CEN', 'DIF', 'DIF'];

const other = (side) => (side === 'home' ? 'away' : 'home');
const teamOf = (side) => M.teams[side];
const isHome = () => M.possession === 'home';

/** Sceglie chi riceve palla in una certa zona: ruolo giusto, scelta variabile. */
function playerInZone(team, progress, exclude) {
  const role = ROLE_BY_PROGRESS[clamp(progress, 0, 3)];
  let list = team.byRole(role).filter((p) => p !== exclude);
  if (!list.length) list = team.players.filter((p) => p.role !== 'PT' && p !== exclude);
  return pick(list);
}

function markerFor(defTeam, progress) {
  const role = MARKER_BY_PROGRESS[clamp(progress, 0, 3)];
  const list = defTeam.byRole(role);
  return list.length ? pick(list) : defTeam.players[1];
}

/* ---------- 11. Disegno del campo ---------- */
function renderPitch() {
  const box = $('#tokens');
  box.innerHTML = '';
  let ballX = 50, ballY = 50;

  ['home', 'away'].forEach((side) => {
    const team = M.teams[side];
    const attacking = M.possession === side;
    team.players.forEach((p) => {
      const push = p.role === 'PT' ? 0 : attacking ? M.progress * 7 : -M.progress * 4;
      let x = clamp(p.spot[0] + push, 4, 93);
      const y = p.spot[1];
      if (side === 'away') x = 100 - x;

      const el = document.createElement('span');
      el.className = 'token';
      if (p === M.carrier) el.classList.add('is-active');
      else if (p === M.marker) el.classList.add('is-marker');
      else el.classList.add('is-dim');
      el.style.setProperty('--x', `${x}%`);
      el.style.setProperty('--y', `${y}%`);
      el.style.setProperty('--tc', team.color);
      el.style.setProperty('--el', ELEMENTS[p.element].color);
      el.innerHTML = `${p.number}<i class="token__el"></i>`;
      box.appendChild(el);

      if (p === M.carrier) { ballX = x; ballY = y; }
    });
  });

  const ball = $('#ball');
  ball.style.left = `${ballX}%`;
  ball.style.top = `${ballY + 6}%`;
  $('#zone-tag').textContent = `${ZONE_LABEL[M.progress]} · ${teamOf(M.possession).name}`;
}

function renderScore() {
  $('#sb-score').textContent = `${M.score.home} – ${M.score.away}`;
  $('#sb-minute').textContent = Math.min(90, Math.round(M.minute));
  $('#sb-half').textContent = M.half === 1 ? '1º tempo' : '2º tempo';
  const pct = Math.round(M.charge);
  $('#gauge-charge').style.setProperty('--v', `${pct}%`);
  $('#gauge-charge-val').textContent = `${pct}%`;
  $('#gauge-charge').closest('.gauge').classList.toggle('is-full', pct >= 100);
  $('#possession-tag').innerHTML = isHome()
    ? `Palla a <b>${M.carrier.name}</b> · TP ${M.carrier.tp}/${M.carrier.tpMax}`
    : `Palla a <b>${teamOf('away').name}</b> · ${M.carrier.name}`;
}

function updateUI() { renderPitch(); renderScore(); }

/* ---------- 12. Cronaca ---------- */
function log(text, cls = '') {
  const box = $('#log');
  const p = document.createElement('p');
  if (cls) p.className = cls;
  p.innerHTML = text;
  box.appendChild(p);
  box.scrollTop = box.scrollHeight;
  while (box.children.length > 60) box.removeChild(box.firstChild);
}

/* ---------- 13. Scelte a schermo ---------- */
/**
 * Mostra le opzioni e attende la scelta. Risolve con { abort: true } se la
 * partita viene abbandonata mentre il pannello è aperto.
 */
function ask(prompt, options) {
  $('#panel-prompt').innerHTML = prompt;
  const box = $('#options');
  box.innerHTML = '';

  return new Promise((resolve) => {
    const onKey = (ev) => {
      if (ev.key === ' ' || ev.key === 'Enter') return;
      const n = Number(ev.key);
      if (!n || n < 1 || n > options.length) return;
      const opt = options[n - 1];
      if (opt.disabled) return;
      ev.preventDefault();
      done(opt);
    };
    const cleanup = () => {
      document.removeEventListener('keydown', onKey);
      box.innerHTML = '';
      pendingAsk = null;
    };
    const done = (opt) => { cleanup(); resolve(opt); };

    options.forEach((opt, i) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `opt${opt.combo ? ' opt--combo' : ''}`;
      if (opt.element) btn.style.setProperty('--el', ELEMENTS[opt.element].color);
      btn.disabled = !!opt.disabled;
      btn.innerHTML = `
        <span class="opt__key">${i + 1}</span>
        <span class="opt__name">${opt.label}</span>
        <span class="opt__meta">
          ${opt.element ? `<span class="opt__tag">${ELEMENTS[opt.element].name}</span>` : ''}
          <span>${opt.meta}</span>
        </span>`;
      btn.addEventListener('click', () => done(opt));
      box.appendChild(btn);
    });

    document.addEventListener('keydown', onKey);
    pendingAsk = { cancel: () => { cleanup(); resolve({ abort: true }); } };
  });
}

/* ---------- 14. Barra del tempismo ---------- */
function timingBar(label) {
  const box = $('#timing');
  const marker = $('#timing-marker');
  box.hidden = false;
  box.classList.remove('is-locked');
  $('#timing-label').textContent = label;

  return new Promise((resolve) => {
    let pos = 0, dir = 1, raf = 0, last = performance.now();
    const speed = REDUCED ? 0.075 : 0.105;   // percentuale al millisecondo

    const frame = (now) => {
      const dt = Math.min(now - last, 48);
      last = now;
      pos += dir * speed * dt;
      if (pos >= 100) { pos = 100; dir = -1; }
      if (pos <= 0) { pos = 0; dir = 1; }
      marker.style.setProperty('--p', `${pos}%`);
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);

    const onKey = (ev) => { if (ev.key === ' ' || ev.key === 'Enter') { ev.preventDefault(); stop(); } };
    const cleanup = () => {
      cancelAnimationFrame(raf);
      document.removeEventListener('keydown', onKey);
      $('#timing-bar').removeEventListener('click', stop);
      pendingAsk = null;
    };

    async function stop() {
      cleanup();
      box.classList.add('is-locked');
      const off = Math.abs(pos - 50);
      const res = off <= 5.5 ? { bonus: 16, quality: 'perfetto' }
        : off <= 20 ? { bonus: 8, quality: 'buono' }
        : { bonus: 0, quality: 'fuori tempo' };
      await beat(340);
      box.hidden = true;
      resolve(res);
    }

    $('#timing-bar').addEventListener('click', stop);
    document.addEventListener('keydown', onKey);
    pendingAsk = { cancel: () => { cleanup(); box.hidden = true; resolve({ abort: true, bonus: 0 }); } };
  });
}

/* ---------- 15. Effetti ---------- */
async function cutIn(player, tech) {
  const box = $('#cutin');
  box.style.setProperty('--el', ELEMENTS[tech.element].color);
  $('#cutin-player').textContent = player ? player.name : 'Miki Eleven';
  $('#cutin-name').textContent = tech.name;
  $('#cutin-element').textContent = `${ELEMENTS[tech.element].name} · potenza ${tech.power}`;
  box.hidden = false;
  await beat(1150);
  box.hidden = true;
}

async function flash(text, ms = 950) {
  $('#flash-text').textContent = text;
  $('#flash').hidden = false;
  await beat(ms);
  $('#flash').hidden = true;
}

function shake() {
  const pitch = $('#pitch');
  pitch.classList.remove('is-shaking');
  void pitch.offsetWidth;
  pitch.classList.add('is-shaking');
}

/* ---------- 16. Matematica del duello ---------- */
function attackStat(type, p) {
  if (type === 'dribbling') return p.stats.controllo * 0.55 + p.stats.agilita * 0.45;
  if (type === 'passaggio') return p.stats.controllo * 0.75 + p.stats.agilita * 0.25 + 6;
  return p.stats.tiro;
}

function defenseStat(type, p) {
  if (type === 'tiro') return p.stats.parata + 2;
  if (type === 'passaggio') return p.stats.pressione * 0.5 + p.stats.agilita * 0.5 - 4;
  return p.stats.pressione * 0.65 + p.stats.agilita * 0.35;
}

/** Il vantaggio elementare vale anche per chi gioca senza tecnica. */
const edge = (mult) => (mult > 1 ? 6 : mult < 1 ? -6 : 0);

const gainCharge = (n) => { M.charge = clamp(M.charge + n, 0, 100); };

function advanceBall(receiver) {
  if (M.progress < 3) M.progress += 1;
  if (receiver) M.carrier = receiver;
  M.marker = markerFor(teamOf(other(M.possession)), M.progress);
}

function turnover(side, progress) {
  M.possession = side;
  M.progress = progress;
  M.bonusShot = 0;
  M.carrier = playerInZone(teamOf(side), progress, null);
  M.marker = markerFor(teamOf(other(side)), progress);
}

async function scoreGoal(side, scorer, tech) {
  M.score[side] += 1;
  M.minute += 1;
  const team = teamOf(side);
  log(`⚽ <strong>GOL DI ${scorer.name.toUpperCase()}</strong>${tech ? ` con ${tech.name}` : ''} — ${team.name} ${M.score[side]}.`, 'is-goal');
  shake();
  await flash(side === 'home' ? 'GOL!' : 'GOL SUBITO');
  gainCharge(side === 'home' ? 6 : 25);
  turnover(other(side), 1);
  updateUI();
  await beat(420);
}

/**
 * Cuore del gioco: un duello fra chi ha la palla e chi difende.
 * Vale per entrambe le squadre, cambia solo chi sceglie cosa.
 */
async function resolveDuel(cfg) {
  const { atkSide, atk, def, type } = cfg;
  const defSide = other(atkSide);
  const elA = cfg.atkTech ? cfg.atkTech.element : atk.element;
  const elD = cfg.defTech ? cfg.defTech.element : def.element;
  const mA = elementMult(elA, elD);
  const mD = elementMult(elD, elA);

  let aStat = attackStat(type, atk);
  if (type === 'tiro') {
    if (M.progress === 2) aStat -= 14;              // conclusione da fuori area
    aStat += M.bonusShot;                            // spazio guadagnato prima del tiro
  }
  const dStat = defenseStat(type, def) + (cfg.copri ? 10 : 0);

  const pa = aStat + (cfg.atkTech ? cfg.atkTech.power * mA : 0) + edge(mA) + cfg.atkTiming + rand(14);
  const pd = dStat + (cfg.defTech ? cfg.defTech.power * mD : 0) + edge(mD) + cfg.defTiming + rand(14);
  const win = pa > pd;                               // in parità la difesa la spunta
  const homeWon = (atkSide === 'home') === win;
  const num = `<span class="log__num">(${Math.round(pa)} contro ${Math.round(pd)})</span>`;

  if (mA > 1) log(`${ELEMENTS[elA].name} ha la meglio su ${ELEMENTS[elD].name}: spinta in più per ${atk.name}.`);
  else if (mD > 1) log(`${ELEMENTS[elD].name} smorza ${ELEMENTS[elA].name}: ${atk.name} fa più fatica.`);

  gainCharge(homeWon ? 12 : 7);

  if (type === 'tiro') {
    if (win && pa - pd > 3) {
      await scoreGoal(atkSide, atk, cfg.atkTech);
      return;
    }
    if (win) {
      log(`Palo! ${atk.name} la prende in pieno, il pallone resta in area. ${num}`, homeWon ? 'is-good' : 'is-bad');
      await flash('PALO!', 620);
      M.progress = 3;
      M.bonusShot = 4;
      M.carrier = playerInZone(teamOf(atkSide), 3, atk);
      M.marker = markerFor(teamOf(defSide), 3);
      return;
    }
    const margin = pd - pa;
    if (margin <= 10) {
      log(`${def.name} respinge ${cfg.atkTech ? cfg.atkTech.name : 'la conclusione'}, palla ancora in area! ${num}`, homeWon ? 'is-good' : 'is-bad');
      await flash('RESPINTA', 620);
      M.progress = 3;
      M.bonusShot = 4;
      M.carrier = playerInZone(teamOf(atkSide), 3, atk);
      M.marker = markerFor(teamOf(defSide), 3);
    } else {
      log(`${def.name} blocca il tiro di ${atk.name}. ${num}`, homeWon ? 'is-good' : 'is-bad');
      await flash('PARATA!', 620);
      turnover(defSide, 0);
    }
    return;
  }

  if (type === 'dribbling') {
    if (win) {
      if (M.progress < 3) {
        log(`${atk.name} salta ${def.name} e avanza. ${num}`, homeWon ? 'is-good' : 'is-bad');
        advanceBall(null);
      } else {
        M.bonusShot += 10;
        log(`${atk.name} si libera in area: ora ha lo specchio della porta. ${num}`, homeWon ? 'is-good' : 'is-bad');
      }
    } else {
      log(`${def.name} chiude su ${atk.name} e recupera palla. ${num}`, homeWon ? 'is-good' : 'is-bad');
      turnover(defSide, cfg.copri ? 0 : 1);
    }
    return;
  }

  /* passaggio */
  if (win) {
    const to = cfg.receiver;
    if (M.progress < 3) {
      log(`Passaggio di ${atk.name} per ${to ? to.name : 'il compagno'}: palla che sale. ${num}`, homeWon ? 'is-good' : 'is-bad');
      advanceBall(to);
    } else {
      M.bonusShot += 6;
      log(`Scarico di ${atk.name} per ${to ? to.name : 'il compagno'}, posizione migliore. ${num}`, homeWon ? 'is-good' : 'is-bad');
      if (to) { M.carrier = to; M.marker = markerFor(teamOf(defSide), 3); }
    }
  } else {
    log(`${def.name} legge il passaggio di ${atk.name} e intercetta. ${num}`, homeWon ? 'is-good' : 'is-bad');
    turnover(defSide, 1);
  }
}

/* ---------- 17. Turno della Miki Eleven ---------- */
function techOf(player, kind) {
  return player.tech.map((id) => TECH[id]).filter((t) => t && t.kind === kind);
}

function attackOptions() {
  const p = M.carrier;
  const opts = [];

  opts.push({ type: 'dribbling', tech: null, element: p.element, label: 'Dribbling',
    meta: M.progress < 3 ? 'Salti l\'uomo e avanzi di una zona' : 'Ti liberi in area: +10 al tiro' });

  techOf(p, 'dribbling').forEach((t) => opts.push({
    type: 'dribbling', tech: t, element: t.element, label: t.name,
    meta: `+${t.power} potenza · ${t.tp} TP`, disabled: p.tp < t.tp,
  }));

  opts.push({ type: 'passaggio', tech: null, element: p.element, label: 'Passaggio',
    meta: M.progress < 3 ? 'Più sicuro del dribbling' : 'Scarico in area: +6 al tiro' });

  if (M.progress >= 2) {
    const outside = M.progress === 2;
    opts.push({ type: 'tiro', tech: null, element: p.element,
      label: outside ? 'Tiro da fuori' : 'Tiro secco',
      meta: outside ? 'Conclusione da lontano: −14 potenza' : 'Solo statistiche, niente tecnica' });

    techOf(p, 'tiro').forEach((t) => opts.push({
      type: 'tiro', tech: t, element: t.element, label: t.name,
      meta: `+${t.power} potenza · ${t.tp} TP${outside ? ' · −14 da fuori' : ''}`, disabled: p.tp < t.tp,
    }));

    if (M.charge >= 100) {
      opts.push({ type: 'tiro', tech: TECH.tornado, element: TECH.tornado.element, combo: true,
        label: `${TECH.tornado.name} (squadra)`, meta: `+${TECH.tornado.power} potenza · consuma tutta la Carica` });
    }
  }
  return opts;
}

function passCandidates() {
  const team = teamOf('home');
  const role = ROLE_BY_PROGRESS[clamp(M.progress + 1, 0, 3)];
  let list = team.byRole(role).filter((p) => p !== M.carrier);
  if (!list.length) list = team.players.filter((p) => p.role !== 'PT' && p !== M.carrier);
  return list.slice(0, 3);
}

/** L'avversario difende con una tecnica solo se è un asso e ha i TP. */
function aiDefenseTech(player, kind) {
  const list = techOf(player, kind).filter((t) => player.tp >= t.tp);
  if (!list.length) return null;
  const chance = teamOf('away').techChance * (kind === 'parata' ? 0.7 : 0.9);
  if (Math.random() > chance) return null;
  const t = pick(list);
  player.tp -= t.tp;
  return t;
}

async function playerAttack() {
  const p = M.carrier;
  const prompt = `<b>${p.name}</b> ha palla in ${ZONE_LABEL[M.progress].toLowerCase()}. `
    + `Lo marca <b>${M.marker.name}</b> · ${ELEMENTS[M.marker.element].name}.`;
  const choice = await ask(prompt, attackOptions());
  if (choice.abort) return;

  let receiver = null;
  if (choice.type === 'passaggio') {
    const mates = passCandidates();
    const sel = await ask('A chi passi la palla?', mates.map((m) => ({
      player: m, element: m.element, label: m.name,
      meta: `${ROLE_NAME[m.role]} · controllo ${m.stats.controllo} · tiro ${m.stats.tiro}`,
    })));
    if (sel.abort) return;
    receiver = sel.player;
  }

  if (choice.tech && !choice.combo) p.tp -= choice.tech.tp;
  if (choice.combo) M.charge = 0;

  const timing = await timingBar(choice.type === 'tiro' ? 'Carica il tiro: ferma la barra al centro' : 'Ferma la barra al centro');
  if (timing.abort) return;
  if (timing.bonus === 16) log(`Tempismo perfetto di ${p.name}!`, 'is-good');
  else if (timing.bonus === 0) log(`${p.name} arriva fuori tempo sul pallone.`);

  if (choice.tech) await cutIn(choice.combo ? null : p, choice.tech);

  const isShot = choice.type === 'tiro';
  const def = isShot ? teamOf('away').keeper : M.marker;
  const defTech = aiDefenseTech(def, isShot ? 'parata' : 'contrasto');
  if (defTech) await cutIn(def, defTech);

  await resolveDuel({
    atkSide: 'home', atk: p, def, type: choice.type,
    atkTech: choice.tech, defTech, receiver,
    atkTiming: timing.bonus, defTiming: M.aiTiming, copri: false,
  });
}

/* ---------- 18. Turno dell'avversario ---------- */
function aiDecide() {
  const p = M.carrier;
  const ready = p.tech.map((id) => TECH[id]).filter((t) => t && p.tp >= t.tp);
  const shots = ready.filter((t) => t.kind === 'tiro');
  const dribbles = ready.filter((t) => t.kind === 'dribbling');
  const useTech = Math.random() < teamOf('away').techChance;

  if (M.progress === 3 || (M.progress === 2 && shots.length && Math.random() < 0.3)) {
    const decisive = Math.random() < Math.min(1, teamOf('away').techChance + 0.35);
    return { type: 'tiro', tech: decisive && shots.length ? pick(shots) : null };
  }
  if (Math.random() < 0.55) {
    return { type: 'dribbling', tech: useTech && dribbles.length ? pick(dribbles) : null };
  }
  const role = ROLE_BY_PROGRESS[clamp(M.progress + 1, 0, 3)];
  const mates = teamOf('away').byRole(role).filter((m) => m !== p);
  return { type: 'passaggio', tech: null, receiver: mates.length ? pick(mates) : null };
}

function defenseOptions(defender, isShot) {
  const opts = [];
  if (isShot) {
    opts.push({ label: 'Tuffo', element: defender.element, tech: null, meta: 'Parata normale, nessun TP' });
    techOf(defender, 'parata').forEach((t) => opts.push({
      label: t.name, element: t.element, tech: t,
      meta: `+${t.power} potenza · ${t.tp} TP`, disabled: defender.tp < t.tp,
    }));
    return opts;
  }
  opts.push({ label: 'Pressa', element: defender.element, tech: null, copri: false,
    meta: 'Se vinci riparti subito dal centrocampo' });
  opts.push({ label: 'Copri lo spazio', element: defender.element, tech: null, copri: true,
    meta: '+10 in difesa, ma si riparte da dietro' });
  techOf(defender, 'contrasto').forEach((t) => opts.push({
    label: t.name, element: t.element, tech: t, copri: false,
    meta: `+${t.power} potenza · ${t.tp} TP`, disabled: defender.tp < t.tp,
  }));
  return opts;
}

async function aiAttack() {
  const p = M.carrier;
  const choice = aiDecide();
  const isShot = choice.type === 'tiro';
  const verb = isShot ? 'si mette in posizione di tiro'
    : choice.type === 'dribbling' ? 'punta l\'uomo' : 'cerca il passaggio';
  log(`${p.name} ${verb} — ${ZONE_LABEL[M.progress].toLowerCase()}.`);
  await beat(420);

  if (choice.tech) p.tp -= choice.tech.tp;

  const defender = isShot ? teamOf('home').keeper : M.marker;
  const prompt = isShot
    ? `Tiro di <b>${p.name}</b>! Tocca a <b>${defender.name}</b> · TP ${defender.tp}/${defender.tpMax}.`
    : `<b>${p.name}</b> attacca. Difende <b>${defender.name}</b> · TP ${defender.tp}/${defender.tpMax}.`;

  const sel = await ask(prompt, defenseOptions(defender, isShot));
  if (sel.abort) return;
  if (sel.tech) defender.tp -= sel.tech.tp;

  const timing = await timingBar(isShot ? 'Tempismo della parata' : 'Tempismo del contrasto');
  if (timing.abort) return;
  if (timing.bonus === 16) log(`${defender.name} legge l'azione alla perfezione!`, 'is-good');

  if (choice.tech) await cutIn(p, choice.tech);
  if (sel.tech) await cutIn(defender, sel.tech);

  await resolveDuel({
    atkSide: 'away', atk: p, def: defender, type: choice.type,
    atkTech: choice.tech, defTech: sel.tech, receiver: choice.receiver,
    atkTiming: M.aiTiming, defTiming: timing.bonus, copri: !!sel.copri,
  });
}

/* ---------- 19. Svolgimento della partita ---------- */
function startMatch(def) {
  const home = buildHomeTeam();
  const away = buildAwayTeam(def);

  M = {
    def, teams: { home, away },
    score: { home: 0, away: 0 },
    minute: 0, half: 1, kickoffSide: 'home',
    possession: 'home', progress: 1,
    carrier: null, marker: null,
    charge: 0, bonusShot: 0,
    aiTiming: 8 + def.techChance * 12,
    aborted: false,
  };
  M.carrier = playerInZone(home, 1, null);
  M.marker = markerFor(away, 1);

  $('#sb-home-name').textContent = home.name;
  $('#sb-away-name').textContent = away.name;
  $('#sb-home-badge').textContent = home.short;
  $('#sb-away-badge').textContent = away.short;
  $('#sb-home-badge').style.setProperty('--tc', home.color);
  $('#sb-away-badge').style.setProperty('--tc', away.color);
  $('#log').innerHTML = '';
  $('#timing').hidden = true;

  show('match');
  updateUI();
  log(`Fischio d'inizio: <strong>${home.name}</strong> contro <strong>${away.name}</strong>. ${def.motto}.`, 'is-good');
  matchLoop();
}

async function halftime() {
  M.half = 2;
  M.minute = 45;
  [...M.teams.home.players, ...M.teams.away.players].forEach((p) => {
    p.tp = clamp(p.tp + Math.round(p.tpMax * 0.45), 0, p.tpMax);
  });
  log('Intervallo: si recuperano un po\' di TP. Si riparte.', 'is-good');
  await flash('INTERVALLO', 900);
  turnover(other(M.kickoffSide), 1);
  updateUI();
  await beat(300);
}

async function matchLoop() {
  const token = M;
  while (true) {
    if (!M || M !== token || M.aborted) return;
    if (M.minute >= 90) { await endMatch(); return; }
    if (M.half === 1 && M.minute >= 45) await halftime();
    if (M.aborted) return;

    updateUI();
    if (isHome()) await playerAttack();
    else await aiAttack();

    if (!M || M !== token || M.aborted) return;
    M.minute += 4;
    updateUI();
    await beat(220);
  }
}

/* ---------- 20. Fine partita e premi ---------- */
async function endMatch() {
  M.aborted = true;
  const { home, away } = M.score;
  const won = home > away;
  const drawn = home === away;

  log(`Triplice fischio: ${M.teams.home.name} ${home} – ${away} ${M.teams.away.name}.`, won ? 'is-goal' : 'is-bad');
  await flash(won ? 'VITTORIA' : drawn ? 'PAREGGIO' : 'SCONFITTA', 1000);

  const rec = SAVE.record;
  rec.played += 1;
  rec.gf += home;
  rec.gs += away;
  if (won) rec.won += 1; else if (drawn) rec.drawn += 1; else rec.lost += 1;

  const rewards = [];
  const first = won && !SAVE.beaten.includes(M.def.id);
  if (first) {
    SAVE.beaten.push(M.def.id);
    SAVE.points += 2;
    rewards.push('<strong>Turno superato</strong> — la prossima squadra del torneo è sbloccata.');
    rewards.push('<strong>+2 punti allenamento</strong> da spendere nello spogliatoio.');
    M.def.reward.forEach((id) => {
      if (!SAVE.unlocked.includes(id)) {
        SAVE.unlocked.push(id);
        const t = TECH[id];
        rewards.push(`Nuova tecnica: <strong>${t.name}</strong> (${ELEMENTS[t.element].name}, +${t.power}).`);
      }
    });
    if (SAVE.beaten.length === OPPONENTS.length) {
      rewards.push('<strong>Torneo del Tigullio vinto.</strong> La coppa resta in vetrina, fra le vaschette.');
    }
  } else if (won) {
    SAVE.points += 1;
    rewards.push('<strong>+1 punto allenamento</strong> (squadra già battuta).');
  } else if (drawn) {
    SAVE.points += 1;
    rewards.push('Un punto allenamento di consolazione. Per passare il turno serve vincere.');
  } else {
    rewards.push('Niente da fare: riprova la sfida quando la squadra è più forte.');
  }
  persist();

  const card = $('#result-card');
  card.classList.toggle('result--win', won);
  card.classList.toggle('result--lose', !won && !drawn);
  $('#result-kicker').textContent = `${M.teams.home.name} — ${M.teams.away.name}`;
  $('#result-title').textContent = won ? 'Vittoria!' : drawn ? 'Pareggio' : 'Sconfitta';
  $('#result-score').textContent = `${home} – ${away}`;
  $('#result-rewards').innerHTML = rewards.map((r) => `<li>${r}</li>`).join('');
  show('result');
}

function abortMatch() {
  if (!M) return;
  M.aborted = true;
  if (pendingAsk) pendingAsk.cancel();
  $('#timing').hidden = true;
  $('#cutin').hidden = true;
  $('#flash').hidden = true;
  M = null;
  show('menu');
}

/* ---------- 21. Avvio ---------- */
function boot() {
  loadSave();

  $('#btn-play').addEventListener('click', () => {
    const opp = nextOpponent() || OPPONENTS[OPPONENTS.length - 1];
    startMatch(opp);
  });
  $('#btn-squad').addEventListener('click', () => show('squad'));
  $('#btn-forfeit').addEventListener('click', () => {
    if (confirm('Vuoi davvero abbandonare la partita? Il risultato non viene registrato.')) abortMatch();
  });
  $('#btn-reset').addEventListener('click', () => {
    if (!confirm('Azzeri la carriera: torneo, tecniche e allenamenti tornano all\'inizio. Procedo?')) return;
    SAVE = defaultSave();
    loadSaveDefaultsIntoEquip();
    persist();
    renderMenu();
  });
  $$('[data-goto]').forEach((btn) => btn.addEventListener('click', () => show(btn.dataset.goto)));

  show('menu');
}

/** Dopo un azzeramento rimette in campo le tecniche di partenza. */
function loadSaveDefaultsIntoEquip() {
  ROSTER.forEach((p) => { SAVE.equip[p.id] = p.tech.slice(); });
}

boot();
