/* ==========================================================
   TJ's Budget Plate: profile form (index.html)
   - Toggles imperial / metric inputs
   - Syncs the budget slider and number box, shows a per-meal hint
   - Validates required answers with friendly messages
   - Saves the profile to localStorage and opens plan.html
   ========================================================== */

const STORAGE_KEY = "tjbp-profile";

const form = document.getElementById("profile-form");
const budgetInput = document.getElementById("budget");
const budgetRange = document.getElementById("budget-range");
const budgetHint = document.getElementById("budget-hint");
const weightUnit = document.getElementById("weight-unit");

/* ---------- Helpers ---------- */
const $ = (selector) => form.querySelector(selector);
const checkedValue = (name) => $(`input[name="${name}"]:checked`)?.value ?? null;
const num = (id) => parseFloat(document.getElementById(id).value);

function setError(id, message, inputs = []) {
  document.getElementById(id).textContent = message;
  inputs.forEach((el) => el && el.setAttribute("aria-invalid", message ? "true" : "false"));
}

function currentUnits() {
  return checkedValue("units") || "imperial";
}

/* ---------- Units toggle ---------- */
function applyUnits() {
  const units = currentUnits();
  form.querySelectorAll("[data-units]").forEach((el) => {
    el.hidden = el.dataset.units !== units;
  });
  weightUnit.textContent = units === "metric" ? "kg" : "lb";
}

form.querySelectorAll('input[name="units"]').forEach((radio) =>
  radio.addEventListener("change", applyUnits)
);

/* ---------- Budget slider + hint ---------- */
function updateBudgetHint() {
  const budget = parseFloat(budgetInput.value) || 0;
  const people = parseInt($("#people").value, 10);
  const mealsPerDay = parseInt($("#meals").value, 10);
  const perMeal = budget / (people * mealsPerDay * 7);

  if (!budget) {
    budgetHint.textContent = "";
    return;
  }

  budgetHint.innerHTML =
    `That's about <strong>$${perMeal.toFixed(2)}</strong> per meal, per person. `;

  // Rough guide: under about $2.50 a meal needs more cooking from staples
  const tight = perMeal < 2.5;
  budgetHint.classList.toggle("is-tight", tight);
  budgetHint.innerHTML += tight
    ? "That's tight, so we'll lean on rice, beans, eggs, and frozen veggies."
    : "Comfortable. There's room for a few Trader Joe's favorites.";
}

budgetRange.addEventListener("input", () => {
  budgetInput.value = budgetRange.value;
  updateBudgetHint();
});

budgetInput.addEventListener("input", () => {
  const value = parseFloat(budgetInput.value);
  if (!Number.isNaN(value)) {
    budgetRange.value = Math.min(Math.max(value, budgetRange.min), budgetRange.max);
  }
  updateBudgetHint();
});

$("#people").addEventListener("change", updateBudgetHint);
$("#meals").addEventListener("change", updateBudgetHint);

/* ---------- Validation ---------- */
function validate() {
  let ok = true;
  const units = currentUnits();

  // Age
  const age = num("age");
  const ageInput = document.getElementById("age");
  if (Number.isNaN(age) || age < 16 || age > 90) {
    setError("age-error", "Enter an age between 16 and 90.", [ageInput]);
    ok = false;
  } else setError("age-error", "", [ageInput]);

  // Sex
  if (!checkedValue("sex")) {
    setError("sex-error", "Choose one so we can estimate your calories.");
    ok = false;
  } else setError("sex-error", "");

  // Height and weight
  const weightInput = document.getElementById("weight");
  const weight = num("weight");
  let bodyMessage = "";
  let heightInputs = [];

  if (units === "imperial") {
    const ft = num("height-ft");
    const inch = Number.isNaN(num("height-in")) ? 0 : num("height-in");
    heightInputs = [document.getElementById("height-ft"), document.getElementById("height-in")];
    if (Number.isNaN(ft) || ft < 4 || ft > 7 || inch < 0 || inch > 11) {
      bodyMessage = "Enter your height in feet (4–7) and inches (0–11).";
    } else if (Number.isNaN(weight) || weight < 70 || weight > 700) {
      bodyMessage = "Enter your weight in pounds.";
    }
  } else {
    const cm = num("height-cm");
    heightInputs = [document.getElementById("height-cm")];
    if (Number.isNaN(cm) || cm < 120 || cm > 230) {
      bodyMessage = "Enter your height in centimeters (120–230).";
    } else if (Number.isNaN(weight) || weight < 30 || weight > 320) {
      bodyMessage = "Enter your weight in kilograms.";
    }
  }
  setError("body-error", bodyMessage, [...heightInputs, weightInput]);
  if (bodyMessage) ok = false;

  // Activity
  if (!checkedValue("activity")) {
    setError("activity-error", "Pick the option closest to your usual week.");
    ok = false;
  } else setError("activity-error", "");

  // Budget
  const budget = num("budget");
  if (Number.isNaN(budget) || budget < 25 || budget > 500) {
    setError("budget-error", "Enter a weekly budget between $25 and $500.", [budgetInput]);
    ok = false;
  } else setError("budget-error", "", [budgetInput]);

  // ZIP (optional, but must be 5 digits if filled in)
  const zipInput = document.getElementById("zip");
  const zip = zipInput.value.trim();
  if (zip && !/^\d{5}$/.test(zip)) {
    setError("zip-error", "ZIP codes have 5 digits.", [zipInput]);
    ok = false;
  } else setError("zip-error", "", [zipInput]);

  return ok;
}

