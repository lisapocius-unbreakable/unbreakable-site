#!/usr/bin/env python3
"""Build the small data files behind free/calcium-protein-food-counter.html.

Standard library only. Downloads the newest USDA files, trims them, and writes:
  data/food-counter/foods.json            FNDDS 2021-2023 foods and portion weights
  data/food-counter/brands/index.json     brand names, by food type
  data/food-counter/brands/<type>-NN.json products, loaded only when needed

Usage:
  python3 scripts/food-counter/build_food_data.py             # find and download newest files
  python3 scripts/food-counter/build_food_data.py --survey a.zip --branded b.zip
  add --only foods | brands to rebuild one half

Source: USDA FoodData Central, https://fdc.nal.usda.gov (public domain, CC0).
"""
import argparse, collections, csv, io, json, os, re, sys, tempfile, urllib.request, zipfile

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "data", "food-counter")
PAGE = "https://fdc.nal.usda.gov/download-datasets"
UA = {"User-Agent": "Mozilla/5.0 (mybone.health food counter data refresh)"}
csv.field_size_limit(10_000_000)

OLD_DV, NEW_DV = 1000.0, 1300.0      # FDA calcium Daily Value before and after the 2016 label rule
FIRST_DATE = "2021-01-01"            # new-format labels were required of every maker by this date
CHUNK_BYTES = 70_000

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

# ---------------------------------------------------------------- brand-name foods
TYPES = [
    ("protein", "Protein powders and shakes"), ("bars", "Protein and snack bars"), ("yogurt", "Yogurt"),
    ("milk", "Milk"), ("cheese", "Cheese"), ("plant-milk", "Plant milks"), ("cereal", "Cereal"),
    ("orange-juice", "Orange juice"), ("tofu", "Tofu"),
]
PLANT = r"almond|soy|oat ?milk|oat beverage|oat drink|coconut|cashew|rice ?(milk|drink|beverage)|hemp|flax|pea ?milk|macadamia|non-?dairy|dairy-?free|plant|walnut ?milk|hazelnut ?milk|pistachio|pecan ?milk|banana ?milk|nut ?milk"
NOTMILK = r"creamer|\bcream\b|half|whipp|egg ?nog|glucose|electrolyte|\btea\b|coffee|latte|frapp|espresso|cappuccino|mocha|butter\b|water|smoothie|shake|dessert|pudding|condensed|evaporated|syrup|juice|\bdip\b|chai|yogurt|baby|infant|toddler|formula|melatonin|sleep|tablet|gummies|\bgel\b|vitamin"
MILKWORD = r"milk|kefir|lactose|dairy drink|fairlife"

