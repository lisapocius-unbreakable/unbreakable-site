#!/usr/bin/env python3
"""Build data/food-counter/foods.json for free/calcium-protein-food-counter.html.

Standard library only. Downloads the newest USDA FNDDS file and trims it to
the food names, calcium, protein and portion weights the page needs.

Usage:
  python3 scripts/food-counter/build_food_data.py                 # find and download the newest files
  python3 scripts/food-counter/build_food_data.py --survey a.zip --sr b.zip  # use files you already have

A few foods come from USDA's SR Legacy list instead (see SR_FOODS below), because
the survey list only has a low-calcium version of them: hulled sesame seeds, canned
salmon without bones and tofu that isn't made with calcium. Cooked kale also uses
SR Legacy's measured value rather than the survey list's value worked out from raw kale.

Source: USDA FoodData Central, https://fdc.nal.usda.gov (public domain, CC0).
"""
import argparse, collections, csv, io, json, os, re, sys, tempfile, urllib.request, zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "data", "food-counter")
PAGE = "https://fdc.nal.usda.gov/download-datasets"
UA = {"User-Agent": "Mozilla/5.0 (mybone.health food counter data refresh)"}
csv.field_size_limit(10_000_000)


# ---------------------------------------------------------------- helpers
def newest(kind):
    html = urllib.request.urlopen(urllib.request.Request(PAGE, headers=UA)).read().decode("utf8", "ignore")
    names = re.findall(r'href="([^"]*FoodData_Central_%s_food_csv_(\d{4}-\d\d(?:-\d\d)?)\.zip)"' % kind, html)
    if not names:
        sys.exit("Could not find a %s download on %s. USDA may have moved it." % (kind, PAGE))
    href, date = max(names, key=lambda n: n[1])
    return urllib.request.urljoin(PAGE, href), date

def fetch(kind, given):
    if given:
        return given, re.search(r"\d{4}-\d\d(?:-\d\d)?", zipfile.ZipFile(given).namelist()[0]).group(0)
    url, date = newest(kind)
    dest = os.path.join(tempfile.gettempdir(), os.path.basename(url))
    if not os.path.exists(dest):
        print("Downloading", url)
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA)) as r, open(dest + ".part", "wb") as f:
            while True:
                b = r.read(1 << 20)
                if not b: break
                f.write(b)
        os.replace(dest + ".part", dest)
    return dest, date

def rows(zf, name):
    member = next(n for n in zf.namelist() if n.endswith("/" + name))
    return csv.DictReader(io.TextIOWrapper(zf.open(member), "utf8", newline=""))

def num(x):
    try: return float(x)
    except (TypeError, ValueError): return None

def dump(path, obj):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    s = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    with open(path, "w", encoding="utf8") as f: f.write(s)
    return len(s.encode("utf8"))

# ---------------------------------------------------------------- everyday foods (FNDDS)
def build_foods(path, date):
    z = zipfile.ZipFile(path)
    foods = {r["fdc_id"]: r["description"] for r in rows(z, "food.csv")}
    code = {r["fdc_id"]: (r["food_code"], r["wweia_category_number"]) for r in rows(z, "survey_fndds_food.csv")}
    nut = collections.defaultdict(dict)
    for r in rows(z, "food_nutrient.csv"):
        if r["nutrient_id"] in ("301", "1087"): nut[r["fdc_id"]]["ca"] = float(r["amount"])
        elif r["nutrient_id"] in ("203", "1003"): nut[r["fdc_id"]]["p"] = float(r["amount"])
    por = collections.defaultdict(list)
    for r in rows(z, "food_portion.csv"):
        g = num(r["gram_weight"])
        if g: por[r["fdc_id"]].append((int(r["seq_num"]), r["portion_description"].strip(), g))
    also = collections.defaultdict(list)
    for r in rows(z, "food_attribute.csv"):
        if r["food_attribute_type_id"] == "1001": also[r["fdc_id"]].append(r["value"].strip())
    labels, lab_ix, out = [], {}, []
    def lab(s):
        if s not in lab_ix: lab_ix[s] = len(labels); labels.append(s)
        return lab_ix[s]
    lab.labels = labels
    skipped = 0
    for fid, desc in foods.items():
        cd, cat = code[fid]
        # leave out baby food, formula and human milk, plus ingredient-only rows with no portions
        if cat.startswith(("90", "92", "94", "96")) and cat in BABY or not por[fid] or cat == "9999":
            skipped += 1; continue
        qns = 0; ps = []
        for _, d, g in sorted(por[fid]):
            if d == "Quantity not specified": qns = g
            elif "surface inch" in d or "linear inch" in d or "cubic inch" in d: continue
            else: ps.append([lab(d), g if g % 1 else int(g)])
        n = nut[fid]
        if "ca" not in n or "p" not in n: skipped += 1; continue
        extra = "; ".join(a for a in also[fid] if len(a) < 60)[:220]
        out.append([int(cd), desc, round(n["ca"], 1) if n["ca"] % 1 else int(n["ca"]), round(n["p"], 2), qns if qns % 1 else int(qns), ps, extra])
    return out, lab, skipped

