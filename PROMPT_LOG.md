# Prompt Log: TJ's Budget Plate

This file records every prompt given during the project, along with a short summary of the results.

---

## Prompt 1: Project rules and Step 1 (setup + profile form)

**Prompt:**

> Rules for this whole project:
> 1. Create a PROMPT_LOG.md file and after every prompt I give you, update that file with the prompt text and a brief explanation of what we achieved.
> 2. Create a FEATURES.md file. Every time we finish a component, update that file with a checkmark and a brief description of how it works.
> 3. At the end I will ask for a professional README.md with a Getting Started section, full feature list, and project summary.
>
> Project: "TJ's Budget Plate", a 3-page responsive website (HTML, CSS Grid + Flexbox, vanilla JavaScript, no frameworks) that builds a weekly Trader Joe's grocery plan from a user's budget and body profile.
>
> Pages: index.html (profile + budget form), plan.html (calorie targets, meal combos with price/calories/macros per meal, grouped shopping list with checkboxes saved in localStorage, print button with print-only CSS, embedded Google Map of nearby Trader Joe's), review.html (meal reviews + a rule-based chat assistant that adjusts suggestions).
>
> Style: warm grocery-market feel. Cream background, deep green primary, tomato-red accent, defined as CSS variables. Headings in Fraunces, body in Inter (Google Fonts). Mobile-first.
>
> Step 1 only: set up the folder structure (css/, js/, data/, images/), create the three log files, and build index.html with the full form and its styling. Save the form answers to localStorage and send the user to plan.html on submit. Don't build the other pages yet.

**What we achieved:**

- Created the folder structure: `css/`, `js/`, `data/`, `images/`.
- Created `PROMPT_LOG.md`, `FEATURES.md`, and a starter `README.md`.
- Built `index.html` with a sticky header and navigation, a hero section that explains the 3 steps, and a 6-part profile form (about you, height and weight, activity and goal, weekly budget, food preferences, store ZIP code).
- Wrote `css/styles.css`, a mobile-first stylesheet that defines every color, font, and spacing value as a CSS variable. It uses Flexbox for rows and controls, and CSS Grid for the form layout. The layout grows to 2 columns at 600px and adds a two-column form at 900px.
- Wrote `js/form.js` to switch between ft/lb and cm/kg, keep the budget slider and number box in sync, show a live per-meal budget hint, validate the form with friendly error messages, save the profile to `localStorage`, refill the form on later visits, and go to `plan.html` on submit.
- Added an SVG plate logo (`images/favicon.svg`).

---

## Prompt 2: Build the My Plan page with real Trader Joe's data

**Prompt:**

> perfect let's start with the second page for my plan, use the data from this website https://tjcatalog.com/?category=Bakery

**What we achieved:**

- Looked at TJ Catalog (an independent catalog of 2,000+ Trader Joe's products) and picked **43 budget-friendly staples** across every aisle (oats, eggs, beans, tofu, rice, pasta, frozen meals, veggies, sauces). For each one we saved the real price, package size, serving size, servings per package, and the calories, protein, carbs, and fat from its nutrition label (catalog snapshot: Oct 10, 2026). The data is in `data/products.js`.
- Wrote **26 meal combos** in `data/meals.js` (breakfasts, lunches, dinners, snacks). Each one lists which products it uses and how many servings, plus cooking time and a cooking tip.
- Built `plan.html` and `js/plan.js`:
  - Reads the saved profile and calculates **daily calories** (Mifflin-St Jeor formula × activity level, adjusted for the goal) and **protein / carb / fat targets**.
  - Filters meals by diet choices, foods to avoid, and cooking time.
  - **Scales each meal's portions** so every day lands close to the calorie target.
  - **Fits the week to the budget** by testing many different meal rotations, from most variety to least, and keeping the one that fits the budget and lands closest to the calorie target.
  - Shows a **summary** (calories, macro bars, budget meter), **day tabs** (Mon–Sun) with meal cards (price, calories, macros, ingredients, tips, diet badges), and a **shopping list grouped by aisle** with checkboxes saved in `localStorage`.
  - Adds a **Shuffle meals** button, a **Print** button with print-only CSS (all 7 days plus the list in about 4 pages), and an **embedded Google Map** of Trader Joe's near the user's ZIP code.
- Tested it with four different profiles (default, vegan + gluten-free, very tight budget, and a 2-person vegetarian household). Fixed what the tests turned up: added a gluten-free vegan breakfast and a tofu burrito bowl, let portions scale up to 3× for high calorie targets, and replaced the first budget method with the rotation search.

---

## Prompt 3: Does the list follow the budget? How should the store finder work?

**Prompt:**

> does the shopping list will change everytime when I change the budget. For Find your Trader Joe's part, how could we import the google map and users could share zipcode and match the close shop

**What we achieved:**

- Confirmed that saving the profile again (with a new budget, or any other change) rebuilds the plan and shopping list on `plan.html`.
- Fixed a small bug: checkmarks from the old shopping list used to carry over to the new one. They are now cleared whenever a new plan is built.
- Compared three ways to build a "nearest store" finder (the keyless Google Maps embed, our own store list with a ZIP-to-coordinates lookup, or the Google Maps JavaScript API) before building it.

---

## Prompt 4: Store finder (option 2) and the Reviews page

**Prompt:**

> Build option 2 and finish review.html, keep that page simple just the place you could update the recommendation the website provide and you could share your though about the reciep and share it to other people using the website

**What we achieved:**

- **Store data.** Collected all 62 Trader Joe's stores in New York and New Jersey (name, address, phone, daily hours, exact map coordinates, store page link) from the official Trader Joe's store locator and saved them in `data/stores.js`.
- **Nearest-store finder** (`js/store-finder.js` on `plan.html`):
  - Type a ZIP code, which the free Zippopotam.us API (no key needed) turns into map coordinates, or click "Use my location" to use the browser's location.
  - The haversine formula measures the distance to every store, and the 3 closest show as cards with distance, address, hours, phone, Directions, and a store page link.
  - "Make this my store" highlights the card and moves the Google Map to that store.
  - ZIP codes far from NY/NJ, or that can't be looked up, fall back to a Google search map.
- **Shared code.** Moved storage keys, helpers, calorie targets, meal totals, and shopping-list math into `js/common.js`, so `plan.js` and `review.js` use the same code.
- **Reviews page** (`review.html` + `js/review.js`), kept to three simple parts:
  1. **Update my recommendations:** a rule-based plan assistant with quick-request chips. It understands "make it cheaper", "more protein", "quicker meals", "no ___", "make it vegetarian/vegan/gluten-free…", "allow ___", "shuffle", "what's in my plan?", and "reset". Each change updates the profile or planning preferences, so the next plan is rebuilt.
  2. **Rate this week's meals:** 1–5 stars per meal. Meals rated 4–5 stars move to the front of the rotation, and meals rated 1–2 stars are left out. Ratings show on the plan page's meal cards with a "Rate this meal" link.
  3. **Share your thoughts on a recipe:** write a review (recipe, stars, comment, optional name), saved in the browser. **Share** packs the review into a link (`review.html?shared=…`). On phones it opens the share sheet, and on computers it copies the link. Opening the link shows the recipe card with the review and an "Add to my favorites" button. Review text is escaped, so a shared link can't inject HTML.
- **Planner updates.** `plan.js` now reads ratings and a planning mode (balanced / cheapest / most protein) and rebuilds the week when they change.
- **Testing.** Used a test browser with a stand-in ZIP lookup to check the ZIP search, a far-away ZIP, an invalid ZIP, the location button, every assistant command, ratings removing a disliked meal from the plan, posting and sharing a review, and opening the shared link.

---

## Prompt 5: Publishing on GitHub Pages

**Prompt:**

> walk me through putting it on GitHub Pages

**What we achieved:**

- Wrote step-by-step instructions for putting the project in a public GitHub repository (by uploading in the browser, no command line needed), turning on GitHub Pages from the `main` branch, and checking the live site. This covers the "Published online" point and the GitHub bonus.
- Listed what to check on the live site that couldn't be tested offline: the Google Map, the ZIP lookup, "Use my location" (it needs the site's `https://` address), and opening a shared review link on another device.

---

## Prompt 6: Final README

**Prompt:**

> gibe me the final README.md.

**What we achieved:**

- Wrote the final `README.md`: project summary, a **Getting Started** section (using it online, running it on your own computer, and the **full feature list**), how the calorie math, budget planner, store finder, and share links work, a table of the localStorage keys, the tech stack, the project structure, data sources and credits, a checklist matching the course grading criteria, known limitations, and how the project was built.
- Added up-to-date screenshots of each page in `images/screenshots/` for the README.
