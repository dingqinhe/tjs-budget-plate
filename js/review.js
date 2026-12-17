/* ==========================================================
   TJ's Budget Plate: Reviews page (review.html)
   1. Plan assistant: a rule-based chat that edits your profile and
      planning preferences (cheaper, more protein, foods to avoid…)
   2. Star ratings for this week's meals (they steer the next plan)
   3. Written reviews, saved in this browser, shareable as a link
   Shared helpers come from js/common.js.
   ========================================================== */

const REVIEWS_KEY = "tjbp-reviews";
const params = new URLSearchParams(window.location.search);

/* ---------- Helpers ---------- */
// Escape text before putting it into HTML (reviews can come from a shared link)
function escapeHTML(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
}

function starsText(n) {
  return "★".repeat(n) + "☆".repeat(5 - n);
}

function toast(message) {
  const el = $("toast");
  el.textContent = message;
  el.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (el.hidden = true), 2600);
}

function getProfile() {
  return loadJSON(PROFILE_KEY);
}

function saveProfile(profile) {
  profile.savedAt = new Date().toISOString(); // a new timestamp makes plan.html rebuild the week
  saveJSON(PROFILE_KEY, profile);
}

function savePrefs() {
  PREFS.updatedAt = new Date().toISOString();
  saveJSON(PREFS_KEY, PREFS);
}

// Meals in the saved plan, most frequent first
function planMeals() {
  const plan = loadJSON(PLAN_KEY);
  if (!plan) return [];
  const counts = {};
  plan.week.flat().forEach(({ mealId }) => mealId && (counts[mealId] = (counts[mealId] || 0) + 1));
  return Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([id, times]) => ({ meal: MEALS[id], times }))
    .filter((x) => x.meal);
}

/* ==========================================================
   1. Plan assistant
   ========================================================== */
const chatLog = $("chat-log");

function addMessage(who, text, withPlanLink = false) {
  const msg = document.createElement("div");
  msg.className = `chat-msg chat-${who}`;
  const bubble = document.createElement("p");
  bubble.textContent = text; // textContent, so typed text is never treated as HTML
  msg.appendChild(bubble);
  if (withPlanLink) {
    const link = document.createElement("a");
    link.href = "plan.html";
    link.className = "chat-link";
    link.textContent = "See my updated plan →";
    msg.appendChild(link);
  }
  chatLog.appendChild(msg);
  chatLog.scrollTop = chatLog.scrollHeight;
}

// Words that mean a diet rather than a single food
const DIET_WORDS = [
  { re: /\bvegan\b/, diet: "vegan" },
  { re: /\bvegetarian\b|\bno meat\b|\bwithout meat\b/, diet: "vegetarian" },
  { re: /\bpescatarian\b/, diet: "pescatarian" },
  { re: /gluten/, diet: "gluten-free" },
  { re: /dairy|lactose/, diet: "dairy-free" },
  { re: /\bnuts?\b|peanut/, diet: "nut-free" },
];

