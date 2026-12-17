/* ==========================================================
   TJ's Budget Plate: My Plan page (plan.html)
   1. Reads the saved profile from localStorage
   2. Works out daily calorie and macro targets (Mifflin-St Jeor)
   3. Picks a week of meals that fit the diet, cooking time and budget
   4. Renders day tabs, meal cards and a shopping list
   Data: data/products.js (TJ_PRODUCTS) and data/meals.js (TJ_MEALS)
   Shared helpers (storage, targets, totals, shopping list): js/common.js
   ========================================================== */

/* ==========================================================
   1. Meals: filtering and portions
      (targets, totals and the shopping list live in js/common.js)
   ========================================================== */
function mealFitsProfile(meal, profile) {
  const flags = (profile.diet || []).map((d) => DIET_FLAG[d]).filter(Boolean);
  const avoid = profile.avoid || [];

  return meal.items.every(([sku]) => {
    const product = PRODUCTS[sku];
    const okDiet = flags.every((flag) => product.diet[flag]);
    const text = `${product.name} ${meal.name}`.toLowerCase();
    const okAvoid = avoid.every((word) => !text.includes(word));
    return okDiet && okAvoid;
  });
}

function mealsForSlot(slot, profile) {
  const fits = TJ_MEALS.filter((m) => m.slots.includes(slot) && mealFitsProfile(m, profile));
  // Meals rated 1–2 stars on the Reviews page are left out (unless nothing else is left)
  const liked = fits.filter((m) => ratingOf(m.id) === 0 || ratingOf(m.id) > 2);
  const pool = liked.length ? liked : fits;
  const quick = pool.filter((m) => m.minutes <= profile.cookTime);
  // Prefer quick meals, but keep variety if there are too few
  return quick.length >= 3 ? quick : pool;
}

// Scale a meal toward the calorie target for its slot (½× to 3×, in quarter steps)
function portionScale(meal, slotCalories) {
  const base = mealTotals(meal).cal;
  const raw = Math.min(3, Math.max(0.5, slotCalories / base));
  return Math.round(raw * 4) / 4;
}

/* ==========================================================
   2. Building the week
   We pick a small "rotation" of meals for each slot (for example 3 breakfasts
   that repeat through the week), because reusing ingredients is what keeps a
   grocery bill low. We try many random rotations, starting with the most
   variety, and keep the one that fits the budget and hits the calorie target best.
   ========================================================== */
function weekFromRotation(rotation, slots, split, targets) {
  return DAY_NAMES.map((_, d) =>
    slots.map((slot) => {
      const picks = rotation[slot];
      if (!picks.length) return { slot, mealId: null, scale: 1 };
      let meal = picks[d % picks.length];
      // Don't serve the same meal for lunch and dinner on one day
      const lunchPicks = rotation.lunch || [];
      if (slot === "dinner" && picks.length > 1 && lunchPicks.length && lunchPicks[d % lunchPicks.length].id === meal.id) {
        meal = picks[(d + 1) % picks.length];
      }
      return { slot, mealId: meal.id, scale: portionScale(meal, targets.cal * split[slot]) };
    })
  );
}

// How far each day's calories land from the target, added up over the week
function calorieError(week, targets) {
  return week.reduce((sum, day) => {
    const cal = day.reduce((c, e) => c + (e.mealId ? mealTotals(MEALS[e.mealId], e.scale).cal : 0), 0);
    return sum + Math.abs(cal - targets.cal);
  }, 0);
}

function weekProtein(week) {
  return week.flat().reduce((sum, e) => sum + (e.mealId ? mealTotals(MEALS[e.mealId], e.scale).protein : 0), 0);
}

