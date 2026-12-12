// Slice 1 and Slice 2 (tasks 2 to 9): city search, weather, clothing suggestions, wardrobe,
// favourites, the Home greeting and prompt, account sign-up, log-in, the saved-login check, and log-out.
// Weather comes from Open-Meteo (no API key needed). Rules live in rules.js.
// Supabase settings live in config.js.

// ===== Welcome panel, sign-up and log-in (Slice 2, tasks 5 and 6) =====
const welcomeScreen = document.getElementById("welcome-screen");
const signupPanel = document.getElementById("signup-panel");
const loginPanel = document.getElementById("login-panel");
const appScreen = document.getElementById("app-screen");
const createAccountButton = document.getElementById("create-account-button");
const loginButton = document.getElementById("login-button");

const signupForm = document.getElementById("signup-form");
const signupUsername = document.getElementById("signup-username");
const signupPin = document.getElementById("signup-pin");
const signupPinAgain = document.getElementById("signup-pin-again");
const signupEmail = document.getElementById("signup-email");
const signupQuestion = document.getElementById("signup-question");
const signupAnswer = document.getElementById("signup-answer");
const signupSubmit = document.getElementById("signup-submit");
const signupBack = document.getElementById("signup-back");
const signupStatus = document.getElementById("signup-status");

const loginForm = document.getElementById("login-form");
const loginUsername = document.getElementById("login-username");
const loginPin = document.getElementById("login-pin");
const loginSubmit = document.getElementById("login-submit");
const loginBack = document.getElementById("login-back");
const loginStatus = document.getElementById("login-status");

const SESSION_KEY = "otd.session";
let loginCountdownTimer = null;

createAccountButton.addEventListener("click", () => {
  welcomeScreen.hidden = true;
  signupPanel.hidden = false;
  signupUsername.focus();
});

signupBack.addEventListener("click", () => {
  signupPanel.hidden = true;
  welcomeScreen.hidden = false;
  setSignupStatus("");
});

signupForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = signupUsername.value.trim();
  const pin = signupPin.value;

  if (!username) return setSignupStatus("Please choose a username.");
  if (!/^\d{4}$/.test(pin)) return setSignupStatus("Your PIN must be exactly 4 digits.");
  if (pin !== signupPinAgain.value) return setSignupStatus("The two PINs don't match.");
  if (!signupQuestion.value) return setSignupStatus("Please choose a recovery question.");

  setSignupBusy(true);
  setSignupStatus("Creating your account...");

  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/signup`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({
        username,
        pin,
        email: signupEmail.value.trim(),
        recoveryQuestion: signupQuestion.value,
        recoveryAnswer: signupAnswer.value,
      }),
    });
    const data = await response.json();

    if (!response.ok) {
      setSignupStatus(data.error || "Something went wrong. Please try again.");
      return;
    }

    saveSession(data);
    signupForm.reset();
    setSignupStatus("");
    showApp();
  } catch (error) {
    setSignupStatus("Could not reach the server. Check your internet connection.");
  } finally {
    setSignupBusy(false);
  }
});

function setSignupStatus(text) {
  signupStatus.textContent = text;
}

function setSignupBusy(busy) {
  signupSubmit.disabled = busy;
  signupSubmit.textContent = busy ? "Creating..." : "Create account";
}

// ----- Log in (Slice 2, task 6) -----
loginButton.addEventListener("click", () => {
  welcomeScreen.hidden = true;
  loginPanel.hidden = false;
  loginUsername.focus();
});

loginBack.addEventListener("click", () => {
  stopLoginCountdown();
  loginPanel.hidden = true;
  welcomeScreen.hidden = false;
  setLoginStatus("");
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (loginSubmit.disabled) return; // still in a cooldown

  const username = loginUsername.value.trim();
  const pin = loginPin.value;

  if (!username) return setLoginStatus("Please type your username.");
  if (!/^\d{4}$/.test(pin)) return setLoginStatus("Your PIN must be exactly 4 digits.");

  setLoginBusy(true);
  setLoginStatus("Logging in...");

  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({ username, pin }),
    });
    const data = await response.json();

    // 423 means the account is in a cooldown. The server decides how long; we only count down.
    if (response.status === 423) {
      startLoginCountdown(data.retryAfterSeconds || 60);
      return;
    }

    if (!response.ok) {
      setLoginStatus(data.error || "Something went wrong. Please try again.");
      return;
    }

    saveSession(data);
    loginForm.reset();
    setLoginStatus("");
    showApp();
  } catch (error) {
    setLoginStatus("Could not reach the server. Check your internet connection.");
  } finally {
    // Re-enable the button unless a cooldown countdown is running
    if (!loginCountdownTimer) setLoginBusy(false);
  }
});

// Show a live countdown and keep the Log in button off until it finishes
function startLoginCountdown(totalSeconds) {
  stopLoginCountdown();
  let remaining = totalSeconds;
  loginSubmit.disabled = true;

  const showTime = () => {
    const minutes = Math.floor(remaining / 60);
    const seconds = String(remaining % 60).padStart(2, "0");
    setLoginStatus(`Too many wrong tries. Try again in ${minutes}:${seconds}.`);
  };
  showTime();

  loginCountdownTimer = setInterval(() => {
    remaining--;
    if (remaining <= 0) {
      stopLoginCountdown();
      setLoginStatus("You can try again now.");
      setLoginBusy(false);
      return;
    }
    showTime();
  }, 1000);
}

function stopLoginCountdown() {
  if (loginCountdownTimer) clearInterval(loginCountdownTimer);
  loginCountdownTimer = null;
}

function setLoginStatus(text) {
  loginStatus.textContent = text;
}

function setLoginBusy(busy) {
  loginSubmit.disabled = busy;
  loginSubmit.textContent = busy ? "Logging in..." : "Log in";
}

// ----- Saved login (shared by sign-up, log-in, the open-app check and log-out) -----
// Keep the login token and username in this browser, so they survive a reload
function saveSession(data) {
  try {
    localStorage.setItem(
      SESSION_KEY,
      JSON.stringify({ token: data.token, username: data.username, expiresAt: data.expiresAt })
    );
  } catch (error) {
    setSignupStatus("Your account was created, but this browser could not save the login.");
  }
}

function loadSession() {
  try {
    const saved = localStorage.getItem(SESSION_KEY);
    return saved ? JSON.parse(saved) : null;
  } catch (error) {
    return null;
  }
}

function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch (error) {
    // Nothing else to do: the server will reject an old token anyway
  }
}

// Slice 2, task 7: when the page opens, ask the server if the saved token is still valid.
// Valid: go straight to Home. Invalid or expired: clear it and show the welcome panel.
// If the server can't be reached, show the welcome panel and keep the saved login for next time.
async function checkSavedLogin() {
  const session = loadSession();
  if (!session || !session.token) return false;

  try {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/session`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": SUPABASE_PUBLISHABLE_KEY,
      },
      body: JSON.stringify({ token: session.token }),
    });

    if (response.status === 401) {
      clearSession(); // expired or revoked: forget it
      return false;
    }
    if (!response.ok) return false;

    const data = await response.json();
    saveSession({ token: session.token, username: data.username, expiresAt: data.expiresAt });
    return true;
  } catch (error) {
    return false;
  }
}

// Hide the sign-up and log-in panels, show the app, and greet the user by name
function showApp() {
  stopLoginCountdown();
  signupPanel.hidden = true;
  loginPanel.hidden = true;
  welcomeScreen.hidden = true;
  appScreen.hidden = false;
  renderGreeting();
  window.scrollTo(0, 0);
}

// ===== Home: greeting, log-out and wardrobe prompt (Slice 1, task 8; Slice 2, tasks 8 and 9) =====
const greetingEl = document.getElementById("greeting");
const wardrobePrompt = document.getElementById("wardrobe-prompt");
const goToWardrobeButton = document.getElementById("go-to-wardrobe");
const logoutButton = document.getElementById("logout-button");

// "Hi there, Bill!" when signed in, otherwise "Hi there!"
// The name is set as plain text, so it can't insert HTML into the page
function renderGreeting() {
  const session = loadSession();
  greetingEl.textContent = session && session.username
    ? `Hi there, ${session.username}!`
    : "Hi there!";
}

// Show the prompt only while the wardrobe has no items
function renderHomePrompt() {
  wardrobePrompt.hidden = wardrobe.length > 0;
}

goToWardrobeButton.addEventListener("click", () => {
  document.getElementById("wardrobe-panel").scrollIntoView({ behavior: "smooth" });
  wardrobeName.focus();
});

// Slice 2, task 9: tell the server to revoke this login, then clear it in the browser.
// If the server can't be reached, keep the login and ask the user to try again,
// so the login is never left valid on the server while we pretend it's gone.
logoutButton.addEventListener("click", logout);

async function logout() {
  const session = loadSession();
  logoutButton.disabled = true;
  setStatus("Logging out...");

  try {
    if (session && session.token) {
      const response = await fetch(`${SUPABASE_URL}/functions/v1/logout`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "apikey": SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ token: session.token }),
      });
      if (!response.ok) throw new Error("Logout refused");
    }
    clearSession();
    location.reload(); // back to the welcome panel
  } catch (error) {
    setStatus("Could not log out. Check your internet connection and try again.");
    logoutButton.disabled = false;
  }
}

