// Slice 1, task 2: city search and current weather from Open-Meteo (no API key needed)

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

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = input.value.trim();
  if (!name) return;

  results.innerHTML = "";
  weatherSection.hidden = true;
  setStatus("Searching for cities...");

  try {
    const cities = await searchCities(name);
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

// Show each city as a button the user can click
function showCityChoices(cities) {
  cities.forEach((city) => {
    const li = document.createElement("li");
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = [city.name, city.admin1, city.country]
      .filter(Boolean)
      .join(", ");
    button.addEventListener("click", () => loadWeather(city));
    li.appendChild(button);
    results.appendChild(li);
  });
}

// Fetch current weather plus today's highest rain chance and UV index
async function loadWeather(city) {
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

function showWeather(city, data) {
  const place = [city.name, city.country].filter(Boolean).join(", ");
  cityNameEl.textContent = place;
  tempEl.textContent = formatValue(data.current.temperature_2m, "°C");
  feelsEl.textContent = formatValue(data.current.apparent_temperature, "°C");
  rainEl.textContent = formatValue(data.daily.precipitation_probability_max[0], "%");
  uvEl.textContent = formatValue(data.daily.uv_index_max[0], "");
  weatherSection.hidden = false;
}

// Round numbers for display; show "not available" if Open-Meteo sent nothing
function formatValue(value, unit) {
  if (value === null || value === undefined) return "not available";
  return `${Math.round(value)}${unit}`;
}

function setStatus(text) {
  statusEl.textContent = text;
}
