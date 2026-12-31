# Food counter: refreshing the food list

Do this twice a year, in May and November. USDA usually posts new brand files in April and October.

## What Lisa does

1. Ask Pip: "Please refresh the food counter list."
2. Read the short summary Pip sends back: how many products were added or removed, and any test that changed.
3. Try the preview.
4. If it looks right, approve it. After it's merged, deploy in Hostinger the way you do for a blog post.

## What Pip does

1. Start a new branch from `main`.
2. Run `python3 scripts/food-counter/build_food_data.py --only brands`. It finds and downloads USDA's newest file. It needs a few GB of free disk space.
3. The everyday foods (FNDDS) change only every two years or so. Check https://fdc.nal.usda.gov/download-datasets. If there's a newer one, run the script without `--only`, and change "2021-2023" on the page.
4. In `free/calcium-protein-food-counter.html`, update the release month in "Where the numbers come from."
5. Raise every `?v=1` to the next number: the food-counter links in the page, and `V = '?v=1'` near the top of `js/food-counter.js`. This makes readers' browsers fetch the new files.
6. Run all three meal sets, using the unzipped FNDDS folder:
   - `node tests/food-counter/run-tests.js FOLDER`
   - `node tests/food-counter/run-tests.js FOLDER meals-second-set.txt`
   - `node tests/food-counter/run-tests.js FOLDER meals-third-set.txt`
7. Tell Lisa about every miss, the product counts before and after, and any popular brand that disappeared.
8. Check that the FDA calcium Daily Value is still 1,300 mg and that the source links on the page still work.

## If something looks wrong

Don't deploy. The live page keeps working with the old list. If a bad list is already live, ask Pip to restore the previous one, then deploy again.