function buildWeek(profile, targets, seed) {
  const random = seededRandom(seed);
  const split = SLOT_SPLIT[profile.mealsPerDay] || SLOT_SPLIT[3];
  const slots = Object.keys(split);
  const pools = Object.fromEntries(slots.map((slot) => [slot, mealsForSlot(slot, profile)]));

  let cheapest = null;

  // Most variety first: 4 different meals per slot, then 3, 2, 1
  for (const variety of [4, 3, 2, 1]) {
    const fits = [];
    for (let attempt = 0; attempt < 150; attempt++) {
      const rotation = Object.fromEntries(
        // Favorites (4–5 stars) go to the front so they make it into the rotation
        slots.map((slot) => [
          slot,
          shuffle(pools[slot], random)
            .sort((a, b) => (ratingOf(b.id) >= 4) - (ratingOf(a.id) >= 4))
            .slice(0, variety),
        ])
      );
      const week = weekFromRotation(rotation, slots, split, targets);
      const cost = buildShoppingList(week, profile.people).total;
      const candidate = { week, cost, error: calorieError(week, targets), protein: weekProtein(week) };

      if (!cheapest || cost < cheapest.cost) cheapest = candidate;
      if (cost <= profile.budget) fits.push(candidate);
    }
    if (fits.length) {
      // Of the plans that fit, pick by the mode chosen on the Reviews page:
      // cheapest bill, most protein, or (default) closest to the calorie target
      if (PREFS.mode === "cheapest") fits.sort((a, b) => a.cost - b.cost);
      else if (PREFS.mode === "protein") fits.sort((a, b) => b.protein - a.protein);
      else fits.sort((a, b) => a.error - b.error);
      return fits[0].week;
    }
  }
  // Nothing fits: return the cheapest plan we found (the page explains the gap)
  return cheapest.week;
}

/* ==========================================================
   3. Rendering
   ========================================================== */
function dietBadges(meal) {
  const all = (flag) => meal.items.every(([sku]) => PRODUCTS[sku].diet[flag]);
  const badges = [];
  if (all("vegan")) badges.push("Vegan");
  else if (all("vegetarian")) badges.push("Vegetarian");
  if (all("glutenFree")) badges.push("Gluten-free");
  return badges;
}

function renderSummary(profile, targets, listTotal) {
  const name = profile.name ? `${profile.name}, here's` : "Here's";
  $("plan-title").textContent = `${name} your week`;

  const people = profile.people > 1 ? `${profile.people} people` : "1 person";
  const meals = { 2: "2 meals a day", 3: "3 meals a day", 4: "3 meals + a snack" }[profile.mealsPerDay];
  const diet = profile.diet?.length ? `, ${profile.diet.join(", ")}` : "";
  $("plan-sub").textContent = `Planned for ${people}, ${meals}${diet}. Built from real Trader Joe's prices and nutrition labels.`;

  // Calories
  $("cal-target").textContent = targets.cal.toLocaleString();
  const goalText = {
    lose: "We took off 500 kcal to aim for about 1 lb a week.",
    maintain: "That's your estimated maintenance level.",
    gain: "We added 300 kcal to support muscle gain.",
  }[profile.goal];
  $("cal-note").textContent = targets.floored
    ? `Maintenance is about ${targets.maintenance.toLocaleString()} kcal. We kept you at a safe minimum.`
    : `Maintenance is about ${targets.maintenance.toLocaleString()} kcal. ${goalText}`;

  // Macros as bars (share of calories)
  const macros = [
    { key: "Protein", grams: targets.protein, kcal: targets.protein * 4, cls: "m-protein" },
    { key: "Carbs", grams: targets.carbs, kcal: targets.carbs * 4, cls: "m-carbs" },
    { key: "Fat", grams: targets.fat, kcal: targets.fat * 9, cls: "m-fat" },
  ];
  $("macro-list").innerHTML = macros
    .map(
      (m) => `<li class="${m.cls}">
        <span class="macro-name">${m.key}</span>
        <span class="macro-bar"><span style="width:${round((m.kcal / targets.cal) * 100)}%"></span></span>
        <span class="macro-grams">${m.grams} g</span>
      </li>`
    )
    .join("");

  // Budget
  const share = listTotal / profile.budget;
  $("spend-total").textContent = money(listTotal);
  $("budget-total").textContent = money(profile.budget);
  $("budget-fill").style.width = `${Math.min(share, 1) * 100}%`;
  const meter = $("budget-meter");
  meter.setAttribute("aria-valuemax", profile.budget);
  meter.setAttribute("aria-valuenow", listTotal.toFixed(2));
  const card = meter.closest(".stat-card");
  card.classList.toggle("is-over", share > 1);
  $("budget-note").textContent =
    share > 1
      ? `About ${money(listTotal - profile.budget)} over. This is the cheapest week we could build for your needs. Try a higher budget or fewer meals a day.`
      : `${money(profile.budget - listTotal)} left over for coffee, fruit or a TJ's treat.`;
}

