export type UnitSystem = "metric" | "imperial";

const TO_ML: Record<string, number> = {
  ml: 1,
  l: 1000,
  tsp: 5,
  tbsp: 15,
  cup: 240,
  "fl oz": 30,
  pint: 473,
  quart: 946,
  gallon: 3785,
};

const TO_G: Record<string, number> = {
  g: 1,
  kg: 1000,
  oz: 28.35,
  lb: 453.6,
};

const COUNT_UNITS: Record<string, string> = {
  each: "each",
  ea: "each",
  piece: "each",
  pieces: "each",
  bunch: "bunch",
  bunches: "bunch",
  clove: "clove",
  cloves: "clove",
  loaf: "loaf",
  loaves: "loaf",
};

const UNIT_ALIASES: Record<string, string> = {
  g: "g",
  gram: "g",
  grams: "g",
  kg: "kg",
  kilogram: "kg",
  kilograms: "kg",
  oz: "oz",
  ounce: "oz",
  ounces: "oz",
  lb: "lb",
  lbs: "lb",
  pound: "lb",
  pounds: "lb",
  ml: "ml",
  milliliter: "ml",
  milliliters: "ml",
  millilitre: "ml",
  millilitres: "ml",
  l: "l",
  liter: "l",
  liters: "l",
  litre: "l",
  litres: "l",
  tsp: "tsp",
  teaspoon: "tsp",
  teaspoons: "tsp",
  tbsp: "tbsp",
  tablespoon: "tbsp",
  tablespoons: "tbsp",
  cup: "cup",
  cups: "cup",
  "fl oz": "fl oz",
  floz: "fl oz",
  "fluid ounce": "fl oz",
  "fluid ounces": "fl oz",
  pint: "pint",
  pints: "pint",
  pt: "pint",
  quart: "quart",
  quarts: "quart",
  qt: "quart",
  gallon: "gallon",
  gallons: "gallon",
  gal: "gallon",
  ...COUNT_UNITS,
};

const UNIT_WORDS = Object.keys(UNIT_ALIASES).sort((a, b) => b.length - a.length);

export const TYPICAL_EACH_GRAMS: Record<string, number> = {
  "chicken thighs": 125,
  "salmon fillets": 150,
  "pork chops": 180,
};

export const TYPICAL_PACK_METRIC: Record<string, { quantity: number; unit: "g" | "ml" }> = {
  carrots: { quantity: 1000, unit: "g" },
  carrot: { quantity: 1000, unit: "g" },
  apple: { quantity: 1000, unit: "g" },
  apples: { quantity: 1000, unit: "g" },
  tomato: { quantity: 600, unit: "g" },
  tomatoes: { quantity: 600, unit: "g" },
};

const PACK_CONTAINERS = new Set([
  "pack",
  "packs",
  "bag",
  "bags",
  "box",
  "boxes",
  "bottle",
  "bottles",
  "jar",
  "jars",
  "can",
  "cans",
  "carton",
  "cartons",
  "tub",
  "tubs",
  "block",
  "blocks",
  "wedge",
  "wedges",
]);

const CONTAINER_SINGULAR: Record<string, string> = {
  packs: "pack",
  bags: "bag",
  boxes: "box",
  bottles: "bottle",
  jars: "jar",
  cans: "can",
  cartons: "carton",
  tubs: "tub",
  blocks: "block",
  wedges: "wedge",
  bunches: "bunch",
  loaves: "loaf",
  heads: "head",
};

export function normalizeName(name: string) {
  return name.trim().toLowerCase();
}

export function canonicalUnit(unit: string) {
  return UNIT_ALIASES[normalizeName(unit)] ?? normalizeName(unit);
}

export function convertQuantity(quantity: number, fromUnit: string, toUnit: string) {
  const from = canonicalUnit(fromUnit);
  const to = canonicalUnit(toUnit);
  if (from === to) return quantity;
  if (TO_ML[from] && TO_ML[to]) {
    return (quantity * TO_ML[from]) / TO_ML[to];
  }
  if (TO_G[from] && TO_G[to]) {
    return (quantity * TO_G[from]) / TO_G[to];
  }
  return null;
}

