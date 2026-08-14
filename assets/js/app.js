/* ==========================================================================
   Gelateria Miki — logica del sito
   Nessuna libreria esterna. Tutte le animazioni usano solo transform/opacity
   e rispettano prefers-reduced-motion.
   ========================================================================== */
(function () {
  'use strict';

  var $  = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var STORE_LANG = 'miki.lang';
  var STORE_CART = 'miki.order';

  /* Preposizione oraria, serve per frasi tipo "Apre alle 07:30" */
  var AT = { it: 'alle', en: 'at', de: 'um', fr: 'à', es: 'a las', ar: 'الساعة' };

  var lang = 'it';

  /* ---------------------------------------------------------------- i18n */
  function t(key, vars) {
    var dict = I18N[lang] || I18N.it;
    var s = dict[key];
    if (s === undefined) s = (I18N.it[key] !== undefined ? I18N.it[key] : key);
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        s = s.split('{' + k + '}').join(vars[k]);
      });
    }
    return s;
  }

  function detectLang() {
    var q = new URLSearchParams(location.search).get('lang');
    var codes = LANGS.map(function (l) { return l.code; });
    if (q && codes.indexOf(q) > -1) return q;
    try {
      var saved = localStorage.getItem(STORE_LANG);
      if (saved && codes.indexOf(saved) > -1) return saved;
    } catch (e) { /* localStorage bloccato: si continua col rilevamento */ }
    var navs = navigator.languages || [navigator.language || 'it'];
    for (var i = 0; i < navs.length; i++) {
      var c = String(navs[i]).slice(0, 2).toLowerCase();
      if (codes.indexOf(c) > -1) return c;
    }
    return 'it';
  }

  function setLang(code) {
    var meta = LANGS.filter(function (l) { return l.code === code; })[0] || LANGS[0];
    lang = meta.code;
    try { localStorage.setItem(STORE_LANG, lang); } catch (e) {}

    document.documentElement.lang = lang;
    document.documentElement.dir = meta.dir;

    /* Testi statici */
    $$('[data-i18n]').forEach(function (el) { el.textContent = t(el.getAttribute('data-i18n')); });
    $$('[data-i18n-attr]').forEach(function (el) {
      el.getAttribute('data-i18n-attr').split(';').forEach(function (pair) {
        var p = pair.split('|');
        if (p.length === 2) el.setAttribute(p[0].trim(), t(p[1].trim()));
      });
    });

    /* Testa del documento */
    document.title = t('meta.title');
    var md = $('meta[name="description"]');   if (md) md.setAttribute('content', t('meta.desc'));
    var ot = $('meta[property="og:title"]');  if (ot) ot.setAttribute('content', t('meta.title'));
    var od = $('meta[property="og:description"]'); if (od) od.setAttribute('content', t('meta.desc'));
    var ol = $('meta[property="og:locale"]'); if (ol) ol.setAttribute('content', lang + '_' + lang.toUpperCase());
    var mapEl = $('#map'); if (mapEl) mapEl.setAttribute('title', t('contatti.map_title'));

    $('#langCurrent').textContent = lang.toUpperCase();
    $$('#langMenu button').forEach(function (b) {
      b.setAttribute('aria-current', b.dataset.lang === lang ? 'true' : 'false');
    });

    /* Contenuti generati */
    renderMarquee();
    renderFeatured();
    renderSteps();
    renderSellers();
    renderFilters();
    renderFlavours();
    renderBar();
    renderReviews();
    renderHours();
    renderCart();
    updateStatus();
  }

  /* ------------------------------------------------------- Menu lingue */
  function buildLangMenu() {
    var menu = $('#langMenu');
    menu.innerHTML = LANGS.map(function (l) {
      return '<button type="button" role="menuitem" data-lang="' + l.code + '">' +
             '<span class="lang-code" aria-hidden="true">' + l.code.toUpperCase() + '</span>' +
             '<span>' + l.label + '</span></button>';
    }).join('');

    menu.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-lang]');
      if (!b) return;
      setLang(b.dataset.lang);
      closeLangMenu();
      $('#langBtn').focus();
    });

    $('#langBtn').addEventListener('click', function () {
      if (menu.hidden) openLangMenu(); else closeLangMenu();
    });

    document.addEventListener('click', function (e) {
      if (!menu.hidden && !e.target.closest('.lang')) closeLangMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !menu.hidden) { closeLangMenu(); $('#langBtn').focus(); }
    });
  }
  function openLangMenu()  { $('#langMenu').hidden = false; $('#langBtn').setAttribute('aria-expanded', 'true'); }
  function closeLangMenu() { $('#langMenu').hidden = true;  $('#langBtn').setAttribute('aria-expanded', 'false'); }

  /* ------------------------------------------------------------- Orario */
  /* Ora corrente a Santa Margherita, indipendente dal fuso del visitatore */
  function romeNow() {
    var f = new Intl.DateTimeFormat('en-GB', {
      timeZone: CONFIG.timezone, weekday: 'short',
      hour: '2-digit', minute: '2-digit', hour12: false
    });
    var p = {}, parts;
    try { parts = f.formatToParts(new Date()); }
    catch (e) { var d = new Date(); return { day: d.getDay(), mins: d.getHours() * 60 + d.getMinutes() }; }
    parts.forEach(function (x) { p[x.type] = x.value; });
    var map = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    var hh = parseInt(p.hour, 10); if (hh === 24) hh = 0;
    return { day: map[p.weekday] !== undefined ? map[p.weekday] : new Date().getDay(),
             mins: hh * 60 + parseInt(p.minute, 10) };
  }

  function fmtMin(m) {
    var v = ((m % 1440) + 1440) % 1440;
    return String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0');
  }

  /* Restituisce { open, closesAt, nextDay, nextAt } per una tabella orari */
  function statusOf(table) {
    var now = romeNow();
    var d = now.day, m = now.mins;

    /* Fascia di ieri che sconfina oltre la mezzanotte */
    var yd = (d + 6) % 7;
    var y = table[yd] || [];
    for (var i = 0; i < y.length; i++) {
      if (y[i][1] > 1440 && m + 1440 >= y[i][0] && m + 1440 < y[i][1]) {
        return { open: true, closesAt: y[i][1] };
      }
    }
    /* Fasce di oggi */
    var today = table[d] || [];
    for (var j = 0; j < today.length; j++) {
      if (m >= today[j][0] && m < today[j][1]) return { open: true, closesAt: today[j][1] };
    }
    /* Prossima apertura, entro una settimana */
    for (var k = 0; k < 8; k++) {
      var dd = (d + k) % 7;
      var slots = table[dd] || [];
      for (var s = 0; s < slots.length; s++) {
        if (k > 0 || slots[s][0] > m) {
          return { open: false, closesAt: null, nextDay: dd, nextAt: slots[s][0], inDays: k };
        }
      }
    }
    return { open: false, closesAt: null };
  }

  function statusLabel(st, openKey, closedKey) {
    if (st.open) {
      return t(openKey) + ' · ' + t('status.closes', { t: fmtMin(st.closesAt) });
    }
    if (st.nextAt === undefined || st.nextAt === null) return t(closedKey);
    var when = (st.inDays === 0 ? '' : DAY_NAMES[lang][st.nextDay] + ' ') + AT[lang] + ' ' + fmtMin(st.nextAt);
    return t(closedKey) + ' · ' + t('status.opens', { t: when });
  }

  function updateStatus() {
    var shop = statusOf(HOURS_SHOP);
    var del  = statusOf(HOURS_DELIVERY);

    var hero = $('#heroStatus');
    hero.setAttribute('data-open', shop.open ? '1' : '0');
    $('#heroStatusText').textContent = statusLabel(shop, 'status.open', 'status.closed');

    $('#pillShop').setAttribute('data-open', shop.open ? '1' : '0');
    $('#pillShopText').textContent = shop.open ? t('status.open') : t('status.closed');

    $('#pillDel').setAttribute('data-open', del.open ? '1' : '0');
    $('#pillDelText').textContent = del.open ? t('status.delivery_open') : t('status.delivery_closed');

    var p2 = $('#pillShop2');
    if (p2) {
      p2.setAttribute('data-open', shop.open ? '1' : '0');
      $('#pillShop2Text').textContent = shop.open ? t('status.open') : t('status.closed');
    }
    var ps = $('#phoneStatus');
    if (ps) ps.textContent = del.open ? t('status.delivery_open') : t('status.delivery_closed');
  }

  function renderHours() {
    var today = romeNow().day;
    [['#hoursShop', HOURS_SHOP], ['#hoursDelivery', HOURS_DELIVERY]].forEach(function (pair) {
      var box = $(pair[0]), table = pair[1];
      var rows = '';
      /* La settimana parte dal lunedì */
      [1, 2, 3, 4, 5, 6, 0].forEach(function (d) {
        var slots = table[d] || [];
        var txt = slots.length
          ? slots.map(function (s) { return fmtMin(s[0]) + ' – ' + fmtMin(s[1]); }).join(', ')
          : t('orari.closed');
        rows += '<div class="hours-row" data-today="' + (d === today ? '1' : '0') + '"' +
                (slots.length ? '' : ' data-closed="1"') + '>' +
                '<span class="d">' + DAY_NAMES[lang][d] + '</span>' +
                /* dir=ltr: senza isolamento in arabo "07:00 – 00:30" si invertirebbe */
                '<span class="t" dir="ltr">' + txt + '</span></div>';
      });
      box.innerHTML = rows;
    });
  }

  /* ------------------------------------------------------------- Gusti */
  function flavourById(id) {
    return FLAVOURS.filter(function (f) { return f.id === id; })[0];
  }

  var activeFilter = 'all';

  var FILTERS = [
    { id: 'all',      k: 'gusti.f.all' },
    { id: 'top',      k: 'gusti.f.top' },
    { id: 'creme',    k: 'gusti.f.creme' },
    { id: 'frutta',   k: 'gusti.f.frutta' },
    { id: 'speciali', k: 'gusti.f.speciali' }
  ];

  function matches(f, id) {
    if (id === 'all') return true;
    if (id === 'top') return !!f.top;
    return f.g === id;
  }

  function renderFilters() {
    $('#filters').innerHTML = FILTERS.map(function (f) {
      var n = FLAVOURS.filter(function (x) { return matches(x, f.id); }).length;
      return '<button class="chip" type="button" data-filter="' + f.id + '" aria-pressed="' +
             (activeFilter === f.id ? 'true' : 'false') + '">' + t(f.k) +
             '<span class="count">' + n + '</span></button>';
    }).join('');
  }

  function renderFlavours() {
    var grid = $('#grid');
    var list = FLAVOURS.filter(function (f) { return matches(f, activeFilter); });

    if (!list.length) {
      grid.innerHTML = '<p class="empty-state">' + t('gusti.empty') + '</p>';
      return;
    }

    grid.innerHTML = list.map(function (f, i) {
      var inCart = (cart.flavours[f.id] || 0) > 0;
      var tags = '';
      if (f.top) tags += '<span class="tag tag--top">' + t('gusti.tag.top') + '</span>';
      if (f.sorbetto) tags += '<span class="tag tag--vegan">' + t('gusti.tag.sorbetto') + '</span>';

      return '<article class="gusto" data-reveal style="--rd:' + Math.min(i, 8) * 55 + 'ms">' +
        '<div class="gusto-head">' +
          '<span class="scoop-chip" style="--c:' + f.c + '" aria-hidden="true"></span>' +
          '<h3>' + f.n + '</h3>' +
        '</div>' +
        '<p class="sub">' + (f.d[lang] || f.d.it) + '</p>' +
        (tags ? '<div class="tags">' + tags + '</div>' : '') +
        '<button class="gusto-add" type="button" data-add="' + f.id + '" aria-pressed="' + (inCart ? 'true' : 'false') + '">' +
          '<svg aria-hidden="true"><use href="#' + (inCart ? 'i-check' : 'i-plus') + '"></use></svg>' +
          '<span>' + t(inCart ? 'gusti.added' : 'gusti.add') + '</span>' +
        '</button>' +
      '</article>';
    }).join('');

    observeReveals(grid);
  }

  /* Le quattro card grandi. La tinta della card si ricava dal colore del gusto. */
  function renderFeatured() {
    var box = $('#featuredGrid');
    if (!box) return;
    box.innerHTML = FEATURED.map(function (id, i) {
      var f = flavourById(id);
      if (!f) return '';
      var inCart = (cart.flavours[f.id] || 0) > 0;
      return '<article class="feat" data-reveal style="--rd:' + i * 80 + 'ms;--c:' + f.c +
             ';--tint:color-mix(in srgb, ' + f.c + ' 38%, #fffdf8)">' +
        '<h3>' + f.n + '</h3>' +
        '<p class="sub">' + (f.d[lang] || f.d.it) + '</p>' +
        '<span class="feat-scoop" aria-hidden="true"></span>' +
        '<button class="feat-add" type="button" data-add="' + f.id + '" aria-pressed="' + (inCart ? 'true' : 'false') + '" ' +
          'aria-label="' + t(inCart ? 'gusti.added' : 'gusti.add') + ' — ' + f.n + '">' +
          '<svg aria-hidden="true"><use href="#' + (inCart ? 'i-check' : 'i-plus') + '"></use></svg>' +
        '</button>' +
      '</article>';
    }).join('');
    observeReveals(box);
  }

  /* I quattro passaggi della sezione "Componi la tua coppa" */
  function renderSteps() {
    var box = $('#stepList');
    if (!box) return;
    box.innerHTML = BUILD_STEPS.map(function (st, i) {
      return '<li class="step" data-reveal style="--rd:' + i * 70 + 'ms">' +
        '<span class="step-n" aria-hidden="true">' + (i + 1) + '</span>' +
        '<span class="step-txt"><strong>' + t(st.k + '.t') + '</strong>' +
        '<span class="step-d">' + t(st.k + '.d') + '</span></span>' +
      '</li>';
    }).join('');
    observeReveals(box);
  }

  /* La fila dei più richiesti */
  function renderSellers() {
    var box = $('#sellersGrid');
    if (!box) return;
    box.innerHTML = SELLERS.map(function (id, i) {
      var f = flavourById(id);
      if (!f) return '';
      var inCart = (cart.flavours[f.id] || 0) > 0;
      return '<article class="seller" data-reveal style="--rd:' + i * 65 + 'ms">' +
        '<span class="ball" style="--c:' + f.c + '" aria-hidden="true"></span>' +
        '<h3>' + f.n + '</h3>' +
        '<p class="sub">' + (f.d[lang] || f.d.it) + '</p>' +
        '<button class="add" type="button" data-add="' + f.id + '" aria-pressed="' + (inCart ? 'true' : 'false') + '">' +
          '<svg aria-hidden="true"><use href="#' + (inCart ? 'i-check' : 'i-plus') + '"></use></svg>' +
          '<span>' + t(inCart ? 'gusti.added' : 'gusti.add') + '</span>' +
        '</button>' +
      '</article>';
    }).join('');
    observeReveals(box);
  }

  /* Recensioni. Finché in data.js il testo è `null`, mostra il promemoria
     di sostituirle con recensioni vere: serve a non pubblicarle per sbaglio. */
  function renderReviews() {
    var box = $('#reviewsRail');
    if (!box) return;
    box.innerHTML = REVIEWS.map(function (r, i) {
      var empty = !r.t;
      var text = empty ? t('rev.placeholder') : r.t;
      var who = r.a || t('rev.author');
      var n = Math.max(0, Math.min(5, r.stars || 5));
      var stars = [0,1,2,3,4].map(function (k) {
        return '<svg class="' + (k < n ? '' : 'off') + '" aria-hidden="true"><use href="#i-star"></use></svg>';
      }).join('');
      return '<article class="review' + (empty ? ' is-placeholder' : '') + '" data-reveal style="--rd:' + i * 90 + 'ms">' +
        '<svg class="quote" aria-hidden="true"><use href="#i-quote"></use></svg>' +
        '<span class="stars">' + stars + '</span>' +
        '<span class="visually-hidden">' + n + '/5</span>' +
        '<p>' + text + '</p>' +
        '<footer><span class="av" aria-hidden="true">' + who.trim().charAt(0).toUpperCase() + '</span>' +
        '<span class="who">' + who + '</span></footer>' +
      '</article>';
    }).join('');
    observeReveals(box);
  }

  function renderMarquee() {
    var names = FLAVOURS.map(function (f) { return f.n; });
    var one = names.map(function (n) {
      return '<span class="marquee-item">' + n + '<span class="dot"></span></span>';
    }).join('');
    $('#marquee').innerHTML = one + one; /* doppio: l'animazione trasla del 50% */
  }

  function renderBar() {
    $('#barGrid').innerHTML = BAR_ITEMS.map(function (p, i) {
      return '<article class="prod" data-reveal style="--rd:' + Math.min(i, 7) * 60 + 'ms">' +
        '<span class="ico-box"><svg aria-hidden="true"><use href="#i-' + p.ico + '"></use></svg></span>' +
        '<h3>' + t(p.k + '.t') + '</h3>' +
        '<p>' + t(p.k + '.d') + '</p>' +
      '</article>';
    }).join('');
    observeReveals($('#barGrid'));
  }

  /* ------------------------------------------------------------ Ordine */
  var cart = { mode: 'delivery', flavours: {}, formats: {} };

  function loadCart() {
    try {
      var raw = localStorage.getItem(STORE_CART);
      if (!raw) return;
      var p = JSON.parse(raw);
      if (p && typeof p === 'object') {
        cart.mode = (p.mode === 'pickup') ? 'pickup' : 'delivery';
        cart.flavours = p.flavours && typeof p.flavours === 'object' ? p.flavours : {};
        cart.formats  = p.formats  && typeof p.formats  === 'object' ? p.formats  : {};
      }
    } catch (e) { /* dati corrotti: si riparte da un ordine vuoto */ }
  }
  function saveCart() {
    try { localStorage.setItem(STORE_CART, JSON.stringify(cart)); } catch (e) {}
  }

  function cartCount() {
    var n = 0;
    Object.keys(cart.flavours).forEach(function (k) { n += cart.flavours[k]; });
    Object.keys(cart.formats).forEach(function (k) { n += cart.formats[k]; });
    return n;
  }

  function bump(store, id, delta, max) {
    var v = (store[id] || 0) + delta;
    if (v < 0) v = 0;
    if (max && v > max) v = max;
    if (v === 0) delete store[id]; else store[id] = v;
    saveCart();
  }

  function updateBadges() {
    var n = cartCount();
    ['#cartBadge', '#fabBadge'].forEach(function (sel) {
      var b = $(sel);
      b.textContent = n > 99 ? '99+' : n;
      b.setAttribute('data-show', n > 0 ? '1' : '0');
      if (n > 0 && !REDUCED) {
        b.classList.remove('pop');
        void b.offsetWidth;          /* forza il riavvio dell'animazione */
        b.classList.add('pop');
      }
    });
  }

  function qtyControls(kind, id, qty) {
    return '<div class="qty">' +
      '<button type="button" data-q="-1" data-kind="' + kind + '" data-id="' + id + '" aria-label="' + t('cart.minus') + '">' +
        '<svg width="14" height="14" aria-hidden="true"><use href="#i-minus"></use></svg></button>' +
      '<span class="n">' + qty + '</span>' +
      '<button type="button" data-q="1" data-kind="' + kind + '" data-id="' + id + '" aria-label="' + t('cart.plus') + '">' +
        '<svg width="14" height="14" aria-hidden="true"><use href="#i-plus"></use></svg></button>' +
    '</div>';
  }

  function renderCart() {
    var n = cartCount();
    $('#cartEmpty').hidden = n > 0;
    $('#cartContent').hidden = n === 0;

    /* Formati: sempre tutti visibili, è da qui che si compone l'ordine */
    $('#formatList').innerHTML = FORMATS.map(function (f) {
      var q = cart.formats[f.id] || 0;
      return '<div class="cart-row cart-row--fmt"' + (q ? '' : ' data-zero="1"') + '>' +
        '<span class="sw sw--ico" aria-hidden="true"><svg><use href="#i-' + f.ico + '"></use></svg></span>' +
        '<span class="nm"><strong>' + t(f.k) + '</strong></span>' +
        qtyControls('fmt', f.id, q) +
      '</div>';
    }).join('');

    /* Gusti scelti */
    var chosen = FLAVOURS.filter(function (f) { return (cart.flavours[f.id] || 0) > 0; });
    $('#flavourList').innerHTML = chosen.length
      ? chosen.map(function (f) {
          var q = cart.flavours[f.id];
          return '<div class="cart-row">' +
            '<span class="sw" style="--c:' + f.c + '" aria-hidden="true"></span>' +
            '<span class="nm"><strong>' + f.n + '</strong><span>' + (f.d[lang] || f.d.it) + '</span></span>' +
            qtyControls('fl', f.id, q) +
          '</div>';
        }).join('')
      : '<p class="note">' + t('cart.empty.d') + '</p>';

    /* Consegna o ritiro */
    var del = cart.mode === 'delivery';
    $('#modeDelivery').setAttribute('aria-pressed', del ? 'true' : 'false');
    $('#modePickup').setAttribute('aria-pressed', del ? 'false' : 'true');
    $('#fAddress').hidden = !del;
    $('#oAddress').required = del;

    updateBadges();
  }

  function syncAddButtons() {
    $$('[data-add]').forEach(function (b) {
      var on = (cart.flavours[b.dataset.add] || 0) > 0;
      var f = flavourById(b.dataset.add);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.querySelector('use').setAttribute('href', on ? '#i-check' : '#i-plus');
      var label = b.querySelector('span');
      if (label) label.textContent = t(on ? 'gusti.added' : 'gusti.add');
      else if (f) b.setAttribute('aria-label', t(on ? 'gusti.added' : 'gusti.add') + ' — ' + f.n);
    });
  }

  /* ---------------------------------------------------------- WhatsApp */
  function waLink(text) {
    return 'https://wa.me/' + CONFIG.whatsapp + (text ? '?text=' + encodeURIComponent(text) : '');
  }

  function buildMessage() {
    var L = [];
    L.push(t('wa.hello'));
    L.push('');
    L.push(t('wa.mode') + ': ' + t(cart.mode === 'delivery' ? 'cart.mode.delivery' : 'cart.mode.pickup'));

    var fmts = FORMATS.filter(function (f) { return cart.formats[f.id]; });
    if (fmts.length) {
      L.push('');
      L.push(t('wa.format'));
      fmts.forEach(function (f) { L.push('- ' + cart.formats[f.id] + ' x ' + t(f.k)); });
    }

    var fls = FLAVOURS.filter(function (f) { return cart.flavours[f.id]; });
    if (fls.length) {
      L.push('');
      L.push(t('wa.flavours'));
      fls.forEach(function (f) { L.push('- ' + cart.flavours[f.id] + ' x ' + f.n); });
    }

    L.push('');
    L.push(t('wa.name') + ': ' + $('#oName').value.trim());
    L.push(t('wa.phone') + ': ' + $('#oPhone').value.trim());
    if (cart.mode === 'delivery') L.push(t('wa.address') + ': ' + $('#oAddress').value.trim());
    if ($('#oTime').value)  L.push(t('wa.time') + ': ' + $('#oTime').value);
    if ($('#oNotes').value.trim()) L.push(t('wa.notes') + ': ' + $('#oNotes').value.trim());

    L.push('');
    L.push(t('wa.footer'));
    return L.join('\n');
  }

  function validate() {
    var bad = [];
    [['#fName', '#oName', 'cart.err.name'],
     ['#fPhone', '#oPhone', 'cart.err.phone']].forEach(function (f) {
      var ok = $(f[1]).value.trim().length > 1;
      $(f[0]).setAttribute('data-invalid', ok ? '0' : '1');
      if (!ok) bad.push([f[1], f[2]]);
    });

    if (cart.mode === 'delivery') {
      var ok = $('#oAddress').value.trim().length > 3;
      $('#fAddress').setAttribute('data-invalid', ok ? '0' : '1');
      if (!ok) bad.push(['#oAddress', 'cart.err.address']);
    } else {
      $('#fAddress').setAttribute('data-invalid', '0');
    }

    var err = $('#formError');
    if (!cartCount()) {
      err.textContent = t('cart.err.empty');
      err.style.display = 'block';
      return null;
    }
    if (bad.length) {
      err.textContent = t(bad[0][1]);
      err.style.display = 'block';
      $(bad[0][0]).focus();
      return null;
    }
    err.style.display = 'none';
    return true;
  }

  /* ------------------------------------------------------------- Toast */
  function toast(msg) {
    var z = $('#toastZone');
    var el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = '<svg aria-hidden="true"><use href="#i-check"></use></svg><span></span>';
    el.querySelector('span').textContent = msg;
    z.appendChild(el);
    setTimeout(function () {
      el.classList.add('out');
      setTimeout(function () { el.remove(); }, 300);
    }, 2600);
  }

  /* ------------------------------------------------------------ Drawer */
  var lastFocus = null;

  function openDrawer() {
    lastFocus = document.activeElement;
    $('#drawer').hidden = false;
    $('#scrim').hidden = false;
    document.body.style.overflow = 'hidden';
    renderCart();
    setTimeout(function () { $('#drawerClose').focus(); }, 60);
  }
  function closeDrawer() {
    $('#drawer').hidden = true;
    $('#scrim').hidden = true;
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }

  function trapFocus(e) {
    var d = $('#drawer');
    if (d.hidden || e.key !== 'Tab') return;
    var f = $$('button, [href], input, textarea, select', d)
      .filter(function (el) { return !el.disabled && el.offsetParent !== null; });
    if (!f.length) return;
    var first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  /* ------------------------------------------------------- Rivelazioni */
  var revealObs = null;
  function observeReveals(root) {
    if (REDUCED || !('IntersectionObserver' in window)) {
      $$('[data-reveal]', root).forEach(function (el) { el.classList.add('in'); });
      return;
    }
    if (!revealObs) {
      revealObs = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { en.target.classList.add('in'); revealObs.unobserve(en.target); }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    }
    $$('[data-reveal]', root).forEach(function (el) {
      if (!el.classList.contains('in')) revealObs.observe(el);
    });
  }

  /* ---------------------------------------------------------- Zuccherini */
  function buildSprinkles() {
    if (REDUCED) return;
    var box = $('#sprinkles');
    var colors = ['#E3A950', '#E4738A', '#7BA65C', '#F2C14E', '#86C9B4', '#FBF6EC'];
    var n = window.innerWidth < 720 ? 9 : 16;
    var html = '';
    for (var i = 0; i < n; i++) {
      var left = Math.round(Math.random() * 100);
      var dur = 12 + Math.random() * 14;
      var delay = -Math.random() * dur;
      var dx = Math.round((Math.random() - 0.5) * 140);
      html += '<span class="sprinkle" style="left:' + left + '%;bottom:-30px;' +
              'background:' + colors[i % colors.length] + ';' +
              '--dur:' + dur.toFixed(1) + 's;--delay:' + delay.toFixed(1) + 's;--dx:' + dx + 'px;' +
              'animation-delay:' + delay.toFixed(1) + 's"></span>';
    }
    box.innerHTML = html;
  }

  /* ------------------------------------------------------------- Avvio */
  function init() {
    lang = detectLang();
    loadCart();
    buildLangMenu();
    setLang(lang);

    $('#year').textContent = new Date().getFullYear();
    /* 3,7 su 5 -> 4 stelle piene e una spenta. Icone SVG, non caratteri. */
    var full = Math.round(CONFIG.rating);
    $('#ratingStars').innerHTML = [0, 1, 2, 3, 4].map(function (i) {
      return '<svg class="' + (i < full ? '' : 'off') + '" aria-hidden="true"><use href="#i-star"></use></svg>';
    }).join('');
    $('#ratingBig').textContent = String(CONFIG.rating).replace('.', lang === 'en' ? '.' : ',');
    if (CONFIG.mapsUrl) $('#googleLink').href = CONFIG.mapsUrl;

    /* Link WhatsApp generali */
    var wa = waLink('');
    $('#waFab').href = wa;
    $('#waFooter').href = wa;

    /* Social: compaiono solo se compilati in data.js */
    var soc = '';
    if (CONFIG.instagram) soc += '<a href="' + CONFIG.instagram + '" target="_blank" rel="noopener" aria-label="Instagram"><svg aria-hidden="true"><use href="#i-instagram"></use></svg></a>';
    if (CONFIG.facebook)  soc += '<a href="' + CONFIG.facebook  + '" target="_blank" rel="noopener" aria-label="Facebook"><svg aria-hidden="true"><use href="#i-facebook"></use></svg></a>';
    $('#socials').innerHTML = soc;

    buildSprinkles();
    observeReveals(document);

    /* Il cono si monta quando la sezione "Componi" entra in vista */
    var cone = $('#coneSvg');
    if (cone) {
      if (REDUCED || !('IntersectionObserver' in window)) cone.classList.add('is-in');
      else {
        var co = new IntersectionObserver(function (en) {
          if (en[0].isIntersecting) { cone.classList.add('is-in'); co.disconnect(); }
        }, { threshold: .3 });
        co.observe(cone);
      }
    }

    /* Frecce del carosello recensioni (solo su schermi stretti) */
    var rail = $('#reviewsRail');
    function railStep(dir) {
      var card = rail.querySelector('.review');
      var w = card ? card.getBoundingClientRect().width + 16 : 320;
      rail.scrollBy({ left: dir * w * (document.documentElement.dir === 'rtl' ? -1 : 1),
                      behavior: REDUCED ? 'auto' : 'smooth' });
    }
    $('#revPrev').addEventListener('click', function () { railStep(-1); });
    $('#revNext').addEventListener('click', function () { railStep(1); });

    /* Header compatto allo scroll + pulsante torna su */
    var header = $('#header'), toTop = $('#toTop'), ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        var y = window.scrollY;
        header.classList.toggle('site-header--solid', y > 40);
        toTop.setAttribute('data-show', y > 700 ? '1' : '0');
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: REDUCED ? 'auto' : 'smooth' });
    });

    /* Voce di menu attiva */
    if ('IntersectionObserver' in window) {
      var links = $$('#mainnav a');
      var spy = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          links.forEach(function (a) {
            a.setAttribute('aria-current', a.getAttribute('href') === '#' + en.target.id ? 'true' : 'false');
          });
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      ['gusti', 'componi', 'bar', 'locale', 'orari', 'contatti'].forEach(function (id) {
        var s = document.getElementById(id); if (s) spy.observe(s);
      });
    }

    /* Menu mobile */
    var burger = $('#burger'), mnav = $('#mobileNav');
    function toggleMobile(open) {
      mnav.hidden = !open;
      burger.setAttribute('aria-expanded', open ? 'true' : 'false');
      burger.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
      document.body.style.overflow = open ? 'hidden' : '';
    }
    burger.addEventListener('click', function () { toggleMobile(mnav.hidden); });
    mnav.addEventListener('click', function (e) { if (e.target.closest('a, button')) toggleMobile(false); });

    /* Filtri */
    $('#filters').addEventListener('click', function (e) {
      var b = e.target.closest('[data-filter]');
      if (!b) return;
      activeFilter = b.dataset.filter;
      $$('#filters .chip').forEach(function (c) {
        c.setAttribute('aria-pressed', c.dataset.filter === activeFilter ? 'true' : 'false');
      });
      renderFlavours();
    });

    /* Aggiungi/togli un gusto: delegato al documento perché i bottoni
       compaiono in tre griglie diverse, tutte rigenerate al cambio lingua. */
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-add]');
      if (!b) return;
      var f = flavourById(b.dataset.add);
      if (!f) return;
      var on = (cart.flavours[f.id] || 0) > 0;
      if (on) { delete cart.flavours[f.id]; saveCart(); toast(t('toast.removed', { n: f.n })); }
      else    { bump(cart.flavours, f.id, 1, 99);      toast(t('toast.added',   { n: f.n })); }
      syncAddButtons();
      renderCart();
    });

    /* Apertura del cassetto */
    $$('[data-open-cart]').forEach(function (b) { b.addEventListener('click', openDrawer); });
    $('#cartBtn').addEventListener('click', openDrawer);
    $('#drawerClose').addEventListener('click', closeDrawer);
    $('#scrim').addEventListener('click', closeDrawer);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('#drawer').hidden) closeDrawer();
      trapFocus(e);
    });
    $('#goToFlavours').addEventListener('click', function () {
      closeDrawer();
      document.getElementById('gusti').scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
    });

    /* Quantità dentro al cassetto */
    $('.drawer-body').addEventListener('click', function (e) {
      var b = e.target.closest('[data-q]');
      if (!b) return;
      var store = b.dataset.kind === 'fmt' ? cart.formats : cart.flavours;
      bump(store, b.dataset.id, parseInt(b.dataset.q, 10), 99);
      renderCart();
      syncAddButtons();
    });

    /* Consegna o ritiro */
    $('#modeDelivery').addEventListener('click', function () { cart.mode = 'delivery'; saveCart(); renderCart(); });
    $('#modePickup').addEventListener('click',   function () { cart.mode = 'pickup';   saveCart(); renderCart(); });

    $('#clearCart').addEventListener('click', function () {
      cart.flavours = {}; cart.formats = {};
      saveCart(); renderCart(); syncAddButtons();
      toast(t('cart.clear.ok'));
    });

    /* Invio su WhatsApp */
    $('#sendWa').addEventListener('click', function () {
      if (!validate()) return;
      toast(t('toast.opening'));
      var w = window.open(waLink(buildMessage()), '_blank', 'noopener');
      if (!w) location.href = waLink(buildMessage());
    });

    $('#orderForm').addEventListener('submit', function (e) { e.preventDefault(); $('#sendWa').click(); });

    /* Lo stato aperto/chiuso si aggiorna da solo ogni minuto */
    setInterval(updateStatus, 60000);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
