/* The page part of the food counter. Everything stays in this page's memory:
   no cookies, no storage, no analytics, and the only requests are for the site's own data files. */
(function () {
  'use strict';
  var BASE = '../data/food-counter/', V = '?v=1', E = null, items = [], nextId = 1, chunks = {}, brandInfo = null;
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
  function month(s) { var p = s.split('-'); return ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][p[1] - 1] + ' ' + p[0]; }
  function trim(n) { return String(Math.round(n * 100) / 100); }

  /* USDA shorthand in plain words: "NFS" and "NS as to" mean the kind wasn't specified */
  function nice(f) { return (typeof f === 'string' ? f : f.name).replace(/^Soybean curd\b/, 'Tofu').replace(/^Fish, /, '').replace(/^([a-z])/, function (m) { return m.toUpperCase(); }).replace(/,? ?\b(NFS|NS as to [^,;]*)/g, '').replace(/^, /, '').replace(/ +,/g, ',').replace(/Turrnip/, 'Turnip').trim(); }

  /* ---------- load the food list ---------- */
  var ready = Promise.all([get('foods.json'), get('brands/index.json')]).then(function (d) {
    brandInfo = d[1]; E = FoodCounter.create(d[0], d[1]);
  });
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
  function wipe() { items = []; box.value = ''; msg.textContent = ''; live.textContent = ''; draw(); }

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
    if (it.over) return it.over.name || (it.product ? it.product.brand + ' ' + it.product.d : it.food ? nice(it.food) : it.raw);
    if (it.product) return it.product.brand + ' ' + it.product.d;
    return it.food && it.state === 'ok' ? nice(it.food) : it.raw;
  }
  function field(id, label, attrs, hint) {
    var h = hint ? el('span', { class: 'fc-hint', id: id + 'h', text: hint }) : null;
    return el('div', { class: 'fc-field' }, [el('label', { for: id, text: label }), h, el('input', Object.assign({ id: id, type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-describedby': hint ? id + 'h' : null, 'data-k': id }, attrs || {}))]);
  }
  function card(it) {
    var n = E.numbers(it), t = title(it), c = el('li', { class: 'fc-card', id: 'fc-i' + it.id }), id = 'fc-i' + it.id;
    c.appendChild(el('h3', { tabindex: '-1', text: t }));
    if (t !== it.raw) c.appendChild(el('p', { class: 'fc-typed', text: 'You typed: ' + it.raw }));
    if (n) c.appendChild(el('dl', { class: 'fc-nums' }, [el('div', {}, [el('dt', { text: 'Calcium' }), el('dd', { text: n.ca === null ? 'Not listed' : n.ca ? E.showCa(n.ca) : '0 mg' })]), el('div', {}, [el('dt', { text: 'Protein' }), el('dd', { text: n.p === null ? 'Not listed' : n.p ? E.showP(n.p) : '0 g' })])]));
    else c.appendChild(el('p', { class: 'fc-wait', text: 'Not counted yet' }));
    if (n && (n.ca === null || n.p === null)) c.appendChild(el('p', { class: 'fc-note', text: (n.ca === null && n.p === null ? 'Calcium and protein aren\u2019t' : n.ca === null ? 'Calcium isn\u2019t' : 'Protein isn\u2019t') + ' listed for this product, so I left ' + (n.ca === null && n.p === null ? 'them' : 'it') + ' out of the total. You can add the number from the package.' }));

    if (it.over) overView(it, c, id);
    else if (it.product) productView(it, c, id);
    else if (it.state === 'ok') foodView(it, c, id);
    else if (it.state === 'amount') amountView(it, c, id);
    else if (it.state === 'choose') chooseView(it, c, id);
    else if (it.state === 'brand') brandView(it, c, id);
    else if (it.state === 'supplement') pillView(it, c, id);
    else noneView(it, c, id);

    if (!it.over && !it.product) (it.notes || []).forEach(function (x) { c.appendChild(el('p', { class: 'fc-note', text: x })); });
    if (it.panel) c.appendChild(it.panel === 'search' ? searchPanel(it, id) : it.panel === 'brands' ? brandFinder(it, id) : it.panel === 'ingredients' ? ingredientPanel(it, id) : labelPanel(it, id));
    var acts = el('div', { class: 'fc-acts' });
    function toggle(name, text) { acts.appendChild(el('button', { type: 'button', class: 'btn secondary', 'data-k': 'b' + name, 'aria-expanded': it.panel === name ? 'true' : 'false', 'aria-label': text + ': ' + t, text: text, onclick: function () { it.panel = it.panel === name ? null : name; redraw(it); if (it.panel) focusField(it); } })); }
    if (it.state !== 'supplement') {
      if (!it.fromScratch) toggle('search', it.state === 'none' ? 'Search for a similar food' : 'Change food');
      if (!it.fromScratch) toggle('brands', 'Find a brand');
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
    if (it.checkLabel) c.appendChild(el('p', { class: 'fc-check', text: 'Calcium varies by brand for this food. Please check your package. You can type in its numbers with \u201cAdd from the label.\u201d' }));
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
    c.appendChild(el('p', { class: 'fc-note', text: 'None of these? You can search, add the ingredients or use the label.' }));
  }
  function foodButtons(it, foods) {
    return el('div', { class: 'fc-choices', role: 'group', 'aria-label': 'Foods to choose from' }, foods.filter(function (f, i) { return foods.map(nice).indexOf(nice(f)) === i; }).map(function (f) { return btn(nice(f), function () { useFood(it, f); }); }));
  }
  function useFood(it, f) { it.panel = null; it.product = null; it.over = null; it.home = false; if (it.amount) it.amount.hint = null; E.setFood(it, f); changed(it, 'Using ' + nice(f) + '.'); }
  function noneView(it, c) {
    if (it.fromScratch) { c.appendChild(el('p', { class: 'fc-used', text: 'Type in the numbers from the package.' })); return; }
    c.appendChild(el('p', { class: 'fc-used', text: 'I couldn\u2019t find this food, so I haven\u2019t counted it. You can pick a similar food or dish, add the ingredients, or type in the numbers from a label.' }));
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
    var o = it.over || {}, k = o.label || {}, pr = it.product;
    var nm = field(id + 'n', 'Name of the food', { value: o.name || (it.fromScratch ? '' : title(it)) });
    var ss = field(id + 'z', 'Serving size on the label', { value: k.size || (pr ? servingText(pr) : '') }, 'Copy it as written, such as \u201c1 cup (240 ml).\u201d');
    var sv = field(id + 'v', 'How many of those servings did you have?', { value: trim(o.servings || it.servings || 1), class: 'fc-num' });
    var ca = field(id + 'c', 'Calcium in one serving', { value: k.ca || '', class: 'fc-num' }, 'Leave it empty if the label doesn\u2019t list it.');
    var un = el('select', { id: id + 'cu' }, [el('option', { value: 'mg', text: 'mg' }), el('option', { value: '%', text: '% Daily Value', selected: k.unit === '%' })]);
    var p = field(id + 'p', 'Protein in one serving, in grams', { value: k.p || '', class: 'fc-num' }, 'Leave it empty if the label doesn\u2019t list it.'), er = el('p', { class: 'fc-err', role: 'alert' });
    function v(f) { return f.querySelector('input').value.trim(); }
    return el('div', { class: 'fc-panel' }, [el('h4', { text: 'Add from the label' }), nm, ss, sv, el('div', { class: 'fc-row' }, [ca, el('div', { class: 'fc-field' }, [el('label', { for: id + 'cu', text: 'Calcium is in' }), un])]), el('p', { class: 'fc-note', text: 'If you choose percent, I convert it using the FDA Daily Value of 1,300 mg.' }), p, er, btn('Use these numbers', function () {
      var s = amountOf(v(sv)), c = v(ca) === '' ? null : amountOf(v(ca)), q = v(p) === '' ? null : amountOf(v(p));
      if (s === null || (v(ca) !== '' && c === null) || (v(p) !== '' && q === null)) { er.textContent = 'Please use numbers only, such as 300 or 1.5.'; return; }
      if (c === null && q === null) { er.textContent = 'Please type in calcium, protein or both.'; return; }
      if ((un.value === '%' && c > 200) || c > 3000 || q > 150) { er.textContent = 'One of those numbers looks too high for a single serving. Please check mg or % and try again.'; return; }
      it.over = { name: v(nm) || it.raw, servings: s, ca: c === null ? null : un.value === '%' ? c / 100 * FoodCounter.DV : c, p: q, label: { size: v(ss), ca: v(ca), unit: un.value, p: v(p) } }; it.panel = null; changed(it, 'Using the numbers from your label.');
    }, 'primary')]);
  }
  function overView(it, c, id) {
    var o = it.over;
    c.appendChild(el('p', { class: 'fc-used', text: 'I used the numbers you typed in' + (o.label && o.label.size ? '. One serving is ' + o.label.size : '') + (o.label && o.label.unit === '%' && o.ca !== null ? '. ' + o.label.ca + '% of 1,300 mg is ' + Math.round(o.ca) + ' mg' : '') + '.' }));
    c.appendChild(qtyField(id + 'q', it.state === 'supplement' ? 'How many servings' : 'How many label servings', o.servings, function (v) { o.servings = v; changed(it); }));
    if (it.state !== 'supplement' && (it.food || it.product)) c.appendChild(btn('Go back to the ' + (it.product ? 'brand' : 'USDA') + ' numbers', function () { it.over = null; changed(it); }));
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

  /* ---------- brand-name foods ---------- */
  function loadBrand(l) {
    var f = 'brands/' + l.type + '-' + (l.chunk < 10 ? '0' : '') + l.chunk + '.json';
    chunks[f] = chunks[f] || get(f); chunks[f].catch(function () { delete chunks[f]; });
    return chunks[f].then(function (d) { return (d[l.name] || []).map(function (r) { return FoodCounter.product(l.name, r); }); });
  }
  function servingText(p) { var g = p.ss + (p.unit ? ' ml' : ' g'); return p.hh ? p.hh.replace(/\s*\(\s*[\d.]+\s*(g|ml)\s*\)/i, '') + ' (' + g + ')' : g; }
  function brandView(it, c, id) {
    var b = it.brand; c.appendChild(el('p', { class: 'fc-used', text: 'Looking at ' + b.name + ' products.' }));
    if (b.lists.length > 1 && !it.btype) {
      c.appendChild(el('p', { text: 'What kind of food is it?' }));
      c.appendChild(el('div', { class: 'fc-choices', role: 'group', 'aria-label': 'Kind of food' }, b.lists.map(function (l) { return btn(l.label, function () { it.btype = l.type; redraw(it); }); }))); return;
    }
    var l = b.lists.filter(function (x) { return !it.btype || x.type === it.btype; })[0];
    c.appendChild(productList(it, id, l, it.brandWords || []));
  }
  function pickProduct(it, p) { var s = E.brandPortion(p, it.amount); it.product = p; it.servings = s.servings; it.pnote = s.note; it.over = null; it.panel = null; changed(it, 'Using ' + p.brand + ' ' + p.d + '.'); }
  function productList(it, id, l, words) {
    var w = el('div', { class: 'fc-products' }), st = el('p', { role: 'status', text: 'Loading the list.' }); w.appendChild(st);
    loadBrand(l).then(function (all) {
      var m = E.matchProducts(words, all), shown = m.list, more = 12;
      if (it.state === 'brand' && !it.product && !it.asked && m.list.length === 1 && !m.missed.length) { it.asked = true; pickProduct(it, m.list[0]); return; }
      if (m.missed.length) w.insertBefore(el('p', { class: 'fc-note', text: 'I couldn\u2019t find ' + l.name + ' with \u201c' + m.missed.join(' ') + '\u201d in this list, so here are all the ' + l.name + ' products I have. If yours isn\u2019t here, use \u201cAdd from the label.\u201d' }), st);
      var fl = field(id + 'f', 'Narrow the list', {}), inp = fl.querySelector('input'), out = el('div', { class: 'fc-choices', role: 'group', 'aria-label': l.name + ' products' }), mb = btn('Show more', function () { var at = more; more += 24; paint(); var x = out.children[at]; if (x) x.focus(); });
      function paint() {
        out.textContent = '';
        shown.slice(0, more).forEach(function (p) { out.appendChild(el('button', { type: 'button', class: 'btn secondary fc-prod', onclick: function () { pickProduct(it, p); } }, [el('span', { text: p.d }), el('small', { text: servingText(p) + ' per serving. Information from ' + month(p.date) + '.' })])); });
        st.textContent = shown.length + (shown.length === 1 ? ' product' : ' products') + ' in alphabetical order. Pick yours and I\u2019ll count it.'; mb.hidden = shown.length <= more;
        if (!shown.length) st.textContent = 'Nothing matches that. Try fewer words, or use \u201cAdd from the label.\u201d';
      }
      inp.addEventListener('input', function () { more = 12; var q = E.toks(inp.value); shown = q.length ? all.filter(function (p) { var s = E.toks(p.d).join(' '); return q.every(function (x) { return s.indexOf(x) >= 0; }); }) : m.list; paint(); });
      if (all.length > 8) w.appendChild(fl); w.appendChild(out); w.appendChild(mb); paint();
      if (m.list.length < all.length) w.appendChild(btn('Show all ' + all.length + ' ' + l.name + ' products', function (e) { m.list = shown = all; more = 12; inp.value = ''; e.target.remove(); paint(); inp.focus(); }));
    }).catch(function () { st.textContent = 'This list didn\u2019t load. Please try again, or use \u201cAdd from the label.\u201d'; });
    return w;
  }
  function productView(it, c, id) {
    var p = it.product, pct = p.flag === 1;
    c.appendChild(el('p', { class: 'fc-used' }, ['I used ', el('strong', { text: E.fmt(it.servings) + ' label serving' + (it.servings === 1 ? '' : 's') }), '. One serving is ' + servingText(p) + '. Information from ' + month(p.date) + '.']));
    if (it.pnote) c.appendChild(el('p', { class: 'fc-note', text: it.pnote }));
    if (pct) c.appendChild(el('p', { class: 'fc-note', text: 'This label gave calcium only as a percent, so I converted it using the FDA Daily Value of 1,300 mg.' }));
    if (p.flag === 2) c.appendChild(el('p', { class: 'fc-note', text: 'USDA\u2019s file shows 0 calcium for this dairy food, which looks like a gap, so I treat it as not listed.' }));
    c.appendChild(qtyField(id + 'q', 'How many label servings', it.servings, function (v) { it.servings = v; it.pnote = ''; changed(it); }));
    c.appendChild(el('p', { class: 'fc-check', text: 'Recipes change, so the package in your hand is the best source.' }));
    c.appendChild(btn('Pick a different product', function () { it.product = null; it.asked = true; it.state = 'brand'; if (!it.brand) it.brand = { name: p.brand, lists: [it.blist] }; redraw(it); }));
  }
  function brandFinder(it, id) {
    var w = el('div', { class: 'fc-panel' }), sel = el('select', { id: id + 'bt' }, brandInfo.types.map(function (t, i) { return el('option', { value: i, text: t.label }); })), f = field(id + 'bn', 'Brand name', {}, 'Type the first few letters, or leave it empty to see every brand from A to Z.'), inp = f.querySelector('input'), out = el('div', { class: 'fc-choices fc-scroll', role: 'group', 'aria-label': 'Brands', tabindex: '0' }), st = el('p', { role: 'status', class: 'fc-note' });
    function run() {
      var q = E.toks(inp.value).join(''), t = +sel.value, r = brandInfo.brands.filter(function (b) { return b[1] === t && (!q || E.toks(b[0]).join('').indexOf(q) >= 0); });
      out.textContent = ''; st.textContent = r.length ? r.length + (r.length === 1 ? ' brand' : ' brands') + ', A to Z.' : 'That brand isn\u2019t here. Try \u201cAdd from the label.\u201d'; out.hidden = !r.length;
      r.forEach(function (b) { out.appendChild(btn(b[0], function () { var ty = brandInfo.types[t]; it.blist = { type: ty.id, label: ty.label, chunk: b[2], name: b[0] }; it.brand = { name: b[0], lists: [it.blist] }; it.btype = ty.id; it.brandWords = []; it.state = 'brand'; it.product = null; it.over = null; it.asked = true; it.panel = null; it.notes = []; changed(it, 'Showing ' + b[0] + ' products.'); })); });
    }
    sel.addEventListener('change', run); inp.addEventListener('input', run); run();
    [el('div', { class: 'fc-field' }, [el('label', { for: id + 'bt', text: 'Kind of food' }), sel]), f, st, out].forEach(function (x) { w.appendChild(x); }); return w;
  }

  /* clear everything when the page closes, and again if the browser brings it back */
  window.addEventListener('pagehide', wipe);
  window.addEventListener('pageshow', function (e) { if (e.persisted) wipe(); else box.value = ''; });
  drawTotals();
})();