def food_type(cat, text, prot):
    """Decide which of the nine lists a product belongs in, or None."""
    c, t = cat.lower(), text.lower()
    has = lambda p: re.search(p, t) is not None
    if has(r"infant|toddler|baby|\bdog\b|\bcat food|pet food"): return None
    if has(r"\btofu\b") and not has(r"soup|noodle|bowl|ramen|curry|pad thai|miso|dressing|\bdip\b|scrambler|burrito|enchilada|stir.?fry|salad|sauce|shirataki|pasta|seasoning|jerky|sushi|roll|dessert|pudding|korma|masala|paneer|entree|meal|and rice|with rice|fettuc|spaghetti|cheese|spread|crumbles|breakfast|bites|kit\b|peas|wrapped|pocket|scramble"):
        return "tofu"
    if ("juice" in c or "drinks - juices" in c) and has(r"orange") and has(r"juice") and not has(
        r"mango|pineapple|peach|carrot|apple|banana|strawberr|cranberr|passion|guava|grape|berry|cherry|lemon|lime|punch|soda|sparkling|cocktail|tropical|smoothie|beverage|drink|blend|ginger|turmeric|concentrate|tangerine|cooler|\bade\b|papaya|kiwi|beet"):
        return "orange-juice"
    if c.startswith("snack, energy & granola bars") or "cereal/muesli bars" in c or "muesli bars" in c or "nut bars" in c:
        return "bars" if has(r"\bbars?\b|\bbites?\b|clif|kind\b|quest|rxbar|luna|protein|granola|chewy|crunchy") else None
    if c.startswith("plant based milk") and not has(r"protein (shake|drink|water|powder|smoothie)|muscle milk|core power"):
        return None if has(r"creamer|yogurt|\bcream\b|half|cheese|ice cream|canned|cooking|culinary") else "plant-milk"
    shake = has(r"protein|\bwhey\b|casein|meal replacement|nutrition(al)? (shake|drink|powder)|\bensure\b|\bboost\b|glucerna|core power|orgain|muscle milk")
    if c.startswith(("energy, protein", "powdered drinks", "meal replacement", "specialty formula", "breakfast drinks", "other drinks", "milk", "non alcoholic beverages", "drinks flavoured", "sport drinks", "weight control", "milk additives", "plant based milk")):
        if has(r"\bbars?\b|cookie dough bites|chips|pancake|waffle|\bbroth\b") : return None
        strong = has(r"protein (powder|shake|drink|smoothie|blend|isolate|beverage|supplement)|protein$|protein,|whey|casein|meal replacement|nutrition(al)? (shake|drink|powder)|\bensure\b|\bboost\b|glucerna|core power|orgain|muscle milk|premier protein|(high|plant|milk|pea|soy|vegan|collagen|egg).{0,14} protein|nutrition shake")
        if (strong or (shake and c.startswith("energy, protein"))) and not (has(r"\bmilk\b") and has(r"ultra-?filtered|reduced fat milk|whole milk|fat free milk|skim milk|lowfat milk") and not has(r"shake|powder|core power|muscle milk")):
            if prot is None or prot >= 5: return "protein"
        if c.startswith(("milk/", "milk")) and not c.startswith("milk additives") and has(MILKWORD) and not has(NOTMILK):
            return "plant-milk" if has(PLANT) and not has(r"cow|goat") else "milk"
        return None
    if c.startswith("yogurt") or "yoghurt" in c:
        if has(r"smoothie bowl|\bdip\b|pudding|ruby rockets|glucose|electrolyte|kombucha|cottage cheese|sour cream|juice|protein powder|covered|raisin|pretzel"): return None
        return "yogurt" if has(r"yogh?urt|skyr|chobani|oikos|yoplait|siggi|fage|activia|kefir|dannon|gurt|cultured|noosa|two good|light & fit|labneh") else None
    if c.startswith(("cheese", "cheese/")):
        if has(r"cheesecake|cracker|pretzel|\bdip\b|salsa|pasta|macaroni|sauce|protein drink|yogurt|snack (kit|pack|tray)|platter|party tray|salami|pepperoni|prosciutto|\bnuts\b|almonds|cashews|raisins|cranberries &|trail|sandwich|pizza kit|gift|milk\b.*beverage|butter\b(?!kase|milk)|biscuit|bread|eggs?\b|cookie|variety pack"): return None
        return "cheese"
    if c == "cereal" or c.startswith(("processed cereal products", "cereals products - ready", "breakfast cereals", "grains/cereal - ready")):
        if c == "cereal": return None if has(r"\bbars?\b|\bmilk\b.*\bcup kit") else "cereal"
        return "cereal" if has(r"cereal|granola|muesli|oatmeal|\boats\b|flakes|cheerios|\bbran\b|krispies|puffs|\bchex\b|grits|farina|cream of wheat|squares|crisp") and not has(r"\bbars?\b|crumbs?|breading|crouton|stuffing|cracker|chips|cookie|flour|tortilla|pretzel|popcorn|cake|mix for|coating|potato") else None
    return None

SMALL = {"of", "and", "the", "with", "in", "on", "a", "for", "to", "de", "or", "from"}
KEEP = {"BBQ", "USA", "II", "III", "GNC", "HEB", "H-E-B", "IGA", "BSN", "MCT", "BCAA", "EAS", "MRE", "WPI", "DHA", "TCBY", "KIND", "FAGE", "NFL", "CVS", "PB&J", "PB", "BJ'S", "OWYN", "UTZ", "ISO100", "GMO", "NY", "A2", "BPI"}
def nice(s):
    s = re.sub(r"\s+", " ", (s or "").replace("alape\ufffdo", "alapeno").replace("\ufffd", "").replace("—", "-").replace("–", "-")).strip(" ,;-")
    s = re.sub(r"[!]+", "", s)      # house style has no exclamation points
    if not s: return s
    letters = re.sub(r"[^A-Za-z]", "", s)
    if letters and (letters.isupper() or letters.islower()):
        out = []
        for i, w in enumerate(s.split(" ")):
            if w.upper() in KEEP: out.append(w.upper())
            elif i and w.lower() in SMALL: out.append(w.lower())
            else: out.append("-".join(p[:1].upper() + p[1:].lower() if p[:1].isalpha() else (p[:1] + p[1:2].upper() + p[2:].lower() if p[:1] in "(&'\"" else p.lower()) for p in w.split("-")))
        s = " ".join(out)
    return s

