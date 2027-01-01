/* The page part of the food counter. Everything stays in this page's memory:
   no cookies, no storage, no analytics, and the only requests are for the site's own files.
   Label photos are read by food-counter-label.js on the reader's own device. */
(function () {
  'use strict';
  var BASE = '../data/food-counter/', V = '?v=3', E = null, items = [], nextId = 1, camera = window.matchMedia && matchMedia('(any-pointer: coarse)').matches;
  var $ = function (id) { return document.getElementById(id); };
  var box = $('fc-text'), list = $('fc-list'), live = $('fc-live'), msg = $('fc-msg');

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k]; if (v === null || v === undefined || v === false) return;
      if (k === 'text') n.textContent = v; else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v); else n.setAttribute(k, v === true ? '' : v);
    });
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function btn(text, fn, cls, label) { return el('button', { type: 'button', class: 'btn ' + (cls || 'secondary'), text: text, 'aria-label': label, onclick: fn }); }
  function say(t) { live.textContent = ''; setTimeout(function () { live.textContent = t; }, 60); }
  function get(u) { return fetch(BASE + u + V, { credentials: 'omit' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function amountOf(s) { s = String(s).trim().replace(',', '.'); var m = /^(?:(\d+)\s+)?(\d+)\/(\d+)$/.exec(s); if (m && +m[3]) return (+m[1] || 0) + m[2] / m[3]; return /^\d*\.?\d+$/.test(s) ? parseFloat(s) : null; }
  function trim(n) { return String(Math.round(n * 100) / 100); }

  /* USDA shorthand in plain words: "NFS" and "NS as to" mean the kind wasn't specified */
  function nice(f) { return (typeof f === 'string' ? f : f.name).replace(/^Soybean curd\b/, 'Tofu').replace(/^Fish, /, '').replace(/^([a-z])/, function (m) { return m.toUpperCase(); }).replace(/,? ?\b(NFS|NS as to [^,;]*)/g, '').replace(/^, /, '').replace(/ +,/g, ',').replace(/Turrnip/, 'Turnip').trim(); }

  /* ---------- load the food list ---------- */
  var ready = get('foods.json').then(function (d) { E = FoodCounter.create(d); });
  ready.catch(function () { msg.textContent = 'The food list didn\u2019t load. Please check your connection and refresh the page.'; });

  /* ---------- adding foods ---------- */
  $('fc-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var t = box.value; if (!/[a-z0-9]/i.test(t)) { msg.textContent = 'Type what you ate first, such as \u201cone egg and a slice of toast.\u201d'; box.focus(); return; }
    msg.textContent = E ? '' : 'One moment, the food list is still loading.';
    ready.then(function () {
      msg.textContent = '';
      var got = E.parse(t); if (!got.length) { msg.textContent = 'I couldn\u2019t find a food in that. Try one food per line.'; return; }
      got.forEach(function (it) { it.id = nextId++; items.push(it); });
      box.value = ''; draw();
      var open = got.filter(function (i) { return !E.numbers(i); }).length;
      say('Added ' + got.length + (got.length === 1 ? ' food. ' : ' foods. ') + (open ? open + (open === 1 ? ' needs' : ' need') + ' your help before I can count ' + (open === 1 ? 'it. ' : 'them. ') : '') + totalText());
      focusOn(got.filter(function (i) { return !E.numbers(i); })[0] || got[0]);
    }, function () {});
  });
  $('fc-example').addEventListener('click', function () { box.value = 'one chicken breast, one donut, 1 glass of milk'; box.focus(); });
  $('fc-clear').addEventListener('click', function () { wipe(); say('Everything is cleared.'); box.focus(); });
  $('fc-label-open').addEventListener('click', function () { var it = blank('Food from a label'); it.state = 'none'; it.panel = 'label'; it.fromScratch = true; items.push(it); draw(); focusField(it); });
  $('fc-pill-open').addEventListener('click', function () { var it = blank('Calcium supplement'); it.state = 'supplement'; items.push(it); draw(); focusField(it); });
  function blank(raw) { return { id: nextId++, raw: raw, notes: [], amount: { qty: null, unit: null } }; }
  function focusOn(it) { var c = $('fc-i' + it.id); if (c) { c.querySelector('h3').focus({ preventScroll: true }); c.scrollIntoView({ block: 'nearest' }); } }
  function focusField(it) { var c = $('fc-i' + it.id), f = c && c.querySelector('.fc-panel input, .fc-panel select, .fc-panel button'); if (f) f.focus(); }
  function changed(it, what) { redraw(it); say((what || 'Updated.') + ' ' + totalText()); }
  function wipe() { items = []; box.value = ''; msg.textContent = ''; live.textContent = ''; LabelReader.stop(); draw(); }

  /* ---------- totals ---------- */
  function totalText() {
    var t = E ? E.total(items) : { ca: 0, p: 0, waiting: 0 };
    return 'Total so far, about ' + (t.ca ? E.showCa(t.ca).replace('mg', 'milligrams') : '0 milligrams') + ' of calcium and ' + (t.p ? E.showP(t.p).replace(/ g$/, ' grams') : '0 grams') + ' of protein.';
  }
  function drawTotals() {
    var t = E ? E.total(items) : { ca: 0, p: 0, waiting: 0, noCa: 0, noP: 0 }, n = [];
    $('fc-ca').textContent = t.ca ? E.showCa(t.ca) : '0 mg'; $('fc-p').textContent = t.p ? E.showP(t.p) : '0 g';
    if (t.waiting) n.push(t.waiting + (t.waiting === 1 ? ' food isn\u2019t' : ' foods aren\u2019t') + ' in the total yet. Look for \u201cNot counted yet\u201d in your list.');
    if (t.noCa) n.push('Calcium isn\u2019t listed for ' + t.noCa + (t.noCa === 1 ? ' food' : ' foods') + ', so your real calcium total may be higher.');
    if (t.noP) n.push('Protein isn\u2019t listed for ' + t.noP + (t.noP === 1 ? ' food' : ' foods') + ', so your real protein total may be higher.');
    var h = $('fc-total-notes'); h.textContent = ''; n.forEach(function (x) { h.appendChild(el('p', { text: x })); });
    $('fc-empty').hidden = items.length > 0; $('fc-clear').hidden = !items.length;
  }

  /* ---------- drawing ---------- */
  function draw() { list.textContent = ''; items.forEach(function (it) { list.appendChild(card(it)); }); drawTotals(); }
  function redraw(it) {
    var old = $('fc-i' + it.id), a = document.activeElement, key = old && old.contains(a) ? a.getAttribute('data-k') : null, had = old && old.contains(a), c = card(it);
    old.replaceWith(c); drawTotals();
    if (had) { var f = key && c.querySelector('[data-k="' + key + '"]'); (f || c.querySelector('h3')).focus({ preventScroll: true }); }
  }
  function title(it) {
    if (it.over) return it.over.name || (it.food ? nice(it.food) : it.raw);
    return it.food && it.state === 'ok' ? nice(it.food) : it.raw;
  }
  function field(id, label, attrs, hint) {
    var h = hint ? el('span', { class: 'fc-hint', id: id + 'h', text: hint }) : null;
    return el('div', { class: 'fc-field' }, [el('label', { for: id, text: label }), h, el('input', Object.assign({ id: id, type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': hint ? id + 'h' : null, 'data-k': id }, attrs || {}))]);
  }
  function card(it) {
    var n = E.numbers(it), t = title(it), c = el('li', { class: 'fc-card', id: 'fc-i' + it.id }), id = 'fc-i' + it.id;
    c.appendChild(el('h3', { tabindex: '-1', text: t }));
    if (t !== it.raw && !it.fromScratch) c.appendChild(el('p', { class: 'fc-typed', text: 'You typed: ' + it.raw }));
    if (n) c.appendChild(el('dl', { class: 'fc-nums' }, [el('div', {}, [el('dt', { text: 'Calcium' }), el('dd', { text: n.ca === null ? 'Not listed' : n.ca ? E.showCa(n.ca) : '0 mg' })]), el('div', {}, [el('dt', { text: 'Protein' }), el('dd', { text: n.p === null ? 'Not listed' : n.p ? E.showP(n.p) : '0 g' })])]));
    else c.appendChild(el('p', { class: 'fc-wait', text: 'Not counted yet' }));
    if (n && (n.ca === null || n.p === null)) c.appendChild(el('p', { class: 'fc-note', text: (n.ca === null && n.p === null ? 'Calcium and protein aren\u2019t' : n.ca === null ? 'Calcium isn\u2019t' : 'Protein isn\u2019t') + ' listed for this product, so I left ' + (n.ca === null && n.p === null ? 'them' : 'it') + ' out of the total. You can add the number from the package.' }));

    if (it.over) overView(it, c, id);
    else if (it.state === 'ok') foodView(it, c, id);
    else if (it.state === 'amount') amountView(it, c, id);
    else if (it.state === 'choose') chooseView(it, c, id);
    else if (it.state === 'supplement') pillView(it, c, id);
    else noneView(it, c, id);

    if (!it.over) (it.notes || []).forEach(function (x) { c.appendChild(el('p', { class: 'fc-note', text: x })); });
    if (it.panel) c.appendChild(it.panel === 'search' ? searchPanel(it, id) : it.panel === 'ingredients' ? ingredientPanel(it, id) : labelPanel(it, id));
    var acts = el('div', { class: 'fc-acts' });
    function toggle(name, text) { acts.appendChild(el('button', { type: 'button', class: 'btn secondary', 'data-k': 'b' + name, 'aria-expanded': it.panel === name ? 'true' : 'false', 'aria-label': text + ': ' + t, text: text, onclick: function () { it.panel = it.panel === name ? null : name; redraw(it); if (it.panel) focusField(it); } })); }
    if (it.state !== 'supplement') {
      if (!it.fromScratch) toggle('search', it.state === 'none' ? 'Search for a similar food' : 'Change food');
      if (it.state === 'none' && !it.fromScratch || it.home || it.state === 'choose') toggle('ingredients', 'Add the ingredients');
      if (!it.fromScratch || !it.over) toggle('label', it.over ? 'Edit label numbers' : 'Add from the label'); else toggle('label', 'Edit label numbers');
    } else if (it.over) acts.appendChild(btn('Edit', function () { it.over = null; redraw(it); focusField(it); }, 'secondary', 'Edit: ' + t));
    acts.appendChild(btn('Remove', function () {
      var i = items.indexOf(it); items.splice(i, 1); draw(); say('Removed ' + t + '. ' + totalText());
      if (items.length) focusOn(items[Math.min(i, items.length - 1)]); else box.focus();
    }, 'secondary fc-remove', 'Remove: ' + t));
    c.appendChild(acts); return c;
  }

  function qtyField(id, label, value, fn) {
    var f = field(id, label, { inputmode: 'text', value: trim(value), class: 'fc-num' }), inp = f.querySelector('input'), er = el('span', { class: 'fc-err', role: 'alert' }); f.appendChild(er);
    inp.addEventListener('change', function () { var v = amountOf(inp.value); if (v === null || v < 0 || v > 5000) { er.textContent = 'Please type a number, such as 2, 1.5 or 1/2.'; inp.setAttribute('aria-invalid', 'true'); return; } fn(v); });
    return f;
  }
  function foodView(it, c, id) {
    var p = it.portion, o = E.options(it.food), at = -1;
    c.appendChild(el('p', { class: 'fc-used' }, ['I used ', el('strong', { text: portionWords(p, it) }), ', which is about ' + Math.round(it.grams) + ' grams.']));
    o.forEach(function (x, i) { if (at < 0 && x.label === p.label && Math.abs(x.g - p.each) < 0.01) at = i; });
    if (/^USDA typical/.test(p.label)) o.forEach(function (x, i) { if (at < 0 && x.key === 'typical') at = i; });
    if (at < 0) { o.unshift({ label: p.label, g: p.each }); at = 0; }
    var sel = el('select', { id: id + 'u', 'data-k': id + 'u' }, o.map(function (x, i) { return el('option', { value: i, selected: i === at, text: x.label }); }));
    function set(q, g, label) { it.portion = { g: g * q, each: g, qty: q, label: label }; it.grams = g * q; it.notes = it.notes.filter(function (x) { return !/typical|I took|I counted|guide amount|didn\u2019t give|You gave/.test(x); }); changed(it); }
    sel.addEventListener('change', function () { var x = o[+sel.value]; set(it.portion.qty, x.g, x.label); });
    c.appendChild(el('div', { class: 'fc-row' }, [qtyField(id + 'q', 'How many', p.qty, function (v) { set(v, o[+sel.value].g, o[+sel.value].label); }), el('div', { class: 'fc-field fc-grow' }, [el('label', { for: id + 'u', text: 'Portion' }), sel])]));
    if (/^Fish, salmon, canned/.test(it.food.name)) c.appendChild(el('p', { class: 'fc-check', text: 'USDA\u2019s number doesn\u2019t say whether the bones are included. Canned salmon with soft bones can have much more calcium, so check your label and type in its numbers.' }));
    if (/^Sesame seeds/.test(it.food.name)) c.appendChild(el('p', { class: 'fc-check', text: 'Sesame seeds with the hulls left on can have much more calcium than this. If your package lists calcium, type in its number.' }));
    if (it.checkLabel) c.appendChild(el('p', { class: 'fc-check', text: 'Calcium varies by brand for this food. Please check your package. You can use its numbers with \u201cAdd from the label.\u201d' }));
  }
  function portionWords(p, it) { return p.label === 'USDA typical amount' || /^USDA typical/.test(p.label) ? (p.qty === 1 ? '' : E.fmt(p.qty) + ' times ') + 'USDA\u2019s typical amount' : countOf(p.qty, p.label); }
  function countOf(q, l) {
    if (q === 1) return (/^\d/.test(l) ? 'one ' : '1 ') + l;
    if (/^\d/.test(l)) return E.fmt(q) + ' x ' + l;
    if (q < 1) return E.fmt(q) + ' ' + l;
    if (/^(cup|ounce|tablespoon|teaspoon|gram|slice|egg|cookie|doughnut|breast|piece|can|bottle|container|bar)\b/.test(l)) return E.fmt(q) + ' ' + l.replace(/^[a-z]+/, function (w) { return w + 's'; });
    return E.fmt(q) + ' x ' + l;
  }
  function amountView(it, c, id) {
    c.appendChild(el('p', { text: nice(it.food) })); c.appendChild(el('p', { class: 'fc-used', text: it.why }));
    var g = el('div', { class: 'fc-choices', role: 'group', 'aria-label': 'Choose an amount' });
    function use(q, grams, label) { it.state = 'ok'; it.portion = { g: grams * q, each: grams, qty: q, label: label }; it.grams = grams * q; changed(it, 'Added.'); }
    if (it.amounts) it.amounts.forEach(function (a) { g.appendChild(btn(E.fmt(a[0]) + ' ' + a[1], function () { use(a[0], E.per(it.food, a[1]), a[1]); })); });
    else E.options(it.food).filter(function (o) { return !/^(gram|ounce by weight)$/.test(o.label); }).slice(0, 8).forEach(function (o) { g.appendChild(btn('1 ' + o.label, function () { use(it.amount.qty || 1, o.g, o.label); })); });
    c.appendChild(g);
  }
  function chooseView(it, c) {
    c.appendChild(el('p', { class: 'fc-used', text: it.why + ' Which one is closest?' }));
    c.appendChild(foodButtons(it, it.choices));
    c.appendChild(el('p', { class: 'fc-note', text: 'None of these? You can search or add the ingredients. If it came in a package, use \u201cAdd from the label.\u201d' }));
  }
  function foodButtons(it, foods) {
    return el('div', { class: 'fc-choices', role: 'group', 'aria-label': 'Foods to choose from' }, foods.filter(function (f, i) { return foods.map(nice).indexOf(nice(f)) === i; }).map(function (f) { return btn(nice(f), function () { useFood(it, f); }); }));
  }
  function useFood(it, f) { it.panel = null; it.over = null; it.home = false; if (it.amount) it.amount.hint = null; E.setFood(it, f); changed(it, 'Using ' + nice(f) + '.'); }
  function noneView(it, c) {
    if (it.fromScratch) { c.appendChild(el('p', { class: 'fc-used', text: 'Use the numbers from the package.' })); return; }
    c.appendChild(el('p', { class: 'fc-used', text: 'I couldn\u2019t find this food, so I haven\u2019t counted it. You can pick a similar food or dish, add the ingredients, or use the numbers from its label.' }));
    if (it.near && it.near.length) { c.appendChild(el('p', { text: 'These share a word with what you typed, but they may not be close:' })); c.appendChild(foodButtons(it, it.near)); }
  }

  /* ---------- panels ---------- */
  function searchPanel(it, id) {
    var f = field(id + 's', 'Search the USDA food list', { type: 'text' }), inp = f.querySelector('input'), out = el('div'), st = el('p', { class: 'fc-note', role: 'status' });
    function run() {
      out.textContent = ''; if (inp.value.trim().length < 2) { st.textContent = 'Type a food, such as \u201cvegetable soup.\u201d'; return; }
      var r = E.search(inp.value, { limit: 12 }).filter(function (x) { return x.score > 0.3; });
      st.textContent = r.length ? r.length + (r.length === 1 ? ' food' : ' foods') + ' found, closest first.' : 'Nothing matched. Try a simpler word.';
      if (r.length) out.appendChild(foodButtons(it, r.map(function (x) { return x.food; })));
    }
    var tm; inp.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(run, 250); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); clearTimeout(tm); run(); } });
    st.textContent = 'Type a food, such as \u201cvegetable soup.\u201d';
    var alts = it.alts && it.alts.length ? [el('p', { text: 'Other close matches:' }), foodButtons(it, it.alts)] : [];
    return el('div', { class: 'fc-panel' }, [f, st, out].concat(alts));
  }
  function ingredientPanel(it, id) {
    var ta = el('textarea', { id: id + 'g', rows: '3', autocomplete: 'off', spellcheck: 'false', 'aria-describedby': id + 'gh' });
    return el('div', { class: 'fc-panel' }, [el('label', { for: id + 'g', text: 'What went into your portion?' }), el('span', { class: 'fc-hint', id: id + 'gh', text: 'Use the amounts for just the part you ate, such as \u201c1/2 cup rice, 2 oz chicken, 1 oz cheddar.\u201d' }), ta, btn('Add these ingredients', function () {
      var got = E.parse(ta.value); if (!got.length) { ta.focus(); return; }
      got.forEach(function (x) { x.id = nextId++; }); items.splice.apply(items, [items.indexOf(it), 1].concat(got)); draw(); say('Added ' + got.length + ' ingredients in place of ' + it.raw + '. ' + totalText()); focusOn(got[0]);
    }, 'primary')]);
  }
  function labelPanel(it, id) {
    var o = it.over || {}, k = o.label || {};
    var nm = field(id + 'n', 'Name of the food', { value: o.name || (it.fromScratch ? '' : title(it)) });
    var ss = field(id + 'z', 'Serving size on the label', { value: k.size || '' }, 'Copy it as written, such as \u201c1 cup (240 ml).\u201d');
    var sv = field(id + 'v', 'How many of those servings did you have?', { value: trim(o.servings || 1), class: 'fc-num' });
    var ca = field(id + 'c', 'Calcium in one serving', { value: k.ca || '', class: 'fc-num' }, 'Leave it empty if the label doesn\u2019t list it.');
    var un = el('select', { id: id + 'cu' }, [el('option', { value: 'mg', text: 'mg' }), el('option', { value: '%', text: '% Daily Value', selected: k.unit === '%' })]);
    var p = field(id + 'p', 'Protein in one serving, in grams', { value: k.p || '', class: 'fc-num' }, 'Leave it empty if the label doesn\u2019t list it.'), er = el('p', { class: 'fc-err', role: 'alert' });
    function v(f) { return f.querySelector('input').value.trim(); }
    return el('div', { class: 'fc-panel' }, [el('h4', { text: 'Add from the label' }), scanner(it, { size: ss, ca: ca, unit: un, p: p, err: er }), nm, ss, sv, el('div', { class: 'fc-row' }, [ca, el('div', { class: 'fc-field' }, [el('label', { for: id + 'cu', text: 'Calcium is in' }), un])]), el('p', { class: 'fc-note', text: 'If you choose percent, I convert it using the FDA Daily Value of 1,300 mg.' }), p, er, btn('Use these numbers', function () {
      var s = amountOf(v(sv)), c = v(ca) === '' ? null : amountOf(v(ca)), q = v(p) === '' ? null : amountOf(v(p));
      if (s === null || (v(ca) !== '' && c === null) || (v(p) !== '' && q === null)) { er.textContent = 'Please use numbers only, such as 300 or 1.5.'; return; }
      if (c === null && q === null) { er.textContent = 'Please type in calcium, protein or both.'; return; }
      if ((un.value === '%' && c > 200) || c > 3000 || q > 150) { er.textContent = 'One of those numbers looks too high for a single serving. Please check mg or % and try again.'; return; }
      it.over = { name: v(nm) || it.raw, servings: s, ca: c === null ? null : un.value === '%' ? c / 100 * FoodCounter.DV : c, p: q, label: { size: v(ss), ca: v(ca), unit: un.value, p: v(p) } }; it.panel = null; changed(it, 'Using the numbers from your label.');
    }, 'primary')]);
  }
  function overView(it, c, id) {
    var o = it.over;
    c.appendChild(el('p', { class: 'fc-used', text: (it.state === 'supplement' ? 'I used the numbers you typed in' : 'I used the numbers from your label') + (o.label && o.label.size ? '. One serving is ' + o.label.size : '') + (o.label && o.label.unit === '%' && o.ca !== null ? '. ' + o.label.ca + '% of 1,300 mg is ' + Math.round(o.ca) + ' mg' : '') + '.' }));
    c.appendChild(qtyField(id + 'q', it.state === 'supplement' ? 'How many servings' : 'How many label servings', o.servings, function (v) { o.servings = v; changed(it); }));
    if (it.state !== 'supplement' && (it.food)) c.appendChild(btn('Go back to the USDA numbers', function () { it.over = null; changed(it); }));
  }
  function pillView(it, c, id) {
    c.appendChild(el('p', { class: 'fc-used', text: 'Copy the calcium line from the Supplement Facts label. Look for \u201celemental calcium\u201d or just \u201ccalcium.\u201d The big number on the front of the bottle can be different.' }));
    var ca = field(id + 'c', 'Calcium in one serving', { class: 'fc-num' }), un = el('select', { id: id + 'cu' }, [el('option', { value: 'mg', text: 'mg' }), el('option', { value: '%', text: '% Daily Value' })]);
    var sv = field(id + 'v', 'How many servings did you take?', { value: '1', class: 'fc-num' }, 'A serving may be more than one pill. The label says how many.'), er = el('p', { class: 'fc-err', role: 'alert' });
    c.appendChild(el('div', { class: 'fc-panel' }, [el('div', { class: 'fc-row' }, [ca, el('div', { class: 'fc-field' }, [el('label', { for: id + 'cu', text: 'Calcium is in' }), un])]), sv, er, btn('Add to my total', function () {
      var x = amountOf(ca.querySelector('input').value), s = amountOf(sv.querySelector('input').value);
      if (x === null || s === null) { er.textContent = 'Please type the calcium amount and the number of servings.'; return; }
      if (un.value === '%' ? x > 200 : x > 3000) { er.textContent = 'That looks too high for one serving. Please check mg or % and try again.'; return; }
      it.over = { name: it.raw, servings: s, ca: un.value === '%' ? x / 100 * FoodCounter.DV : x, p: 0, label: { ca: x, unit: un.value } }; changed(it, 'Supplement added.');
    }, 'primary')]));
  }

  /* ---------- label photos ---------- */
  /* two ways in: the phone's own camera, or a photo that's already saved */
  function photoButtons(done, main) {
    var w = el('div', { class: 'btns fc-photo' });
    function add(text, cam, cls) {
      var inp = el('input', { type: 'file', accept: 'image/*', capture: cam ? 'environment' : null, hidden: true, tabindex: '-1', 'aria-hidden': 'true' });
      inp.addEventListener('change', function () { var f = inp.files[0]; if (f) done(f); inp.value = ''; });
      w.appendChild(inp); w.appendChild(btn(text, function () { inp.click(); }, cls));
    }
    if (camera) add('Take a photo of the label', true, 'primary');
    add(camera ? 'Use a saved photo' : 'Choose a photo of the label', false, camera || !main ? 'secondary' : 'primary');
    return w;
  }
  function scanner(it, f) {
    var st = el('div', { role: 'status', class: 'fc-scan' }), pic = el('div', { class: 'fc-pic' }), w = el('div', {}), run = 0;
    function inp(x) { return x.querySelector('input'); }
    function show(lines, busy) { st.textContent = ''; st.className = 'fc-scan' + (busy ? ' fc-busy' : ''); lines.forEach(function (t) { st.appendChild(el('p', { text: t })); }); }
    function go(file) {
      var me = ++run; pic.textContent = ''; f.err.textContent = ''; [f.size, f.ca, f.p].forEach(function (x) { inp(x).value = ''; }); f.unit.value = 'mg'; w.setAttribute('aria-busy', 'true');
      show(['Opening your photo.'], true); w.scrollIntoView({ block: 'nearest' });
      LabelReader.read(file, function (t) { if (me === run) show([t], true); }).then(function (r) {
        if (me !== run || items.indexOf(it) < 0) return; w.removeAttribute('aria-busy');
        var got = [], not = [];
        if (r.size) inp(f.size).value = r.size;
        if (r.ca !== null) { inp(f.ca).value = trim(r.ca); f.unit.value = r.unit; got.push('calcium, ' + trim(r.ca) + (r.unit === '%' ? '% of the Daily Value' : ' mg')); } else not.push('calcium');
        if (r.p !== null) { inp(f.p).value = trim(r.p); got.push('protein, ' + trim(r.p) + ' g'); } else if (!r.less) not.push('protein');
        var out = [];
        if (!got.length) out.push(r.label ? 'I could see the label, but I couldn\u2019t read calcium or protein clearly. You can try another photo or type the numbers in below.' : 'I couldn\u2019t find a nutrition label in that photo. Try again with the Nutrition Facts box filling the picture, or type the numbers in below.');
        else {
          out.push('Here\u2019s what I read for one serving: ' + got.join('; ') + '. Please check it against your package before you add it, because a photo can be misread.');
          if (not.length) out.push('I couldn\u2019t read ' + not.join(' or ') + ' clearly, so I left it empty. If it\u2019s on the label, please type it in.');
        }
        if (r.less) out.push('The label says less than 1 gram of protein, so I left protein empty. You can type 0.5 or 0.');
        if (r.two) out.push('This label may have more than one column. Make sure you\u2019re using the numbers that match what you ate.');
        show(out); pic.appendChild(r.photo); r.photo.setAttribute('role', 'img'); r.photo.setAttribute('aria-label', 'Your label photo'); w.scrollIntoView({ block: 'start' });
      }, function (e) {
        if (me !== run) return; w.removeAttribute('aria-busy');
        show([e && e.message === 'photo' ? 'I couldn\u2019t open that photo. Try taking a new one, or type the numbers in below.' : 'The label reader didn\u2019t load. Please check your connection and try again, or type the numbers in below.']);
      });
    }
    w.appendChild(photoButtons(go)); w.appendChild(el('p', { class: 'fc-hint', text: 'Hold the package flat in good light and fill the picture with the Nutrition Facts box. You can also type the numbers in.' }));
    w.appendChild(st); w.appendChild(pic);
    if (it.file) { var first = it.file; it.file = null; setTimeout(function () { go(first); }, 0); }
    return w;
  }
  $('fc-photo-main').appendChild(photoButtons(function (file) { var it = blank('Food from a label'); it.state = 'none'; it.panel = 'label'; it.fromScratch = true; it.file = file; items.push(it); draw(); focusOn(it); }, true));

  /* clear everything when the page closes, and again if the browser brings it back */
  window.addEventListener('pagehide', wipe);
  window.addEventListener('pageshow', function (e) { if (e.persisted) wipe(); else box.value = ''; });
  drawTotals();
})();
