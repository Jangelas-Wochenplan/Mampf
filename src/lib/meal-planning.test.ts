import { describe, expect, it } from "vitest";
import { chooseRecipesForWeek } from "./meal-planning";

const days = Array.from({ length: 7 }, (_, index) => ({
  date: `2026-11-${String(16 + index).padStart(2, "0")}`,
  excluded: false,
}));

describe("chooseRecipesForWeek", () => {
  it("avoids recipes used in the previous four weeks while fresh choices remain", () => {
    const result = chooseRecipesForWeek(
      [{ id: "recent", title: "Recent", category: "" }, { id: "new", title: "New", category: "" }],
      days.slice(0, 1),
      [{ recipeId: "recent", usedAt: "2026-11-10T12:00:00.000Z" }],
      new Date("2026-11-18T12:00:00.000Z"),
      () => 0,
    );

    expect(result[0].recipeId).toBe("new");
  });

  it("allows recent recipes when that is the only way to fill a day", () => {
    const result = chooseRecipesForWeek(
      [{ id: "only", title: "Only recipe", category: "" }],
      days.slice(0, 1),
      [{ recipeId: "only", usedAt: "2026-11-10T12:00:00.000Z" }],
      new Date("2026-11-18T12:00:00.000Z"),
      () => 0,
    );

    expect(result[0].recipeId).toBe("only");
  });

  it("leaves excluded days empty and avoids duplicates until choices run out", () => {
    const result = chooseRecipesForWeek(
      [{ id: "a", title: "A", category: "" }, { id: "b", title: "B", category: "" }],
      [{ ...days[0], excluded: true }, ...days.slice(1, 4)],
      [],
      new Date("2026-11-18T12:00:00.000Z"),
      () => 0,
    );

    expect(result[0].recipeId).toBeNull();
    expect(result.slice(1, 3).map(({ recipeId }) => recipeId)).toEqual(["a", "b"]);
  });

  it("reserves Sonntagsessen for Sundays and prioritizes it on Sunday", () => {
    const result = chooseRecipesForWeek(
      [
        { id: "everyday", title: "Everyday meal", category: "Lieblingsessen" },
        { id: "sunday", title: "Sunday meal", category: "Sonntagsessen" },
      ],
      days,
      [],
      new Date("2026-11-18T12:00:00.000Z"),
      () => 0,
    );

    expect(result.slice(0, 6).map(({ recipeId }) => recipeId)).toEqual(Array(6).fill("everyday"));
    expect(result[6].recipeId).toBe("sunday");
  });

  it("leaves weekdays unplanned when only Sunday dishes are available", () => {
    const result = chooseRecipesForWeek(
      [{ id: "sunday", title: "Sunday meal", category: "Sonntagsessen" }],
      days,
      [],
      new Date("2026-11-18T12:00:00.000Z"),
      () => 0,
    );

    expect(result.slice(0, 6).map(({ recipeId }) => recipeId)).toEqual(Array(6).fill(null));
    expect(result[6].recipeId).toBe("sunday");
  });
});
