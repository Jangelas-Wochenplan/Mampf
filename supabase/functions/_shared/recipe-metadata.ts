export interface ImportedRecipeMetadata {
  title: string;
  description: string;
  category: string;
  prep_minutes: number | null;
  ingredients: Array<{ name: string; quantity: number | null; unit: string }>;
  steps: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function findRecipe(value: unknown): Record<string, unknown> | null {
  if (Array.isArray(value)) {
    for (const item of value) {
      const recipe = findRecipe(item);
      if (recipe) return recipe;
    }
    return null;
  }
  if (!isRecord(value)) return null;

  const types = Array.isArray(value["@type"]) ? value["@type"] : [value["@type"]];
  if (types.some((type) => typeof type === "string" && type.toLowerCase() === "recipe")) {
    return value;
  }

  return findRecipe(value["@graph"]);
}

function cleanText(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function parseDuration(value: unknown): number | null {
  if (typeof value !== "string") return null;
  const match = value.match(/^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i);
  if (!match) return null;
  const minutes = Number(match[1] ?? 0) * 1440
    + Number(match[2] ?? 0) * 60
    + Number(match[3] ?? 0)
    + Number(match[4] ?? 0) / 60;
  return minutes > 0 ? Math.ceil(minutes) : null;
}

function parseQuantity(value: string): number | null {
  const fraction = value.match(/^(\d+)\s+(\d+)\/(\d+)$/);
  if (fraction) {
    const denominator = Number(fraction[3]);
    return denominator ? Number(fraction[1]) + Number(fraction[2]) / denominator : null;
  }
  const simpleFraction = value.match(/^(\d+)\/(\d+)$/);
  if (simpleFraction) {
    const denominator = Number(simpleFraction[2]);
    return denominator ? Number(simpleFraction[1]) / denominator : null;
  }
  const numeric = Number(value.replace(",", "."));
  return Number.isFinite(numeric) ? numeric : null;
}

const ingredientUnits = new Set([
  "g", "kg", "mg", "ml", "l", "tl", "el", "cl", "stk", "stk.", "stück", "stück(e)",
  "prise", "prisen", "bund", "bund(e)", "zehe", "zehen", "dose", "dosen",
  "packung", "packungen", "päckchen", "pck.", "pck", "scheibe", "scheiben",
  "becher", "tasse", "tassen", "glas", "gläser", "liter", "esslöffel", "teelöffel",
  "blatt", "blätter", "stange", "stangen", "kopf", "flasche", "flaschen", "zweig",
  "portion", "portionen", "spritzer", "handvoll",
]);

function parseIngredient(value: unknown, servings: number): ImportedRecipeMetadata["ingredients"][number] | null {
  const ingredient = cleanText(value).replace(/\u00a0/g, " ");
  if (!ingredient) return null;

  const prefix = ingredient.match(/^(?:(?:ca\.?|etwa)\s+)?(\d+\s+\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?)\s+(.+)$/i);
  if (!prefix) {
    const name = ingredient.replace(/^(?:n\.\s*b\.|nach belieben|etwas)\s*/i, "").trim();
    return name ? { name, quantity: null, unit: "" } : null;
  }

  const remainder = prefix[2].trim();
  const [candidateUnit, ...nameParts] = remainder.split(/\s+/);
  const hasUnit = ingredientUnits.has(candidateUnit.toLocaleLowerCase("de-DE"));
  const name = (hasUnit ? nameParts.join(" ") : remainder).trim();
  const quantity = parseQuantity(prefix[1]);
  if (!name || quantity === null) return { name: ingredient, quantity: null, unit: "" };
  return {
    name,
    quantity: quantity * (4 / servings),
    unit: hasUnit ? candidateUnit : "",
  };
}

function collectInstructions(value: unknown): string[] {
  if (typeof value === "string") {
    const instruction = cleanText(value);
    return instruction ? [instruction] : [];
  }
  if (Array.isArray(value)) return value.flatMap(collectInstructions);
  if (!isRecord(value)) return [];

  if (typeof value.text === "string") return collectInstructions(value.text);
  if (Array.isArray(value.itemListElement)) return collectInstructions(value.itemListElement);
  return [];
}

export function extractRecipeMetadata(html: string): ImportedRecipeMetadata | null {
  for (const match of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script\s*>/gi)) {
    let data: unknown;
    try {
      data = JSON.parse(match[1].replace(/^\uFEFF/, "").trim());
    } catch {
      continue;
    }

    const recipe = findRecipe(data);
    if (!recipe) continue;

    const rawYield = Array.isArray(recipe.recipeYield) ? recipe.recipeYield[0] : recipe.recipeYield;
    const yieldValue = typeof rawYield === "number"
      ? String(rawYield)
      : typeof rawYield === "string"
        ? rawYield.match(/\d+(?:[.,]\d+)?(?:\s+\d+\/\d+|\/\d+)?/)?.[0]
        : null;
    const parsedServings = yieldValue ? parseQuantity(yieldValue) : null;
    const servings = parsedServings && parsedServings > 0 ? parsedServings : 4;
    const ingredients = Array.isArray(recipe.recipeIngredient)
      ? recipe.recipeIngredient
        .map((item) => parseIngredient(item, servings))
        .filter((item): item is ImportedRecipeMetadata["ingredients"][number] => item !== null)
      : [];
    const steps = collectInstructions(recipe.recipeInstructions);
    const title = cleanText(recipe.name);
    const category = Array.isArray(recipe.recipeCategory)
      ? recipe.recipeCategory.map(cleanText).filter(Boolean).join(", ")
      : cleanText(recipe.recipeCategory);

    if (!title || (!ingredients.length && !steps.length)) continue;
    return {
      title,
      description: cleanText(recipe.description),
      category,
      prep_minutes: parseDuration(recipe.prepTime),
      ingredients,
      steps,
    };
  }
  return null;
}
