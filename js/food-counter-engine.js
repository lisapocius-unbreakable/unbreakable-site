/* Reads everyday words like "one donut, 1 glass of milk" and matches them to the USDA list.
   No page code in here, so the same file runs in the browser and in the tests.
   Nothing in this file saves or sends anything. */
(function (root) {
  'use strict';
  var NAMES = root.FC_NAMES || (typeof require !== 'undefined' ? require('./food-counter-names.js') : '');
  var OZ = 28.35, FLOZ_ML = 29.57;

  /* ---------- words ---------- */
  var KEEP_S = set('hummus asparagus molasses swiss couscous brussels bus gas grass glass less plus fries s us chess cheerios citrus lettuce'.split(' '));
  var IRREG = { leaves: 'leaf', loaves: 'loaf', halves: 'half', knives: 'knife', cookies: 'cookie', smoothies: 'smoothie', brownies: 'brownie', veggies: 'veggie', calories: 'calorie', wheaties: 'wheaties',
    tomatoes: 'tomato', potatoes: 'potato', mangoes: 'mango', radishes: 'radish', pieces: 'piece', slices: 'slice', krispies: 'krispie', cuties: 'cutie', oreos: 'oreo', sardines: 'sardine', glasses: 'glass', fries: 'fries', cheerios: 'cheerio', nachos: 'nachos', pies: 'pie', cheeses: 'cheese', spinaches: 'spinach', nibbles: 'nibble' };
  var SWAP = { doughnut: 'donut', doughnuts: 'donut', donuts: 'donut', yoghurt: 'yogurt', yoghurts: 'yogurt', yogourt: 'yogurt', yougurt: 'yogurt', omelette: 'omelet', omelettes: 'omelet', soymilk: 'soy milk', almondmilk: 'almond milk', oatmilk: 'oat milk', cornflakes: 'corn flake', hotdog: 'hot dog', hotdogs: 'hot dog', applesauce: 'applesauce', wholewheat: 'whole wheat', bbq: 'bbq', barbecue: 'bbq', barbeque: 'bbq', nonfat: 'nonfat', lowfat: 'low fat', percent: '%', mayo: 'mayonnaise', veg: 'vegetable', chedder: 'cheddar', porrige: 'porridge', sammich: 'sandwich', sandwhich: 'sandwich', wheatbread: 'wheat bread', icecream: 'ice cream', peanutbutter: 'peanut butter', tunafish: 'tuna fish', oj: 'oj', whey: 'whey', catsup: 'ketchup', fetta: 'feta', humus: 'hummus', brocolli: 'broccoli', parmesean: 'parmesan', parmasean: 'parmesan', cappucino: 'cappuccino', expresso: 'espresso', sherbert: 'sherbet', chik: 'chick', grild: 'grilled', griled: 'grilled', grilld: 'grilled', soop: 'soup', chese: 'cheese', cheez: 'cheese' };
  function set(a) { var o = {}; a.forEach(function (x) { o[x] = 1; }); return o; }
  function singular(w) {
    if (IRREG[w]) return IRREG[w];
    if (KEEP_S[w] || w.length < 4 || /ss$|us$|is$/.test(w)) return w;
    if (/ies$/.test(w)) return w.slice(0, -3) + 'y';
    if (/(ch|sh|x|z|ss)es$/.test(w)) return w.slice(0, -2);
    if (/s$/.test(w)) return w.slice(0, -1);
    return w;
  }
  function plain(s) {
    return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['\u2019\u2018`]/g, '');
  }
  function toks(s) {
    s = plain(s).replace(/&/g, ' and ').replace(/(\d)\s*%/g, '$1% ').replace(/[^a-z0-9%./]+/g, ' ').replace(/(^|\s)[./]+|[./]+(?=\s|$)/g, ' ');
    var out = [];
    s.split(/\s+/).forEach(function (w) {
      if (!w) return;
      var r = Object.prototype.hasOwnProperty.call(SWAP, w) ? SWAP[w] : singular(w);
      if (Object.prototype.hasOwnProperty.call(SWAP, r)) r = SWAP[r];
      r.split(' ').forEach(function (x) { if (x === '%' && out.length && /^\d+$/.test(out[out.length - 1])) out[out.length - 1] += '%'; else out.push(x); });
    });
    return out;
  }
  function norm(s) { return toks(s).join(' '); }

  /* Damerau-Levenshtein distance, stopping early past max */
  function dist(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 99;
    var p2 = null, p = [], i, j;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) {
      var c = [i], low = i;
      for (j = 1; j <= b.length; j++) {
        var v = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (p2 && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
        c[j] = v; if (v < low) low = v;
      }
      if (low > max) return 99;
      p2 = p; p = c;
    }
    return p[b.length];
  }

  /* ---------- amounts ---------- */
  var NUM = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, dozen: 12, half: 0.5, third: 1 / 3, quarter: 0.25, couple: 2, single: 1, double: 2, once: 1 };
  var UNIT = { cup: 'cup', c: 'cup', cupful: 'cup', tablespoon: 'tbsp', tbsp: 'tbsp', tbs: 'tbsp', tb: 'tbsp', tbl: 'tbsp', tablespoonful: 'tbsp', teaspoon: 'tsp', tsp: 'tsp', ounce: 'oz', oz: 'oz', floz: 'floz', gram: 'g', g: 'g', gm: 'g', gr: 'g', kg: 'kg', kilogram: 'kg', pound: 'lb', lb: 'lb', ml: 'ml', milliliter: 'ml', millilitre: 'ml', liter: 'l', litre: 'l', l: 'l', pint: 'pint', quart: 'quart', slice: 'slice', piece: 'piece', pc: 'piece', glass: 'glass', mug: 'mug', bowl: 'bowl', bowlful: 'bowl', plate: 'plate', plateful: 'plate', can: 'can', tin: 'can', bottle: 'bottle', carton: 'carton', container: 'container', tub: 'container', cont: 'container', packet: 'packet', pack: 'package', package: 'package', pkg: 'package', bag: 'bag', box: 'box', stick: 'stick', scoop: 'scoop', handful: 'handful', serving: 'serving', portion: 'serving', helping: 'serving', order: 'serving', fillet: 'fillet', filet: 'fillet', ear: 'ear', wedge: 'wedge', pat: 'pat', dollop: 'dollop', splash: 'splash', drizzle: 'drizzle', sprinkle: 'sprinkle', pinch: 'pinch', dash: 'pinch', bite: 'bite', sip: 'bite', spoonful: 'spoonful', spoon: 'spoonful', leaf: 'leaf', stalk: 'stalk', pouch: 'pouch', bunch: 'bunch', head: 'head', clove: 'clove', spear: 'spear', strip: 'strip', cube: 'cube', square: 'square', link: 'link', shot: 'shot', loaf: 'loaf' };
  var SIZE = { small: 'small', sm: 'small', little: 'small', medium: 'medium', med: 'medium', regular: 'regular', large: 'large', lg: 'large', big: 'large', huge: 'extra large', jumbo: 'extra large', xl: 'extra large', extra: null, mini: 'miniature', miniature: 'miniature', tiny: 'small', thin: 'thin', thick: 'thick', tall: 'small', grande: 'medium', venti: 'large', kid: 'child', personal: 'personal', footlong: 'footlong' };
  var FILL = set('of the a an i had ate eaten drank have having my some with for in at to about around approximately approx roughly maybe like just also then was were is it that this really good nice delicious yummy please today yesterday morning afternoon evening night breakfast lunch dinner supper snack brunch dessert me and plus on homemade leftover store bought purchased organic fresh freshly cooked prepared from restaurant takeout home made ripe hot cold warm topped side worth total each per piping small-batch real'.split(' '));
  var SOFT = set('of the a an i had ate eaten drank have having my some for in at to about around approximately approx roughly maybe like just also then was were is it that this really good nice delicious yummy please today yesterday morning afternoon evening night breakfast lunch dinner supper snack brunch me worth each per'.split(' '));
  var HOW = set('cooked raw grilled baked broiled roasted fried steamed boiled poached scrambled toasted plain unsweetened sweetened sliced diced chopped shredded canned frozen drained peeled skinless boneless nonfat small medium large'.split(' '));
  var HOME = /\b(home ?made|from scratch|my own|casserole|grandma|leftover)\b/;
  var REST = ['starbucks', 'dunkin', 'dunkin donuts', 'mcdonalds', 'mcdonald', 'burger king', 'wendys', 'taco bell', 'chipotle', 'panera', 'subway', 'olive garden', 'chick fil a', 'kfc', 'popeyes', 'dominos', 'pizza hut', 'papa johns', 'culvers', 'portillos', 'ihop', 'dennys', 'applebees', 'chilis', 'cracker barrel', 'arbys', 'sonic', 'dairy queen', 'five guys', 'shake shack', 'jimmy johns', 'jersey mikes', 'noodles and company', 'panda express', 'cheesecake factory', 'red lobster', 'texas roadhouse', 'outback', 'tim hortons', 'jamba juice', 'cava', 'sweetgreen', 'costco', 'in n out', 'little caesars', 'qdoba', 'potbelly', 'jamba'];
  var SUPP = /\b(calcium (pill|tablet|supplement|chew|gummy|citrate|carbonate)|multivitamin|multi vitamin|vitamin( d\d?)?( pill| tablet)?$|supplement|caltrate|citracal|viactiv|os cal|oscal|tums|^calcium$|centrum)\b/;
  var LABEL_CHECK = /(^(Soy|Almond|Oat|Rice|Non-dairy|Coconut|Cashew|Hemp).*milk)|^Coconut milk$|^Orange juice|^Cereal, |^Soybean curd|^Nutrition|^Yogurt, (soy|coconut|almond)|^Cereal or granola|^Cream of wheat|^Coffee, .*non-dairy/i;

  function vulgar(s) {
    var m = { '\u00bd': '1/2', '\u00bc': '1/4', '\u00be': '3/4', '\u2153': '1/3', '\u2154': '2/3', '\u215b': '1/8', '\u215c': '3/8', '\u215d': '5/8', '\u215e': '7/8', '\u2155': '1/5' };
    return s.replace(/(\d)?\s*([\u00bc-\u00be\u2153-\u215e])/g, function (_, d, f) { return (d ? d + ' ' : ' ') + (m[f] || f) + ' '; });
  }
  function numTok(t) {
    if (t === undefined) return null;
    if (/^\d+(\.\d+)?$|^\.\d+$/.test(t)) return parseFloat(t);
    var m = /^(\d+)\/(\d+)$/.exec(t); if (m && +m[2]) return m[1] / m[2];
    return Object.prototype.hasOwnProperty.call(NUM, t) ? NUM[t] : null;
  }
  /* read a number starting at token i: "2", "1 1/2", "two and a half", "half a", "2 to 3", "a couple of" */
  function readNum(t, i) {
    var s = i, v = null, note = '';
    if ((t[i] === 'a' || t[i] === 'an') && numTok(t[i + 1]) !== null && t[i + 1] !== 'one') i++;
    if (t[i] === 'few' || (t[i] === 'a' && t[i + 1] === 'few')) { i += t[i] === 'a' ? 2 : 1; return { v: 3, n: i - s, note: 'I counted \u201ca few\u201d as 3.' }; }
    if (t[i] === 'several') return { v: 4, n: 1, note: 'I counted \u201cseveral\u201d as 4.' };
    v = numTok(t[i]); if (v === null) return null;
    var w = t[i]; i++;
    if ((w === 'half' || w === 'quarter' || w === 'third') && (t[i] === 'of' || t[i] === 'a' || t[i] === 'an')) { while (t[i] === 'of' || t[i] === 'a' || t[i] === 'an') i++; if (t[i] === 'dozen') { v *= 12; i++; } return { v: v, n: i - s, note: '' }; }
    if (w === 'couple') { if (t[i] === 'of') i++; return { v: 2, n: i - s, note: '' }; }
    if (t[i] === 'dozen') { v *= 12; i++; }
    else if (/^(third|quarter|half)$/.test(t[i] || '') && v >= 1 && v < 10) { v *= NUM[t[i]]; i++; }
    else if (/^\d+\/\d+$/.test(t[i] || '') && v >= 1 && v === Math.floor(v)) { v += numTok(t[i]); i++; }
    else if (t[i] === 'and' && (t[i + 1] === 'a' || t[i + 1] === 'one' || /^\d+\/\d+$/.test(t[i + 1] || ''))) {
      var j = t[i + 1] === 'a' || t[i + 1] === 'one' ? i + 2 : i + 1;
      if (t[j] === 'half' || t[j] === 'quarter' || t[j] === 'third' || /^\d+\/\d+$/.test(t[j] || '')) { v += numTok(t[j]); i = j + 1; }
    }
    if ((t[i] === 'to' || t[i] === 'or') && numTok(t[i + 1]) !== null) { var hi = numTok(t[i + 1]); if (hi > v) { note = 'You gave a range, so I used the middle.'; v = (v + hi) / 2; i += 2; } }
    if (t[i] === 'of' ) i++;
    return { v: v, n: i - s, note: note };
  }

  function Engine(foodData, brandIndex) {
    var P = foodData.portions, F = foodData.foods.map(function (f, i) {
      return { i: i, code: f[0], name: f[1], ca: f[2], p: f[3], typical: f[4], portions: f[5].map(function (x) { return { label: P[x[0]], g: x[1] }; }), also: f[6] };
    });
    var byName = {}, alias = {}, aliasVocab = {}, vocab = {}, df = {}, aliasOf = {};
    F.forEach(function (f) {
      byName[f.name] = f;
      var parts = f.name.split(','); f.head = toks(parts[0]);
      f.t = toks(f.name); f.set = set(f.t); f.headSet = set(f.head);
      f.x = set(toks(f.also));
      Object.keys(f.set).concat(Object.keys(f.x)).forEach(function (w) { df[w] = (df[w] || 0) + 1; });
      f.t.forEach(function (w) { if (w.length > 2) vocab[w] = (vocab[w] || 0) + 1; });
    });
    var missing = [];
    NAMES.trim().split('\n').forEach(function (l) {
      var k = l.split(' :: '), f = byName[k[0]]; if (!f) { missing.push(k[0]); return; }
      k[1].split('|').forEach(function (a) {
        var n = norm(a); if (!n) return; alias[n] = f; (aliasOf[f.i] = aliasOf[f.i] || []).push(a.trim());
        n.split(' ').forEach(function (w) { aliasVocab[w] = 1; });
      });
    });
    F.forEach(function (f) { var n = norm(f.name); if (!alias[n]) alias[n] = f; });
    Object.keys(UNIT).concat(Object.keys(SIZE), Object.keys(NUM), Object.keys(FILL), ['without', 'no', 'skip']).forEach(function (w) { aliasVocab[w] = 1; });
    REST.forEach(function (r) { r.split(' ').forEach(function (w) { aliasVocab[singular(w)] = aliasVocab[w] = 1; }); });
    'pill tablet supplement calcium vitamin multivitamin gummy sugar grilled baked fried plain skin sauce raw boiled scrambled roasted steamed greek blackstrap tempeh amaranth tikka masala casserole matcha collagen ghee pho kombucha quinoa seaweed custard whole'.split(' ').forEach(function (w) { aliasVocab[w] = 1; });

    /* brand names */
    var brands = [], brandFirst = {}, brandVocab = {};
    (brandIndex ? brandIndex.brands : []).forEach(function (b) {
      var key = toks(b[0]).join(' '); if (!key || key.length < 2) return;
      var e = brandFirst[key];
      if (!e) { e = brandFirst[key] = { name: b[0], key: key, t: key.split(' '), lists: [] }; brands.push(e); e.t.forEach(function (w) { brandVocab[w] = (brandVocab[w] || 0) + 1; }); }
      e.lists.push({ type: brandIndex.types[b[1]].id, label: brandIndex.types[b[1]].label, chunk: b[2], count: b[3], name: b[0] });
    });
    var BRAND_ALIAS = { 'almond breeze': 'blue diamond', 'fair life': 'fairlife', 'philly': 'philadelphia', 'laughing cow': 'the laughing cow', 'babybel': 'mini babybel', 'light and fit': 'light and fit', 'coke': '' };
    /* plain-word brand names we still treat as brands when a matching food type is there too */
    var TYPEWORD = { protein: /\b(protein|shake|powder|whey|drink|nutrition)\b/, bars: /\bbar\b/, yogurt: /\b(yogurt|skyr|kefir)\b/, milk: /\bmilk\b/, cheese: /\b(cheese|american|single|colby|muenster|cheddar|mozzarella|swiss|parmesan|provolone|gouda|brie|feta|jack|ricotta)\b/, 'plant-milk': /\b(almond|soy|oat|coconut|cashew|rice|pea|plant|nut|non dairy)\b.*\b(milk|beverage|drink)\b|\bmilk\b/, cereal: /\b(cereal|granola|flake|oat|oatmeal|bran|muesli|krispie|puff|crunch|wheat)\b/, 'orange-juice': /\b(orange|oj|juice)\b/, tofu: /\btofu\b/ };
    var BRANDY = set('kraft silk kind quest ripple horizon boost ensure total think simply good culture planet oat post quaker one perfect bar'.split(' '));
    var ALONE = set(['silk', 'kind', 'quest', 'boost', 'ensure', 'fairlife', 'muscle milk', 'core power', 'premier protein', 'special k', 'kind bar', 'planet oat', 'simply orange', 'pure protein', 'good culture', 'two good', 'light and fit', 'lactaid', 'orgain', 'cheerio', 'natures path', 'nature valley', 'fiber one', 'grape nut']);
    function findBrand(words) {
      var s = ' ' + words.join(' ') + ' ', best = null;
      Object.keys(BRAND_ALIAS).forEach(function (a) { if (BRAND_ALIAS[a] && s.indexOf(' ' + a + ' ') >= 0 && brandFirst[BRAND_ALIAS[a]]) best = { b: brandFirst[BRAND_ALIAS[a]], key: a, keep: a === 'almond breeze' }; });
      if (best) { var kept = best.keep ? words : s.replace(' ' + best.key + ' ', ' ').trim().split(' ').filter(Boolean); return { brand: best.b, rest: kept }; }
      brands.forEach(function (b) {
        if (s.indexOf(' ' + b.key + ' ') < 0) return;
        if (best && best.key.length >= b.key.length) return;
        var rest = s.replace(' ' + b.key + ' ', ' ').trim();
        var known = b.t.every(function (w) { return vocab[w] || aliasVocab[w]; });
        var typed = b.lists.some(function (l) { return TYPEWORD[l.type].test(rest); });
        if (!known || (typed && (b.t.length > 1 || BRANDY[b.key] || !aliasVocab[b.key])) || (ALONE[b.key] && !rest)) best = { b: b, key: b.key };
      });
      if (!best) return null;
      return { brand: best.b, rest: s.replace(' ' + best.key + ' ', ' ').trim().split(' ').filter(Boolean) };
    }

    /* spelling: fix a word only if nothing we know matches it */
    function known(w) { return aliasVocab[w] || vocab[w] || brandVocab[w] || df[w] || /\d/.test(w) || w.length < 3 || (w.length === 3 && !/^eg|gs$/.test(w)); }
    function fixWord(w) {
      if (known(w)) return w;
      var max = w.length < 6 ? 1 : w.length < 9 ? 2 : 3, best = null, bs = 99;
      function look(v, pen) { for (var k in v) { if (k.length < 3 || Math.abs(k.length - w.length) > max) continue; var d = dist(w, k, max); if (d > max) continue; var sc = d + pen + (k[0] === w[0] ? 0 : 0.8) - Math.min(0.3, (df[k] || 0) / 400); if (sc < bs) { bs = sc; best = k; } } }
      look(aliasVocab, 0); look(vocab, 0.4); if (brandIndex) look(brandVocab, 0.5);
      return best && bs <= max + 0.45 ? best : w;
    }

    /* search the USDA list */
    var N = F.length;
    var EMPTY = set('nfs ns as to type or and with of from made not specified nor in on form cooking method skin eaten fat added no'.split(' '));
    function idf(w) { return Math.log(1 + N / (1 + (df[w] || 0))); }
    function search(q, opt) {
      opt = opt || {};
      var w = (Array.isArray(q) ? q : toks(q)).filter(function (x) { return !SOFT[x] && !/^(and|with|on|or)$/.test(x); });
      if (!opt.noFix) w = w.map(fixWord);
      if (!w.length) return [];
      var tot = 0; w.forEach(function (x) { tot += idf(x); });
      var a = alias[w.join(' ')], out = [];
      F.forEach(function (f) {
        var got = 0, cov = 0, head = 0;
        w.forEach(function (x) {
          var v = f.set[x] ? 1 : f.x[x] ? 0.75 : 0;
          if (!v && x.length > 3) for (var k in f.set) if (k.length > 3 && k.indexOf(x) === 0) { v = 0.8; break; }
          if (v) { cov++; got += v * idf(x); if (f.headSet[x]) head += idf(x); }
        });
        if (!cov) return;
        if (opt.avoid && opt.avoid.some(function (x) { return f.set[x] && f.name.toLowerCase().indexOf('no ' + x) < 0; })) return;
        var extra = 0; f.t.forEach(function (x) { if (!EMPTY[x] && w.indexOf(x) < 0) extra++; });
        var s = got / tot + 0.35 * head / tot - 0.035 * extra - 0.012 * f.t.length + (/NFS|NS as/.test(f.name) ? 0.06 : 0) + (f.name.indexOf('frozen meal') >= 0 ? -0.2 : 0);
        if (a === f) s += 5;
        out.push({ food: f, score: s, full: cov === w.length, extra: extra, cov: cov });
      });
      out.sort(function (x, y) { return y.score - x.score || x.food.name.length - y.food.name.length; });
      return out.slice(0, opt.limit || 12);
    }

    /* ---------- portions ---------- */
    function per(f, what) { // grams in one cup, fl oz, tbsp from the USDA portions of this food
      function find(re, not) { for (var i = 0; i < f.portions.length; i++) if (re.test(f.portions[i].label) && !(not && not.test(f.portions[i].label))) return f.portions[i]; return null; }
      var cup = find(/^1 cup$/) || find(/^1 cup \(8 fl oz\)/) || find(/^1 cup, cooked$/) || find(/^1 cup, NFS/) || find(/^1 cup, (cooked, diced|diced|shredded|sliced|pieces|chopped)/) || find(/^1 cup\b/, /melted|dry|mashed|whipped/);
      var fl = find(/^1 fl oz( \(no ice\)| \(NFS\))?$/) || find(/^1 fl oz/), tb = find(/^1 tablespoon/), ts = find(/^1 teaspoon/);
      var g = { cup: cup && cup.g, floz: fl && fl.g, tbsp: tb && tb.g, tsp: ts && ts.g }, base = g.cup || (g.floz && g.floz * 8) || (g.tbsp && g.tbsp * 16) || (g.tsp && g.tsp * 48);
      if (!base) return null;
      return what === 'cup' ? (g.cup || base) : what === 'floz' ? (g.floz || base / 8) : what === 'tbsp' ? (g.tbsp || base / 16) : (g.tsp || (g.tbsp ? g.tbsp / 3 : base / 48));
    }
    function isDrink(f) { return f.portions.some(function (p) { return /^1 fl oz/.test(p.label); }); }
    function clean(l) { return l.replace(/^1 /, '').replace(/, ?(NFS|NS as to size)/g, '').replace(/ \(NFS\)/, '').replace(/^Guideline amount /, 'USDA guide amount '); }
    function pick(f, res) { for (var r = 0; r < res.length; r++) for (var i = 0; i < f.portions.length; i++) if (res[r].test(f.portions[i].label) && !/^Guideline/.test(f.portions[i].label)) return f.portions[i]; return null; }
    function typical(f, q, note) { return { g: f.typical * q, unit: 'typical', each: f.typical, qty: q, label: 'USDA typical amount', note: note, assumed: true }; }
    function fmt(n) { var fr = { 0.25: '\u00bc', 0.5: '\u00bd', 0.75: '\u00be', 0.33: '\u2153', 0.67: '\u2154' }, w = Math.floor(n), r = Math.round((n - w) * 100) / 100; if (r === 0) return String(w); if (fr[r]) return (w || '') + fr[r]; return String(Math.round(n * 100) / 100); }

    /* work out grams. a = {qty, unit, size, inner:{v,unit}, vague}  */
    function portion(f, a, ctx) {
      var q = a.qty === null ? 1 : a.qty, u = a.unit, sz = a.size, p, notes = [];
      function done(g, label, note, assumed) { return { g: g * q, each: g, qty: q, label: label, note: [note].concat(notes).filter(Boolean).join(' '), assumed: !!assumed }; }
      function sizeMiss() { if (sz) notes.push('USDA doesn\u2019t list a \u201c' + sz + '\u201d size for this one.'); }
      var sizeRe = sz && ({ small: /\bsmall\b/i, medium: /\bmedium\b/i, regular: /\bregular\b|\bmedium\b/i, large: /\blarge\b(?! pizza \()/i, 'extra large': /extra[- ]large/i, miniature: /miniature|mini\b|bite/i, thin: /thin/i, thick: /thick/i, child: /child/i, personal: /personal/i, footlong: /12"|large sub|footlong/i })[sz];
      if (a.inner) { // "12 oz can", "8 oz glass"
        var iu = a.inner.unit, ig = iu === 'g' ? 1 : iu === 'ml' ? (per(f, 'floz') || 30) / FLOZ_ML : iu === 'floz' || (iu === 'oz' && isDrink(f)) ? per(f, 'floz') : iu === 'oz' ? OZ : iu === 'cup' ? per(f, 'cup') : null;
        if (ig) return done(ig * a.inner.v, fmt(a.inner.v) + ' ' + (iu === 'floz' || (iu === 'oz' && isDrink(f)) ? 'fl oz' : iu) + ' ' + (u || 'portion'));
      }
      if (u === 'oz' && isDrink(f)) u = 'floz';
      if (u === 'g') return done(1, 'gram'); if (u === 'kg') return done(1000, 'kilogram'); if (u === 'lb') return done(453.6, 'pound');
      if (u === 'oz') return done(OZ, 'ounce by weight', /^(Beef|Chicken|Turkey|Pork|Fish|Lamb|Shrimp)/.test(f.name) ? 'This is the cooked weight.' : '');
      if (u === 'ml' || u === 'l') { p = per(f, 'floz'); if (p) return done(p / FLOZ_ML * (u === 'l' ? 1000 : 1), u === 'l' ? 'liter' : 'ml'); }
      if (u === 'cup' || u === 'tbsp' || u === 'tsp' || u === 'floz' || u === 'pint' || u === 'quart') {
        if (u === 'cup' && /^(Coffee|Tea|Iced Coffee)/.test(f.name) && a.qty === null) { /* fall through to one cup */ }
        p = per(f, u === 'pint' || u === 'quart' ? 'cup' : u);
        if (p) return done(p * (u === 'pint' ? 2 : u === 'quart' ? 4 : 1), { cup: 'cup', tbsp: 'tablespoon', tsp: 'teaspoon', floz: 'fl oz', pint: 'pint', quart: 'quart' }[u]);
        return { ask: true, why: 'USDA doesn\u2019t give a ' + { cup: 'cup', tbsp: 'tablespoon', tsp: 'teaspoon', floz: 'fluid ounce', pint: 'pint', quart: 'quart' }[u] + ' weight for this food, so please pick a portion.' };
      }
      if (u === 'glass' || u === 'mug') {
        p = per(f, 'floz'); if (p && isDrink(f)) return done(p * (/^Wine/.test(f.name) ? 5 : 8), /^Wine/.test(f.name) ? '5 fl oz glass' : '8 fl oz ' + u, 'I took a ' + u + ' as ' + (/^Wine/.test(f.name) ? '5' : '8') + ' fluid ounces.', true);
        p = per(f, 'cup'); if (p) return done(p, u + ' (1 cup)', 'I took a ' + u + ' as 1 cup.', true);
      }
      if (u === 'shot') { p = per(f, 'floz'); if (p) return done(/espresso/i.test(f.name) ? p : p * 1.5, /espresso/i.test(f.name) ? 'shot (1 fl oz)' : 'shot (1.5 fl oz)', '', true); }
      if (u === 'splash' || u === 'drizzle' || u === 'dollop' || u === 'spoonful') { p = per(f, 'tbsp'); if (p) return done(p, u + ' (1 tablespoon)', 'I took a ' + u + ' as 1 tablespoon.', true); }
      if (u === 'sprinkle') { p = per(f, 'tbsp'); if (p) return done(p, 'sprinkle (1 tablespoon)', 'I took a sprinkle as 1 tablespoon.', true); }
      if (u === 'pinch' || u === 'bite' || u === 'bunch' || u === 'loaf') { p = u === 'loaf' ? pick(f, [/loaf/]) : u === 'bunch' ? pick(f, [/bunch/]) : null; if (p) return done(p.g, clean(p.label)); return { ask: true, why: 'I can\u2019t tell how much a ' + u + ' is, so please pick a portion.' }; }
      if (u === 'bowl' || u === 'plate' || u === 'serving' || u === 'handful') return typical(f, q, 'I took a ' + u + ' as USDA\u2019s typical amount.');
      if (u) {
        var U = { slice: [/^1 (medium or regular|medium|regular) slice/, /^1 slice$/, /^1 slice\b/, /^1 piece\/slice/, /^1 piece, NFS/, /^1 piece\b/, /slice/], piece: [/^1 piece, NFS/, /^1 piece$/, /^1 piece\b/, /^1 slice\b/, /^1 medium/, /^1 item/], fillet: [/small\/regular fillet/, /fillet/, /^1 (piece|breast)/], stick: [/stick/], container: [/container, NFS/, /5\.3 oz container|6 oz container/, /individual container/, /container/], bottle: [/bottle/], can: [/^1 can \(12/, /^1 can\b/, /\bcan\b/], carton: [/carton/, /school container/, /container/], packet: [/packet/, /pouch/, /package/], package: [/^1 package/, /package/, /packet/, /pouch/, /bag/], bag: [/medium single serving bag/, /small or medium.*bag/, /^1 bag/, /\bbag\b/, /package/], box: [/^1 box/, /\bbox\b/], scoop: [/scoop/], pouch: [/pouch/, /package/], strip: [/strip/, /medium slice/, /^1 (piece|slice)/, /tender/], link: [/link/], leaf: [/leaf/], stalk: [/stalk/, /spear/], spear: [/spear/], head: [/^1 head/], ear: [/^1 (medium )?ear/, /ear/, /cob/], clove: [/clove/], wedge: [/wedge/, /^1 slice/], pat: [/^1 pat/], cube: [/cube/, /cracker-size/], square: [/square/, /^1 piece/] }[u];
        if (U && sizeRe) { p = pick(f, U.map(function (r) { return r; }).concat()) && f.portions.filter(function (x) { return sizeRe.test(x.label) && U.some(function (r) { return r.source.length > 3 && r.test(x.label); }) && !/^Guideline/.test(x.label); })[0]; if (p) return done(p.g, clean(p.label)); if (!/regular|medium/.test(sz)) sizeMiss(); }
        p = U && pick(f, U); if (p) return done(p.g, clean(p.label));
        if (u === 'scoop' && /powder/i.test(f.name)) return typical(f, q, 'I took a scoop as USDA\u2019s typical amount.');
        if (f.portions.length <= 1 && u !== 'can' && u !== 'bottle') return typical(f, q, 'USDA doesn\u2019t list a ' + u + ' for this, so I used its typical amount.');
        return { ask: true, why: 'USDA doesn\u2019t list a \u201c' + u + '\u201d for this food, so please pick a portion.' };
      }
      if (a.inch) { p = f.portions.filter(function (x) { return x.label.indexOf(a.inch + '"') >= 0; })[0]; if (p) return done(p.g, clean(p.label)); notes.push('USDA doesn\u2019t list a ' + a.inch + '-inch size for this one.'); }
      if (sizeRe) {
        p = f.portions.filter(function (x) { return sizeRe.test(x.label) && !/^Guideline|bag\b/.test(x.label) && !(sz === 'large' && /extra/i.test(x.label)); })[0];
        if (p) return done(p.g, clean(p.label));
        sizeMiss();
      }
      p = f.portions.filter(function (x) { return /^1\/2 (chicken|turkey|duck)/.test(x.label); })[0];
      if (p && (a.qty !== null || a.article)) { if (q < 1) { q = q * 2; return done(p.g, clean(p.label).replace(/ \(.*/, ' (cooked, bones removed)')); } return { ask: true, why: 'I can\u2019t tell if you mean pieces or whole birds, so please pick a portion.' }; }
      if (ctx) { var c = context(f, ctx); if (c) return c; }
      if (a.qty === null && !a.article) return typical(f, 1, 'You didn\u2019t give an amount, so I used USDA\u2019s typical one.' + (notes.length ? ' ' + notes.join(' ') : ''));
      if (isDrink(f)) return typical(f, q, notes.join(' ') || 'I used USDA\u2019s typical amount for one.');
      var h = f.head[f.head.length - 1] || '', c2 = f.portions.filter(function (x) { return !/^Guideline|^1 (cup|oz|fl oz|tablespoon|teaspoon)\b|slice, |pizza \(/.test(x.label); });
      var words = f.t.filter(function (w) { return w.length > 2 && !EMPTY[w]; });
      p = a.hint && a.hint.indexOf(' ') > 0 && f.portions.filter(function (x) { return !/^Guideline/.test(x.label) && (' ' + toks(x.label).join(' ') + ' ').indexOf(' ' + a.hint + ' ') >= 0; })[0]; if (p) return done(p.g, clean(p.label)); // "baby carrot"
      p = f.portions.filter(function (x) { var l = toks(x.label.replace(/^1 /, '').replace(/\(.*/, '')); return /^1 (medium or regular|medium|regular|small\/regular) /.test(x.label) && l.length <= 4 && words.indexOf(l[l.length - 1]) >= 0 && !/slice|bag|pizza/.test(x.label); })[0]
        || c2.filter(function (x) { var l = toks(x.label.replace(/^1 /, '')); return l.length <= 3 && words.indexOf(l[l.length - 1]) >= 0 && !/miniature|small|large|thin|thick|quarter|slice|silver/.test(x.label); })[0]
        || pick(f, [/^1 nut$/, /^1 (medium or regular|medium)( slice)?$/, /^1 small\/regular/, /^1 (medium|regular)\b(?!.*(bag|pizza|slice$))/, /^1 sandwich(, any size)?$/, /^1 regular sandwich/, /^1 (whole|fruit|bar|patty|cracker|chip|bun|roll|kernel|bean|pretzel|seed|cookie|cake|egg|leaf|link|floweret|package|packet)\b/, /^1 any size/, /^1 item/, /^1 small\/regular fillet/, /^1 piece, NFS/, /^1 piece$/, /^1 piece\/slice/, /^1 slice$/, /^1 slice, NFS/, /^1 piece\b/, /^1 (small|large)\b(?!.*(bag|pizza|slice))/]);
      if (p) return done(p.g, clean(p.label), notes.length ? '' : '', notes.length > 0);
      return typical(f, q, notes.join(' ') || 'I used USDA\u2019s typical amount for one.');
      void h;
    }
    /* "coffee with milk", "toast with butter": USDA has guide amounts for these */
    function context(f, ctx) {
      var o = ctx.food, g, k = ctx.grams, m;
      function guide(re) { return f.portions.filter(function (x) { return re.test(x.label); })[0]; }
      if (/^(Coffee|Iced Coffee|Tea)/.test(o.name) && (g = guide(/^Guideline amount per fl oz of beverage/))) { var fl = k / (per(o, 'floz') || 30); return { g: g.g * fl, each: g.g * fl, qty: 1, label: 'USDA guide amount for ' + Math.round(fl) + ' fl oz of ' + (/Tea/.test(o.name) ? 'tea' : 'coffee'), note: 'You didn\u2019t say how much you added, so I used USDA\u2019s guide amount.', assumed: true }; }
      if (/^(Oatmeal|Grits|Cream of wheat|Cereal, cooked)/.test(o.name) && (g = guide(/per cup of hot cereal/))) { var cups = k / (per(o, 'cup') || 240); return { g: g.g * cups, each: g.g * cups, qty: 1, label: 'USDA guide amount for ' + fmt(Math.round(cups * 4) / 4) + ' cup hot cereal', note: 'You didn\u2019t say how much you added, so I used USDA\u2019s guide amount.', assumed: true }; }
      if (/^(Cereal, )/.test(o.name) && /milk/i.test(f.name)) return { ask: true, amounts: [[0.25, 'cup'], [0.5, 'cup'], [0.75, 'cup'], [1, 'cup']], why: 'How much went on the cereal? USDA doesn\u2019t give a guide amount, so I haven\u2019t counted it yet.' };
      if (/^(Bread|Roll|Bagel|Muffin, English|Biscuit|Croissant|Tortilla)/.test(o.name) && (g = guide(/per slice of bread/))) { var n = Math.max(1, Math.round(ctx.qty || 1)); if (/^Bagel|^Muffin/.test(o.name)) n *= 2; return { g: g.g * n, each: g.g, qty: n, label: 'USDA guide amount per slice of bread', note: 'You didn\u2019t say how much you added, so I used USDA\u2019s guide amount.', assumed: true }; }
      if (/sandwich|burger|hot dog/i.test(o.name) && (g = guide(/^Guideline amount on regular sandwich/))) return { g: g.g, each: g.g, qty: 1, label: 'USDA guide amount on a sandwich', note: 'You didn\u2019t say how much you added, so I used USDA\u2019s guide amount.', assumed: true };
      if (/salad/i.test(o.name) && (g = guide(/^Guideline amount in salad|per cup of salad/))) { m = /per cup/.test(g.label) ? Math.max(1, Math.round(k / (per(o, 'cup') || 60))) : 1; return { g: g.g * m, each: g.g, qty: m, label: clean(g.label), note: 'You didn\u2019t say how much you added, so I used USDA\u2019s guide amount.', assumed: true }; }
      if ((g = guide(/^Guideline amount if topping/))) return { g: g.g, each: g.g, qty: 1, label: 'USDA guide amount for a topping', note: 'You didn\u2019t say how much you added, so I used USDA\u2019s guide amount.', assumed: true };
      return null;
    }
    /* choices shown in the "portion" menu */
    function options(f) {
      var o = [], seen = {};
      function add(label, g, key) { if (!g || seen[label]) return; seen[label] = 1; o.push({ label: label, g: g, key: key || label }); }
      if (f.typical) add('USDA typical amount (' + Math.round(f.typical) + ' g)', f.typical, 'typical');
      f.portions.forEach(function (p) { if (!/^Guideline/.test(p.label)) add(clean(p.label), p.g); });
      if (isDrink(f)) { add('cup', per(f, 'cup')); add('fl oz', per(f, 'floz')); }
      else { if (per(f, 'cup')) { add('cup', per(f, 'cup')); add('tablespoon', per(f, 'tbsp')); add('teaspoon', per(f, 'tsp')); } add('ounce by weight', OZ); }
      add('gram', 1);
      return o;
    }

    /* ---------- splitting ---------- */
    var joined = Object.keys(alias).filter(function (a) { return / (and|with|on|n|in) /.test(a) && a.split(' ').length <= 7; }).sort(function (a, b) { return b.length - a.length; });
    brands.forEach(function (b) { if (/ (and|with) /.test(b.key)) joined.push(b.key); });
    function split(text) {
      var s = vulgar(String(text)).replace(/w\//gi, ' with ').replace(/(\d),(\d{3})/g, '$1$2').replace(/\r/g, '');
      s = s.replace(/(^|[\n,;.])\s*(for\s+)?(breakfast|lunch|dinner|supper|snacks?|brunch|dessert|morning|afternoon|evening)\s*[:\-]/gi, '$1 ');
      s = s.replace(/\(([^)]*)\)/g, ' $1 ');
      s = s.replace(/\s+on (the )?top\b/gi, '').replace(/\b(wild[- ]caught|free[- ]range|grass[- ]fed|cage[- ]free|pasture[- ]raised)\b/gi, ' ');
      return s.split(/[,;\n]+|\.(?=\s|$)|\s\+\s|\u2022|\s-\s/).map(function (x) { return x.replace(/^\s*(and|plus|then|also)\s+/i, '').trim(); }).filter(function (x) { return /[a-z0-9]/i.test(x); }).reduce(function (o, x) {
        // "1 cup kale, cooked": a describing word on its own belongs to the food before it
        if (o.length && toks(x).every(function (w) { return HOW[w]; })) o[o.length - 1] += ', ' + x; else o.push(x);
        return o;
      }, []);
    }
    function pieces(seg) {
      // give back [{t:tokens, link}] after splitting on and / with / plus / on, but keep known names whole
      var t = toks(seg.replace(/(\d)\s*(oz|g|gm|ml|lb|lbs|cup|cups|tbsp|tsp|inch|in)\b/gi, '$1 $2').replace(/(\d)\s*["\u201d]/g, '$1 inch ').replace(/fl\.?\s*oz\.?|fluid ounces?/gi, 'floz').replace(/(\d)-(\d)/g, '$1 to $2').replace(/-/g, ' ').replace(/\bx\s*(\d+)\b/gi, ' x$1 ').replace(/\b(\d+)\s*x\b/gi, '$1 '));
      t = t.map(function (w) { return /^x\d+$/.test(w) ? w : fixWord(w); });
      var s = ' ' + t.join(' ') + ' ', hold = [];
      joined.forEach(function (j) { var at; while ((at = s.indexOf(' ' + j + ' ')) >= 0) {
        // do not swallow "and"/"with" when an amount follows it
        hold.push(j); s = s.slice(0, at) + ' @' + (hold.length - 1) + ' ' + s.slice(at + j.length + 2); } });
      s = s.replace(/ (\d+|one|two|three|four|five|six) (and|plus) (?:a |one )?(half|quarter|third) /g, ' $1 ~$2~$3 ').replace(/ (?:a |one |1 )?(cup|glass|slice|bowl|can|mug|scoop|bottle|serving|ounce|oz|tbsp) and (?:a |one )(half|quarter|third) /g, ' 1 ~and~$2 $1 ').replace(/ and (\d+\/\d+) /g, ' ~and~$1 ');
      var parts = s.split(/ (and|with|plus|on|over|topped with|in|then|also) /), out = [], link = '';
      for (var i = 0; i < parts.length; i++) {
        if (i % 2) { link = parts[i]; continue; }
        var x = parts[i].replace(/@(\d+)/g, function (_, n) { return hold[n]; }).replace(/~(and|plus)~(half|quarter|third)/g, ' and a $2').replace(/~and~/g, ' and ').trim().split(/\s+/).filter(Boolean);
        x = x.filter(function (w) { return w !== 'side' && w !== 'topped'; });
        if (x.length && x.some(function (w) { return !SOFT[w] && w !== 'side'; })) { out.push({ t: x, link: link }); link = ''; }
      }
      return out;
    }

    /* one food phrase */
    function readOne(t) {
      var a = { qty: null, unit: null, size: null, inner: null, inch: null, article: false }, notes = [], avoid = [], r, i;
      t = t.slice();
      // "without cheese", "no sugar"
      for (i = 0; i < t.length; i++) if (t[i] === 'without' || t[i] === 'minus' || (t[i] === 'no' && i && i === t.length - 2 && /^(sugar|salt|skin)$/.test(t[i + 1])) || (t[i] === 'no' && t[i + 1] && !/^(sugar|fat|salt|pulp|bun|skin|added|bake)$/.test(t[i + 1]))) { avoid = t.slice(i + 1).filter(function (w) { return !SOFT[w]; }); t = t.slice(0, i); break; }
      for (i = 0; i < t.length; i++) if (/^x\d+$/.test(t[i])) { a.qty = +t[i].slice(1); t.splice(i, 1); break; }
      while (t.length && SOFT[t[0]] && !(t[0] === 'a' || t[0] === 'an')) t.shift();
      function unitAt(i) { return Object.prototype.hasOwnProperty.call(UNIT, t[i]) ? UNIT[t[i]] : null; }
      function sizeAt(i) { return Object.prototype.hasOwnProperty.call(SIZE, t[i]) ? t[i] : null; }
      // is "2%" etc.: those are not amounts
      function take(at, tail) {
        if (t.slice(at, at + 3).join(' ') === 'half and half') return false;
        var n = readNum(t, at), used = 0;
        if (n) { if (a.qty !== null && !tail) return false; used = n.n; }
        else if (t[at] === 'a' || t[at] === 'an') { a.article = true; used = 1; }
        var j = at + used, sz = null;
        if (n && t[j] === 'inch') { a.inch = n.v; t.splice(at, used + 1); return true; }
        while (sizeAt(j) !== null) { if (t[j] === 'big' && t[j + 1] === 'mac') break; if (t[j] === 'extra' && t[j + 1] !== 'large') break; if (t[j] !== 'extra') sz = (t[j - 1] === 'extra' ? 'extra ' : '') + SIZE[t[j]]; j++; }
        if (sz === 'large' && t[j - 2] === 'extra') sz = 'extra large';
        var u = unitAt(j);
        // words like "stick" or "head" belong to the food when nothing follows; "chicken strip"
        if (u && !alias[t.slice(j).join(' ')] || (u && j + 1 >= t.length && at > 0)) {
          j++; if (n) {
            // "12 oz can of soda", "two 8 oz glasses"
            var v2 = unitAt(j);
            if (/^(oz|floz|g|ml|cup)$/.test(u) && v2 && !/^(oz|floz|g|ml|cup|slice|piece)$/.test(v2) && !alias[t.slice(j).join(' ')]) { a.inner = { v: n.v, unit: u }; if (a.qty === null) a.qty = 1; a.unit = v2; j++; if (sz) a.size = sz; t.splice(at, j - at); return true; }
          }
          a.unit = u;
        } else if (!n && !sz && !a.article) return false;
        if (n) { a.qty = n.v; if (n.note) notes.push(n.note); }
        if (sz) a.size = sz;
        while (t[j] === 'of' || (t[j] === 'the' || t[j] === 'a')) j++;
        t.splice(at, j - at);
        return true;
      }
      if (take(0)) {
        // "two 8 oz glasses of milk"
        if (a.unit === null && numTok(t[0]) !== null && Object.prototype.hasOwnProperty.call(UNIT, t[1])) { var q0 = a.qty === null ? 1 : a.qty, keepA = a.article; a.qty = null; take(0); if (a.inner) a.qty = q0; else if (a.qty !== null) { a.inner = { v: a.qty, unit: a.unit }; a.qty = q0; a.unit = null; } a.article = keepA; }
        else if (a.unit === null && a.size === null) { var sv = a.qty; if (sizeAt(0) || (unitAt(0) && !alias[t.join(' ')])) { a.qty = null; take(0); a.qty = sv; } }
      }
      if (t.length > 1 && a.qty === null && a.unit === null) { // amount written after the food: "milk 8 oz", "chicken 4 oz"
        for (i = 1; i < t.length; i++) { if (numTok(t[i]) !== null && !/^(double|single|half|quarter|third)$/.test(t[i])) { a.article = false; if (take(i, true)) break; } }
        if (a.qty === null && !alias[t.join(' ')] && t.length > 1 && unitAt(t.length - 1) && alias[t.slice(0, -1).join(' ')]) { a.unit = unitAt(t.length - 1); t.pop(); if (!a.article) a.qty = 1; }
      } else if (a.qty !== null && a.unit === null && t.length > 1 && !alias[t.join(' ')] && unitAt(t.length - 1) && alias[t.slice(0, -1).join(' ')]) { a.unit = unitAt(t.length - 1); t.pop(); } // "2 bacon strips"
      if (a.unit && a.qty === null) a.qty = 1;
      while (t.length && (SOFT[t[0]] || t[0] === 'of')) t.shift();
      while (t.length && SOFT[t[t.length - 1]]) t.pop();
      if (t.length > 1) t = t.filter(function (w, k) { return !(SOFT[w] && !alias[t.join(' ')]) || k < 0; });
      return { t: t, a: a, notes: notes, avoid: avoid };
    }

    function brandItem(it, hit) {
      it.kind = 'brand'; it.brand = hit.brand; it.brandWords = hit.rest.filter(function (w) { return !SOFT[w]; }); it.state = 'brand';
      var said = hit.rest.join(' '), fit = hit.brand.lists.filter(function (l) { return TYPEWORD[l.type].test(said); }); if (fit.length === 1) it.btype = fit[0].type;
      return it;
    }
    function resolve(raw, r, ctx) {
      var it = { raw: raw, amount: r.a, words: r.t, notes: r.notes.slice(), avoid: r.avoid, state: '', kind: 'food' }, phrase = r.t.join(' '), h;
      if (HOME.test(plain(raw))) it.home = true;
      if (r.avoid.length) it.notes.push('You said without ' + r.avoid.join(' ') + '. Please check that this match fits.');
      if (!phrase) { it.state = 'none'; return it; }
      if (SUPP.test(phrase) && !alias[phrase]) { it.state = 'supplement'; return it; }
      // restaurant names
      for (var i = 0; i < REST.length; i++) { var rk = norm(REST[i]); if (!alias[phrase] && (' ' + phrase + ' ').indexOf(' ' + rk + ' ') >= 0) { it.rest = REST[i]; var left = (' ' + phrase + ' ').replace(' ' + rk + ' ', ' ').trim(); if (left) { phrase = left; r.t = left.split(' '); } else { it.state = 'none'; return it; } break; } }
      var f = alias[phrase];
      if (!f && r.t.length > 1) { // "milk whole", "chicken breast grilled"
        var turned = r.t.slice(-1).concat(r.t.slice(0, -1)).join(' '); if (alias[turned]) { f = alias[turned]; phrase = turned; }
      }
      if (!f) { // "grilled hamburger patty": same food, said a little more exactly
        var tail = r.t.slice(); while (tail.length > 1 && /^(poached|grilled|baked|roasted|broiled|steamed|boiled|sauteed|sliced|diced|chopped|shredded|crushed|melted|toasted|crumbled)$/.test(tail[0])) tail.shift();
        if (tail.length < r.t.length && alias[tail.join(' ')]) { f = alias[tail.join(' ')]; if (norm(f.name).indexOf(r.t[0]) < 0 && !/^(sliced|diced|chopped|shredded|crushed|melted|crumbled)$/.test(r.t[0])) it.notes.push('USDA\u2019s entry doesn\u2019t say \u201c' + r.t[0] + ',\u201d so this is the general version.'); phrase = tail.join(' '); }
      }
      if (!f) { // drop words that do not change the food, one set at a time
        var slim = r.t.filter(function (w) { return !FILL[w]; }); f = alias[slim.join(' ')];
        if (f) phrase = slim.join(' ');
        else if (slim.length) { r.t = slim; phrase = slim.join(' '); }
      }
      if (f && it.rest && !/fast food|McDonald|Burger King/i.test(f.name + f.also)) { it.notes.push('USDA doesn\u2019t list this restaurant\u2019s own recipe, so this is a general version. The restaurant may post its own numbers.'); }
      if (!f && brandIndex && (h = findBrand(r.t))) return brandItem(it, h);
      if (f && r.avoid.length && r.avoid.some(function (w) { return f.set[w] && !new RegExp('no ' + w).test(f.name); })) f = null;
      if (f && /pudding (snack )?cup|snack pack/.test(phrase) && !r.a.unit) r.a.unit = 'container';
      if (f && /\bstring cheese\b/.test(phrase) && !r.a.unit) r.a.unit = 'stick';
      if (f) { r.a.hint = phrase; settle(it, f, r.a, ctx); differs(it, phrase, f); return it; }
      // word search
      var res = search(r.t, { avoid: r.avoid, noFix: true, limit: 12 });
      // longest everyday name inside the phrase
      var inner = null, len = r.t.length; outer: for (var L = len - 1; L > 0; L--) for (var s = len - L; s >= 0; s--) { var k = r.t.slice(s, s + L).join(' '); if (alias[k] && !Object.prototype.hasOwnProperty.call(UNIT, k)) { inner = { f: alias[k], left: r.t.filter(function (_, x) { return x < s || x >= s + L; }), end: s + L === len }; break outer; } }
      var top = res[0], second = res[1];
      if (top && top.full && top.extra <= 1 && top.food.head.some(function (w) { return r.t.indexOf(w) >= 0; }) && (!second || !second.full || top.score - second.score > 0.05 || second.extra > top.extra)) { it.alts = res.slice(1, 6).map(function (x) { return x.food; }); return settle(it, top.food, r.a, ctx); }
      var ch = [];
      if (inner && inner.end) ch.push(inner.f);
      res.filter(function (x) { return x.full; }).slice(0, 5).forEach(function (x) { if (ch.indexOf(x.food) < 0) ch.push(x.food); });
      if (inner && !inner.end && ch.indexOf(inner.f) < 0) ch.push(inner.f);
      if (inner || (top && top.full)) res.slice(0, 5).forEach(function (x) { if (ch.length < 5 && ch.indexOf(x.food) < 0 && x.score > 0.45) ch.push(x.food); });
      if (ch.length) { it.state = 'choose'; it.choices = ch.slice(0, 5); it.why = inner && inner.left.length ? 'I don\u2019t have an exact match for \u201c' + raw + '.\u201d' : 'A few foods could fit.'; return it; }
      it.state = 'none'; it.near = top && top.score > 0.5 ? res.slice(0, 4).map(function (x) { return x.food; }) : [];
      return it;
    }
    /* say so when a word the reader typed isn't in the food we used */
    function differs(it, phrase, f) {
      var have = norm(f.name + ' ' + (f.also || '')); phrase.split(' ').forEach(function (w) { if (/^(rye|sourdough|pumpernickel|multigrain|gluten|vegan|swiss|provolone|gouda|turkey|blackstrap)$/.test(w) && (' ' + have + ' ').indexOf(' ' + w + ' ') < 0 && !(w === 'sourdough' && /sour dough/.test(have))) it.notes.push('This is USDA\u2019s closest match. It doesn\u2019t mention \u201c' + w + '.\u201d'); });
    }
    function settle(it, f, a, ctx) {
      it.food = f; it.state = 'ok'; it.kind = 'food'; it.checkLabel = LABEL_CHECK.test(f.name);
      var p = portion(f, a, ctx && a.qty === null && !a.article ? ctx : null);
      if (p.ask) { it.state = 'amount'; it.why = p.why; it.amounts = p.amounts; return it; }
      it.portion = p; it.grams = p.g; if (p.note) it.notes.push(p.note);
      return it;
    }
    var CONN = /\s+(?:and|with|plus|on|over|topped with|in|then|also|&)\s+/i;
    function parse(text) {
      var out = [];
      split(text).forEach(function (seg) {
        var ps = pieces(seg), items = [], whole, own = seg.split(CONN).filter(function (x) { return /[a-z0-9]/i.test(x); }), lone;
        // an amount on its own after a comma, such as "greek yogurt, 5.3 oz container", belongs to the food before it
        if (ps.length === 1 && out.length) { lone = readOne(ps[0].t); var prev = out[out.length - 1]; if (!lone.t.length && lone.a.unit && prev.amount && prev.amount.qty === null && prev.state !== 'brand' && prev.food) { prev.raw += ', ' + seg; prev.amount = lone.a; setFood(prev, prev.food); return; } else if (!lone.t.length && lone.a.unit && prev.amount && prev.amount.qty === null && prev.state === 'brand') { prev.raw += ', ' + seg; prev.amount = lone.a; return; } }
        if (ps.length > 1) { // the whole phrase may itself be a known food, such as "chili with beans"
          var all = readOne([].concat.apply([], ps.map(function (p, i) { return (i && p.link ? [p.link] : []).concat(p.t); })));
          if (alias[all.t.join(' ')]) { whole = resolve(seg, all); out.push(whole); return; }
        }
        // a product name with "and" in it, such as "kind dark chocolate nuts & sea salt bar"
        if (ps.length > 1 && brandIndex && ps.every(function (p, i) { return !i || (p.link === 'and' && readNum(p.t, 0) === null && !/^an?$/.test(p.t[0])); })) {
          var firstT = readOne(ps[0].t).t, allT = [].concat.apply([], ps.map(function (p) { return readOne(p.t).t; })), bh = findBrand(allT);
          if (bh && !findBrand(firstT) && (' ' + firstT.join(' ') + ' ').indexOf(' ' + bh.brand.key + ' ') >= 0) { var j1 = readOne(ps[0].t); j1.t = allT; out.push(brandItem(resolve(seg, j1), bh)); return; }
        }
        ps.forEach(function (p) { items.push({ p: p, r: readOne(p.t) }); });
        var main = null;
        items.forEach(function (x, i) {
          var rawTxt = items.length === 1 ? seg.trim() : own.length === items.length ? own[i].trim() : x.p.t.join(' ');
          var ctx = null, m;
          if (i && x.p.link !== 'and' && main && main.food) ctx = { food: main.food, grams: main.grams, qty: main.amount.qty };
          else if (i && main && main.food && x.r.a.qty === null && !x.r.a.article && /^(Coffee|Iced Coffee|Tea|Bread|Oatmeal|Cereal, |Bagel|Roll|Muffin, English)/.test(main.food.name)) ctx = { food: main.food, grams: main.grams, qty: main.amount.qty };
          // "peanut butter on toast": look ahead
          if (!i && items[1] && /^(on|over|in)$/.test(items[1].p.link)) { m = resolve('', items[1].r); if (m.food && m.grams) { ctx = { food: m.food, grams: m.grams, qty: m.amount.qty }; } }
          var it = resolve(rawTxt, x.r, ctx);
          if (i && x.p.link === 'with' && it.food && x.r.a.qty === null && !x.r.a.article && /\bmade\s*$/i.test(own[i - 1] || '')) { it.state = 'amount'; it.portion = null; it.grams = 0; it.notes = []; it.amounts = [[0.25, 'cup'], [0.5, 'cup'], [0.75, 'cup'], [1, 'cup']]; it.why = 'How much of this went into your portion? I haven\u2019t counted it yet.'; }
          it.link = x.p.link;
          if (i === 0 || (it.food && x.p.link !== 'with' && x.p.link !== 'on')) main = it.food ? it : main;
          out.push(it);
        });
      });
      return out;
    }
    function setFood(it, f) { it.food = f; it.notes = []; it.choices = null; it.product = null; it.over = null; return settle(it, f, it.amount || { qty: null }); }

    /* ---------- brand-name products ---------- */
    var TYPEW = set('protein shake powder whey bar yogurt milk cheese cereal juice orange tofu drink nutrition bottle granola snack'.split(' '));
    function matchProducts(words, list) { // list: [{d, ...}] -> products containing every word the reader typed
      var w = words.filter(function (x) { return !FILL[x] || x === 'fresh'; }).map(function (x) { return x; });
      list.forEach(function (p) { if (!p.set) p.set = set(toks(p.d + ' ' + p.brand)); });
      function hit(p, x) { return p.set[x] || (x.length > 3 && Object.keys(p.set).some(function (k) { return k.length > 3 && (k.indexOf(x) === 0 || x.indexOf(k) === 0); })); }
      var all = list.filter(function (p) { return w.every(function (x) { return hit(p, x); }); });
      if (all.length) return { list: all, missed: [] };
      var core = w.filter(function (x) { return !TYPEW[x]; });
      all = list.filter(function (p) { return core.every(function (x) { return hit(p, x); }); });
      if (all.length && core.length) return { list: all, missed: [] };
      return { list: list, missed: core };
    }
    function brandPortion(p, a) { // servings eaten, from what was typed
      a = a || { qty: null }; var q = a.qty === null || a.qty === undefined ? 1 : a.qty, ss = p.ss, ml = p.unit === 1, m, u = a.unit;
      if (a.inner) { u = a.inner.unit; q = q * a.inner.v; }
      if (u === 'oz' && ml) u = 'floz';
      var amt = u === 'g' && !ml ? 1 : u === 'oz' && !ml ? OZ : u === 'lb' && !ml ? 453.6 : u === 'ml' && ml ? 1 : u === 'floz' && ml ? 30 : (u === 'cup' || u === 'glass' || u === 'mug') && ml ? 240 : u === 'tbsp' && ml ? 15 : null;
      if (amt) return { servings: q * amt / ss, note: u === 'glass' || u === 'mug' ? 'I took a ' + u + ' as 8 fluid ounces.' : '' };
      if (u === 'cup' || u === 'tbsp') {
        m = new RegExp('(?:^|\\s)(\\d+ \\d+/\\d+|\\d+/\\d+|[\\d.]+)\\s*' + (u === 'cup' ? 'cups?' : 'tbsp')).exec(p.hh || '');
        if (m) { var v = m[1].split(' ').reduce(function (s, x) { return s + numTok(x); }, 0); if (v) return { servings: q / v, note: '' }; }
        return { servings: q, note: 'This label doesn\u2019t give its serving in ' + (u === 'cup' ? 'cups' : 'tablespoons') + ', so I used ' + fmt(q) + ' label serving' + (q === 1 ? '' : 's') + '. Please check it.' };
      }
      return { servings: q, note: a.qty === null || a.qty === undefined ? '' : u ? 'I counted each ' + u + ' as one label serving. Please check that against the package.' : 'I counted each one as one label serving.' };
    }

    function round5(n) { return n < 50 ? Math.round(n / 5) * 5 : Math.round(n / 10) * 10; }
    function showCa(n) { return n > 0 && n < 2.5 ? 'less than 5 mg' : round5(n).toLocaleString('en-US') + ' mg'; }
    function showP(n) { return n > 0 && n < 0.5 ? 'less than 1 g' : Math.round(n) + ' g'; }
    /* calcium and protein for a finished item; null means not listed */
    function numbers(it) {
      if (it.over) { var s = it.over.servings; return { ca: it.over.ca === null ? null : it.over.ca * s, p: it.over.p === null ? null : it.over.p * s }; }
      if (it.product && it.servings !== undefined) return { ca: it.product.ca === null ? null : it.product.ca * it.servings, p: it.product.p === null ? null : it.product.p * it.servings };
      if (it.state === 'ok' && it.food) return { ca: it.food.ca * it.grams / 100, p: it.food.p * it.grams / 100 };
      return null;
    }
    function total(items) {
      var t = { ca: 0, p: 0, counted: 0, waiting: 0, noCa: 0, noP: 0 };
      items.forEach(function (it) { var n = numbers(it); if (!n) { t.waiting++; return; } t.counted++; if (n.ca === null) t.noCa++; else t.ca += n.ca; if (n.p === null) t.noP++; else t.p += n.p; });
      return t;
    }
    return { parse: parse, search: search, options: options, portion: portion, setFood: setFood, numbers: numbers, total: total, showCa: showCa, showP: showP, foods: F, byName: byName, alias: alias, missing: missing, brands: brands, matchProducts: matchProducts, brandPortion: brandPortion, toks: toks, fmt: fmt, per: per, isDrink: isDrink, findBrand: findBrand, fixWord: fixWord };
  }
  function product(brand, r) { return { brand: brand, d: r[0], ss: r[1], unit: r[2], hh: r[3], ca: r[4], p: r[5], date: r[6], flag: r[7], id: r[8] }; }
  var api = { create: Engine, product: product, DV: 1300 };
  root.FoodCounter = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
