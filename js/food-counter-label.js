/* Reads a photo of a Nutrition Facts label on the reader's own device.
   The photo is never uploaded or saved. The reading program (Tesseract, Apache 2.0)
   is stored with this site and loads only after someone picks a photo. */
(function (root) {
  'use strict';

  /* ---------- turning the words on a label into numbers ---------- */
  function digits(s) { return parseFloat(String(s).replace(/[OoQD]/g, '0').replace(/[Il|]/g, '1').replace(',', '')); }
  function near(a, b) { // how many letters apart two words are
    var p = [], i, j, q, t; for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { q = p[0]; p[0] = i; for (j = 1; j <= b.length; j++) { t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, q + (a[i - 1] === b[j - 1] ? 0 : 1)); q = t; } }
    return p[b.length];
  }
  /* find a label word even if a letter or two was misread; returns what comes after it */
  function after(line, words, slack) {
    var re = /[A-Za-zéÉ|!_]+(?:1[A-Za-zéÉ|!]+)?/g, m, w; while ((m = re.exec(line))) { w = m[0].toLowerCase().replace(/é/g, 'e').replace(/[|!1]/g, 'i').replace(/_/g, ''); if (w.length > 4 && words.some(function (x) { return near(w, x) <= slack; })) return line.slice(m.index + m[0].length); }
    return null;
  }
  /* the percent on the label is a built-in check on the milligrams: 260 mg should say 20% */
  function agrees(ca, pct) { return ca !== null && pct !== null && Math.abs(ca / 13 - pct) <= (pct > 50 ? 5.1 : pct >= 10 ? 2.8 : 1.6); }
  var NUM = '([0-9OoQ][0-9Oo]{0,3}|[0-9],[0-9]{3})', MG = new RegExp('^[^0-9A-Za-z]{0,12}' + NUM + '\\s*(?:m[gqo90]|ng|rng|mn)', 'i');

  function parse(text) {
    var out = { size: '', ca: null, pct: null, p: null, weak: null, two: false, less: false, seen: 0 }, m, a, vit = false;
    var lines = String(text).replace(/[“”‘’]/g, "'").split(/\n+/).map(function (l) { return l.trim(); }).filter(Boolean);
    lines.forEach(function (l, i) {
      if (/calories|total fat|sodium|cholest|carbohyd|nutrition fact|serving size|daily value/i.test(l)) out.seen++;
      if (!out.size && (m = /serv[il1]?n?g?\.?\s*s[il1]ze\b\W*(.*)$/i.exec(l))) out.size = tidySize(m[1]) || (lines[i + 1] ? tidySize(lines[i + 1]) : '');
      if (out.p === null && out.weak === null && !out.less && (a = after(l, ['protein', 'proteins', 'proteines'], 2)) !== null) {
        a = a.replace(/^[^0-9]{0,4}(prot[a-zé]+)/i, '');
        if (/^\W{0,6}less than\s*1|^\s*<\s*1/i.test(a)) out.less = true;
        else if ((m = /^[^0-9A-Za-z]{0,60}([0-9OoQ][0-9Oo]{0,2}(?:\.\d)?)\s*(g|q(?![a-z]))?/.exec(a)) && !/^\s*%/.test(a.slice(m[0].length))) {
          /* every label prints a g. If it's missing, it may have been read as a 9 or 0, so don't trust the number alone */
          if (m[2]) out.p = digits(m[1]); else out.weak = m[1].replace(/[OoQ]/g, '0') + (/^[a-z]/i.test(a.slice(m[0].length)) ? '?' : '');
        }
      }
      if (out.ca === null && out.pct === null) {
        a = after(l, ['calcium'], 2);
        if (a !== null) {
          var mg = MG.exec(a), rest = mg ? a.slice(mg[0].length) : a, pc = /^[^0-9A-Za-z]{0,60}([0-9OoQ][0-9Oo]{0,2})\s*%/.exec(rest.replace(/^\s*\/\s*calcium/i, ''));
          if (mg) out.ca = digits(mg[1]); if (pc) out.pct = digits(pc[1]);
        } else if (vit && !/iron|potas|sodi|vit/i.test(l)) { // the word is unreadable, but it's in the right place and the percent matches
          m = new RegExp(NUM + '\\s*mg[^0-9A-Za-z]{0,40}([0-9]{1,2})\\s*%').exec(l); if (m && +m[2] >= 6 && agrees(digits(m[1]), +m[2])) { out.ca = digits(m[1]); out.pct = +m[2]; }
        }
        if (/protein|vit[a-z]*\.? ?d\b/i.test(l)) vit = true;
      }
      if (/\d\s*g\b.*\d%?.*\d\s*g\b|\d\s*mg\b.*\d\s*%.*\d\s*mg\b/i.test(l) && /^\W*(total fat|cholest|protein|sodium)/i.test(l) && !/carb|fiber|sugar|protein.*(total|sat)|potas/i.test(l.slice(8))) out.two = true;
    });
    if (/\bper [a-z]+\W+per [a-z]+|as prepared|per container[\s\S]{0,60}% ?(dv|daily)[\s\S]{0,30}% ?(dv|daily)/i.test(text)) out.two = true;
    return out;
  }
  var UNIT = /^(cups?|tbsp|tablespoons?|tsp|teaspoons?|oz|ounces?|fl|bars?|bottles?|cans?|containers?|cartons?|packages?|packets?|pouch(?:es)?|pieces?|slices?|crackers?|cookies?|eggs?|scoops?|bagels?|muffins?|shakes?|sticks?|links?|patt(?:y|ies)|sheets?|box(?:es)?|milk|dumplings?|tubes?|chips|nuts|tortillas?|rolls?|buns?|waffles?|squares?|servings?|g|ml|grams?|tablets?|cakes?|wedges?|drink|cutlets?|fillets?|strips?|nuggets?|jar|bowl)$/i;
  function tidySize(s) {
    s = s.replace(/\b0z\b/gi, 'oz').replace(/\b(\d)0[z2]\b/i, '$1 oz').replace(/(\d)([A-Za-z])/g, '$1 $2').replace(/\bT[bhno0][a-z]{0,2}[pn]\b/gi, 'Tbsp');
    var m = /((?:about )?(?:\d+ )?\d+(?:[\/.]\d+)?)\s+([A-Za-z]+)((?:\s+[A-Za-z]+){0,2})/.exec(s), w = /\(\s*(\d+(?:\.\d)?)\s*(g|m ?[lL1I|]|fl oz)\s*\)?/.exec(s), n = /\(\s*(\d+)9\)/.exec(s);
    if (!m || !UNIT.test(m[2])) return '';
    /* leave out amounts no label would print, such as "20783 0 g", "1 g" or "4/4 cup" */
    var q = m[1].replace('about ', ''), f = /(\d+)[\/](\d+)$/.exec(q), big = parseFloat(q);
    if (/^\d+ \d+$/.test(q) || f && (+f[1] >= +f[2] || +f[2] > 8) || (/^(g|ml|grams?)$/i.test(m[2]) ? big < 5 || big > 1000 : big > 60)) return '';
    var extra = m[3].trim().split(/\s+/).filter(function (x) { return UNIT.test(x) || /^(drained|dry|crushed|shredded)$/i.test(x); }).join(' ');
    return m[1] + ' ' + m[2] + (extra ? ' ' + extra : '') + (w ? ' (' + w[1] + ' ' + (/^m/i.test(w[2]) ? 'ml' : w[2]) + ')' : n ? ' (' + n[1] + ' g)' : '');
  }

  /* Combine several readings. A number is used only if the label backs it up or two readings match, and nothing disagrees. */
  function combine(rs) {
    var out = { size: '', ca: null, unit: 'mg', p: null, two: false, less: false, label: false };
    function tally(list) { var c = {}, k; list.forEach(function (v) { c[v] = (c[v] || 0) + 1; }); k = Object.keys(c).sort(function (a, b) { return c[b] - c[a]; }); return k.length ? { v: +k[0], n: c[k[0]], next: k.length > 1 ? c[k[1]] : 0 } : null; }
    function clear(t) { return t && (!t.next || t.n >= t.next + 3); }
    rs.forEach(function (r) { if (r.two) out.two = true; if (r.less) out.less = true; if (r.seen >= 2) out.label = true; });
    var all = tally(rs.filter(function (r) { return r.ca !== null; }).map(function (r) { return r.ca; })), good = tally(rs.filter(function (r) { return agrees(r.ca, r.pct); }).map(function (r) { return r.ca; })), pc = tally(rs.filter(function (r) { return r.ca === null && r.pct !== null; }).map(function (r) { return r.pct; }));
    if (good) { if (clear(good)) out.ca = good.v; }
    else if (all) { if (all.n > 1 && clear(all) && !rs.some(function (r) { return r.ca === all.v && r.pct !== null; })) out.ca = all.v; }
    else if (pc && pc.n > 1 && clear(pc)) { out.ca = pc.v; out.unit = '%'; }
    /* protein: "18g", "189" and "180" can all be the same 18 g, but one clear "18g" has to be among them */
    var strong = tally(rs.filter(function (r) { return r.p !== null; }).map(function (r) { return r.p; })), weak = rs.filter(function (r) { return r.weak; }).map(function (r) { return r.weak; });
    if (!out.less) {
      if (strong) { if (clear(strong) && strong.n + weak.filter(function (x) { return fits(x, strong.v); }).length > 1) out.p = strong.v; }
      else if (weak.length > 1) {
        var cut = weak.map(function (x) { return /\?$/.test(x) ? x.slice(0, -1) : /[90]$/.test(x) && x.length > 1 ? x.slice(0, -1) : x; }), kinds = weak.filter(function (x, i) { return weak.indexOf(x) === i; });
        if (kinds.length > 1 && cut.every(function (x) { return x === cut[0]; })) out.p = +cut[0];
      }
    }
    function fits(x, v) { x = x.replace('?', ''); return +x === v || x.length > 1 && /[890]$/.test(x) && +x.slice(0, -1) === v; }
    if (out.ca !== null && (out.unit === 'mg' ? out.ca > 2000 : out.ca > 150)) out.ca = null;
    if (out.p !== null && out.p > 80) out.p = null;
    var sz = {}; rs.forEach(function (r) { if (r.size) sz[r.size] = (sz[r.size] || 0) + 1 + (/\(/.test(r.size) ? 1.5 : 0); });
    out.size = Object.keys(sz).sort(function (a, b) { return sz[b] - sz[a]; })[0] || '';
    return out;
  }

  /* ---------- getting the photo ready ---------- */
  function open(file) {
    if (root.createImageBitmap) return createImageBitmap(file, { imageOrientation: 'from-image' }).catch(function () { return viaImage(file); });
    return viaImage(file);
  }
  function viaImage(file) { return new Promise(function (ok, no) { var u = URL.createObjectURL(file), i = new Image(); i.onload = function () { URL.revokeObjectURL(u); ok(i); }; i.onerror = function () { URL.revokeObjectURL(u); no(new Error('photo')); }; i.src = u; }); }
  /* longest: size of the longer side to aim for; box: the part of the (turned) photo to keep, as fractions */
  function canvasOf(img, longest, turn, box, tilt) {
    var b = box || [0, 0, 1, 1], side = turn % 180 !== 0, W = side ? img.height : img.width, H = side ? img.width : img.height;
    var bw = (b[2] - b[0]) * W, bh = (b[3] - b[1]) * H, k = Math.min(longest / Math.max(bw, bh), 3.5), c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(bw * k)); c.height = Math.max(1, Math.round(bh * k));
    var x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.scale(k, k); if (tilt) { x.translate(bw / 2, bh / 2); x.rotate(-tilt); x.translate(-bw / 2, -bh / 2); } x.translate(W / 2 - b[0] * W, H / 2 - b[1] * H); x.rotate(turn * Math.PI / 180); x.drawImage(img, -img.width / 2, -img.height / 2); return c;
  }
  /* where in the photo is the label? Look for the words every label has. */
  var LABEL = /^(nutrition|facts|serving|servings|calories|amount|total|saturated|trans|cholesterol|sodium|carbohydrate|carb|dietary|fiber|sugars|protein|vitamin|calcium|iron|potassium)\b/i;
  /* how far the printed lines lean, so the photo can be straightened */
  function lean(data) {
    var a = []; (data.blocks || []).forEach(function (k) { k.paragraphs.forEach(function (p) { p.lines.forEach(function (l) { var b = l.baseline; if (b && l.confidence > 35 && b.x1 - b.x0 > 80) a.push(Math.atan2(b.y1 - b.y0, b.x1 - b.x0)); }); }); });
    a.sort(function (x, y) { return x - y; }); var m = a.length > 3 ? a[a.length >> 1] : 0; return Math.abs(m) < 0.3 ? m : 0;
  }
  function findBox(data, w, h) {
    var a = [], b; (data.blocks || []).forEach(function (k) { k.paragraphs.forEach(function (p) { p.lines.forEach(function (l) { l.words.forEach(function (o) { if (o.confidence > 30 && LABEL.test(o.text)) a.push(o.bbox); }); }); }); });
    if (a.length < 3) return null;
    b = [Math.min.apply(0, a.map(function (o) { return o.x0; })), Math.min.apply(0, a.map(function (o) { return o.y0; })), Math.max.apply(0, a.map(function (o) { return o.x1; })), Math.max.apply(0, a.map(function (o) { return o.y1; }))];
    var bw = Math.max(b[2] - b[0], 60), bh = Math.max(b[3] - b[1], 60);
    b = [Math.max(0, (b[0] - bw * 0.15) / w), Math.max(0, (b[1] - bh * 0.15) / h), Math.min(1, (b[2] + bw * 0.6) / w), Math.min(1, (b[3] + bh * 0.3) / h)];
    return (b[2] - b[0]) * (b[3] - b[1]) < 0.7 ? b : null;
  }
  /* even out shadows and glare: compare each dot with the average brightness around it */
  function clean(c, hard) {
    var x = c.getContext('2d', { willReadFrequently: true }), w = c.width, h = c.height, d = x.getImageData(0, 0, w, h), a = d.data, g = new Float32Array(w * h), S = new Float64Array((w + 1) * (h + 1)), i, X, Y;
    for (i = 0; i < g.length; i++) g[i] = 0.3 * a[i * 4] + 0.59 * a[i * 4 + 1] + 0.11 * a[i * 4 + 2];
    for (Y = 0; Y < h; Y++) { var row = 0; for (X = 0; X < w; X++) { row += g[Y * w + X]; S[(Y + 1) * (w + 1) + X + 1] = S[Y * (w + 1) + X + 1] + row; } }
    var R = Math.round(Math.max(w, h) / (hard ? 50 : 30));
    for (Y = 0; Y < h; Y++) for (X = 0; X < w; X++) {
      var x0 = Math.max(0, X - R), x1 = Math.min(w, X + R + 1), y0 = Math.max(0, Y - R), y1 = Math.min(h, Y + R + 1);
      var m = (S[y1 * (w + 1) + x1] - S[y0 * (w + 1) + x1] - S[y1 * (w + 1) + x0] + S[y0 * (w + 1) + x0]) / ((x1 - x0) * (y1 - y0)), v = g[Y * w + X];
      v = hard ? (v < m * 0.86 ? 0 : 255) : Math.max(0, Math.min(255, 128 + (v - m) * 2.2 + 60));
      i = (Y * w + X) * 4; a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255;
    }
    x.putImageData(d, 0, 0); return c;
  }

  /* ---------- reading ---------- */
  var base = (document.currentScript && document.currentScript.src || '').replace(/[^\/]*$/, '') + 'label-reader/', loading = null;
  function script() { return new Promise(function (ok, no) { if (root.Tesseract) return ok(); var s = document.createElement('script'); s.src = base + 'tesseract.min.js'; s.onload = ok; s.onerror = function () { no(new Error('load')); }; document.head.appendChild(s); }); }
  function worker() {
    loading = loading || script().then(function () { return root.Tesseract.createWorker('eng', 1, { workerPath: base + 'worker.min.js', corePath: base.replace(/\/$/, ''), langPath: base.replace(/\/$/, ''), cacheMethod: 'none', errorHandler: function () {} }); }).then(function (w) { return w.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' }).then(function () { return w; }); });
    loading.catch(function () { loading = null; }); return loading;
  }
  function read(file, tell) {
    tell = tell || function () {}; var texts = [], rs = [], img, w, turn = 0, box = null, tilt = 0;
    return open(file).catch(function () { throw new Error('photo'); }).then(function (i) { img = i; tell('Getting the label reader ready. The first time can take a little while.'); return worker(); }).then(function (x) {
      w = x; tell('Reading your label.'); return look(1800, 0, 'soft');
    }).then(function (first) {
      if (first.seen >= 2) { rs.push(first); box = first.box; tilt = first.tilt; return; }
      var best = first, seq = Promise.resolve(); // it may be sideways or upside down
      [90, 270, 180].forEach(function (t) { seq = seq.then(function () { if (best.seen > 2) return; return look(1500, t, 'soft').then(function (q) { if (q.seen > best.seen) { best = q; turn = t; } }); }); });
      return seq.then(function () { rs.push(best); box = best.box; tilt = best.tilt; });
    }).then(function () {
      /* read it a few more ways until two readings, or the label's own percent, agree */
      var seq = Promise.resolve(), b = box || [0, 0, 1, 1], low = [b[0], b[1] + (b[3] - b[1]) * 0.5, b[2], b[3]], lowTilt = tilt; // protein and calcium are in the lower half
      [[1800, 'soft', '4'], [2300, 'hard', '6'], [1500, 'soft', '6', 1], [1400, 'plain', '6'], [1700, 'hard', '6', 1], [1300, 'plain', '4', 1], [2400, 'soft', '6'], [1700, 'hard', '4']].forEach(function (s) {
        seq = seq.then(function () { if (rs.length > 2 && done()) return; return look(s[0], turn, s[1], s[3] ? low : box, true, s[2], s[3] ? lowTilt : tilt).then(function (r) { rs.push(r); if (s[3] && s[1] === 'soft') lowTilt += r.tilt; }); });
      });
      return seq;
    }).then(function () { var o = combine(rs); o.photo = canvasOf(img, 1000, turn, box, tilt); o.texts = texts; if (img.close) img.close(); return o; });
    function done() { var o = combine(rs); return o.ca !== null && (o.p !== null || o.less); }
    function look(size, t, how, b, late, mode, lean0) { var c = canvasOf(img, size, t, b, late ? lean0 : 0); if (how !== 'plain') clean(c, how === 'hard'); return w.setParameters({ tessedit_pageseg_mode: mode || '6' }).then(function () { return w.recognize(c, {}, { text: true, blocks: true }); }).then(function (r) { texts.push(r.data.text); var o = parse(r.data.text); o.tilt = lean(r.data); if (!late) o.box = findBox(r.data, c.width, c.height); return o; }); }
  }
  /* let go of the reader and anything it still holds */
  function stop() { if (loading) { var l = loading; loading = null; l.then(function (w) { w.terminate(); }, function () {}); } }
  root.LabelReader = { read: read, parse: parse, combine: combine, stop: stop };
})(window);
