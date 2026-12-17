/* ==========================================================
   TJ's Budget Plate: nearest store finder (plan.html)
   1. Gets the shopper's location from a ZIP code (Zippopotam.us, free, no key)
      or from the browser's "Use my location" permission
   2. Measures the straight-line distance to every store in data/stores.js
      with the haversine formula
   3. Lists the 3 closest stores and shows the chosen one on a Google Map
   ========================================================== */

(() => {
  const ZIP_KEY = "tjbp-store-zip";
  const STORE_KEY = "tjbp-store";
  const FAR_MILES = 60; // farther than this, our NY/NJ list probably isn't the right one

  const form = document.getElementById("store-form");
  if (!form) return; // page has no store finder

  const zipInput = document.getElementById("store-zip");
  const locateBtn = document.getElementById("locate-btn");
  const statusEl = document.getElementById("store-status");
  const listEl = document.getElementById("store-results");
  const mapEl = document.getElementById("store-map");

  let profileZip = "";
  try {
    profileZip = JSON.parse(localStorage.getItem("tjbp-profile"))?.zip || "";
  } catch {
    /* no profile */
  }

  /* ---------- Distance ---------- */
  // Great-circle distance between two points on Earth, in miles
  function milesBetween(lat1, lng1, lat2, lng2) {
    const R = 3958.8; // Earth's radius in miles
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(a));
  }

  function nearestStores(lat, lng, count = 3) {
    return TJ_STORES.map((store) => ({ ...store, miles: milesBetween(lat, lng, store.lat, store.lng) }))
      .sort((a, b) => a.miles - b.miles)
      .slice(0, count);
  }

  /* ---------- Formatting ---------- */
  function formatTime(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    const suffix = h >= 12 ? "PM" : "AM";
    const hour = h % 12 || 12;
    return m ? `${hour}:${String(m).padStart(2, "0")} ${suffix}` : `${hour} ${suffix}`;
  }

  function hoursText(hours) {
    if (!hours) return "Hours not listed yet. Check the store page.";
    const [open, close] = hours.split("-");
    return `Open daily ${formatTime(open)} – ${formatTime(close)}`;
  }

  function distanceText(miles) {
    return miles < 0.1 ? "Less than 0.1 mi" : `${miles.toFixed(miles < 10 ? 1 : 0)} mi away`;
  }

  /* ---------- Map ---------- */
  function showOnMap(store) {
    const query = `Trader Joe's ${store.address}, ${store.city}, ${store.state} ${store.zip}`;
    mapEl.src = `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=15&output=embed`;
    mapEl.title = `Map of Trader Joe's ${store.name}`;
  }

  function showSearchOnMap(text) {
    mapEl.src = `https://www.google.com/maps?q=${encodeURIComponent(`Trader Joe's near ${text}`)}&output=embed`;
    mapEl.title = `Map of Trader Joe's stores near ${text}`;
  }

  /* ---------- Results ---------- */
  function renderResults(stores, placeLabel) {
    const savedId = localStorage.getItem(STORE_KEY);
    const selectedId = stores.some((s) => s.id === savedId) ? savedId : stores[0].id;

    listEl.innerHTML = stores
      .map(
        (s, i) => `
        <li class="store-card${s.id === selectedId ? " is-selected" : ""}" data-id="${s.id}">
          <div class="store-rank" aria-hidden="true">${i + 1}</div>
          <div class="store-body">
            <h3 class="store-name">${s.name}</h3>
            <p class="store-distance">${distanceText(s.miles)}</p>
            <p class="store-address">${s.address}, ${s.city}, ${s.state} ${s.zip}</p>
            <p class="store-hours">${hoursText(s.hours)}</p>
            <div class="store-links">
              <button type="button" class="link-btn show-store" data-id="${s.id}" aria-pressed="${s.id === selectedId}">
                ${s.id === selectedId ? "My store ✓" : "Make this my store"}
              </button>
              <a href="https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}" target="_blank" rel="noopener">Directions</a>
              ${s.phone ? `<a href="tel:${s.phone}">${s.phone}</a>` : ""}
              <a href="${s.url}" target="_blank" rel="noopener">Store page</a>
            </div>
          </div>
        </li>`
      )
      .join("");

    const nearest = stores[0];
    statusEl.textContent =
      nearest.miles > FAR_MILES
        ? `Our store list covers New York and New Jersey. The closest one we know to ${placeLabel} is ${Math.round(nearest.miles)} miles away, so the map shows a Google search near you instead.`
        : `The 3 closest Trader Joe's to ${placeLabel}.`;

    if (nearest.miles > FAR_MILES) showSearchOnMap(placeLabel);
    else showOnMap(stores.find((s) => s.id === selectedId));
  }

  listEl.addEventListener("click", (e) => {
    const btn = e.target.closest(".show-store");
    if (!btn) return;
    localStorage.setItem(STORE_KEY, btn.dataset.id);
    listEl.querySelectorAll(".store-card").forEach((card) => {
      const selected = card.dataset.id === btn.dataset.id;
      card.classList.toggle("is-selected", selected);
      const b = card.querySelector(".show-store");
      b.setAttribute("aria-pressed", selected);
      b.textContent = selected ? "My store ✓" : "Make this my store";
    });
    showOnMap(TJ_STORES.find((s) => s.id === btn.dataset.id));
  });

  /* ---------- Finding the shopper ---------- */
  async function findByZip(zip) {
    if (!/^\d{5}$/.test(zip)) {
      statusEl.textContent = "Enter a 5-digit ZIP code.";
      zipInput.setAttribute("aria-invalid", "true");
      zipInput.focus();
      return;
    }
    zipInput.removeAttribute("aria-invalid");
    statusEl.textContent = "Looking up that ZIP code…";

    try {
      const response = await fetch(`https://api.zippopotam.us/us/${zip}`);
      if (!response.ok) throw new Error("not found");
      const data = await response.json();
      const place = data.places[0];
      localStorage.setItem(ZIP_KEY, JSON.stringify({ zip, profileZip }));
      renderResults(
        nearestStores(parseFloat(place.latitude), parseFloat(place.longitude)),
        `${place["place name"]}, ${place["state abbreviation"]} ${zip}`
      );
    } catch {
      // Lookup failed (bad ZIP or no internet): fall back to Google's own search
      listEl.innerHTML = "";
      statusEl.textContent = `We couldn't look up ${zip}. Here's Google's search for stores near it instead.`;
      showSearchOnMap(zip);
    }
  }

  function findByLocation() {
    if (!navigator.geolocation) {
      statusEl.textContent = "Your browser can't share your location. Try a ZIP code instead.";
      return;
    }
    statusEl.textContent = "Finding your location…";
    navigator.geolocation.getCurrentPosition(
      (pos) => renderResults(nearestStores(pos.coords.latitude, pos.coords.longitude), "your location"),
      () => (statusEl.textContent = "We couldn't get your location. Check your browser's permission, or use a ZIP code."),
      { timeout: 10000, maximumAge: 600000 }
    );
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    findByZip(zipInput.value.trim());
  });
  locateBtn.addEventListener("click", findByLocation);

  /* ---------- Start with the profile's ZIP (or the last one searched) ---------- */
  // A ZIP searched here wins, unless the profile's ZIP has changed since then
  let saved = null;
  try {
    saved = JSON.parse(localStorage.getItem(ZIP_KEY));
  } catch {
    /* nothing saved */
  }
  const startZip = saved && saved.profileZip === profileZip ? saved.zip : profileZip;
  if (startZip) {
    zipInput.value = startZip;
    findByZip(startZip);
  } else {
    statusEl.textContent = "Enter your ZIP code or use your location to find the closest stores.";
    showSearchOnMap("New York, NY");
  }
})();
