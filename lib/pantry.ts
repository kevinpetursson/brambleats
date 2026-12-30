import { normalizeName } from "@/lib/units";

export const PANTRY_STAPLES = ["olive oil", "salt", "pepper", "butter", "garlic", "onion"];

export const PANTRY_MEAL_ITEMS = [
  "chicken",
  "beef",
  "turkey",
  "pork",
  "salmon",
  "shrimp",
  "tofu",
  "beans",
  "chickpeas",
  "rice",
  "pasta",
];

const PANTRY_FORM_EXCLUDES = new Set(["broth", "stock", "bouillon", "soup"]);

export function pantryNameMatches(itemName: string, pantryName: string) {
  const item = normalizeName(itemName);
  const pantry = normalizeName(pantryName);
  if (item === pantry) return true;
  if (item.startsWith(`${pantry} `)) {
    const nextWord = item.slice(pantry.length + 1).split(" ")[0];
    return !PANTRY_FORM_EXCLUDES.has(nextWord);
  }
  return item.endsWith(` ${pantry}`) || item.includes(` ${pantry} `);
}

export function pantryHasItem(pantryNames: string[], itemName: string) {
  return pantryNames.some((name) => pantryNameMatches(itemName, name));
}

export function mealDriverNames(pantryNames: string[]) {
  return pantryNames.filter((name) => !PANTRY_STAPLES.includes(normalizeName(name)));
}