export function toStoredMeasure(quantity: number, unit: string) {
  const canonical = canonicalUnit(unit || "each");
  if (TO_G[canonical]) {
    return { quantity: quantity * TO_G[canonical], unit: "g" };
  }
  if (TO_ML[canonical]) {
    return { quantity: quantity * TO_ML[canonical], unit: "ml" };
  }
  return { quantity, unit: COUNT_UNITS[canonical] ?? canonical };
}

function roundDisplay(quantity: number, digits = 1) {
  const factor = 10 ** digits;
  const rounded = Math.round(quantity * factor) / factor;
  if (Math.abs(rounded - Math.round(rounded)) < 0.05) return Math.round(rounded);
  return rounded;
}

function formatNumber(quantity: number) {
  if (Math.abs(quantity - Math.round(quantity)) < 0.05) return String(Math.round(quantity));
  return String(roundDisplay(quantity, quantity >= 10 ? 1 : 2));
}

export function formatAmount(quantity: number, unit: string) {
  const rounded = quantity >= 10 ? Math.round(quantity) : Math.round(quantity * 10) / 10;
  return `${rounded} ${unit}`.trim();
}

export function formatStoredMeasure(quantity: number, unit: string, system: UnitSystem = "metric") {
  const stored = toStoredMeasure(quantity, unit);
  if (stored.unit === "g") {
    if (system === "imperial") {
      const ounces = stored.quantity / TO_G.oz;
      if (ounces >= 16) return `${formatNumber(ounces / 16)} lb`;
      return `${formatNumber(ounces)} oz`;
    }
    if (stored.quantity >= 1000) return `${formatNumber(stored.quantity / 1000)} kg`;
    return `${formatNumber(stored.quantity)} g`;
  }
  if (stored.unit === "ml") {
    if (system === "imperial") {
      if (stored.quantity < 15) return `${formatNumber(stored.quantity / TO_ML.tsp)} tsp`;
      if (stored.quantity < 60) return `${formatNumber(stored.quantity / TO_ML.tbsp)} tbsp`;
      if (stored.quantity < 960) return `${formatNumber(stored.quantity / TO_ML.cup)} cups`;
      return `${formatNumber(stored.quantity / TO_ML.quart)} qt`;
    }
    if (stored.quantity >= 1000) return `${formatNumber(stored.quantity / 1000)} l`;
    return `${formatNumber(stored.quantity)} ml`;
  }
  const count = formatNumber(stored.quantity);
  if (stored.unit === "each") return `${count} each`;
  if (stored.quantity === 1) return `${count} ${stored.unit}`;
  if (stored.unit === "bunch") return `${count} bunches`;
  if (stored.unit === "clove") return `${count} cloves`;
  if (stored.unit === "loaf") return `${count} loaves`;
  return `${count} ${stored.unit}`;
}

function parseQuantityToken(text: string) {
  const mixed = text.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (mixed) return Number(mixed[1]) + Number(mixed[2]) / Number(mixed[3]);
  const fraction = text.match(/^(\d+)\/(\d+)$/);
  if (fraction) return Number(fraction[1]) / Number(fraction[2]);
  const numeric = Number(text);
  return Number.isFinite(numeric) ? numeric : null;
}

export function parseIngredientLine(line: string) {
  const trimmed = line.trim().replace(/\s+/g, " ");
  if (!trimmed) return null;
  const quantityMatch = trimmed.match(/^(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:\.\d+)?)\s*(.*)$/);
  if (!quantityMatch) {
    return { name: trimmed, ...toStoredMeasure(1, "each") };
  }
  const quantity = parseQuantityToken(quantityMatch[1]);
  if (quantity == null) return { name: trimmed, ...toStoredMeasure(1, "each") };
  const rest = quantityMatch[2].trim();
  const unitWord = UNIT_WORDS.find((word) => rest.toLowerCase() === word || rest.toLowerCase().startsWith(`${word} `));
  if (!unitWord) {
    return { name: rest || trimmed, ...toStoredMeasure(quantity, "each") };
  }
  const name = rest.slice(unitWord.length).trim() || rest;
  return { name, ...toStoredMeasure(quantity, unitWord) };
}

