/* Everyday names for foods in the USDA list, used by the food counter.
   Each line is: exact USDA description :: everyday names, separated by |
   scripts and tests check that every description here still exists. */
(function (root) {
  'use strict';
  var NAMES = `
Milk, NFS :: milk | regular milk | cow milk | dairy milk | cold milk | warm milk
Milk, whole :: whole milk | vitamin d milk | full fat milk
Milk, reduced fat (2%) :: 2% milk | 2 percent milk | two percent milk | reduced fat milk | 2% | milk 2%
Milk, low fat (1%) :: 1% milk | 1 percent milk | one percent milk | low fat milk | lowfat milk | milk 1%
Milk, fat free (skim) :: skim milk | fat free milk | nonfat milk | non fat milk | skimmed milk | milk skim
Milk, lactose free, reduced fat (2%) :: lactose free milk | lactose free 2% milk
Milk, lactose free, whole :: lactose free whole milk
Milk, lactose free, fat free (skim) :: lactose free skim milk
Milk, evaporated, NS as to fat content :: evaporated milk
Milk, condensed, sweetened :: condensed milk | sweetened condensed milk
Buttermilk :: buttermilk
Kefir :: kefir
Chocolate milk, NFS :: chocolate milk
Strawberry milk, NFS :: strawberry milk
Hot chocolate / cocoa, NFS :: hot chocolate | hot cocoa | cocoa
Soy milk, sweetened :: soy milk | soymilk
Soy milk, unsweetened :: unsweetened soy milk
Almond milk, NFS :: almond milk | almondmilk
Almond milk, unsweetened :: unsweetened almond milk
Oat milk :: oat milk | oatmilk
Coconut milk :: coconut milk beverage | coconut milk drink
Rice milk :: rice milk
Non-dairy milk, NFS :: plant milk | non dairy milk | nondairy milk | plant based milk
Yogurt, NFS :: yogurt | yoghurt | cup of yogurt | regular yogurt
Yogurt, NS as to type of milk, plain :: plain yogurt | natural yogurt
Yogurt, low fat milk, plain :: plain low fat yogurt | low fat yogurt | low fat plain yogurt
Yogurt, nonfat milk, plain :: plain nonfat yogurt | nonfat yogurt | fat free yogurt | nonfat plain yogurt
Yogurt, whole milk, plain :: whole milk yogurt | plain whole milk yogurt
Yogurt, NS as to type of milk, fruit :: fruit yogurt | strawberry yogurt | blueberry yogurt | peach yogurt | raspberry yogurt | cherry yogurt
Yogurt, NS as to type of milk, flavors other than fruit :: vanilla yogurt | flavored yogurt
Yogurt, Greek, NS as to type of milk or flavor :: greek yogurt | skyr | icelandic yogurt
Yogurt, Greek, NS as to type of milk, plain :: plain greek yogurt | greek yogurt plain
Yogurt, Greek, nonfat milk, plain :: plain nonfat greek yogurt | nonfat greek yogurt | nonfat plain greek yogurt | fat free greek yogurt | 0% greek yogurt
Yogurt, Greek, low fat milk, plain :: 2% greek yogurt | low fat greek yogurt | plain 2% greek yogurt
Yogurt, Greek, whole milk, plain :: whole milk greek yogurt | full fat greek yogurt
Yogurt, Greek, NS as to type of milk, fruit :: strawberry greek yogurt | strawberry skyr | berry skyr | blueberry skyr | blueberry greek yogurt | fruit greek yogurt | peach greek yogurt
Yogurt, Greek, NS as to type of milk, flavors other than fruit :: vanilla greek yogurt | honey greek yogurt
Yogurt, liquid :: drinkable yogurt | yogurt drink
Yogurt tube :: go gurt | yogurt stick
Yogurt parfait, with fruit :: yogurt parfait | parfait | fruit and yogurt parfait | fruit parfait
Frozen yogurt, NFS :: frozen yogurt | froyo
Cheese, NFS :: cheese | sliced cheese | shredded cheese | cheese stick | cheese cube
Cheese, Cheddar :: cheddar | cheddar cheese | sharp cheddar | hard cheese | sharp cheddar cheese | white cheddar
Cheese, American and Swiss blends :: american and swiss cheese
Cheese, American :: american cheese | kraft single | american single
Cheese, Swiss :: swiss | swiss cheese
Cheese, Provolone :: provolone | provolone cheese
Cheese, Mozzarella, NFS :: mozzarella | mozzarella cheese | fresh mozzarella
Cheese, Parmesan, dry grated :: parmesan | parmesan cheese | grated parmesan | parm | grated parmesan cheese
Cheese, Feta :: feta | feta cheese
Cheese, goat :: goat cheese | chevre
Cheese, Brie :: brie | brie cheese
Cheese, Gouda or Edam :: gouda | gouda cheese | edam
Cheese, Monterey :: monterey jack | jack cheese | pepper jack | pepper jack cheese | monterey jack cheese
Cheese, Colby Jack :: colby jack | colby jack cheese
Cheese, Colby :: colby | colby cheese
Cheese, Gruyere :: gruyere | gruyere cheese
Cheese, Blue or Roquefort :: blue cheese | bleu cheese | gorgonzola
Cheese, Muenster :: muenster | muenster cheese
Cheese, Ricotta :: ricotta | ricotta cheese
Cheese, cottage, NFS :: cottage cheese
Cheese, cottage, low fat :: low fat cottage cheese | 2% cottage cheese | 1% cottage cheese
Cheese, cottage, with fruit :: cottage cheese with fruit | cottage cheese and fruit
Cream cheese, regular, plain :: cream cheese | philadelphia cream cheese
Cream, NS as to light, heavy, or half and half :: cream | coffee cream
Cream, half and half :: half and half | half n half
Cream, heavy :: heavy cream | whipping cream | heavy whipping cream
Whipped topping :: whipped topping | cool whip
Cream, whipped :: whipped cream
Coffee creamer, NFS :: creamer | coffee creamer | coffee mate
Sour cream, regular :: sour cream
Cheese, Mozzarella, part skim :: string cheese | string cheese stick | mozzarella string cheese | part skim mozzarella | light string cheese
Mozzarella sticks, breaded, baked, or fried :: mozzarella stick | fried mozzarella stick | fried cheese
Beef, prepackaged or deli, luncheon meat :: roast beef | deli roast beef | sliced roast beef
Pork, roast :: pork roast | roast pork | pulled pork
Bread, fruit :: banana bread | banana nut bread
Bread, pumpkin :: pumpkin bread
Breakfast tart :: pop tart | poptart | toaster pastry
Taco, corn tortilla, beef, cheese :: beef taco | ground beef taco | steak taco
Dosa, with filling :: masala dosa
Pastrami, NFS :: pastrami
Corned beef sandwich on white :: corned beef sandwich | pastrami sandwich
Butter, NFS :: butter | pat of butter
Margarine, NFS :: margarine
Ice cream, NFS :: ice cream
Ice cream, vanilla :: vanilla ice cream
Ice cream, chocolate :: chocolate ice cream
Ice cream cone, NFS :: ice cream cone
Ice cream sandwich, vanilla :: ice cream sandwich
Ice cream sundae, NFS :: ice cream sundae | sundae
Milk shake, home recipe, flavors other than chocolate :: milkshake | milk shake | vanilla milkshake | strawberry milkshake
Milk shake, home recipe, chocolate :: chocolate milkshake | chocolate milk shake
Pudding, chocolate, ready-to-eat :: chocolate pudding cup | chocolate pudding snack cup
Pudding, flavors other than chocolate, ready-to-eat :: pudding cup | vanilla pudding cup | snack pack pudding | tapioca pudding cup | butterscotch pudding cup
Eggplant and meat casserole :: moussaka
Rice, wild, 100%, cooked, NS as to fat :: wild rice
Cookie, gingersnaps :: gingersnap | ginger snap | ginger snap cookie
Blackeyed peas, NFS :: black eyed pea | blackeyed pea
Mozzarella cheese, tomato, and basil, with oil and vinegar dressing :: caprese salad | caprese
Greek Salad, no dressing :: greek salad | greek salad with feta
Pudding, chocolate, NFS :: chocolate pudding
Pudding, flavors other than chocolate, NFS :: pudding | vanilla pudding | tapioca pudding
Pudding, rice :: rice pudding
Egg, whole, cooked, NS as to cooking method :: egg | cooked egg | large egg | whole egg
Egg, whole, boiled or poached :: boiled egg | hard boiled egg | soft boiled egg | poached egg | hardboiled egg | hard cooked egg
Egg, whole, fried, NS as to fat :: fried egg | sunny side up egg | over easy egg | egg over easy | egg sunny side up
Egg omelet or scrambled egg, NS as to fat :: scrambled egg | omelet | omelette | plain omelet | egg scramble
Egg omelet or scrambled egg, with cheese, made with butter :: cheese omelet | omelet with cheese | scrambled egg with cheese | cheesy scrambled egg | egg with cheese | cheesy egg | cheese omelette
Egg omelet or scrambled egg, with cheese and meat, NS as to fat :: ham and cheese omelet | bacon and cheese omelet | sausage and cheese omelet
Egg omelet or scrambled egg, with vegetables other than dark green and/or tomatoes, NS as to fat :: veggie omelet | vegetable omelet
Egg omelet or scrambled egg, with cheese and vegetables other than dark green and/or tomatoes, NS as to fat :: western omelet | denver omelet | veggie omelet with cheese
Egg omelet or scrambled egg, with cheese and dark-green vegetables, NS as to fat :: spinach and cheese omelet | spinach omelet with cheese | spinach and feta omelet
Egg omelet or scrambled egg, with dark-green vegetables, NS as to fat :: spinach omelet
Egg, white, cooked, NS as to fat :: egg white
Egg white omelet, scrambled, or fried, NS as to fat :: egg white omelet | scrambled egg white
Egg, deviled :: deviled egg
Egg salad, made with mayonnaise :: egg salad
Egg sandwich on biscuit, with bacon and cheese :: bacon egg and cheese biscuit
Egg sandwich on biscuit, with sausage and cheese :: sausage egg and cheese biscuit
Egg sandwich on English muffin, with ham :: egg mcmuffin | egg muffin sandwich
Egg sandwich on English muffin, with sausage :: sausage mcmuffin with egg | sausage egg mcmuffin
Egg sandwich on bagel, with bacon :: bacon egg and cheese bagel | bacon egg and cheese
Quiche with meat, poultry or fish :: quiche lorraine | ham quiche
Cheese quiche, meatless :: quiche | cheese quiche
Spinach quiche, meatless :: spinach quiche
Chicken breast, NS as to cooking method, skin not eaten :: chicken breast | skinless chicken breast | boneless skinless chicken breast | boneless chicken breast | cooked chicken breast | chicken breast no skin | chicken breast fillet
Chicken breast, NS as to cooking method, skin eaten :: chicken breast with skin
Chicken breast, grilled without sauce, skin not eaten :: grilled chicken breast | grilled chicken
Chicken breast, baked, broiled, or roasted, skin not eaten, from raw :: baked chicken breast | roasted chicken breast | broiled chicken breast | baked chicken | roast chicken breast
Chicken breast, baked, coated, skin / coating eaten :: breaded chicken breast
Chicken breast, fried, coated, skin / coating eaten, from raw :: fried chicken breast
Chicken, NS as to part and cooking method, NS as to skin eaten :: chicken | cooked chicken | shredded chicken | chicken piece | diced chicken
Chicken, NS as to part, fried, coated, skin / coating eaten :: fried chicken
Chicken, NS as to part, rotisserie, NS as to skin eaten :: rotisserie chicken
Chicken, NS as to part, baked, broiled, or roasted, NS as to skin eaten :: roast chicken | roasted chicken
Chicken thigh, NS as to cooking method, skin not eaten :: chicken thigh | boneless chicken thigh
Chicken drumstick, NS as to cooking method, skin eaten :: chicken drumstick | chicken leg | drumstick
Chicken wing, NS as to cooking method :: chicken wing | wing | buffalo wing
Chicken nuggets, NFS :: chicken nugget | mcnugget | chicken mcnugget
Chicken tenders or strips, NFS :: chicken tender | chicken strip | chicken finger
Chicken patty, breaded :: chicken patty
Chicken curry :: chicken curry | curry chicken
Chicken curry with rice :: chicken curry with rice
Chicken fillet sandwich, NFS :: chicken sandwich
Chicken fillet sandwich, fried, from fast food :: fried chicken sandwich | crispy chicken sandwich | chick fil a sandwich | chick fil a chicken sandwich | mcchicken
Chicken fillet sandwich, grilled, from fast food :: grilled chicken sandwich
Chicken or turkey salad, made with mayonnaise :: chicken salad
Chicken salad sandwich on white :: chicken salad sandwich
Chicken fillet wrap sandwich, grilled, from fast food :: chicken wrap | grilled chicken wrap
Chicken or turkey parmigiana :: chicken parmesan | chicken parm
Chicken or turkey cordon bleu :: chicken cordon bleu
Sweet and sour chicken or turkey :: sweet and sour chicken
Orange chicken :: orange chicken
Sesame chicken :: sesame chicken
General Tso chicken :: general tso chicken | general tsos chicken
Kung pao chicken :: kung pao chicken
Turkey, NFS :: turkey | roast turkey | roasted turkey | sliced turkey
Turkey, light meat, skin not eaten :: turkey breast | white meat turkey
Turkey, ground :: ground turkey
Turkey, prepackaged or deli, luncheon meat :: deli turkey | turkey lunch meat | turkey deli meat | turkey slice | lunch meat turkey
Turkey bacon, cooked :: turkey bacon
Turkey sandwich on white :: turkey sandwich
Turkey sandwich on wheat :: turkey sandwich on wheat | turkey sandwich on whole wheat | turkey on wheat | turkey on whole wheat
Turkey sandwich on wheat, with cheese :: turkey and cheese sandwich on wheat | turkey and swiss on wheat | turkey and cheese on wheat | turkey and swiss sandwich on wheat | turkey and swiss on rye
Turkey sandwich on white, with cheese :: turkey and cheese sandwich | turkey and swiss sandwich | turkey sandwich with cheese
Turkey sandwich or sub, restaurant :: turkey sub | turkey hoagie
Turkey sandwich wrap :: turkey wrap
Club sandwich on white :: club sandwich | turkey club | turkey club sandwich
Duck, cooked, skin not eaten :: duck | duck breast
Beef, NFS :: beef | cooked beef
Beef, ground :: ground beef | hamburger meat
Beef, ground, patty :: hamburger patty | beef patty | burger patty
Beef, steak, NFS :: steak | beef steak | grilled steak
Beef, steak, sirloin, NS as to fat eaten :: sirloin | sirloin steak
Beef, steak, ribeye, NS as to fat eaten :: ribeye | ribeye steak | rib eye steak | rib eye
Beef, steak, tenderloin :: filet mignon | beef tenderloin
Beef, steak, strip, NS as to fat eaten :: ny strip | new york strip | strip steak | ny strip steak | new york strip steak
Beef, pot roast :: pot roast | beef pot roast
Beef, brisket :: brisket | beef brisket
Beef jerky :: beef jerky | jerky
Beef stroganoff :: beef stroganoff
Beef stroganoff with noodles :: beef stroganoff with noodles
Beef and broccoli :: beef and broccoli | beef with broccoli
Meat loaf, NS as to type of meat :: meatloaf | meat loaf
Meat loaf made with beef :: beef meatloaf
Meatballs, NS as to type of meat, with sauce :: meatball
Hamburger, NFS :: hamburger | burger
Cheeseburger, NFS :: cheeseburger | burger with cheese | cheese burger | hamburger with cheese
Double cheeseburger, from fast food, 2 medium patties :: double cheeseburger
Big Mac (McDonalds) :: big mac
Quarter Pounder with cheese (McDonalds) :: quarter pounder | quarter pounder with cheese
Whopper (Burger King) :: whopper
Whopper with cheese (Burger King) :: whopper with cheese
Veggie burger patty, no bun :: veggie burger patty | veggie patty | garden burger
Veggie burger, on bun :: veggie burger
Hot dog sandwich, NFS, on white bun :: hot dog | hotdog | hot dog on bun | hot dog on a bun
Hot dog, NFS :: hot dog no bun | frankfurter | hot dog without bun
Corn dog :: corn dog
Pork, NFS :: pork
Pork, chop, NS as to fat eaten :: pork chop
Pork, tenderloin :: pork tenderloin | pork loin
Barbecue pork sandwich, on white bun :: pulled pork sandwich | bbq pork sandwich
Ribs, NFS :: rib | bbq rib | spare rib | baby back rib
Ham :: ham
Ham, prepackaged or deli, luncheon meat :: deli ham | sliced ham | ham slice
Ham sandwich on white :: ham sandwich
Ham sandwich on white, with cheese :: ham and cheese sandwich | ham and cheese | ham and swiss sandwich
Ham sandwich on wheat, with cheese :: ham and cheese sandwich on wheat | ham and swiss on wheat | ham and swiss on rye | ham and cheese on wheat
Bacon, NS as to type of meat, cooked :: bacon | bacon strip
Sausage, NFS :: sausage | sausage link | breakfast sausage | sausage patty
Bratwurst :: brat | bratwurst
Salami, NFS :: salami
Pepperoni, NFS :: pepperoni
Luncheon meat, NFS :: lunch meat | deli meat | cold cut
Bologna :: bologna
Lamb, chop :: lamb chop
Lamb, NS as to cut :: lamb
Gyro sandwich :: gyro
Fish, NFS :: fish | white fish | fish fillet
Fish, NS as to type, fried :: fried fish
Fish, NS as to type, baked or broiled :: baked fish | broiled fish
Fish, salmon, NFS :: salmon | salmon fillet
Fish, salmon, baked or broiled :: baked salmon | broiled salmon | roasted salmon
Fish, salmon, grilled :: grilled salmon
Fish, salmon, canned, with bones :: canned salmon | can of salmon | canned salmon with bones | tinned salmon | canned pink salmon | salmon canned
Fish, salmon, canned, without bones :: boneless canned salmon | canned salmon without bones | canned boneless salmon | skinless boneless canned salmon | salmon pouch
Fish, salmon, smoked :: smoked salmon | lox
Fish, salmon cake or patty :: salmon patty | salmon cake | salmon burger
Fish, sardines, canned :: sardine | canned sardine | sardine in oil | sardine in water
Fish, anchovy :: anchovy
Fish, tuna, NFS :: tuna | tuna steak
Fish, tuna, canned :: canned tuna | can of tuna | tuna fish | tuna in water | chunk light tuna
Tuna salad, made with mayonnaise :: tuna salad | tuna with mayo | tuna and mayo
Tuna salad sandwich on white :: tuna sandwich | tuna salad sandwich | tuna fish sandwich
Tuna salad sandwich on wheat :: tuna sandwich on wheat | tuna salad sandwich on wheat | tuna sandwich on whole wheat | tuna salad on wheat
Tuna salad sandwich on white, with cheese :: tuna melt
Tuna noodle casserole with cream or white sauce :: tuna casserole | tuna noodle casserole
Fish, cod, NFS :: cod
Fish, tilapia, NFS :: tilapia
Fish, trout, NFS :: trout | rainbow trout
Fish, haddock, NFS :: haddock
Fish, halibut :: halibut
Fish, stick :: fish stick
Fish sandwich, NFS :: fish sandwich
Fish sandwich, fried, from fast food, with cheese :: filet o fish
Shrimp, NFS :: shrimp | cooked shrimp | prawn
Shrimp, fried :: fried shrimp
Shrimp cocktail :: shrimp cocktail
Scallops, baked or broiled :: scallop
Crab, canned :: canned crab
Crab, cake :: crab cake
Soybean curd :: tofu | firm tofu | extra firm tofu | soft tofu | silken tofu | bean curd | baked tofu
Tofu, calcium-set, regular :: calcium set tofu | calcium-set tofu | calcium sulfate tofu | tofu with calcium sulfate | tofu made with calcium sulfate | calcium tofu
Tofu, calcium-set, firm :: firm calcium set tofu | firm calcium-set tofu | extra firm calcium set tofu | firm tofu with calcium sulfate | firm calcium sulfate tofu
Tofu, calcium-set, firm, made with calcium sulfate and nigari :: tofu with calcium sulfate and nigari | calcium sulfate and nigari tofu
Soybean curd, deep fried :: fried tofu
Edamame, cooked :: edamame | shelled edamame
Hummus, plain :: hummus | plain hummus | humus
Beans, NFS :: bean
Black beans, NFS :: black bean
Pinto beans, NFS :: pinto bean
Kidney beans, NFS :: kidney bean
White beans, NFS :: white bean | navy bean | cannellini bean | great northern bean
Lima beans, NFS :: lima bean
Chickpeas, NFS :: chickpea | garbanzo bean | garbanzo
Lentils, NFS :: lentil | cooked lentil
Baked beans :: baked bean
Refried beans :: refried bean
Falafel :: falafel
Almonds, NFS :: almond | raw almond | roasted almond
Walnuts, excluding honey roasted :: walnut
Cashews, NFS :: cashew
Pecans, NFS :: pecan
Peanuts, NFS :: peanut | roasted peanut
Pistachio nuts, NFS :: pistachio
Mixed nuts, NFS :: mixed nut | nut
Hazelnuts :: hazelnut
Macadamia nuts :: macadamia | macadamia nut
Brazil nuts :: brazil nut
Pine nuts :: pine nut
Pumpkin seeds, NFS :: pumpkin seed | pepita
Sunflower seeds, NFS :: sunflower seed
Chia seeds :: chia seed | chia
Flax seeds :: flax seed | flaxseed | ground flax | ground flaxseed | flax | flax meal
Sesame seeds, hulled :: sesame seed | sesame seeds | hulled sesame seeds | white sesame seeds
Sesame seeds, whole, unhulled :: whole sesame seeds | unhulled sesame seeds | black sesame seeds | natural sesame seeds | brown sesame seeds
Tahini :: tahini | sesame butter
Trail mix, NFS :: trail mix
Peanut butter :: peanut butter | crunchy peanut butter | creamy peanut butter | natural peanut butter | pb
Almond butter :: almond butter
Peanut butter sandwich, NFS :: peanut butter sandwich
Peanut butter and jelly sandwich, NFS :: peanut butter and jelly sandwich | pbj | pb and j | pb and j sandwich | pbj sandwich | peanut butter and jelly | pb and jelly
Bread, NS as to major flour :: bread | sliced bread | sandwich bread
Bread, NS as to major flour, toasted :: toast | toasted bread
Bread, white :: white bread
Bread, white, toasted :: white toast
Bread, whole wheat :: whole wheat bread | wheat bread | brown bread | whole grain bread
Bread, whole wheat, toasted :: whole wheat toast | wheat toast | whole grain toast
Bread, multigrain :: multigrain bread | seven grain bread
Bread, multigrain, toasted :: multigrain toast
Bread, sour dough :: sourdough | sourdough bread
Bread, sour dough, toasted :: sourdough toast
Bread, rye :: rye bread | rye
Bread, rye, toasted :: rye toast
Bread, raisin :: raisin bread | cinnamon raisin bread
Bread, raisin, toasted :: raisin toast | cinnamon raisin toast
Bread, French or Vienna :: french bread | baguette
Bread, Italian, Grecian, Armenian :: italian bread | ciabatta
Bread, pita :: pita | pita bread
Bread, naan :: naan | naan bread
Garlic bread, NFS :: garlic bread
Bread, zucchini :: zucchini bread
Cornbread, prepared from mix :: cornbread | corn bread
Roll, NS as to major flour :: roll | dinner roll | bread roll | bun
Croissant :: croissant
Bagel :: bagel | plain bagel | toasted bagel
Bagel, whole wheat :: whole wheat bagel
Bagel, multigrain :: everything bagel
Muffin, English :: english muffin | toasted english muffin
Biscuit, NFS :: biscuit
Biscuit with gravy :: biscuit and gravy | biscuits and gravy | biscuit with gravy
Tortilla, NFS :: tortilla
Tortilla, corn :: corn tortilla
Tortilla, flour :: flour tortilla
Muffin, NFS :: muffin
Muffin, fruit :: blueberry muffin | fruit muffin | banana muffin
Muffin, wheat bran :: bran muffin
Muffin, chocolate chip :: chocolate chip muffin
Pancakes, NFS :: pancake
Pancakes, fruit :: blueberry pancake
Waffle, NFS :: waffle
French toast, NFS :: french toast
Crepe, NFS :: crepe
Doughnut, NFS :: donut | doughnut | glazed donut | glazed doughnut
Doughnut, chocolate :: chocolate donut | chocolate doughnut
Doughnut, custard-filled :: boston cream donut | cream filled donut
Doughnut, jelly :: jelly donut | jelly doughnut
Roll, sweet, cinnamon bun, frosted :: cinnamon roll | cinnamon bun
Breakfast pastry, NFS :: danish | pastry | breakfast pastry
Scone :: scone
Coffee cake, crumb or quick-bread type :: coffee cake | crumb cake
Cake or cupcake, NFS :: cake | cupcake | birthday cake
Cake or cupcake, chocolate with chocolate icing, bakery :: chocolate cake | chocolate cupcake
Cake or cupcake, carrot :: carrot cake
Cheesecake, plain :: cheesecake | cheese cake
Cookie, NFS :: cookie
Cookie, chocolate chip :: chocolate chip cookie
Cookie, oatmeal :: oatmeal cookie | oatmeal raisin cookie
Cookie, chocolate sandwich :: oreo | oreo cookie
Graham crackers :: graham cracker
Cookie, brownie, NS as to icing :: brownie
Pie, NFS :: pie
Pie, apple :: apple pie
Pie, pumpkin :: pumpkin pie
Pie, pecan :: pecan pie
Cereal, ready-to-eat, NFS :: cereal | cold cereal | breakfast cereal | bowl of cereal
Cereal, O's, plain :: cheerio | plain cheerio | oat cereal
Cereal, O's, honey nut :: honey nut cheerio
Cereal, corn flakes, plain :: corn flake | cornflake
Cereal, corn flakes, flavored :: frosted flake
Cereal, rice crispy, plain :: rice krispy | rice krispie | rice crispy
Cereal, bran flakes, flavored :: raisin bran
Cereal, bran flakes, plain :: bran flake
Cereal, shredded wheat, plain :: shredded wheat
Cereal, shredded wheat, flavored :: frosted mini wheat | mini wheat | frosted shredded wheat
Cereal, granola :: granola
Cereal, cinnamon toast :: cinnamon toast crunch
Cereal, K's, plain :: special k | special k cereal
Cereal, rice squares :: rice chex
Cereal, corn squares :: corn chex
Cereal, oat bunches :: honey bunches of oat | honey bunch of oat
Cereal, fruit rings :: fruit loop | froot loop
Cereal, frosted oats with marshmallows :: lucky charm
Oatmeal, NFS :: oatmeal | oat | cooked oatmeal | porridge | bowl of oatmeal | hot oatmeal
Oatmeal, regular or quick, made with milk, no added fat :: oatmeal made with milk | oatmeal cooked in milk | oatmeal cooked with milk
Oatmeal, regular or quick, made with water, no added fat :: oatmeal made with water | oatmeal cooked in water
Oatmeal, instant, plain, made with water, no added fat :: instant oatmeal
Oatmeal, instant, maple flavored, no added fat :: maple oatmeal | maple brown sugar oatmeal | maple and brown sugar oatmeal
Cream of wheat, NFS :: cream of wheat | farina
Grits, NFS :: grit
Grits, with cheese, NS as to fat :: cheese grit | cheesy grit
Cereal or Granola bar, NFS :: granola bar | cereal bar | snack bar
Cereal or granola bar (General Mills Nature Valley Crunchy Granola Bar) :: nature valley bar | nature valley granola bar | nature valley crunchy bar | nature valley
Cereal or granola bar (Kellogg's Nutri-Grain Cereal Bar) :: nutri grain bar | nutrigrain bar
Nutrition bar or meal replacement bar, NFS :: nutrition bar | energy bar | protein bar | meal replacement bar
Nutritional powder mix, protein, NFS :: protein powder
Nutritional powder mix, whey based, NFS :: whey protein | whey protein powder | whey powder | whey
Nutritional drink or shake, high protein, ready-to-drink, NFS :: protein shake | protein drink | chocolate protein shake | vanilla protein shake | protein chocolate shake | strawberry protein shake
Nutritional drink or shake, ready-to-drink, NFS :: nutrition shake | meal replacement shake | nutritional drink | nutrition drink
Rice, cooked, NFS :: rice | cooked rice | steamed rice
Rice, white, cooked, NS as to fat :: white rice | jasmine rice | basmati rice
Rice, brown, cooked, NS as to fat :: brown rice
Rice, fried, NFS :: fried rice
Rice, fried, with chicken :: chicken fried rice
Quinoa, NS as to fat :: quinoa | cooked quinoa
Couscous, plain, cooked :: couscous
Barley :: barley
Pasta, cooked :: pasta | spaghetti | noodle | plain pasta | cooked pasta | penne | macaroni | linguine | fettuccine | rigatoni | rotini | angel hair pasta | bow tie pasta | farfalle | ziti | egg noodle pasta | plain spaghetti
Pasta, whole grain, cooked :: whole wheat pasta | whole grain pasta | whole wheat spaghetti
Noodles, cooked :: egg noodle
Pasta with tomato-based sauce, home recipe :: pasta with sauce | spaghetti with sauce | pasta with tomato sauce | pasta with marinara | spaghetti and sauce | spaghetti with tomato sauce | spaghetti with marinara | pasta and sauce
Pasta with tomato-based sauce and meat, home recipe :: spaghetti with meat sauce | spaghetti and meat sauce | pasta with meat sauce | spaghetti and meatball | spaghetti and meatballs | spaghetti with meatball | spaghetti bolognese | pasta bolognese
Pasta with cream sauce, home recipe :: pasta alfredo | fettuccine alfredo | fettucini alfredo
Pasta with cream sauce and poultry, home recipe :: chicken alfredo | chicken fettuccine alfredo | fettuccine alfredo with chicken | pasta alfredo with chicken | alfredo with chicken
Macaroni or noodles with cheese :: mac and cheese | macaroni and cheese | mac n cheese | mac cheese
Macaroni or noodles with cheese, made from packaged mix :: boxed mac and cheese | kraft mac and cheese | kraft macaroni and cheese
Lasagna with meat :: lasagna | meat lasagna | lasagna with meat | beef lasagna
Lasagna, meatless :: cheese lasagna | vegetarian lasagna | veggie lasagna
Lasagna, meatless, with vegetables :: vegetable lasagna | spinach lasagna
Ravioli, cheese-filled, with tomato sauce :: cheese ravioli | cheese ravioli with sauce
Ravioli, NS as to filling, with tomato sauce :: ravioli
Tortellini, cheese-filled, no sauce :: tortellini | cheese tortellini
Macaroni or pasta salad, made with mayonnaise :: macaroni salad | pasta salad
Pizza, cheese, from restaurant or fast food, NS as to type of crust :: pizza | cheese pizza | plain pizza | slice of pizza
Pizza with pepperoni, from restaurant or fast food, NS as to type of crust :: pepperoni pizza
Pizza with meat other than pepperoni, from restaurant or fast food, NS as to type of crust :: sausage pizza | meat lovers pizza
Pizza, cheese, with vegetables, from restaurant or fast food, medium crust :: veggie pizza | vegetable pizza | mushroom pizza
Pizza, cheese, from frozen, thin crust :: frozen pizza | frozen cheese pizza
Calzone, with meat and cheese :: calzone
Taco, NFS :: taco
Taco, corn tortilla, chicken, cheese :: chicken taco
Taco, fish :: fish taco
Burrito, NFS :: burrito
Burrito, chicken, cheese :: chicken burrito
Burrito, beef, cheese :: beef burrito | steak burrito
Burrito, with beans, cheese :: bean and cheese burrito | bean burrito
Burrito bowl, NFS :: burrito bowl
Burrito bowl, chicken :: chicken burrito bowl | chipotle chicken bowl | chipotle bowl
Quesadilla, NFS :: quesadilla | cheese quesadilla
Quesadilla, chicken :: chicken quesadilla
Enchilada, NFS :: enchilada
Enchilada, chicken :: chicken enchilada
Enchilada, no meat :: cheese enchilada
Nachos, NFS :: nachos | nacho
Nachos, cheese only :: nachos with cheese | cheese nachos
Fajita, NFS :: fajita
Fajita, chicken :: chicken fajita
Tamale, NFS :: tamale
Guacamole, NFS :: guacamole | guac
Salsa, NFS :: salsa | pico de gallo
Cheese dip with chili pepper :: queso | queso dip
Sushi, NFS :: sushi | sushi roll
Sushi roll, California :: california roll
Pad Thai, NFS :: pad thai
Lo mein, NFS :: lo mein
Lo mein, with chicken :: chicken lo mein
Egg roll, with beef and/or pork :: egg roll
Egg roll, meatless :: spring roll
Wonton, dumpling or pot sticker, fried :: dumpling | potsticker | pot sticker
Soup, NFS :: soup | bowl of soup
Soup, chicken noodle :: chicken noodle soup | chicken soup with noodle
Soup, chicken noodle, canned :: canned chicken noodle soup
Soup, chicken :: chicken soup
Soup, tomato :: tomato soup
Soup, cream of tomato :: cream of tomato soup | creamy tomato soup | tomato bisque | tomato soup made with milk | tomato soup with milk
Soup, vegetable :: vegetable soup | veggie soup
Soup, minestrone :: minestrone | minestrone soup
Soup, lentil :: lentil soup
Soup, split pea :: split pea soup | pea soup
Soup, bean :: bean soup | black bean soup
Soup, New England clam chowder :: clam chowder | new england clam chowder
Soup, broccoli cheese :: broccoli cheddar soup | broccoli cheese soup | broccoli and cheese soup
Soup, French onion :: french onion soup
Soup, potato :: potato soup | baked potato soup | loaded potato soup
Soup, cream of mushroom :: mushroom soup | cream of mushroom soup
Soup, miso or tofu :: miso soup
Soup, wonton :: wonton soup
Soup, ramen noodles, water added :: ramen | ramen noodle | instant ramen | ramen noodle soup
Soup, tortilla :: tortilla soup | chicken tortilla soup
Soup, broth :: broth | chicken broth | beef broth
Soup, beef :: beef soup
Chili, NFS :: chili | bowl of chili
Chili with meat and beans :: chili with bean | beef chili | chili con carne
Chili, vegetarian :: vegetarian chili | veggie chili | bean chili
Chili with chicken :: chicken chili
Chili, white :: white chili | white chicken chili
Stew, beef :: beef stew
Stew, NFS :: stew
Stew, chicken :: chicken stew
Pot pie, chicken :: chicken pot pie | pot pie | turkey pot pie
Shepherd's pie :: shepherds pie | shepherd pie | cottage pie
Stuffed pepper, with rice and meat :: stuffed pepper | stuffed bell pepper
Eggplant parmesan casserole, regular :: eggplant parmesan | eggplant parm
Sandwich, NFS :: sandwich
Cheese sandwich, NFS :: cheese sandwich
Grilled cheese sandwich, NFS :: grilled cheese | grilled cheese sandwich
Bacon, lettuce, tomato sandwich on white :: blt | blt sandwich | bacon lettuce and tomato sandwich | bacon lettuce tomato sandwich
Roast beef sandwich on white :: roast beef sandwich
Meatball sandwich or sub :: meatball sub
Cheese steak sandwich or sub on white :: philly cheesesteak | cheesesteak | philly cheese steak | cheese steak
Reuben sandwich :: reuben | reuben sandwich
Egg salad sandwich on white :: egg salad sandwich
Egg sandwich on white bread :: egg sandwich | fried egg sandwich
Sloppy joe sandwich, on white bun :: sloppy joe
Lettuce, raw :: lettuce | iceberg lettuce
Romaine lettuce, raw :: romaine | romaine lettuce
Mixed salad greens, raw :: mixed green | spring mix | salad green
Lettuce, salad with assorted vegetables including tomatoes and/or carrots, no dressing :: salad | green salad | garden salad | side salad | house salad | tossed salad | mixed green salad
Caesar salad, with romaine, no dressing :: caesar salad no dressing
Coleslaw :: coleslaw | cole slaw | slaw
Potato salad with egg, made with mayonnaise :: potato salad
Bean salad, yellow and/or green string beans :: three bean salad
Fruit salad, fresh or raw, excluding citrus fruits, no dressing :: fruit salad | fruit cup | mixed fruit
Spinach, raw :: raw spinach | spinach leaf | baby spinach | fresh spinach
Spinach, NS as to form, cooked :: spinach | cooked spinach | sauteed spinach | steamed spinach
Spinach, creamed :: creamed spinach
Kale, raw :: raw kale | fresh kale
Kale, cooked :: kale | cooked kale | sauteed kale | steamed kale | boiled kale | frozen kale | kale cooked
Collards, NS as to form, cooked :: collard | collard green | cooked collard | cooked collard green
Turrnip greens, NS as to form, cooked :: turnip green
Mustard greens, NS as to form, cooked :: mustard green
Cabbage, Chinese, cooked, no added fat :: bok choy | cooked bok choy | pak choi
Broccoli, NS as to form, cooked :: broccoli | cooked broccoli | steamed broccoli | roasted broccoli
Broccoli, raw :: raw broccoli
Cauliflower, NS as to form, cooked :: cauliflower | roasted cauliflower
Brussels sprouts, NS as to form, cooked :: brussels sprout | brussel sprout | roasted brussels sprout
Carrots, NS as to form, cooked :: cooked carrot | roasted carrot | glazed carrot
Carrots, raw :: carrot | raw carrot | carrot stick | baby carrot
Celery, raw :: celery | celery stick
Cucumber, raw :: cucumber
Tomatoes, raw :: tomato | sliced tomato | fresh tomato | cherry tomato | grape tomato
Onions, raw :: onion | raw onion
Peppers, raw, NFS :: bell pepper | red pepper | green pepper | raw pepper | pepper strip
Mushrooms, NS as to form, cooked :: cooked mushroom | sauteed mushroom | mushroom
Mushrooms, raw :: raw mushroom
Green beans, NS as to form, cooked :: green bean | string bean | cooked green bean
Green bean casserole :: green bean casserole
Green peas, NS as to form, cooked :: pea | green pea | cooked pea
Corn, NS as to form, cooked :: corn | corn on the cob | sweet corn | ear of corn
Asparagus, NS as to form, cooked :: asparagus | roasted asparagus
Summer squash, yellow or green, NS as to form, cooked :: squash | yellow squash | zucchini
Winter squash, cooked, no added fat :: butternut squash | acorn squash | winter squash
Cabbage, green, cooked, no added fat :: cooked cabbage
Cabbage, green, raw :: cabbage | raw cabbage
Beets, NS as to form, cooked :: beet
Eggplant, cooked, no added fat :: eggplant
Classic mixed vegetables, NS as to form, cooked :: mixed vegetable | mixed veggie | vegetable | veggie | cooked vegetable | steamed vegetable
Potato, NFS :: potato
Potato, baked, NFS :: baked potato | jacket potato
Potato, mashed, NFS :: mashed potato
Potato, boiled, NFS :: boiled potato
Potato, roasted, NFS :: roasted potato | roast potato
Potato, french fries, NFS :: french fry | fry | fries | french fries
Potato, scalloped, NFS :: scalloped potato | au gratin potato
Potato, hash brown, NFS :: hash brown | hashbrown
Potato tots, NFS :: tater tot
Sweet potato, NFS :: sweet potato | yam
Sweet potato, baked, NS as to fat :: baked sweet potato | roasted sweet potato
Sweet potato fries, NFS :: sweet potato fry | sweet potato fries
Potato chips, NFS :: chip | potato chip | crisps
Tortilla chips, plain :: tortilla chip | corn chip
Fried onion rings :: onion ring
Crackers, NFS :: cracker
Crackers, saltine :: saltine | saltine cracker
Crackers, butter (Ritz) :: ritz | ritz cracker
Crackers, cheese :: cheez it | goldfish | goldfish cracker | cheese cracker
Popcorn, NFS :: popcorn
Pretzels, NFS :: pretzel
Rice cake :: rice cake
Banana, raw :: banana
Apple, raw :: apple
Applesauce, regular :: applesauce | apple sauce
Orange, raw :: orange | navel orange
Clementine, raw :: clementine | cutie | mandarin | mandarin orange
Grapes, raw :: grape | red grape | green grape
Strawberries, raw :: strawberry | fresh strawberry
Blueberries, raw :: blueberry | fresh blueberry
Raspberries, raw :: raspberry
Blackberries, raw :: blackberry
Berries, NFS :: berry | mixed berry
Fruit, NFS :: fruit
Peach, raw :: peach
Pear, raw :: pear
Plum, raw :: plum
Mango, raw :: mango
Pineapple, raw :: pineapple
Watermelon, raw :: watermelon
Cantaloupe, raw :: cantaloupe
Kiwi fruit, raw :: kiwi
Cherries, raw :: cherry
Grapefruit, raw :: grapefruit
Avocado, raw :: avocado
Fig, dried :: fig | dried fig
Fig, raw :: fresh fig
Prune, dried :: prune | dried prune
Raisins :: raisin
Cranberries, dried :: dried cranberry | craisin
Date :: date
Olives, NFS :: olive
Pickles, NFS :: pickle | dill pickle
Orange juice, 100%, NFS :: orange juice | oj | o j | juice orange
Orange juice, 100%, with calcium added, canned, bottled or in a carton :: calcium fortified orange juice | orange juice with calcium | orange juice with added calcium | fortified orange juice | oj with calcium | calcium orange juice | calcium fortified oj
Orange juice, 100%,  freshly squeezed :: fresh squeezed orange juice | freshly squeezed orange juice | fresh orange juice
Apple juice, 100% :: apple juice
Cranberry juice drink, with high vitamin C :: cranberry juice
Grape juice, 100% :: grape juice
Prune juice, 100% :: prune juice
Lemonade, fruit juice drink :: lemonade
Fruit smoothie, NFS :: smoothie | fruit smoothie | strawberry smoothie | berry smoothie | strawberry banana smoothie
Fruit smoothie, with whole fruit and dairy :: smoothie with milk | smoothie with yogurt | yogurt smoothie
Coffee, brewed :: coffee | black coffee | brewed coffee | hot coffee | decaf coffee | decaf | cup of joe
Iced Coffee, brewed :: iced coffee | cold brew | ice coffee
Coffee, espresso :: espresso
Coffee, Latte :: latte | caffe latte | cafe latte
Coffee, Latte, nonfat :: skim latte | nonfat latte | skinny latte
Coffee, Latte, with non-dairy milk :: oat milk latte | almond milk latte | soy latte | soy milk latte
Coffee, Latte, flavored :: vanilla latte | pumpkin spice latte | caramel latte
Coffee, Iced Latte :: iced latte
Coffee, Cappuccino :: cappuccino
Coffee, Cafe Mocha :: mocha | cafe mocha
Frozen coffee drink :: frappuccino | frappe
Tea, hot, leaf, black :: tea | black tea | hot tea | cup of tea
Tea, hot, leaf, green :: green tea
Tea, hot, herbal :: herbal tea
Tea, iced, brewed, black, unsweetened :: iced tea | unsweetened iced tea | ice tea
Tea, iced, brewed, black, pre-sweetened with sugar :: sweet tea | sweetened iced tea
Tea, hot, with milk :: chai | chai latte | chai tea latte
Soft drink, cola :: coke | cola | pepsi
Soft drink, NFS :: soda | pop | soft drink
Soft drink, cola, diet :: diet coke | diet pepsi | diet soda
Soft drink, ginger ale :: ginger ale
Water, NFS :: water | ice water | glass of water | sparkling water | seltzer
Beer :: beer | guinness | stout | lager | ale | ipa | pilsner
Beer, light :: light beer
Wine, red :: red wine | wine
Wine, white :: white wine
Sports drink, NFS :: sports drink | gatorade
Sugar, NFS :: sugar
Honey :: honey
Jam or jelly, NFS :: jam | jelly | strawberry jam | grape jelly | preserves
Syrup, NFS :: syrup | maple syrup | pancake syrup
Mayonnaise, regular :: mayonnaise | mayo
Mustard :: mustard
Ketchup :: ketchup | catsup
Gravy, NFS :: gravy
Olive oil :: olive oil
Soy sauce :: soy sauce
Alfredo sauce :: alfredo sauce
Spaghetti sauce :: marinara | marinara sauce | tomato sauce | spaghetti sauce | pasta sauce
Ranch dressing :: ranch | ranch dressing
Creamy Italian dressing :: italian dressing
Salad dressing, NFS, for salads :: salad dressing | dressing | vinaigrette
Caesar dressing :: caesar dressing
Chocolate candy, other, NFS :: chocolate | chocolate bar | candy bar
Chocolate candy :: milk chocolate | milk chocolate bar
Dark chocolate candy :: dark chocolate
Candy, NFS :: candy
Gelatin dessert :: jello
Popsicle, NFS :: popsicle
Bread stuffing :: stuffing
Hash, NS as to type of meat :: hash
Corned beef hash :: corned beef hash
Soybeans, cooked :: soybean | cooked soybean
Chicken or turkey caesar garden salad, chicken and/or turkey, lettuce, tomato, cheese, no dressing :: chicken caesar salad
Chicken or turkey garden salad, chicken and/or turkey, tomato and/or carrots, other vegetables, no dressing :: grilled chicken salad | salad with chicken | chicken garden salad | salad with grilled chicken
Molasses :: molasses
Queso Fresco :: queso fresco
Cheese dip with chili pepper :: queso | queso dip | chili con queso
Beans and white rice :: rice and bean | red bean and rice | bean and rice
Lobster :: lobster | lobster tail
`;
  root.FC_NAMES = NAMES;
  if (typeof module !== 'undefined') module.exports = NAMES;
})(typeof window !== 'undefined' ? window : globalThis);