// ===== City search and weather =====
const form = document.getElementById("search-form");
const input = document.getElementById("city-input");
const results = document.getElementById("city-results");
const weatherSection = document.getElementById("weather");
const statusEl = document.getElementById("status");

const cityNameEl = document.getElementById("city-name");
const tempEl = document.getElementById("temperature");
const feelsEl = document.getElementById("feels-like");
const rainEl = document.getElementById("rain-chance");
const uvEl = document.getElementById("uv-index");
const suggestionsEl = document.getElementById("suggestions");

// Live suggestions: wait for a short pause after typing, then search
const LIVE_SEARCH_DELAY_MS = 300;
const LIVE_SEARCH_MIN_LETTERS = 2;
let typingTimer = null;
let latestSearchId = 0; // lets us ignore answers from older searches

input.addEventListener("input", () => {
  clearTimeout(typingTimer);
  const text = input.value.trim();
  if (text.length < LIVE_SEARCH_MIN_LETTERS) {
    latestSearchId++;
    results.innerHTML = "";
    return;
  }
  typingTimer = setTimeout(() => showLiveSuggestions(text), LIVE_SEARCH_DELAY_MS);
});

async function showLiveSuggestions(text) {
  const searchId = ++latestSearchId;
  let found = [];
  try {
    found = await searchCities(text);
  } catch (error) {
    // Offline or failed: still show matching favourites below
  }
  if (searchId !== latestSearchId) return; // a newer search has started
  results.innerHTML = "";
  showCityChoices(mergeWithFavourites(text, found));
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = input.value.trim();
  if (!name) return;

  const searchId = ++latestSearchId;
  results.innerHTML = "";
  weatherSection.hidden = true;
  setStatus("Searching for cities...");

  try {
    const cities = mergeWithFavourites(name, await searchCities(name));
    if (searchId !== latestSearchId) return;
    if (cities.length === 0) {
      setStatus("No cities found. Try another name.");
      return;
    }
    setStatus("Pick a city:");
    showCityChoices(cities);
  } catch (error) {
    setStatus("Could not search for cities. Check your internet connection.");
  }
});

// Ask Open-Meteo for up to 5 cities matching the name
async function searchCities(name) {
  const url =
    "https://geocoding-api.open-meteo.com/v1/search" +
    `?name=${encodeURIComponent(name)}&count=5&language=en&format=json`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("City search failed");
  const data = await response.json();
  return data.results || [];
}

// Put matching favourites first, then Open-Meteo results that aren't already saved
function mergeWithFavourites(text, cities) {
  const wanted = text.toLowerCase();
  const savedMatches = favourites.filter((city) =>
    city.name.toLowerCase().includes(wanted)
  );
  const newMatches = cities.filter(
    (city) => !savedMatches.some((saved) => sameCity(saved, city))
  );
  return [...savedMatches, ...newMatches];
}

// Show each city as a button the user can click
function showCityChoices(cities) {
  cities.forEach((city) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    const star = isFavourite(city) ? "★ " : "";
    button.textContent = star + cityLabel(city);
    button.addEventListener("click", () => loadWeather(city));
    li.appendChild(button);
    results.appendChild(li);
  });
}

// Fetch current weather plus today's highest rain chance and UV index
async function loadWeather(city) {
  latestSearchId++; // cancel any search still running
  clearTimeout(typingTimer);
  results.innerHTML = "";
  weatherSection.hidden = true;
  setStatus("Getting the weather...");

  try {
    const url =
      "https://api.open-meteo.com/v1/forecast" +
      `?latitude=${city.latitude}&longitude=${city.longitude}` +
      "&current=temperature_2m,apparent_temperature" +
      "&daily=precipitation_probability_max,uv_index_max" +
      "&timezone=auto&forecast_days=1";
    const response = await fetch(url);
    if (!response.ok) throw new Error("Weather request failed");
    const data = await response.json();
    showWeather(city, data);
    setStatus("");
  } catch (error) {
    setStatus("Could not get the weather. Please try again.");
  }
}

// The last weather we showed, kept so suggestions can refresh when the wardrobe changes
let lastWeather = null;