/* ---------- Build the profile object ---------- */
function collectProfile() {
  const units = currentUnits();
  let heightCm;
  let weightKg;

  if (units === "imperial") {
    const ft = num("height-ft");
    const inch = Number.isNaN(num("height-in")) ? 0 : num("height-in");
    heightCm = Math.round((ft * 12 + inch) * 2.54);
    weightKg = +(num("weight") * 0.453592).toFixed(1);
  } else {
    heightCm = Math.round(num("height-cm"));
    weightKg = +num("weight").toFixed(1);
  }

  return {
    name: $("#name").value.trim(),
    age: num("age"),
    sex: checkedValue("sex"),
    units,
    // Raw inputs are kept so the form can be refilled exactly
    raw: {
      heightFt: $("#height-ft").value,
      heightIn: $("#height-in").value,
      heightCm: $("#height-cm").value,
      weight: $("#weight").value,
    },
    heightCm,
    weightKg,
    activity: parseFloat(checkedValue("activity")),
    goal: checkedValue("goal"),
    budget: num("budget"),
    people: parseInt($("#people").value, 10),
    mealsPerDay: parseInt($("#meals").value, 10),
    diet: [...form.querySelectorAll('input[name="diet"]:checked')].map((el) => el.value),
    cookTime: parseInt($("#cook-time").value, 10),
    avoid: $("#avoid").value
      .split(",")
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean),
    zip: $("#zip").value.trim(),
    savedAt: new Date().toISOString(),
  };
}

/* ---------- Refill the form from a saved profile ---------- */
function restoreProfile() {
  let saved;
  try {
    saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  } catch {
    saved = null;
  }
  if (!saved) return;

  const setRadio = (name, value) => {
    const radio = $(`input[name="${name}"][value="${value}"]`);
    if (radio) radio.checked = true;
  };

  $("#name").value = saved.name || "";
  $("#age").value = saved.age ?? "";
  setRadio("sex", saved.sex);
  setRadio("units", saved.units);
  $("#height-ft").value = saved.raw?.heightFt ?? "";
  $("#height-in").value = saved.raw?.heightIn ?? "";
  $("#height-cm").value = saved.raw?.heightCm ?? "";
  $("#weight").value = saved.raw?.weight ?? "";
  setRadio("activity", saved.activity);
  setRadio("goal", saved.goal);
  budgetInput.value = saved.budget ?? 75;
  budgetRange.value = saved.budget ?? 75;
  $("#people").value = saved.people ?? 1;
  $("#meals").value = saved.mealsPerDay ?? 3;
  (saved.diet || []).forEach((d) => {
    const box = $(`input[name="diet"][value="${d}"]`);
    if (box) box.checked = true;
  });
  $("#cook-time").value = saved.cookTime ?? 15;
  $("#avoid").value = (saved.avoid || []).join(", ");
  $("#zip").value = saved.zip || "";

  document.getElementById("saved-note").hidden = false;
}

/* ---------- Submit & reset ---------- */
form.addEventListener("submit", (event) => {
  event.preventDefault();

  if (!validate()) {
    // Move focus to the first problem so keyboard users land on it
    const firstError = form.querySelector('[aria-invalid="true"], .error:not(:empty)');
    firstError?.closest(".card")?.scrollIntoView({ behavior: "smooth", block: "start" });
    form.querySelector('[aria-invalid="true"]')?.focus({ preventScroll: true });
    return;
  }

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(collectProfile()));
  } catch {
    alert("Your browser blocked saving. Turn off private browsing and try again.");
    return;
  }
  window.location.href = "plan.html";
});

form.addEventListener("reset", () => {
  localStorage.removeItem(STORAGE_KEY);
  document.getElementById("saved-note").hidden = true;
  form.querySelectorAll(".error").forEach((el) => (el.textContent = ""));
  form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
  // Wait for the browser to finish resetting before redrawing
  setTimeout(() => {
    applyUnits();
    updateBudgetHint();
  });
});

/* ---------- Start ---------- */
restoreProfile();
applyUnits();
updateBudgetHint();