def key(s): return re.sub(r"[^a-z0-9]", "", s.lower().replace("&", "and"))

def tidy(desc, brand):
    d = re.sub(r"\s+", " ", desc.strip())
    parts = [p.strip() for p in d.split(",") if p.strip()]
    kept = []
    for p in parts:
        if kept and all(w in key(" ".join(kept)) for w in [key(x) for x in p.split()] if w): continue
        kept.append(p)
    d = ", ".join(kept)
    low = d.lower(); b = brand.lower()
    if low.startswith(b + " ") or low.startswith(b + ","): d = d[len(b):].strip(" ,-")
    return nice(d) or nice(desc)

def build_brands(path, date):
    z = zipfile.ZipFile(path)
    latest = {}; stats = collections.Counter()
    pub, desc = {}, {}
    for r in rows(z, "food.csv"):
        pub[r["fdc_id"]] = r["publication_date"]; desc[r["fdc_id"]] = r["description"]
    for r in rows(z, "branded_food.csv"):
        stats["records in the USDA file"] += 1
        if r["market_country"] not in ("United States", "US"): continue
        g = r["gtin_upc"].lstrip("0"); f = r["fdc_id"]
        k = (pub.get(f, ""), r["modified_date"], int(f))
        if g not in latest or k > latest[g][0]:
            latest[g] = (k, f, r["brand_owner"], r["brand_name"], r["subbrand_name"], r["serving_size"], r["serving_size_unit"],
                         r["household_serving_fulltext"], r["branded_food_category"], r["modified_date"], r["discontinued_date"], r["preparation_state_code"])
    stats["US products, newest record each"] = len(latest)
    want = {}
    for v in latest.values():
        _, f, owner, brand, sub, ss, unit, hh, cat, mod, disc, prep = v
        if disc: stats["dropped: discontinued"] += 1; continue
        if mod < FIRST_DATE: stats["dropped: information older than 2021"] += 1; continue
        text = " ".join((brand, sub, desc[f]))
        if food_type(cat, text, None) is None: continue
        want[f] = v
    del latest
    nut = collections.defaultdict(dict)
    for r in rows(z, "food_nutrient.csv"):
        f = r["fdc_id"]
        if f in want: nut[f][r["nutrient_id"]] = (num(r["amount"]), r["derivation_id"])
    prod = {}
    for f, v in want.items():
        _, _, owner, brand, sub, ss, unit, hh, cat, mod, _, prep = v
        n = nut[f]; ss = num(ss); unit = {"g": 0, "GRM": 0, "GM": 0, "MG": 0, "ml": 1, "MLT": 1}.get(unit)
        if not ss or unit is None or ss > 1000 or (ss < 5): stats["dropped: no usable serving size"] += 1; continue
        if prep in ("PREPARED", "RECONSTITUTE"): stats["dropped: numbers are for the prepared food"] += 1; continue
        ca, cd = n.get("1087", (None, "")); p, pd = n.get("1003", (None, ""))
        # Which label format was this? Only new-format labels list added sugars or a percent for potassium.
        # That matters because 30% meant 300 mg on the old label (1,000 mg DV) and 390 mg on the new one.
        new = "1235" in n or n.get("1092", (0, ""))[1] == "75" or mod >= "2024"
        flag = 0
        if ca is not None:
            ca = ca * ss / 100
            if cd == "75":                                       # USDA worked calcium out from a percent
                if mod < "2024":
                    # USDA used the old 1,000 mg Daily Value for these. Recover the percent, use 1,300 mg.
                    if not new and ca > 0: stats["dropped: percent calcium on an old or unknown label format"] += 1; continue
                    pct = ca / OLD_DV * 100
                else: pct = ca / NEW_DV * 100
                pct = round(pct); ca = pct / 100 * NEW_DV; flag = 1 if pct else 0
                stats["calcium converted from a percent"] += 1 if pct else 0
            near = round(ca / 10) * 10                           # undo USDA's per-100 g rounding
            if cd != "75" and ca >= 10 and abs(ca - near) <= 0.5 * ss / 100 + .3: ca = near
            ca = int(ca + 0.5)
        if p is not None:
            p = p * ss / 100
            p = None if pd == "75" else (int(p + .5) if abs(p - int(p + .5)) < .13 else round(p, 1))
        typ = food_type(cat, " ".join((brand, sub, desc[f])), p)
        if typ is None: stats["dropped: not one of the nine types"] += 1; continue
        if (ca or 0) > 1500 or (p or 0) > 80 or (unit == 0 and p and p > ss): stats["dropped: impossible numbers"] += 1; continue
        if typ in ("milk", "yogurt", "cheese") and ca == 0 and (p or 0) >= 4: ca = None; flag = 2; stats["calcium shown as unclear (0 in a dairy food)"] += 1
        bname = brand.strip() or owner.strip()
        if not bname or bname.lower() in ("not a branded item", "n/a", "none", "unbranded"): bname = owner.strip() or "Unbranded"
        if sub and key(sub) not in key(desc[f]): d = sub + " " + desc[f]
        else: d = desc[f]
        d = tidy(d, bname); hh = re.sub(r"\s+", " ", hh or "").strip()
        for a, b in ((r"\bonz?\b", "oz"), (r"\boza\b", "fl oz"), (r"\boz fl\b", "fl oz"), (r"\bgrm\b", "g"), (r"\bmlt\b", "ml"), (r"\btbs\b|\btbsps?\b\.?", "tbsp")):
            hh = re.sub(a, b, hh, flags=re.I)
        if re.fullmatch(r"[\d.]+ (g|ml)", hh): hh = ""
        hh = "" if len(hh) > 40 or re.search(r"amount per", hh, re.I) else nice(hh).lower()
        if typ == "cheese" and re.search(r"cream cheese", d, re.I) and flag == 2: ca = 0
        ss = int(ss) if abs(ss - round(ss)) < .35 and ss > 20 else round(ss, 1)
        ss = int(ss) if ss == int(ss) else ss
        rec = [d, ss, unit, hh, ca, p, mod[:7], flag, int(f)]
        k = (typ, key(bname), key(d), ss)
        if k not in prod or (mod, int(f)) > prod[k][0]: prod[k] = ((mod, int(f)), bname, rec)
        else: stats["merged: same product, other package"] += 1
    # one display name per brand: the most common spelling
    names = collections.defaultdict(collections.Counter)
    for (t, bk, *_), (_, bname, _) in prod.items(): names[bk][nice(bname)] += 1
    by = collections.defaultdict(lambda: collections.defaultdict(list))
    for (t, bk, *_), (_, _, rec) in prod.items(): by[t][bk].append(rec)
    bdir = os.path.join(OUT, "brands"); os.makedirs(bdir, exist_ok=True)
    for f in os.listdir(bdir): os.remove(os.path.join(bdir, f))
    index, tinfo, total = [], [], 0
    for ti, (t, label) in enumerate(TYPES):
        brands = sorted(((names[b].most_common(1)[0][0], recs) for b, recs in by[t].items()), key=lambda x: (x[0].lower().lstrip("'\"("), x[0]))
        chunk, size, n = {}, 0, 0; count = 0
        def flush():
            nonlocal chunk, size, n, total
            if chunk: total += dump(os.path.join(bdir, "%s-%02d.json" % (t, n)), chunk); n += 1; chunk = {}; size = 0
        for name, recs in brands:
            recs.sort(key=lambda r: (r[0].lower(), r[1]))
            s = len(json.dumps(recs, ensure_ascii=False).encode())
            if size and size + s > CHUNK_BYTES: flush()
            chunk[name] = recs; size += s; count += len(recs)
            index.append([name, ti, n, len(recs)])
        flush()
        tinfo.append({"id": t, "label": label, "products": count, "brands": len(brands), "files": n})
        print("%-14s %6d products %5d brands %3d files" % (t, count, len(brands), n))
    s = dump(os.path.join(bdir, "index.json"), {"source": "USDA Global Branded Food Products Database", "released": date, "types": tinfo, "brands": index})
    print("brand index %d KB, all product files %d KB" % (s // 1024, total // 1024))
    for k, v in stats.items(): print("  %-52s %d" % (k, v))

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--survey"); ap.add_argument("--branded"); ap.add_argument("--only", choices=["foods", "brands"])
    a = ap.parse_args()
    if a.only != "brands": build_foods(*fetch("survey", a.survey))
    if a.only != "foods": build_brands(*fetch("branded", a.branded))
