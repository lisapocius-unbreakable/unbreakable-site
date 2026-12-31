/* node tests/food-counter/run-tests.js [folder of unzipped USDA survey CSVs]
   Compares the page's answers with expected foods and weights, using numbers read straight from USDA's own files. */
const fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), D = path.join(ROOT, 'data/food-counter/');
const FC = require(path.join(ROOT, 'js/food-counter-engine.js'));
const data = JSON.parse(fs.readFileSync(D + 'foods.json'));
const e = FC.create(data), raw = {}, dir = process.argv[2];
if (e.missing.length) console.log('Names pointing to foods USDA no longer lists:', e.missing);
function csv(f) { return fs.readFileSync(path.join(dir, f), 'utf8').trim().split(/\r?\n/).slice(1).map(l => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map(x => x.replace(/,$/, '').replace(/^"|"$/g, '').replace(/""/g, '"'))); }
if (dir) {
  const id = {}; csv('food.csv').forEach(r => { id[r[0]] = raw[r[2]] = { n: {}, por: {}, typ: 0 }; });
  csv('food_nutrient.csv').forEach(r => { if (id[r[1]]) id[r[1]].n[r[2]] = +r[3]; });
  const head = fs.readFileSync(path.join(dir, 'food_portion.csv'), 'utf8').split(/\r?\n/)[0].replace(/"/g, '').split(','), di = head.indexOf('portion_description'), gi = head.indexOf('gram_weight');
  csv('food_portion.csv').forEach(r => { if (!id[r[1]]) return; if (r[di] === 'Quantity not specified') id[r[1]].typ = +r[gi]; else id[r[1]].por[r[di].trim()] = +r[gi]; });
} else e.foods.forEach(f => { raw[f.name] = { n: { 301: f.ca, 203: f.p }, por: Object.fromEntries(f.portions.map(p => [p.label, p.g])), typ: f.typical }; });
let ok = 0, meals = 0; const wrong = [];
for (const line of fs.readFileSync(path.join(__dirname, process.argv[3] || 'meals.txt'), 'utf8').split('\n')) {
  if (!line || line[0] === '#') continue; meals++;
  const [text, exp] = line.split(' => '), want = exp.split('; '), got = e.parse(text), bad = [];
  if (want.length !== got.length) bad.push(`expected ${want.length} foods, got ${got.length}: ${got.map(g => g.raw).join(' | ')}`);
  want.forEach((w, i) => {
    const g = got[i]; if (!g) return; const say = `${g.raw}: ${g.state} ${g.food ? g.food.name : (g.choices || []).map(c => c.name).join(' / ')} ${g.grams ? Math.round(g.grams) + ' g' : ''}`;
    if (w[0] === '?') { const s = w.slice(1), fine = s === 'any' || (s === 'open' && ['choose', 'none', 'amount'].includes(g.state)) || (s === 'pill' && g.state === 'supplement') || s === g.state; if (!fine) bad.push(`wanted ${s}; ${say}`); return; }
    const res = w.split(' || ').map(alt => { const [n, p] = alt.split(' @ '), r = raw[n]; if (!r) return 'TEST ERROR no USDA food ' + n; if (!g.food || g.state !== 'ok' && p !== 'any') return `wanted ${n}; ${say}`; if (g.food.name !== n) return `wanted ${n}; ${say}`; if (p === 'any') { const x = e.numbers(g); return !x || Math.abs(x.ca - r.n[301] * g.grams / 100) < 1 ? '' : 'calcium differs from USDA'; }
      const [lab, q] = p.split(' * '), base = lab === 'g' ? 1 : lab === 'typ' ? r.typ : r.por[lab]; if (!base) return 'TEST ERROR no portion ' + lab + ' for ' + n; const grams = base * q, x = e.numbers(g), ca = r.n[301] * grams / 100, pr = r.n[203] * grams / 100;
      return Math.abs(x.ca - ca) <= Math.max(1, ca * .02) && Math.abs(x.p - pr) <= Math.max(.3, pr * .02) ? '' : `wanted ${Math.round(grams)} g (${Math.round(ca)} mg, ${pr.toFixed(1)} g protein); ${say} (${Math.round(x.ca)} mg, ${x.p.toFixed(1)} g protein)`; });
    if (!res.includes('')) bad.push(res[0]);
  });
  if (bad.length) wrong.push([text, bad]); else ok++;
}
console.log(`${ok} of ${meals} meals right`); wrong.forEach(([t, b]) => { console.log('WRONG  ' + t); b.forEach(x => console.log('       ' + x)); });
process.exitCode = wrong.length ? 1 : 0;
