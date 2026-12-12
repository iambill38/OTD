// Slice 1, task 3: clothing rules.
// Each rule receives the weather and returns { category, message },
// or null when it has nothing to suggest.
// Weather fields: feelsLike (°C), rainChance (%), uvIndex.

function hasValue(value) {
  return value !== null && value !== undefined;
}

const clothingRules = [
  // Outerwear, based on how cold it feels
  (w) => {
    if (!hasValue(w.feelsLike)) return null;
    if (w.feelsLike < 5) {
      return { category: "outerwear", message: "Wear a heavy coat. It feels very cold." };
    }
    if (w.feelsLike < 15) {
      return { category: "outerwear", message: "Wear a jacket or warm layer." };
    }
    if (w.feelsLike < 20) {
      return { category: "outerwear", message: "A light layer, like a hoodie or cardigan, may help." };
    }
    return null;
  },

  // Top
  (w) => {
    if (!hasValue(w.feelsLike)) return null;
    if (w.feelsLike >= 24) {
      return { category: "top", message: "Wear a light, breathable top, such as a t-shirt." };
    }
    if (w.feelsLike >= 15) {
      return { category: "top", message: "A long-sleeve top or a shirt is a good choice." };
    }
    return { category: "top", message: "Wear a warm top, such as a knit or sweater." };
  },

  // Bottom
  (w) => {
    if (!hasValue(w.feelsLike)) return null;
    if (w.feelsLike >= 24) {
      return { category: "bottom", message: "Shorts or a light skirt are fine." };
    }
    return { category: "bottom", message: "Trousers or jeans are a good choice." };
  },

  // Footwear, based on rain chance
  (w) => {
    if (!hasValue(w.rainChance)) return null;
    if (w.rainChance >= 50) {
      return { category: "footwear", message: "Wear waterproof or closed shoes." };
    }
    return { category: "footwear", message: "Comfortable shoes are fine." };
  },

  // Umbrella
  (w) => {
    if (!hasValue(w.rainChance)) return null;
    if (w.rainChance >= 40) {
      return { category: "umbrella", message: "Take an umbrella." };
    }
    return null;
  },

  // Sun protection, based on UV index
  (w) => {
    if (!hasValue(w.uvIndex)) return null;
    if (w.uvIndex >= 6) {
      return { category: "sun protection", message: "UV is high. Use sunscreen, sunglasses, and a hat." };
    }
    if (w.uvIndex >= 3) {
      return { category: "sun protection", message: "UV is moderate. Sunglasses are a good idea." };
    }
    return null;
  }
];

// Run every rule and keep only the suggestions that came back
function getSuggestions(weather) {
  return clothingRules
    .map((rule) => rule(weather))
    .filter((suggestion) => suggestion !== null);
}