import { describe, expect, it } from "vitest";
import { extractRecipeMetadata } from "../../supabase/functions/_shared/recipe-metadata";

describe("recipe metadata import", () => {
  it("extracts a Chefkoch JSON-LD recipe and scales ingredients to four portions", () => {
    const html = `<script type="application/ld+json">${JSON.stringify({
      "@graph": [
        { "@type": "WebPage", name: "Some other data" },
        {
          "@type": "Recipe",
          name: "Rahmfladen",
          description: "Ein feines Rezept.",
          recipeCategory: "Warm",
          prepTime: "PT20M",
          recipeYield: ["1", "1 Portion"],
          recipeIngredient: [
            "10 g Hefe",
            "1.5 TL Salz",
            "etwas Wasser, lauwarmes",
            "n. B. Speckwürfel",
            "2 Zwiebeln",
            "2 große Zwiebeln",
          ],
          recipeInstructions: [{
            "@type": "HowToSection",
            itemListElement: [
              { "@type": "HowToStep", text: "Teig anrühren." },
              { "@type": "HowToStep", text: "Backen." },
            ],
          }],
        },
      ],
    })}</script>`;

    expect(extractRecipeMetadata(html)).toEqual({
      title: "Rahmfladen",
      description: "Ein feines Rezept.",
      category: "Warm",
      prep_minutes: 20,
      ingredients: [
        { name: "Hefe", quantity: 40, unit: "g" },
        { name: "Salz", quantity: 6, unit: "TL" },
        { name: "Wasser, lauwarmes", quantity: null, unit: "" },
        { name: "Speckwürfel", quantity: null, unit: "" },
        { name: "Zwiebeln", quantity: 8, unit: "" },
        { name: "große Zwiebeln", quantity: 8, unit: "" },
      ],
      steps: ["Teig anrühren.", "Backen."],
    });
  });

  it("supports schema.org Recipe objects and common fractional quantities", () => {
    const html = `<script type="application/ld+json">${JSON.stringify({
      "@type": "Recipe",
      name: "Suppe",
      recipeYield: "2 Portionen",
      recipeIngredient: ["1/2 l Brühe", "1 1/2 EL Öl", "1 Pck. Tomaten"],
      recipeInstructions: ["Gemüse schneiden.", "Alles kochen."],
    })}</script>`;

    expect(extractRecipeMetadata(html)?.ingredients).toEqual([
      { name: "Brühe", quantity: 1, unit: "l" },
      { name: "Öl", quantity: 3, unit: "EL" },
      { name: "Tomaten", quantity: 2, unit: "Pck." },
    ]);
  });

  it("scales fractional yields and accepts recipes with partial structured data", () => {
    const html = `<script type="application/ld+json">${JSON.stringify({
      "@type": "Recipe",
      name: "Kleiner Kuchen",
      recipeCategory: ["Dessert", "Backen"],
      recipeYield: "1 1/2 Portionen",
      recipeIngredient: ["3 EL Öl"],
    })}</script>`;

    expect(extractRecipeMetadata(html)).toEqual({
      title: "Kleiner Kuchen",
      description: "",
      category: "Dessert, Backen",
      prep_minutes: null,
      ingredients: [{ name: "Öl", quantity: 8, unit: "EL" }],
      steps: [],
    });
  });

  it("returns null for pages without a complete machine-readable recipe", () => {
    expect(extractRecipeMetadata("<html><title>Plain page</title></html>")).toBeNull();
    expect(extractRecipeMetadata('<script type="application/ld+json">{"@type":"Recipe","name":"Incomplete"}</script>'))
      .toBeNull();
  });

  it("extracts ingredients and instructions from Chefkoch's printable recipe page", () => {
    const html = `
      <h1>Mittelalterliche Rahmfladen</h1>
      <p>Für <strong>1</strong> Portionen</p>
      <table>
        <tr class="ds-ingredients-table__tr">
          <td><div>10<!--[-->&nbsp;g<!--]--></div></td>
          <td><span class="ds-ingredients-table__ingredient-name">Hefe</span></td>
        </tr>
        <tr class="ds-ingredients-table__tr">
          <td><div>etwas</div></td>
          <td><span class="ds-ingredients-table__ingredient-name">Wasser, lauwarmes</span></td>
        </tr>
      </table>
      <div class="ds-preparation-times__time">20 Min.</div>
      <div class="ds-preparation-times__title">Arbeitszeit</div>
      <span data-testid="recipe-instruction">Teig anrühren.</span>
      <span data-testid="recipe-instruction">Fladen backen.</span>
    `;

    expect(extractRecipeMetadata(html)).toEqual({
      title: "Mittelalterliche Rahmfladen",
      description: "",
      category: "",
      prep_minutes: 20,
      ingredients: [
        { name: "Hefe", quantity: 40, unit: "g" },
        { name: "Wasser, lauwarmes", quantity: null, unit: "" },
      ],
      steps: ["Teig anrühren.", "Fladen backen."],
    });
  });
});
