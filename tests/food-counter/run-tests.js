/* node tests/food-counter/run-tests.js [folder of unzipped USDA survey CSVs]
   Compares the page's answers with expected foods and weights, using numbers read straight from USDA's own files. */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), D = path.join(ROOT, 'data/food-counter/');
const FC = require(path.join(ROOT, 'js/food-counter-engine.js'));
const data = JSON.parse(fs.readFileSync(D + 'foods.json')), brands = JSON.parse(fs.readFileSync(D + 'brands/index.json'));
const e = FC.create(data, brands), raw = {}, dir = process.argv[2];
if (e.missing.length) console.log('Names pointing to foods USDA no longer lists:', e.missing);
function csv(f) { return fs.readFileSync(path.join(dir, f), 'utf8').trim().split(/\r?\n/).slice(1).map(l => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map(x => x.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"'))); }
if (dir) {
  const id = {}; csv('food.csv').forEach(r => { id[r[0]] = raw[r[2]] = { n: {}, por: {}, typ: 0 }; });
  csv('food_nutrient.csv').forEach(r => { if (id[r[1]]) id[r[1]].n[r[2]] = +r[3]; });
  const head = fs.readFileSync(path.join(dir, 'food_portion.csv'), 'utf8').split(/\r?\n/)[0].replace(/"/g, '').split(','), di = head.indexOf('portion_description'), gi = head.indexOf('gram_weight');
  csv('food_portion.csv').forEach(r => { if (!id[r[1]]) return; if (r[di] === 'Quantity not specified') id[r[1]].typ = +r[gi]; else id[r[1]].por[r[di].trim()] = +r[gi]; });
} else e.foods.forEach(f => { raw[f.name] = { n: { 301: f.ca, 203: f.p }, por: Object.fromEntries(f.portions.map(p => [p.label, p.g])), typ: f.typical }; });
const brandLines = []; let ok = 0, meals = 0; const wrong = [];
for (const line of fs.readFileSync(path.join(__dirname, process.argv[3] || 'meals.txt'), 'utf8').split('\n')) {
  if (!line || line[0] === '#') continue; meals++;
  const [text, exp] = line.split(' => '), want = exp.split('; '), got = e.parse(text), bad = [];
  if (want.length !== got.length) bad.push(`expected ${want.length} foods, got ${got.length}: ${got.map(g => g.raw).join(' | ')}`);
  want.forEach((w, i) => {
    const g = got[i]; if (!g) return; const say = `${g.raw}: ${g.state} ${g.food ? g.food.name : g.brand ? 'brand ' + g.brand.name : (g.choices || []).map(c => c.name).join(' / ')} ${g.grams ? Math.round(g.grams) + ' g' : ''}`;
    if (w.startsWith('?brand:') || w.startsWith('?gap:')) { // brand : type : words the product name must contain : servings
      const [, name, type, words, serv] = w.split(':'); if (g.state !== 'brand' || g.brand.name.toLowerCase() !== name.toLowerCase()) { bad.push(`wanted brand ${name}; ${say}`); return; }
      const l = g.brand.lists.find(x => x.type === type); if (!l) { bad.push(`${name} has no ${type} list`); return; }
      const file = JSON.parse(fs.readFileSync(D + 'brands/' + type + '-' + String(l.chunk).padStart(2, '0') + '.json')), all = file[l.name].map(x => FC.product(l.name, x)), m = e.matchProducts(g.brandWords, all), fit = p => words.split(' ').filter(Boolean).every(x => e.toks(p.d + ' ' + p.brand).join(' ').includes(x));
      if (w.startsWith('?gap')) { if (!m.missed.length) bad.push(`${g.raw}: should have said this product isn't listed`); return; }
      if (m.missed.length) bad.push(`${g.raw}: no ${name} ${type} product matched "${m.missed.join(' ')}"`); else if (!m.list.length || !m.list.every(fit)) bad.push(`${g.raw}: list includes a wrong product, ${(m.list.find(p => !fit(p)) || {}).d}`);
      else if (serv && Math.abs(e.brandPortion(m.list[0], g.amount).servings - serv) > 0.02 * serv) bad.push(`${g.raw}: wanted ${serv} servings, got ${e.brandPortion(m.list[0], g.amount).servings} of ${m.list[0].ss}${m.list[0].unit ? ' ml' : ' g'}`);
      brandLines.push(`${g.raw} -> ${m.list.length} of ${all.length}: ${m.list[0].d} | ${m.list[0].ss}${m.list[0].unit ? 'ml' : 'g'} ${m.list[0].hh} | ca ${m.list[0].ca} p ${m.list[0].p} | ${m.list[0].date} fdc ${m.list[0].id}`); return; }
    if (w[0] === '?') { const s = w.slice(1), fine = s === 'any' || (s === 'open' && ['choose', 'none', 'amount'].includes(g.state)) || (s === 'pill' && g.state === 'supplement') || s === g.state; if (!fine) bad.push(`wanted ${s}; ${say}`); return; }
    const res = w.split(' || ').map(alt => { const [n, p] = alt.split(' @ '), r = raw[n]; if (!r) return 'TEST ERROR no USDA food ' + n; if (!g.food || g.state !== 'ok' && p !== 'any') return `wanted ${n}; ${say}`; if (g.food.name !== n) return `wanted ${n}; ${say}`; if (p === 'any') { const x = e.numbers(g); return !x || Math.abs(x.ca - r.n[301] * g.grams / 100) < 1 ? '' : 'calcium differs from USDA'; }
      const [lab, q] = p.split(' * '), base = lab === 'g' ? 1 : lab === 'typ' ? r.typ : r.por[lab]; if (!base) return 'TEST ERROR no portion ' + lab + ' for ' + n; const grams = base * q, x = e.numbers(g), ca = r.n[301] * grams / 100, pr = r.n[203] * grams / 100;
      return Math.abs(x.ca - ca) <= Math.max(1, ca * .02) && Math.abs(x.p - pr) <= Math.max(.3, pr * .02) ? '' : `wanted ${Math.round(grams)} g (${Math.round(ca)} mg, ${pr.toFixed(1)} g protein); ${say} (${Math.round(x.ca)} mg, ${x.p.toFixed(1)} g protein)`; });
    if (!res.includes('')) bad.push(res[0]);
  });
  if (bad.length) wrong.push([text, bad]); else ok++;
}
console.log(`${ok} of ${meals} meals right`); wrong.forEach(([t, b]) => { console.log('WRONG  ' + t); b.forEach(x => console.log('       ' + x)); });
if (process.env.SHOW) console.log(brandLines.join('\n'));
process.exitCode = wrong.length ? 1 : 0;
