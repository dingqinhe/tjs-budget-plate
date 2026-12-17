# Features: TJ's Budget Plate

✅ = finished  ⬜ = planned

## Site-wide

- ✅ **Design system with CSS variables.** Colors (cream background, deep green primary, tomato-red accent), fonts (Fraunces for headings, Inter for body), spacing, corner radius, and shadows are all set once in `:root` in `css/styles.css`, so every page shares one look.
- ✅ **Mobile-first responsive layout.** The base styles target phones. `@media (min-width: 600px)` and `(min-width: 900px)` add multi-column CSS Grid layouts and turn the header into a Flexbox row.
- ✅ **Header and navigation.** A sticky header with the plate logo and links to Profile, My Plan, and Reviews. The current page is marked with `aria-current="page"` and shown as a green pill.
- ✅ **Accessible controls.** Includes a skip link, real `<label>`s for every input, visible focus rings, `aria-live` error messages, and support for reduced-motion settings. Custom radio buttons and checkboxes keep the native inputs, so they still work with a keyboard and screen reader.
- ✅ **Footer.** Credits the project and notes that it is not affiliated with Trader Joe's and that calorie targets are only a general guide.

## Page 1: Profile and budget (`index.html`)

- ✅ **Hero section.** Explains in three steps what the site does (profile → budget → plan).
- ✅ **About you.** First name (optional), age, and sex. Age and sex feed the calorie formula on the plan page.
- ✅ **Height and weight with a unit toggle.** A segmented ft/lb ↔ cm/kg switch shows the matching height inputs and changes the weight unit label. Values are converted to cm and kg before saving.
- ✅ **Activity and goal.** Four activity cards store the standard activity multipliers (1.2–1.725). Three goal options: lose, maintain, or build muscle.
- ✅ **Weekly budget.** The slider and number box stay in sync. Also asks for household size and meals per day.
- ✅ **Live budget hint.** Works out the dollars per meal per person as the user types. Turns tomato-red with a tip when the budget is tight (under about $2.50 a meal).
- ✅ **Food preferences.** Diet chips (vegetarian, vegan, gluten-free, dairy-free, nut-free, pescatarian), weeknight cooking time, and foods to avoid.
- ✅ **Store ZIP code.** Optional. Used later for the map of nearby stores.
- ✅ **Validation.** Checks age, sex, height, weight, activity, budget, and ZIP format, then shows a plain-English message beside each problem. Invalid fields get `aria-invalid`, and the page scrolls to the first error.
- ✅ **Save to localStorage and redirect.** On submit the profile is saved as JSON under the `tjbp-profile` key, and the browser opens `plan.html`.
- ✅ **Remember last answers.** On return visits the form refills itself from `localStorage`. "Clear answers" resets the form and deletes the saved profile.

## Page 2: My Plan (`plan.html`)