# ---------------------------------------------------------------- SR Legacy additions
# Survey foods whose USDA description we make more exact, because the survey entry is
# built from one specific USDA food (shown in its input_food.csv).
RENAME = {
    26137180: ("Fish, salmon, canned, without bones", ""),  # from SR 173724, drained, without skin and bones
    43103000: ("Sesame seeds, hulled", "Most white sesame seeds sold in stores are hulled. Whole (unhulled) sesame seeds have far more calcium, so check the package."),  # from SR 169412
    41420010: (None, "USDA's general tofu is soft tofu that isn't made with calcium. If your label lists calcium sulfate or calcium chloride, choose a calcium-set tofu instead."),  # from SR 16127
}
# Cooked kale: replaced by SR Legacy's measured boiled kale below.
DROP = {72119211, 72119212, 72119220, 72119221, 72119222}
# fdc_id in SR Legacy, name shown on the page, typical grams, portions [(label, grams)], tip
SR_FOODS = [
    (173690, "Fish, salmon, canned, with bones", 85, [("3 ounces", 85), ("1 can", 411)],
     "This is USDA's canned pink salmon with its soft bones and liquid. Canned salmon without bones has much less calcium."),
    (172476, "Tofu, calcium-set, regular", 124, [("1 cup", 248), ("1/4 block", 116)],
     "Calcium in calcium-set tofu varies a lot by brand. Your package label is the best guide."),
    (172475, "Tofu, calcium-set, firm", 126, [("1 cup", 252), ("1/4 block", 81)],
     "Calcium in calcium-set tofu varies a lot by brand. Your package label is the best guide."),
    (172448, "Tofu, calcium-set, firm, made with calcium sulfate and nigari", 126, [("1 cup", 252), ("1/4 block", 81)],
     "Calcium in calcium-set tofu varies a lot by brand. Your package label is the best guide."),
    (170150, "Sesame seeds, whole, unhulled", 9, [("1 tablespoon", 9), ("1 teaspoon", 3), ("1 cup", 144)], ""),
    (169238, "Kale, cooked", 59, [("1 cup", 118)], ""),
]

def add_sr(path, out, lab):
    z = zipfile.ZipFile(path)
    want = {str(f[0]) for f in SR_FOODS}
    desc = {r["fdc_id"]: r["description"] for r in rows(z, "food.csv") if r["fdc_id"] in want}
    nut = collections.defaultdict(dict)
    for r in rows(z, "food_nutrient.csv"):
        if r["fdc_id"] in want:
            if r["nutrient_id"] == "1087": nut[r["fdc_id"]]["ca"] = float(r["amount"])
            elif r["nutrient_id"] == "1003": nut[r["fdc_id"]]["p"] = float(r["amount"])
    for fid, name, typ, ps, tip in SR_FOODS:
        n = nut[str(fid)]
        if str(fid) not in desc or "ca" not in n or "p" not in n: sys.exit("SR Legacy food %s is missing calcium or protein." % fid)
        ca = round(n["ca"], 1) if n["ca"] % 1 else int(n["ca"])
        out.append([fid, name, ca, round(n["p"], 2), typ, [[lab(l), g] for l, g in ps], desc[str(fid)], tip])

def build(survey, sr):
    out, lab, skipped = build_foods(*survey)
    kept = []
    for f in out:
        if f[0] in DROP: skipped += 1; continue
        if f[0] in RENAME:
            name, tip = RENAME[f[0]]
            if name: f[1] = name
            if tip: f.append(tip)
        kept.append(f)
    add_sr(sr[0], kept, lab)
    size = dump(os.path.join(OUT, "foods.json"), {"source": "USDA FNDDS 2021-2023, plus %d foods from USDA SR Legacy" % len(SR_FOODS), "released": survey[1], "sr_released": sr[1], "portions": lab.labels, "foods": kept})
    print("foods.json: %d foods, %d left out, %d KB" % (len(kept), skipped, size // 1024))

BABY = {"9002","9004","9006","9008","9010","9012","9202","9204","9402","9404","9602","9402"}

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--survey", help="use this FNDDS zip file instead of downloading the newest one")
    ap.add_argument("--sr", help="use this SR Legacy zip file instead of downloading it")
    a = ap.parse_args()
    build(fetch("survey", a.survey), fetch("sr_legacy", a.sr))
