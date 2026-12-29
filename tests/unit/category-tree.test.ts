import { describe, expect, test } from "bun:test";
import {
  CATEGORY_BY_PATH,
  categorySlugsForFilter,
  listingCategorySlug,
} from "../../src/lib/category-tree";

function subtreeSlugs(path: string): string[] {
  const node = CATEGORY_BY_PATH.get(path)!;
  const out: string[] = [];
  const walk = (n: typeof node) => {
    out.push(listingCategorySlug(n));
    n.children.forEach(walk);
  };
  walk(node);
  return out;
}

describe("categorySlugsForFilter", () => {
  test("unknown values fall back to the raw slug", () => {
    expect(categorySlugsForFilter("does-not-exist")).toEqual(["does-not-exist"]);
  });

  test("includes recursive descendants, not just direct children", () => {
    const node = CATEGORY_BY_PATH.get("computers");
    expect(node).toBeDefined();
    const expected = subtreeSlugs("computers");
    const actual = categorySlugsForFilter("computers");

    expect(actual).toEqual(expected);
    expect(actual).toContain("computers");
    expect(actual).toContain("computers/components");
    // Depth-3 leaves under a depth-2 parent must be included as well.
    expect(actual).toContain("components/graphics-cards");
    expect(actual).toContain("monitors/gaming-monitors");
    expect(actual.length).toBeGreaterThan(node!.children.length + 1);
    expect(new Set(actual).size).toBe(actual.length);
  });

  test("a leaf filter resolves to only itself", () => {
    const leaf = CATEGORY_BY_PATH.get("computers/components/graphics-cards")!;
    expect(categorySlugsForFilter("computers/components/graphics-cards")).toEqual([
      listingCategorySlug(leaf),
    ]);
  });

  test("every top-level node expands to itself plus descendants", () => {
    const actual = categorySlugsForFilter("fashion");
    expect(actual).toEqual(subtreeSlugs("fashion"));
    expect(actual[0]).toBe("fashion");
  });
});