function showWeather(city, data) {
  const place = [city.name, city.country].filter(Boolean).join(", ");
  cityNameEl.textContent = place;
  tempEl.textContent = formatValue(data.current.temperature_2m, "°C");
  feelsEl.textContent = formatValue(data.current.apparent_temperature, "°C");
  rainEl.textContent = formatValue(data.daily.precipitation_probability_max[0], "%");
  uvEl.textContent = formatValue(data.daily.uv_index_max[0], "");

  lastWeather = {
    feelsLike: data.current.apparent_temperature,
    rainChance: data.daily.precipitation_probability_max[0],
    uvIndex: data.daily.uv_index_max[0],
  };
  renderSuggestions();

  currentCity = city;
  updateSaveButton();
  weatherSection.hidden = false;
}

// Run the clothing rules and show each suggestion with matching wardrobe items under it
function renderSuggestions() {
  suggestionsEl.innerHTML = "";
  if (!lastWeather) return;

  getSuggestions(lastWeather).forEach((suggestion) => {
    const li = document.createElement("li");
    li.textContent = `${capitalise(suggestion.category)}: ${suggestion.message}`;

    const owned = wardrobe.filter((item) => item.category === suggestion.category);
    const matchList = document.createElement("ul");
    matchList.className = "owned-items";

    if (owned.length === 0) {
      const prompt = document.createElement("li");
      prompt.textContent = `No ${suggestion.category} items yet. Add one in My wardrobe.`;
      matchList.appendChild(prompt);
    } else {
      owned.forEach((item) => {
        const match = document.createElement("li");
        match.textContent = `From your wardrobe: ${item.name}`;
        matchList.appendChild(match);
      });
    }

    li.appendChild(matchList);
    suggestionsEl.appendChild(li);
  });
}

