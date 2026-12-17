# 🍅 TJ's Budget Plate

**Eat well at Trader Joe's without blowing your budget.**

TJ's Budget Plate is a 3-page responsive website that turns a weekly grocery budget and a short body profile into a full week of Trader Joe's meals. It sets calorie and macro targets, scales portions to fit them, keeps the shopping list under budget, finds the closest store, and learns from your ratings. It uses real Trader Joe's prices and nutrition labels.

🔗 **Live site:** https://YOUR-USERNAME.github.io/tjs-budget-plate/
📁 **Repository:** https://github.com/YOUR-USERNAME/tjs-budget-plate

> Built for **Web Design, NYU (Fall 2026)** with HTML, CSS Grid and Flexbox, and vanilla JavaScript. No frameworks, no build step, no API keys.

![The My Plan page: calorie and macro targets, budget check, meal cards, shopping list and store finder](images/screenshots/plan-page.jpg)

---

## Table of contents

- [Project summary](#project-summary)
- [Getting Started](#getting-started)
- [Full feature list](#full-feature-list)
- [How it works](#how-it-works)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Data sources and credits](#data-sources-and-credits)
- [Course requirements checklist](#course-requirements-checklist)
- [Known limitations and next steps](#known-limitations-and-next-steps)
- [How this project was built](#how-this-project-was-built)

---

## Project summary

College students and anyone on a tight budget often have two problems at once: groceries cost too much, and meals don't match their nutrition goals. TJ's Budget Plate fixes both for one store that a lot of students already shop at.

| Page | What it does |
| --- | --- |
| **Profile** (`index.html`) | A friendly 6-part form: about you, height and weight, activity and goal, weekly budget, food preferences, and ZIP code. |
| **My Plan** (`plan.html`) | Daily calorie and macro targets, a 7-day meal plan with price, calories and macros for every meal, a shopping list grouped by aisle that you can check off, a print view, and a nearest-store finder. |
| **Reviews** (`review.html`) | A plan assistant that changes your recommendations, star ratings that steer future plans, and recipe reviews you can share with friends as a link. |

**Who it's for:** students and young adults who shop at Trader Joe's and want to eat on purpose without spending hours planning.

---

## Getting Started

### Use it online (recommended)

1. Open the **[live site](https://YOUR-USERNAME.github.io/tjs-budget-plate/)** on a phone or computer.
2. **Profile:** enter your age, sex, height, weight, activity level, goal, and weekly budget. Diet needs, foods you skip, cooking time, and ZIP code are optional. Click **Build my plan**.
3. **My Plan:** see your daily targets and budget check, flip through the Mon–Sun tabs, and check off the shopping list in the store. Use **Shuffle meals** for a new week or **Print plan & list** for paper.
4. **Find your Trader Joe's:** type a ZIP code or click **Use my location** to see the 3 closest stores.
5. **Reviews:** rate the meals you tried, tell the assistant things like *"make it cheaper"* or *"no tofu"*, and share a recipe review with a friend.

Everything you enter stays in **your own browser** (localStorage). There are no accounts and no server.

### Run it on your computer

```bash
# 1. Get the code
git clone https://github.com/YOUR-USERNAME/tjs-budget-plate.git
cd tjs-budget-plate

# 2a. Easiest: open index.html in your browser (double-click it)

# 2b. Better: serve it locally so every feature behaves like the live site
python3 -m http.server 8000
# then visit http://localhost:8000
```

- No install, packages, or API keys are needed.
- An internet connection is needed for Google Fonts, the Google Map, and the ZIP lookup.
- **Use my location** only works on `https://` or `localhost`, so use option 2b (or the live site) to test it.
- Share links only work for other people once the site is online.

### Full feature list

**Site-wide**
- ✅ Design system in CSS variables: cream background, deep green primary, tomato-red accent, Fraunces headings and Inter body text
- ✅ Mobile-first responsive layout with CSS Grid and Flexbox (breakpoints at 600, 900 and 1100 px)
- ✅ Sticky header with the current page highlighted
- ✅ Accessibility: skip link, real labels, visible focus rings, `aria-live` messages, keyboard-friendly custom controls, reduced-motion support
- ✅ Shared code in `js/common.js`, so every page uses the same math

**Profile page**
- ✅ 6-part form with segmented buttons, activity cards, and diet chips
- ✅ ft/lb ↔ cm/kg switch (values are saved in metric)
- ✅ Budget slider and number box that stay in sync, with a live "about $X per meal" hint that turns red when the budget is tight
- ✅ Plain-English validation that moves focus to the first problem
- ✅ Saves to localStorage, refills on return visits, and "Clear answers" resets everything

**My Plan page**
- ✅ Real data for 43 Trader Joe's staples and 26 meal combos
- ✅ Calorie target (Mifflin-St Jeor × activity, adjusted for the goal, with a safe minimum) and protein/carb/fat targets shown as bars
- ✅ Diet, foods-to-avoid, and cooking-time filters
- ✅ Portions scaled from ½× to 3× so each day lands close to the target
- ✅ Budget-fit planner that reuses ingredients and tests hundreds of possible weeks
- ✅ Budget meter that shows money left over, or how far over budget the plan is
- ✅ Accessible Mon–Sun tabs (arrow keys, Home and End) with detailed meal cards: price, macros, ingredients, a tip, diet badges, and your rating
- ✅ Shopping list grouped by aisle, rounded up to whole packages, with allergens and an estimated total at the register
- ✅ Checkboxes saved on your device, an "x of y in your cart" counter, and "Uncheck all"
- ✅ Shuffle meals, and a print view with all 7 days and the list on about 4 pages
- ✅ **Nearest-store finder:** ZIP code or your location → 3 closest of 62 NY and NJ stores with distance, hours, phone, Directions, and the store page. "Make this my store" is remembered and moves the Google Map to that store. ZIP codes outside NY and NJ fall back to a Google search map.

**Reviews page**
- ✅ Rule-based plan assistant with quick-request chips: cheaper, more protein, quicker meals, "no ___", "allow ___", diets, shuffle, "what's in my plan?", and reset
- ✅ 1–5 star ratings for this week's meals: 4–5 stars are suggested more often, 1–2 stars stop appearing
- ✅ Written reviews (recipe, stars, comment, optional name) with a character counter and delete
- ✅ **Share** turns a review into a link: the share sheet on phones, the clipboard on computers
- ✅ Opening a shared link shows the recipe card with an "Add to my favorites" button
- ✅ All shared and typed text is escaped, so links can't inject HTML

See **[FEATURES.md](FEATURES.md)** for a detailed description of how each component works.

---

## How it works

### 1. Calorie and macro targets
```
Resting calories (Mifflin-St Jeor) = 10 × kg + 6.25 × cm − 5 × age + (5 if male, −161 if female)
Daily target = resting calories × activity (1.2–1.725), then −500 kcal to lose or +300 kcal to gain
Minimum      = 1,200 kcal (female) / 1,500 kcal (male)
Protein      = 1.2 / 1.6 / 1.8 g per kg (maintain / lose / gain)
Fat          = 30% of calories, carbs = the rest
```

### 2. Building a week that fits the budget
Repeating a few meals is what keeps a grocery bill low, because the same packages get used up. So the planner:
1. Builds a pool of meals for each meal slot that fit your diet, the foods you skip, your cooking time, and your ratings.
2. Picks a small **rotation** for each slot (for example, 3 breakfasts that repeat Mon–Sun) and scales each meal's portion to that slot's share of your calories.
3. Prices the whole week the way a cashier would: total servings → whole packages → dollars.
4. Tries 150 random rotations at each variety level (4 → 3 → 2 → 1 meals per slot) and keeps the best plan that fits your budget. "Best" means closest to your calories by default, or the cheapest or highest-protein plan if you asked the assistant for that.

### 3. Finding the closest store
The ZIP code is turned into latitude and longitude with the free **Zippopotam.us** API, or the browser's location is used instead. The **haversine formula** then works out the straight-line distance to each store in `data/stores.js`, and the 3 nearest are shown.

### 4. Sharing without a server
A review is turned into JSON, then into URL-safe **Base64**, and put in the link: `review.html?shared=…`. The page that opens decodes it, checks the recipe exists, escapes the text, and shows the recipe card.

### What's saved in your browser

| localStorage key | Contents |
| --- | --- |
| `tjbp-profile` | Your form answers (with height and weight converted to cm and kg) |
| `tjbp-plan` | The current week, so refreshing the page keeps it |
| `tjbp-checked` | Shopping list items you checked off |
| `tjbp-prefs` | Star ratings and planning mode (balanced / cheapest / protein) |
| `tjbp-reviews` | Your written reviews |
| `tjbp-store`, `tjbp-store-zip` | Your chosen store and last ZIP searched |

---

## Tech stack

- **HTML5:** semantic sections, fieldsets, ARIA tabs, `role="log"` for the chat, `role="meter"` for the budget bar
- **CSS3:** custom properties, CSS Grid, Flexbox, `clamp()` for fluid type, multi-column layout for the shopping list, `:checked`-based custom controls, `@media print`, `prefers-reduced-motion`
- **Vanilla JavaScript (ES2020+):** no libraries. Uses localStorage, `fetch`, the Geolocation API, the Web Share API, the Clipboard API, and `TextEncoder` with Base64
- **External services (all free, no keys):** Google Fonts, the Google Maps embed, Zippopotam.us

---

## Project structure

```
tjs-budget-plate/
├── index.html            # Page 1: profile and budget form
├── plan.html             # Page 2: weekly plan, shopping list, store finder
├── review.html           # Page 3: plan assistant, ratings, shareable reviews
├── css/
│   └── styles.css        # One stylesheet: tokens, components, pages, breakpoints, print
├── js/
│   ├── form.js           # Profile form: units, budget hint, validation, saving
│   ├── common.js         # Shared: storage keys, helpers, targets, meal totals, shopping list
│   ├── plan.js           # Planner and plan page rendering
│   ├── store-finder.js   # ZIP and location lookup, haversine, store cards, map
│   └── review.js         # Assistant, ratings, reviews, share links
├── data/
│   ├── products.js       # 43 Trader Joe's products: price, size, servings, nutrition, diet flags
│   ├── meals.js          # 26 meal combos: [product, servings], slots, time, tips
│   └── stores.js         # 62 NY and NJ Trader Joe's stores: address, hours, coordinates
├── images/
│   ├── favicon.svg       # Plate logo
│   └── screenshots/      # Images used in this README
├── PROMPT_LOG.md         # Every prompt used to build the site and what it achieved
├── FEATURES.md           # Checklist of finished components and how they work
└── README.md             # You are here
```

---

## Data sources and credits

- **Product prices and nutrition:** [TJ Catalog](https://tjcatalog.com), an independent catalog of Trader Joe's products (snapshot Oct 10, 2026). Nutrition values are per serving, as printed on each label.
- **Store locations:** the official [Trader Joe's store locator](https://locations.traderjoes.com) (all New York and New Jersey stores, collected Dec 17, 2026).
- **ZIP code lookup:** [Zippopotam.us](https://zippopotam.us), a free and open-source postal code API.
- **Map:** Google Maps embed. **Fonts:** Fraunces and Inter from Google Fonts.

> **Disclaimer:** This is a student project and is **not affiliated with, endorsed by, or sponsored by Trader Joe's**. Prices change and vary by store. Diet flags are set conservatively, but always check the package for allergens. Calorie targets are a general guide, not medical advice.

---

## Course requirements checklist

| Criterion | How the site meets it |
| --- | --- |
| **Harmonious colors** (1 pt) | Three-color palette (cream, deep green, tomato red) plus neutrals, all set as CSS variables. Accents are used the same way across pages: green means chosen or done, tomato means action or warning. |
| **Layout and composition** (1 pt) | Card-based layout with a clear hero → summary → detail order on every page. Grid adapts from 1 to 2 to 3 columns, and wider items span rows when needed. |
| **Typography** (2 pts) | Fraunces (serif) for headings and numbers, Inter (sans-serif) for body and labels, a fluid `clamp()` scale, uppercase small labels, and tabular numbers for prices. |
| **Real, relevant content** (2 pts) | Real Trader Joe's prices and nutrition labels, real store addresses and hours, real calorie formulas, and practical cooking tips. |
| **Responsive design** (1 pt) | Mobile-first CSS tested at 390 px and 1280 px: tabs shorten to "Mon", cards stack, and buttons widen. |
| **Polished presentation** (1 pt) | Consistent components, helpful empty states and error messages, toast confirmations, and a print view. |
| **Clean, organized code** (1 pt) | Separate files for each job, shared logic in `common.js`, commented sections, descriptive names, and no inline styles or scripts in the HTML. |
| **Published online** (1 pt) | Hosted on GitHub Pages (link at the top). |
| **Bonus: GitHub** (+2%) | Full source and commit history in this repository. |

---

## Known limitations and next steps

- **Reviews stay on your device.** Without a server, reviews are shared by link instead of on a public wall. *Next step:* a free Firebase or Supabase database for a community review feed.
- **Store list covers NY and NJ.** Other ZIP codes fall back to a Google search map. *Next step:* add more states from the same official locator.
- **Prices are a snapshot** (Oct 2026). *Next step:* refresh `data/products.js` regularly from the catalog.
- **43 staples and 26 meals.** *Next step:* more meals, fresh produce with per-item prices, and a "swap this meal" button on each card.

---

## How this project was built

This site was built with an AI coding assistant, following three rules set at the start of the project:

1. **[PROMPT_LOG.md](PROMPT_LOG.md):** every prompt and a short summary of what it achieved
2. **[FEATURES.md](FEATURES.md):** a checkmark and short explanation for each finished component
3. **README.md:** this summary, written at the end

Every step was tested in a headless browser at desktop and phone sizes with several sample profiles (a $75 student budget, vegan + gluten-free, a $30 budget, and a 2-person vegetarian household).

---

**Author:** Chelsea Ding, NYU, Fall 2026