export function groceryContainer(packageLabel: string) {
  const match = packageLabel.trim().match(/^\d+\s+([a-z]+)/i);
  return match?.[1]?.toLowerCase() ?? "";
}

export function groceryPackMetric(name: string, packageSize: number, packageUnit: string) {
  const stored = toStoredMeasure(packageSize, packageUnit);
  if (stored.unit === "g" || stored.unit === "ml") return stored;
  const eachGrams = TYPICAL_EACH_GRAMS[normalizeName(name)];
  if (eachGrams && stored.unit === "each") {
    return { quantity: packageSize * eachGrams, unit: "g" };
  }
  return TYPICAL_PACK_METRIC[normalizeName(name)] ?? null;
}

function singularContainer(container: string) {
  return CONTAINER_SINGULAR[container] ?? container;
}

function pluralContainer(container: string, count: number) {
  const singular = singularContainer(container);
  if (count === 1) return singular;
  if (singular === "box") return "boxes";
  if (singular === "bunch") return "bunches";
  if (singular === "loaf") return "loaves";
  if (singular === "dozen") return "dozen";
  if (singular.endsWith("s")) return singular;
  return `${singular}s`;
}

export function formatGroceryMeasure(options: {
  packages: number;
  name: string;
  packageLabel: string;
  packageSize?: number;
  packageUnit?: string;
  custom?: boolean;
}) {
  const packages = Math.max(1, Math.round(options.packages));
  if (options.custom) return packages <= 1 ? options.name : `${packages} × ${options.name}`;

  const container = groceryContainer(options.packageLabel);
  const packageSize = options.packageSize ?? 1;
  const packageUnit = options.packageUnit ?? "each";
  const metric = groceryPackMetric(options.name, packageSize, packageUnit);
  const storedUnit = canonicalUnit(packageUnit);
  const packLike =
    PACK_CONTAINERS.has(container) ||
    storedUnit === "pack" ||
    storedUnit === "bag" ||
    storedUnit === "box";

  if (container === "bunch" || storedUnit === "bunch") {
    return `${packages} ${pluralContainer("bunch", packages)} ${options.name}`;
  }
  if (container === "dozen") {
    return `${packages} dozen ${options.name}`;
  }
  if (container === "loaf" || storedUnit === "loaf") {
    return `${packages} ${pluralContainer("loaf", packages)} ${options.name}`;
  }
  if (container === "head") {
    return `${packages} ${pluralContainer("head", packages)} ${options.name}`;
  }

  if (packLike) {
    const noun = pluralContainer(container || storedUnit || "pack", packages);
    if (metric) {
      return `${packages} ${noun} of ${options.name} (${formatStoredMeasure(metric.quantity * packages, metric.unit)})`;
    }
    if (storedUnit === "each" || storedUnit === "clove") {
      return `${formatStoredMeasure(packageSize * packages, storedUnit)} ${options.name}`;
    }
    return `${packages} ${noun} of ${options.name}`;
  }

  const stored = toStoredMeasure(packageSize * packages, packageUnit);
  if (stored.unit === "each" || stored.unit === "clove") {
    return `${formatStoredMeasure(stored.quantity, stored.unit)} ${options.name}`;
  }
  if (stored.unit === "g" || stored.unit === "ml") {
    return `${formatStoredMeasure(stored.quantity, stored.unit)} ${options.name}`;
  }
  return `${packages} ${options.packageLabel.replace(/^1\s/, "")}`;
}