- ✅ **Real product data.** `data/products.js` holds 43 Trader Joe's staples from TJ Catalog (snapshot Oct 10, 2026). Each has a price, size, serving size, servings per package, calories, protein, carbs, fat, allergens, and diet flags. Diet flags are conservative: an item is only marked gluten-free, dairy-free, or nut-free when its label data supports it.
- ✅ **Meal combos.** `data/meals.js` defines 26 meals as lists of `[product, servings]`, with the meal slots each fits (breakfast, lunch, dinner, snack), cooking minutes, and a tip.
- ✅ **Calorie target.** Mifflin-St Jeor resting calories × the activity multiplier from the profile, then −500 kcal to lose, +300 to gain. It never goes below 1,200 (female) or 1,500 (male).
- ✅ **Macro targets.** Protein per kg of body weight (1.2 maintain, 1.6 lose, 1.8 gain), 30% of calories from fat, and the rest from carbs. Shown as bars sized by each one's share of calories.
- ✅ **Diet, allergy, and time filtering.** Meals are dropped if any ingredient fails a chosen diet or matches a "foods you don't eat" word. Meals at or under the user's weeknight cooking time are preferred.
- ✅ **Portion scaling.** Each meal is scaled from ½× to 3× (in quarter steps) to match its share of the day's calories (for example, 25% breakfast, 35% lunch, 40% dinner).
- ✅ **Budget-fit planner.** Builds weekly "rotations" (a few meals per slot that repeat, so ingredients get reused), tries 150 random rotations at each variety level from 4 meals per slot down to 1, and keeps the plan that fits the budget and lands closest to the calorie target. If nothing fits, it shows the cheapest plan and says how far over it is.
- ✅ **Summary cards.** Daily calories with an explanation, macro bars, and a budget meter that turns red when over budget.
- ✅ **Day tabs.** Mon–Sun tabs built as an accessible tab list (arrow keys, Home, and End all work). Each day shows meal cards with the slot, price share, cooking time, portion size, calories/protein/carbs/fat, ingredients with label serving sizes, a cooking tip, and diet badges, plus a day total row.
- ✅ **Shopping list.** Adds up servings across the week, rounds up to whole packages, and groups items by aisle (Produce, Protein, Dairy & Eggs, Bakery, Pantry, Sauces & Dips, Freezer) with package count, unit price, allergens, and line total. Shows the estimated total at the register.
- ✅ **Saved checkboxes.** Checked items are saved under `tjbp-checked` in localStorage, with an "x of y in your cart" counter and an "Uncheck all" button.
- ✅ **Saved plan and Shuffle.** The plan is saved under `tjbp-plan` and reused until the profile changes. "Shuffle meals" builds a new budget-fit week.
- ✅ **Print plan & list.** Print-only CSS hides the navigation, buttons, tabs, and map, prints all 7 days in compact cards, and keeps the shopping list on its own pages.
- ✅ **Ratings in the planner.** Meals rated 4–5 stars on the Reviews page go to the front of the rotation, and meals rated 1–2 stars are left out. The planning mode (balanced / cheapest / most protein) decides which budget-fitting week wins. A changed rating or mode rebuilds the plan. Each meal card shows your rating or a "Rate this meal" link.
- ✅ **Nearest-store finder.** `data/stores.js` lists all 62 NY and NJ Trader Joe's from the official store locator. A ZIP code is turned into coordinates by Zippopotam.us (free, no API key), or "Use my location" uses the browser's location. Distances come from the haversine formula, and the 3 closest stores show as cards with distance, address, hours, phone, Directions, and a store page link. "Make this my store" is remembered and moves the Google Map embed to that store. ZIP codes far from NY/NJ, or that can't be looked up, fall back to a Google search map.
- ✅ **Empty state.** If there's no saved profile, the page shows a prompt that links back to the form.

## Page 3: Reviews (`review.html`)

- ✅ **Plan assistant (rule-based chat).** It matches what you type against keyword rules and updates your profile or preferences: "make it cheaper", "more protein", "quicker meals" (lowers the cooking time one step), "no ___" (adds to foods to avoid and says how many meals that removes), "allow ___", diets ("make it vegetarian", "no dairy" → dairy-free), "shuffle", "what's in my plan?" (calories, cost vs. budget, most frequent meals), and "reset". Quick-request chips send common messages in one click. Messages are added with `textContent`, so typed text is never treated as HTML.
- ✅ **Rate this week's meals.** Lists the meals in your current plan (or all meals if there's no plan) with 1–5 star buttons. Clicking a star saves it right away and shows what it will do ("We'll suggest it more often" or "We'll stop suggesting it"). Clicking the same star again clears it. `review.html?meal=id` (from the plan page) highlights that meal.
- ✅ **Write a review.** Pick a recipe (this week's meals listed first), stars, a comment of up to 400 characters with a live counter, and an optional name. Reviews are saved in localStorage (`tjbp-reviews`) and also count as a rating for the planner. Each review can be deleted.
- ✅ **Share a review.** Share packs the review into a URL-safe Base64 link (`review.html?shared=…`). It uses the phone's share sheet when available, otherwise it copies the link. Opening the link shows a "A friend shared a recipe with you" card with the ingredients, calories, protein, cost, time, the review, and an "Add to my favorites" button. Shared text is escaped before it's shown.
- ✅ **Toast messages.** A small pop-up confirms saved ratings, posted reviews, and copied links.
