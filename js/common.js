/* ==========================================================
   TJ's Budget Plate: shared code for plan.html and review.html
   Storage keys, lookups, helpers, targets, meal totals and the
   shopping-list math. Load after data/*.js and before page scripts.
   ========================================================== */

const PROFILE_KEY = "tjbp-profile";
const PLAN_KEY = "tjbp-plan";
const CHECK_KEY = "tjbp-checked";
const PREFS_KEY = "tjbp-prefs"; // ratings and planning mode, set on review.html

const PRODUCTS = Object.fromEntries(TJ_PRODUCTS.map((p) => [p.sku, p]));
const MEALS = Object.fromEntries(TJ_MEALS.map((m) => [m.id, m]));

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const SLOT_LABEL = { breakfast: "Breakfast", lunch: "Lunch", dinner: "Dinner", snack: "Snack" };

// How each day's calories are split across meals, by meals per day
const SLOT_SPLIT = {
  2: { lunch: 0.45, dinner: 0.55 },
  3: { breakfast: 0.25, lunch: 0.35, dinner: 0.4 },
  4: { breakfast: 0.25, lunch: 0.3, dinner: 0.35, snack: 0.1 },
};

// Profile diet choices → product diet flags
const DIET_FLAG = {
  vegetarian: "vegetarian",
  vegan: "vegan",
  pescatarian: "pescatarian",
  "gluten-free": "glutenFree",
  "dairy-free": "dairyFree",
  "nut-free": "nutFree",
};

const AISLE_ORDER = ["Produce", "Protein", "Dairy & Eggs", "Bakery", "Pantry", "Sauces & Dips", "Freezer"];

/* ---------- Small helpers ---------- */
const $ = (id) => document.getElementById(id);
const money = (n) => `$${n.toFixed(2)}`;
const round = (n) => Math.round(n);

function loadJSON(key) {
  try {
    return JSON.parse(localStorage.getItem(key));
  } catch {
    return null;
  }
}

function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* Storage full or blocked: the page still works, it just won't remember */
  }
}

// Turns 1.5 into "1½", 0.25 into "¼"
function niceAmount(n) {
  const whole = Math.floor(n);
  const frac = Math.round((n - whole) * 4) / 4;
  const symbol = { 0: "", 0.25: "¼", 0.5: "½", 0.75: "¾", 1: "" }[frac];
  const total = frac === 1 ? whole + 1 : whole;
  return `${total || (symbol ? "" : "0")}${symbol}`;
}

// Small seeded random number generator, so a plan stays the same after a refresh
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function shuffle(list, random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Ratings (1–5 stars) and planning mode from the Reviews page
const PREFS = Object.assign({ ratings: {}, mode: "balanced", updatedAt: null }, loadJSON(PREFS_KEY) || {});
const ratingOf = (mealId) => PREFS.ratings[mealId] || 0;


/* ---------- Targets ---------- */
function calcTargets(profile) {
  // Mifflin-St Jeor resting calories
  const bmr =
    10 * profile.weightKg + 6.25 * profile.heightCm - 5 * profile.age + (profile.sex === "male" ? 5 : -161);
  const maintenance = bmr * profile.activity;

  const adjust = { lose: -500, maintain: 0, gain: 300 }[profile.goal] ?? 0;
  const floor = profile.sex === "male" ? 1500 : 1200;
  const cal = Math.round(Math.max(maintenance + adjust, floor) / 10) * 10;

  const proteinPerKg = { lose: 1.6, maintain: 1.2, gain: 1.8 }[profile.goal] ?? 1.2;
  const protein = round(profile.weightKg * proteinPerKg);
  const fat = round((cal * 0.3) / 9);
  const carbs = Math.max(0, round((cal - protein * 4 - fat * 9) / 4));

  return { maintenance: round(maintenance), adjust, cal, protein, fat, carbs, floored: maintenance + adjust < floor };
}

/* ---------- Meal totals ---------- */
// Nutrition and cost for one person at a given portion scale
function mealTotals(meal, scale = 1) {
  const totals = { cal: 0, protein: 0, carbs: 0, fat: 0, cost: 0 };
  meal.items.forEach(([sku, servings]) => {
    const p = PRODUCTS[sku];
    const qty = servings * scale;
    totals.cal += p.cal * qty;
    totals.protein += p.protein * qty;
    totals.carbs += p.carbs * qty;
    totals.fat += p.fat * qty;
    totals.cost += (p.price / p.servingsPerPkg) * qty;
  });
  return totals;
}

/* ---------- Shopping list from a week ---------- */
function buildShoppingList(week, people) {
  const needed = {}; // sku → servings needed
  week.flat().forEach(({ mealId, scale }) => {
    if (!mealId) return;
    MEALS[mealId].items.forEach(([sku, servings]) => {
      needed[sku] = (needed[sku] || 0) + servings * scale * people;
    });
  });

  const items = Object.entries(needed).map(([sku, servings]) => {
    const p = PRODUCTS[sku];
    // Small tolerance so 12.02 servings of a 12-serving pack doesn't buy two
    const packages = Math.max(1, Math.ceil(servings / p.servingsPerPkg - 0.05));
    return { sku, product: p, servings, packages, cost: packages * p.price };
  });

  const total = items.reduce((sum, item) => sum + item.cost, 0);
  return { items, total };
}