function reply(text) {
  const t = text.toLowerCase().trim();
  const profile = getProfile();

  if (!t) return;

  // Help / greetings
  if (/^(hi|hello|hey|help|\?)\b/.test(t)) {
    return addMessage(
      "bot",
      "I can make your plan cheaper, add more protein, switch to quicker meals, leave out foods (\"no tofu\"), follow a diet (\"make it vegetarian\"), or tell you what's in your plan. What would you like?"
    );
  }

  if (!profile) {
    return addMessage("bot", "I don't have your profile yet. Fill in the form on the Profile page first, then come back and I can adjust your plan.");
  }

  // What's in my plan?
  if (/what.*(plan|eat)|summary|how much|spend|my week/.test(t)) {
    const meals = planMeals();
    if (!meals.length) return addMessage("bot", "You don't have a plan yet. Open My Plan and I'll build one.", true);
    const plan = loadJSON(PLAN_KEY);
    const total = buildShoppingList(plan.week, profile.people).total;
    const targets = calcTargets(profile);
    const top = meals.slice(0, 3).map((m) => `${m.meal.name} (×${m.times})`).join(", ");
    const outdated = plan.profileSavedAt !== profile.savedAt || plan.prefsUpdatedAt !== PREFS.updatedAt;
    return addMessage(
      "bot",
      `Your week aims for ${targets.cal.toLocaleString()} kcal a day and costs about ${money(total)} of your ${money(profile.budget)} budget. You eat ${meals.length} different meals, most often ${top}.` +
        (outdated ? " Your latest changes will be applied when you open My Plan." : ""),
      true
    );
  }

  // Reset preferences
  if (/reset|start over|undo|clear/.test(t)) {
    PREFS.mode = "balanced";
    savePrefs();
    profile.avoid = [];
    saveProfile(profile);
    return addMessage("bot", "Done. I cleared your food exclusions and went back to balanced planning. Your star ratings are still saved.", true);
  }

  // Cheaper
  if (/cheap|budget|save|less money|spend less|afford/.test(t)) {
    PREFS.mode = "cheapest";
    savePrefs();
    return addMessage("bot", "Got it. From now on I'll pick the cheapest week that still meets your calories, even if it repeats meals more.", true);
  }

  // More protein
  if (/protein|muscle|gains/.test(t)) {
    PREFS.mode = "protein";
    savePrefs();
    return addMessage("bot", "Done. I'll choose the highest-protein week that fits your budget.", true);
  }

  // Balanced
  if (/balanced|normal|calorie/.test(t)) {
    PREFS.mode = "balanced";
    savePrefs();
    return addMessage("bot", "Back to balanced: the week that lands closest to your calorie target.", true);
  }

  // Quicker meals
  if (/quick|fast|faster|less time|no time|lazy|easy/.test(t)) {
    const steps = [30, 15, 5];
    const next = steps.find((s) => s < profile.cookTime);
    if (!next) return addMessage("bot", "You're already on heat-and-eat meals (under 5 minutes). That's as quick as it gets!");
    profile.cookTime = next;
    saveProfile(profile);
    return addMessage("bot", `Okay, I'll stick to meals that take about ${next} minutes or less on weeknights.`, true);
  }

  // Diets ("make it vegetarian", "no dairy", "I'm gluten-free")
  const diet = DIET_WORDS.find((d) => d.re.test(t));
  if (diet && !/\b(allow|bring back|ok with|i eat)\b/.test(t)) {
    profile.diet = [...new Set([...(profile.diet || []), diet.diet])];
    saveProfile(profile);
    return addMessage("bot", `Got it, your plan is now ${diet.diet}. I'll only use meals where every ingredient qualifies.`, true);
  }

  // Bring a food back ("I like tofu again", "allow eggs")
  const allow = t.match(/(?:allow|bring back|i like|i'm ok with|im ok with|ok with)\s+(.+)/);
  if (allow) {
    const word = allow[1].replace(/\b(again|now|please)\b/g, "").trim();
    profile.avoid = (profile.avoid || []).filter((w) => !word.includes(w) && !w.includes(word));
    saveProfile(profile);
    return addMessage("bot", `Okay, ${word} can show up in your meals again.`, true);
  }

  // Leave a food out ("no tofu", "I don't like eggs", "without rice")
  const avoid = t.match(/(?:no|without|don'?t like|do not like|hate|avoid|allergic to|not a fan of|skip)\s+(.+)/);
  if (avoid) {
    const words = avoid[1]
      .replace(/\b(anymore|please|thanks|in my plan|for me)\b/g, "")
      .split(/,|\band\b/)
      .map((w) => w.trim().replace(/s$/, "")) // "eggs" → "egg" matches more product names
      .filter((w) => w.length > 1);
    if (!words.length) return addMessage("bot", "Which food should I leave out?");

    profile.avoid = [...new Set([...(profile.avoid || []), ...words])];
    saveProfile(profile);

    const affected = TJ_MEALS.filter((m) =>
      words.some((w) => `${m.name} ${m.items.map(([sku]) => PRODUCTS[sku].name).join(" ")}`.toLowerCase().includes(w))
    );
    return addMessage(
      "bot",
      affected.length
        ? `No more ${words.join(" or ")}. That takes ${affected.length} meal${affected.length > 1 ? "s" : ""} out of the rotation, like ${affected[0].name}.`
        : `Noted. None of our current meals use ${words.join(" or ")}, so your plan stays the same, but I'll keep it off future suggestions.`,
      true
    );
  }

  // New meals
  if (/shuffle|new meals|different|swap|bored|change it up/.test(t)) {
    localStorage.removeItem(PLAN_KEY);
    return addMessage("bot", "Fresh week coming up. I'll build a new set of meals the next time you open your plan.", true);
  }

  addMessage("bot", "Sorry, I didn't catch that. Try \"make it cheaper\", \"more protein\", \"quicker meals\", \"no eggs\", or \"what's in my plan?\"");
}

function send(text) {
  if (!text.trim()) return;
  addMessage("user", text);
  // A short pause feels more like a conversation
  setTimeout(() => reply(text), 250);
}

$("chat-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const input = $("chat-input");
  send(input.value);
  input.value = "";
});

document.querySelectorAll(".chip-btn").forEach((chip) => chip.addEventListener("click", () => send(chip.dataset.say)));

function greet() {
  const profile = getProfile();
  const modeText = { balanced: "balanced (closest to your calorie target)", cheapest: "cheapest week", protein: "most protein" }[PREFS.mode];
  const avoid = profile?.avoid?.length ? ` You're avoiding: ${profile.avoid.join(", ")}.` : "";
  addMessage(
    "bot",
    profile
      ? `Hi${profile.name ? ` ${profile.name}` : ""}! Your plan is set to ${modeText}.${avoid} What should I change?`
      : "Hi! Fill in your profile first, then I can adjust your plan for you."
  );
}

/* ==========================================================
   2. Star ratings
   ========================================================== */
function starButtons(mealId, current) {
  return [1, 2, 3, 4, 5]
    .map(
      (n) => `<button type="button" class="star-btn${n <= current ? " is-on" : ""}" data-meal="${mealId}" data-stars="${n}"
        aria-label="${n} star${n > 1 ? "s" : ""}" aria-pressed="${n === current}">★</button>`
    )
    .join("");
}

function ratingNote(stars) {
  if (!stars) return "Not rated yet";
  if (stars >= 4) return "We'll suggest it more often";
  if (stars <= 2) return "We'll stop suggesting it";
  return "Thanks, noted";
}

function renderRatings() {
  const fromPlan = planMeals();
  const rows = fromPlan.length ? fromPlan : TJ_MEALS.map((meal) => ({ meal, times: 0 }));
  const focus = params.get("meal");

  $("rate-list").innerHTML =
    (fromPlan.length ? "" : `<li class="rate-empty">No plan yet, so here are all our meals. <a href="plan.html">Build my plan</a></li>`) +
    rows
      .map(({ meal, times }) => {
        const stars = ratingOf(meal.id);
        return `<li class="rate-row${meal.id === focus ? " is-focus" : ""}" id="rate-${meal.id}">
          <div class="rate-info">
            <span class="rate-name">${meal.name}</span>
            <span class="rate-meta">${times ? `${times}× this week · ` : ""}<span class="rate-note">${ratingNote(stars)}</span></span>
          </div>
          <div class="star-group" role="group" aria-label="Rate ${meal.name}">${starButtons(meal.id, stars)}</div>
        </li>`;
      })
      .join("");

  if (focus) $(`rate-${focus}`)?.scrollIntoView({ block: "center" });
}

$("rate-list").addEventListener("click", (e) => {
  const btn = e.target.closest(".star-btn");
  if (!btn) return;
  const { meal, stars } = btn.dataset;
  const value = Number(stars);
  // Clicking the same star again clears the rating
  if (ratingOf(meal) === value) delete PREFS.ratings[meal];
  else PREFS.ratings[meal] = value;
  savePrefs();

  const row = btn.closest(".rate-row");
  const now = ratingOf(meal);
  row.querySelector(".star-group").innerHTML = starButtons(meal, now);
  row.querySelector(".rate-note").textContent = ratingNote(now);
  row.querySelector(`[data-stars="${now || value}"]`)?.focus();
  toast(now ? `Saved: ${starsText(now)}. Your next plan will use it.` : "Rating cleared.");
});

/* ==========================================================
   3. Written reviews and sharing
   ========================================================== */
let reviewStars = 0;

function renderStarInput() {
  $("review-stars").innerHTML = [1, 2, 3, 4, 5]
    .map(
      (n) => `<button type="button" class="star-btn${n <= reviewStars ? " is-on" : ""}" data-stars="${n}"
        role="radio" aria-checked="${n === reviewStars}" aria-label="${n} star${n > 1 ? "s" : ""}">★</button>`
    )
    .join("");
}

$("review-stars").addEventListener("click", (e) => {
  const btn = e.target.closest(".star-btn");
  if (!btn) return;
  reviewStars = Number(btn.dataset.stars);
  renderStarInput();
  $("review-stars").querySelector(`[data-stars="${reviewStars}"]`).focus();
});

function fillMealSelect() {
  const inPlan = planMeals().map((m) => m.meal.id);
  const others = TJ_MEALS.filter((m) => !inPlan.includes(m.id)).map((m) => m.id);
  const option = (id) => `<option value="${id}">${MEALS[id].name}</option>`;
  $("review-meal").innerHTML =
    (inPlan.length ? `<optgroup label="In this week's plan">${inPlan.map(option).join("")}</optgroup>` : "") +
    `<optgroup label="${inPlan.length ? "Other recipes" : "All recipes"}">${others.map(option).join("")}</optgroup>`;
  if (params.get("meal") && MEALS[params.get("meal")]) $("review-meal").value = params.get("meal");
}

$("review-text").addEventListener("input", (e) => ($("review-count").textContent = e.target.value.length));

function getReviews() {
  return loadJSON(REVIEWS_KEY) || [];
}

// Pack a review into a URL-safe string (base64 of its JSON)
function encodeReview(review) {
  const json = JSON.stringify({ m: review.mealId, s: review.stars, t: review.text, n: review.name, d: review.date });
  const bytes = new TextEncoder().encode(json);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function decodeReview(code) {
  try {
    const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder().decode(bytes));
    if (!MEALS[data.m]) return null;
    return {
      mealId: data.m,
      stars: Math.min(5, Math.max(1, Number(data.s) || 0)),
      text: String(data.t || "").slice(0, 400),
      name: String(data.n || "").slice(0, 40),
      date: data.d,
    };
  } catch {
    return null;
  }
}

function shareLink(review) {
  const url = new URL("review.html", window.location.href);
  url.search = `?shared=${encodeReview(review)}`;
  return url.href;
}

async function shareReview(review) {
  const link = shareLink(review);
  const meal = MEALS[review.mealId];
  const text = `${starsText(review.stars)} ${meal.name}: "${review.text}"`;

  // Phones: open the share sheet. Computers: copy the link.
  if (navigator.share) {
    try {
      await navigator.share({ title: `${meal.name}, from TJ's Budget Plate`, text, url: link });
      return;
    } catch {
      /* cancelled: fall through to copying */
    }
  }
  try {
    await navigator.clipboard.writeText(link);
    toast("Link copied! Paste it to a friend.");
  } catch {
    window.prompt("Copy this link to share your review:", link);
  }
}

function renderReviews() {
  const reviews = getReviews();
  $("review-list").innerHTML = reviews.length
    ? reviews
        .map(
          (r, i) => `<li class="review-item">
          <div class="review-head">
            <strong>${escapeHTML(MEALS[r.mealId]?.name || "Recipe")}</strong>
            <span class="review-stars" aria-label="${r.stars} out of 5 stars">${starsText(r.stars)}</span>
          </div>
          ${r.text ? `<p class="review-text">${escapeHTML(r.text)}</p>` : ""}
          <p class="review-meta">${r.name ? `${escapeHTML(r.name)} · ` : ""}${new Date(r.date).toLocaleDateString()}</p>
          <div class="review-actions">
            <button type="button" class="btn btn-ghost btn-small" data-share="${i}">Share</button>
            <button type="button" class="link-btn" data-delete="${i}">Delete</button>
          </div>
        </li>`
        )
        .join("")
    : `<li class="rate-empty">No reviews yet. Your first one will show up here.</li>`;
}

$("review-list").addEventListener("click", (e) => {
  const reviews = getReviews();
  const shareBtn = e.target.closest("[data-share]");
  const deleteBtn = e.target.closest("[data-delete]");
  if (shareBtn) shareReview(reviews[shareBtn.dataset.share]);
  if (deleteBtn && confirm("Delete this review?")) {
    reviews.splice(Number(deleteBtn.dataset.delete), 1);
    saveJSON(REVIEWS_KEY, reviews);
    renderReviews();
  }
});

$("review-form").addEventListener("submit", (e) => {
  e.preventDefault();
  if (!reviewStars) {
    $("review-error").textContent = "Pick a star rating first.";
    $("review-stars").querySelector(".star-btn").focus();
    return;
  }
  $("review-error").textContent = "";

  const review = {
    mealId: $("review-meal").value,
    stars: reviewStars,
    text: $("review-text").value.trim(),
    name: $("review-name").value.trim(),
    date: new Date().toISOString(),
  };
  saveJSON(REVIEWS_KEY, [review, ...getReviews()]);

  // A written review also counts as a rating for the planner
  PREFS.ratings[review.mealId] = review.stars;
  savePrefs();

  e.target.reset();
  reviewStars = 0;
  renderStarInput();
  $("review-count").textContent = "0";
  renderReviews();
  renderRatings();
  toast("Review posted. Use Share to send it to a friend.");
});

/* ---------- Opening a shared link ---------- */
function showShared() {
  const code = params.get("shared");
  if (!code) return;
  const review = decodeReview(code);
  if (!review) return;

  const meal = MEALS[review.mealId];
  const t = mealTotals(meal);
  const items = meal.items
    .map(([sku, servings]) => `<li><span class="qty">${niceAmount(servings)} ×</span> ${PRODUCTS[sku].name} <span class="serving">(${PRODUCTS[sku].serving})</span></li>`)
    .join("");

  $("shared-title").textContent = meal.name;
  $("shared-body").innerHTML = `
    <p class="shared-review"><span class="review-stars">${starsText(review.stars)}</span>
      ${review.text ? `“${escapeHTML(review.text)}”` : ""}
      ${review.name ? `<span class="review-meta">· ${escapeHTML(review.name)}</span>` : ""}</p>
    <dl class="meal-macros">
      <div><dt>Calories</dt><dd>${round(t.cal)}</dd></div>
      <div><dt>Protein</dt><dd>${round(t.protein)}g</dd></div>
      <div><dt>Cost</dt><dd>${money(t.cost)}</dd></div>
      <div><dt>Time</dt><dd>${meal.minutes || "0"} min</dd></div>
    </dl>
    <ul class="meal-items">${items}</ul>
    ${meal.tip ? `<p class="meal-tip">${meal.tip}</p>` : ""}`;
  $("shared-section").hidden = false;

  $("shared-save").addEventListener("click", () => {
    PREFS.ratings[review.mealId] = 5;
    savePrefs();
    renderRatings();
    toast(`${meal.name} added to your favorites.`);
  });
}

/* ---------- Start ---------- */
showShared();
greet();
renderRatings();
renderStarInput();
fillMealSelect();
renderReviews();
