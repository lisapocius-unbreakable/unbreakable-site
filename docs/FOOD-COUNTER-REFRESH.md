# Food counter: upkeep

The page no longer has a brand list, so there's no twice-a-year refresh. Readers photograph the label instead.

## Food list: check once a year

USDA updates the everyday food list (FNDDS) about every two years.

What Lisa does: ask Pip, "Is there a newer USDA food list for the food counter?" If there is, try the preview Pip sends, approve it, and deploy in Hostinger the way you do for a blog post.

What Pip does:

1. Look for a newer "Survey (FNDDS)" file at https://fdc.nal.usda.gov/download-datasets. If there isn't one, stop.
2. Start a new branch from `main` and run `python3 scripts/food-counter/build_food_data.py`.
3. Change "2021-2023" on the page to the new years.
4. Raise the `?v=` numbers: the food-counter links in the page, and `V` near the top of `js/food-counter.js`.
5. Run all three meal sets with the unzipped FNDDS folder: `node tests/food-counter/run-tests.js FOLDER`, then again with `meals-second-set.txt` and `meals-third-set.txt` at the end.
6. Tell Lisa about every miss.
7. Check that the FDA calcium Daily Value is still 1,300 mg and that the source links still work. The 1,300 is in `js/food-counter-engine.js` (`DV`) and `js/food-counter-label.js` (the percent check).

## Label reader

It needs no upkeep. The reading program (Tesseract.js 7.0.0 and its English data, Apache 2.0) is stored in `js/label-reader/`, and photos never leave the reader's device. If FDA redesigns the Nutrition Facts label, test it again.

## If something looks wrong

Don't deploy. The live page keeps working as it is. If a problem is already live, ask Pip to restore the previous version, then deploy again.