function capitalise(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Round numbers for display; show "not available" if Open-Meteo sent nothing
function formatValue(value, unit) {
  if (value === null || value === undefined) return "not available";
  return `${Math.round(value)}${unit}`;
}

function setStatus(text) {
  statusEl.textContent = text;
}

// Shared helper: "Cape Town, Western Cape, South Africa"
function cityLabel(city) {
  return [city.name, city.admin1, city.country].filter(Boolean).join(", ");
}

// ===== Favourite cities (Slice 1, task 5) =====
// Saved in the browser (localStorage) as: { name, admin1, country, latitude, longitude }

const FAVOURITES_KEY = "otd.favourites";

const saveFavouriteButton = document.getElementById("save-favourite");
const favouritesList = document.getElementById("favourites-list");
const favouritesEmpty = document.getElementById("favourites-empty");

let favourites = loadFavourites();
let currentCity = null; // the city whose weather is on screen

function loadFavourites() {
  try {
    const saved = localStorage.getItem(FAVOURITES_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    return [];
  }
}

function persistFavourites() {
  try {
    localStorage.setItem(FAVOURITES_KEY, JSON.stringify(favourites));
  } catch (error) {
    setStatus("Could not save favourites. Your browser storage may be full or blocked.");
  }
}

// Two places count as the same city if their coordinates are almost identical
function sameCity(a, b) {
  return (
    Math.abs(a.latitude - b.latitude) < 0.001 &&
    Math.abs(a.longitude - b.longitude) < 0.001
  );
}

function isFavourite(city) {
  return favourites.some((saved) => sameCity(saved, city));
}

saveFavouriteButton.addEventListener("click", () => {
  if (!currentCity || isFavourite(currentCity)) return;
  favourites.push({
    name: currentCity.name,
    admin1: currentCity.admin1,
    country: currentCity.country,
    latitude: currentCity.latitude,
    longitude: currentCity.longitude,
  });
  persistFavourites();
  renderFavourites();
  updateSaveButton();
});

function updateSaveButton() {
  if (!currentCity) return;
  const saved = isFavourite(currentCity);
  saveFavouriteButton.textContent = saved ? "Saved to favourites" : "Save as favourite";
  saveFavouriteButton.disabled = saved;
}

function removeFavourite(index) {
  favourites.splice(index, 1);
  persistFavourites();
  renderFavourites();
  updateSaveButton();
}

function renderFavourites() {
  favouritesList.innerHTML = "";
  favouritesEmpty.hidden = favourites.length > 0;

  favourites.forEach((city, index) => {
    const li = document.createElement("li");
    li.className = "favourite-row";

    const pickButton = document.createElement("button");
    pickButton.type = "button";
    pickButton.textContent = cityLabel(city);
    pickButton.addEventListener("click", () => loadWeather(city));

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "Remove";
    removeButton.addEventListener("click", () => removeFavourite(index));

    li.append(pickButton, removeButton);
    favouritesList.appendChild(li);
  });
}

// ===== Wardrobe (Slice 1, task 4) =====
// Items are saved in the browser (localStorage) as: { id, name, category }

const WARDROBE_KEY = "otd.wardrobe";
const CATEGORIES = ["outerwear", "top", "bottom", "footwear", "umbrella", "sun protection"];

const wardrobeForm = document.getElementById("wardrobe-form");
const wardrobeName = document.getElementById("wardrobe-name");
const wardrobeCategory = document.getElementById("wardrobe-category");
const wardrobeSubmit = document.getElementById("wardrobe-submit");
const wardrobeCancel = document.getElementById("wardrobe-cancel");
const wardrobeList = document.getElementById("wardrobe-list");
const wardrobeEmpty = document.getElementById("wardrobe-empty");
const wardrobeStatus = document.getElementById("wardrobe-status");

let wardrobe = loadWardrobe();
let editingId = null; // id of the item being edited, or null when adding

function loadWardrobe() {
  try {
    const saved = localStorage.getItem(WARDROBE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch (error) {
    return [];
  }
}

function saveWardrobe() {
  localStorage.setItem(WARDROBE_KEY, JSON.stringify(wardrobe));
}

function fillCategoryOptions() {
  CATEGORIES.forEach((category) => {
    const option = document.createElement("option");
    option.value = category;
    option.textContent = capitalise(category);
    wardrobeCategory.appendChild(option);
  });
}

wardrobeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = wardrobeName.value.trim();
  const category = wardrobeCategory.value;
  if (!name) {
    setWardrobeStatus("Please type a name for the item.");
    return;
  }

  if (editingId !== null) {
    const item = wardrobe.find((entry) => entry.id === editingId);
    if (item) {
      item.name = name;
      item.category = category;
    }
    setWardrobeStatus("Item updated.");
  } else {
    wardrobe.push({ id: Date.now().toString(), name, category });
    setWardrobeStatus("Item added.");
  }

  persistAndRender();
  resetWardrobeForm();
});

wardrobeCancel.addEventListener("click", () => {
  resetWardrobeForm();
  setWardrobeStatus("");
});

function startEditing(id) {
  const item = wardrobe.find((entry) => entry.id === id);
  if (!item) return;
  editingId = id;
  wardrobeName.value = item.name;
  wardrobeCategory.value = item.category;
  wardrobeSubmit.textContent = "Save changes";
  wardrobeCancel.hidden = false;
  setWardrobeStatus(`Editing "${item.name}".`);
  wardrobeName.focus();
}

function deleteItem(id) {
  const item = wardrobe.find((entry) => entry.id === id);
  if (!item) return;
  if (!confirm(`Delete "${item.name}" from your wardrobe?`)) return;
  wardrobe = wardrobe.filter((entry) => entry.id !== id);
  if (editingId === id) resetWardrobeForm();
  persistAndRender();
  setWardrobeStatus("Item deleted.");
}

function resetWardrobeForm() {
  editingId = null;
  wardrobeForm.reset();
  wardrobeSubmit.textContent = "Add item";
  wardrobeCancel.hidden = true;
}

// Save, redraw the wardrobe list, refresh suggestions and the Home prompt
function persistAndRender() {
  try {
    saveWardrobe();
  } catch (error) {
    setWardrobeStatus("Could not save. Your browser storage may be full or blocked.");
  }
  renderWardrobe();
  renderSuggestions();
  renderHomePrompt();
}

function renderWardrobe() {
  wardrobeList.innerHTML = "";
  wardrobeEmpty.hidden = wardrobe.length > 0;

  wardrobe.forEach((item) => {
    const li = document.createElement("li");
    li.className = "wardrobe-row";

    const label = document.createElement("span");
    label.textContent = `${item.name} (${capitalise(item.category)})`;

    const actions = document.createElement("div");
    actions.className = "row-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.textContent = "Edit";
    editButton.addEventListener("click", () => startEditing(item.id));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "Delete";
    deleteButton.addEventListener("click", () => deleteItem(item.id));

    actions.append(editButton, deleteButton);
    li.append(label, actions);
    wardrobeList.appendChild(li);
  });
}

function setWardrobeStatus(text) {
  wardrobeStatus.textContent = text;
}

// ===== Start-up =====
// Hide the welcome panel while we check for a saved login, so it doesn't flash.
// Valid login: go straight to the app. Otherwise: show the welcome panel.
fillCategoryOptions();
renderWardrobe();
renderFavourites();
renderHomePrompt();
renderGreeting();

welcomeScreen.hidden = true;
checkSavedLogin().then((loggedIn) => {
  if (loggedIn) {
    showApp();
  } else {
    welcomeScreen.hidden = false;
  }
});