function renderWeek(week, profile, targets) {
  const tabs = $("day-tabs");
  const panels = $("day-panels");
  tabs.innerHTML = "";
  panels.innerHTML = "";

  week.forEach((day, d) => {
    // Tab button
    const tab = document.createElement("button");
    tab.type = "button";
    tab.className = "day-tab";
    tab.id = `tab-${d}`;
    tab.setAttribute("role", "tab");
    tab.setAttribute("aria-controls", `panel-${d}`);
    tab.setAttribute("aria-selected", d === 0 ? "true" : "false");
    tab.tabIndex = d === 0 ? 0 : -1;
    tab.innerHTML = `<span class="day-short">${DAY_NAMES[d].slice(0, 3)}</span><span class="day-long">${DAY_NAMES[d]}</span>`;
    tabs.appendChild(tab);

    // Panel with meal cards
    const totals = { cal: 0, protein: 0, carbs: 0, fat: 0, cost: 0 };
    const cards = day
      .map(({ slot, mealId, scale }) => {
        if (!mealId) {
          return `<article class="meal-card meal-empty"><span class="slot-pill">${SLOT_LABEL[slot]}</span>
            <p>No ${SLOT_LABEL[slot].toLowerCase()} in our list fits all your diet choices yet.</p></article>`;
        }
        const meal = MEALS[mealId];
        const t = mealTotals(meal, scale);
        Object.keys(totals).forEach((k) => (totals[k] += t[k]));

        const items = meal.items
          .map(([sku, servings]) => {
            const p = PRODUCTS[sku];
            return `<li><span class="qty">${niceAmount(servings * scale)} ×</span> ${p.name} <span class="serving">(${p.serving})</span></li>`;
          })
          .join("");

        const badges = dietBadges(meal).map((b) => `<span class="badge">${b}</span>`).join("");
        const portion = scale !== 1 ? ` · ${scale}× portion` : "";
        const time = meal.minutes ? `${meal.minutes} min` : "No cooking";

        return `<article class="meal-card">
          <header class="meal-head">
            <span class="slot-pill slot-${slot}">${SLOT_LABEL[slot]}</span>
            <span class="meal-price" title="Your share of the package prices">${money(t.cost * profile.people)}</span>
          </header>
          <h3 class="meal-name">${meal.name}</h3>
          <p class="meal-meta">${time}${portion}${profile.people > 1 ? ` · for ${profile.people}` : ""}</p>
          <dl class="meal-macros">
            <div><dt>Calories</dt><dd>${round(t.cal)}</dd></div>
            <div><dt>Protein</dt><dd>${round(t.protein)}g</dd></div>
            <div><dt>Carbs</dt><dd>${round(t.carbs)}g</dd></div>
            <div><dt>Fat</dt><dd>${round(t.fat)}g</dd></div>
          </dl>
          <ul class="meal-items">${items}</ul>
          ${meal.tip ? `<p class="meal-tip">${meal.tip}</p>` : ""}
          ${badges ? `<div class="badges">${badges}</div>` : ""}
          <a class="rate-link no-print" href="review.html?meal=${meal.id}">
            ${ratingOf(meal.id) ? `Your rating: ${"★".repeat(ratingOf(meal.id))}${"☆".repeat(5 - ratingOf(meal.id))}` : "Rate this meal"}
          </a>
        </article>`;
      })
      .join("");

    const diff = round(totals.cal - targets.cal);
    const diffText = Math.abs(diff) <= 100 ? "right on target" : diff > 0 ? `${diff} over target` : `${-diff} under target`;

    const panel = document.createElement("section");
    panel.className = "day-panel";
    panel.id = `panel-${d}`;
    panel.setAttribute("role", "tabpanel");
    panel.setAttribute("aria-labelledby", `tab-${d}`);
    panel.hidden = d !== 0;
    panel.innerHTML = `
      <h3 class="print-only day-heading">${DAY_NAMES[d]}</h3>
      <div class="meal-grid">${cards}</div>
      <p class="day-total">
        <span><strong>${round(totals.cal).toLocaleString()}</strong> kcal (${diffText})</span>
        <span><strong>${round(totals.protein)}g</strong> protein</span>
        <span><strong>${money(totals.cost * profile.people)}</strong> for the day</span>
      </p>`;
    panels.appendChild(panel);
  });

  setupTabs();
}

