#!/usr/bin/env python3
"""Build data/food-counter/foods.json for free/calcium-protein-food-counter.html.

Standard library only. Downloads the newest USDA FNDDS file and trims it to
the food names, calcium, protein and portion weights the page needs.

Usage:
  python3 scripts/food-counter/build_food_data.py                 # find and download the newest file
  python3 scripts/food-counter/build_food_data.py --survey a.zip  # use a file you already have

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
    names = re.findall(r'href="([^"]*FoodData_Central_%s_food_csv_(\d{4}-\d\d-\d\d)\.zip)"' % kind, html)
    if not names:
        sys.exit("Could not find a %s download on %s. USDA may have moved it." % (kind, PAGE))
    href, date = max(names, key=lambda n: n[1])
    return urllib.request.urljoin(PAGE, href), date

def fetch(kind, given):
    if given:
        return given, re.search(r"\d{4}-\d\d-\d\d", zipfile.ZipFile(given).namelist()[0]).group(0)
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
    size = dump(os.path.join(OUT, "foods.json"), {"source": "USDA FNDDS 2021-2023", "released": date, "portions": labels, "foods": out})
    print("foods.json: %d foods, %d left out, %d KB" % (len(out), skipped, size // 1024))

BABY = {"9002","9004","9006","9008","9010","9012","9202","9204","9402","9404","9602","9402"}

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--survey", help="use this FNDDS zip file instead of downloading the newest one")
    a = ap.parse_args()
    build_foods(*fetch("survey", a.survey))