function setupTabs() {
  const tabs = [...document.querySelectorAll(".day-tab")];

  const select = (index) => {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.tabIndex = active ? 0 : -1;
      $(`panel-${i}`).hidden = !active;
    });
    tabs[index].focus();
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => select(i));
    // Arrow keys move between days, as expected for a tab list
    tab.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") select((i + 1) % tabs.length);
      if (e.key === "ArrowLeft") select((i - 1 + tabs.length) % tabs.length);
      if (e.key === "Home") select(0);
      if (e.key === "End") select(tabs.length - 1);
    });
  });
}

function renderShoppingList(list) {
  const checked = new Set(loadJSON(CHECK_KEY) || []);
  const groups = {};
  list.items.forEach((item) => (groups[item.product.aisle] ||= []).push(item));

  $("shopping-list").innerHTML = AISLE_ORDER.filter((aisle) => groups[aisle])
    .map((aisle) => {
      const rows = groups[aisle]
        .sort((a, b) => a.product.name.localeCompare(b.product.name))
        .map(
          ({ sku, product, packages, cost }) => `
          <li class="list-item">
            <input type="checkbox" id="chk-${sku}" data-sku="${sku}" ${checked.has(sku) ? "checked" : ""}>
            <label for="chk-${sku}">
              <span class="item-name">${product.name}</span>
              <span class="item-detail">${packages} × ${product.size} · ${money(product.price)} each${product.allergens ? ` · Contains ${product.allergens.toLowerCase()}` : ""}</span>
            </label>
            <span class="item-cost">${money(cost)}</span>
          </li>`
        )
        .join("");
      return `<div class="aisle-card"><h3 class="aisle-title">${aisle}</h3><ul class="aisle-list">${rows}</ul></div>`;
    })
    .join("");

  $("list-total").textContent = money(list.total);
  updateListCount();
}

function updateListCount() {
  const boxes = [...document.querySelectorAll("#shopping-list input[type=checkbox]")];
  const done = boxes.filter((b) => b.checked).length;
  $("list-count").textContent = `${done} of ${boxes.length}`;
}

/* ==========================================================
   4. Start-up and events
   ========================================================== */
function makePlan(profile, targets, seed) {
  const week = buildWeek(profile, targets, seed);
  const plan = { seed, profileSavedAt: profile.savedAt, prefsUpdatedAt: PREFS.updatedAt, week, createdAt: new Date().toISOString() };
  saveJSON(PLAN_KEY, plan);
  return plan;
}

function render(profile, targets, plan) {
  const list = buildShoppingList(plan.week, profile.people);
  renderSummary(profile, targets, list.total);
  renderWeek(plan.week, profile, targets);
  renderShoppingList(list);
}

function init() {
  const profile = loadJSON(PROFILE_KEY);
  if (!profile) {
    $("empty-state").hidden = false;
    return;
  }
  $("plan-content").hidden = false;

  const targets = calcTargets(profile);

  // Reuse the saved plan unless the profile changed since it was made
  let plan = loadJSON(PLAN_KEY);
  const stillValid =
    plan &&
    plan.profileSavedAt === profile.savedAt &&
    plan.prefsUpdatedAt === PREFS.updatedAt &&
    plan.week.flat().every((e) => !e.mealId || MEALS[e.mealId]);
  if (!stillValid) {
    localStorage.removeItem(CHECK_KEY); // a new plan means a new list, so start with nothing checked
    plan = makePlan(profile, targets, Date.now() % 100000);
  }

  render(profile, targets, plan);

  $("shuffle-btn").addEventListener("click", () => {
    localStorage.removeItem(CHECK_KEY); // new meals, new list
    plan = makePlan(profile, targets, Math.floor(Math.random() * 100000));
    render(profile, targets, plan);
  });

  $("print-btn").addEventListener("click", () => window.print());

  $("shopping-list").addEventListener("change", (e) => {
    if (e.target.type !== "checkbox") return;
    const checked = [...document.querySelectorAll("#shopping-list input:checked")].map((b) => b.dataset.sku);
    saveJSON(CHECK_KEY, checked);
    updateListCount();
  });

  $("clear-checks").addEventListener("click", () => {
    document.querySelectorAll("#shopping-list input:checked").forEach((b) => (b.checked = false));
    saveJSON(CHECK_KEY, []);
    updateListCount();
  });
}

init();
