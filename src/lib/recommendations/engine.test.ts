import test from "node:test";
import assert from "node:assert/strict";
import {
  evaluateColorHarmony,
  generateOutfitRecommendations,
} from "./engine.ts";
import type { WardrobeItem } from "../../types/database.ts";

function makeItem(
  overrides: Partial<WardrobeItem> & Pick<WardrobeItem, "id" | "name" | "category">
): WardrobeItem {
  return {
    user_id: "user-1",
    type: "T-Shirt",
    color: "Ivory",
    season: "All-Season",
    occasion: "Everyday",
    image_url: "/api/wardrobe/image?path=user-1/sample.jpg",
    image_path: "user-1/sample.jpg",
    description: null,
    created_at: "2026-11-29T00:00:00Z",
    updated_at: "2026-11-29T00:00:00Z",
    ...overrides,
  };
}

test("returns incomplete status when footwear is missing and never invents items", () => {
  const wardrobe: WardrobeItem[] = [
    makeItem({ id: "t1", name: "Ivory Linen Shirt", category: "Tops" }),
    makeItem({
      id: "b1",
      name: "Charcoal Trousers",
      category: "Bottoms",
      color: "Charcoal",
    }),
  ];

  const result = generateOutfitRecommendations(wardrobe);
  assert.equal(result.status, "incomplete");
  assert.deepEqual(result.missingCategories, ["Footwear"]);
  assert.equal(result.recommendations.length, 0);
});

test("generates explainable ranked outfits using only owned wardrobe items", () => {
  const wardrobe: WardrobeItem[] = [
    makeItem({
      id: "t1",
      name: "Ivory Oxford Shirt",
      category: "Tops",
      color: "Ivory",
      occasion: "Formal",
      season: "Autumn",
    }),
    makeItem({
      id: "t2",
      name: "Olive Tee",
      category: "Tops",
      color: "Olive",
      occasion: "Casual",
      season: "Summer",
    }),
    makeItem({
      id: "b1",
      name: "Charcoal Tailored Trousers",
      category: "Bottoms",
      color: "Charcoal",
      occasion: "Formal",
      season: "All-Season",
    }),
    makeItem({
      id: "b2",
      name: "Beige Chinos",
      category: "Bottoms",
      color: "Beige",
      occasion: "Casual",
      season: "Summer",
    }),
    makeItem({
      id: "f1",
      name: "Black Leather Loafers",
      category: "Footwear",
      color: "Black",
      occasion: "Formal",
      season: "All-Season",
    }),
    makeItem({
      id: "f2",
      name: "White Minimal Sneakers",
      category: "Footwear",
      color: "White",
      occasion: "Casual",
      season: "Summer",
    }),
    makeItem({
      id: "o1",
      name: "Camel Tailored Blazer",
      category: "Outerwear",
      color: "Camel",
      occasion: "Formal",
      season: "Autumn",
    }),
    makeItem({
      id: "a1",
      name: "Minimalist Watch",
      category: "Accessories",
      color: "Black",
      occasion: "Formal",
      season: "All-Season",
    }),
  ];

  const formalResult = generateOutfitRecommendations(
    wardrobe,
    { occasion: "Formal", season: "Autumn" },
    "Autumn"
  );

  assert.equal(formalResult.status, "ready");
  assert.equal(formalResult.recommendations.length, 1);

  const topPick = formalResult.recommendations[0];
  assert.equal(topPick.top.id, "t1");
  assert.equal(topPick.bottom.id, "b1");
  assert.equal(topPick.footwear.id, "f1");
  assert.equal(topPick.outerwear?.id, "o1");
  assert.ok(topPick.score >= 85);
  assert.ok(topPick.reasons.some((r) => r.includes("Formal")));

  const ownedIds = new Set(wardrobe.map((w) => w.id));
  assert.ok(ownedIds.has(topPick.top.id));
  assert.ok(ownedIds.has(topPick.bottom.id));
  assert.ok(ownedIds.has(topPick.footwear.id));
});

test("rejects Summer + Winter seasonal clashes", () => {
  const wardrobe: WardrobeItem[] = [
    makeItem({
      id: "t1",
      name: "Summer Tank",
      category: "Tops",
      season: "Summer",
      occasion: "Casual",
    }),
    makeItem({
      id: "b1",
      name: "Winter Wool Trousers",
      category: "Bottoms",
      color: "Charcoal",
      season: "Winter",
      occasion: "Casual",
    }),
    makeItem({
      id: "f1",
      name: "Winter Boots",
      category: "Footwear",
      color: "Black",
      season: "Winter",
      occasion: "Casual",
    }),
  ];

  const result = generateOutfitRecommendations(wardrobe, { occasion: "Casual" });
  assert.equal(result.status, "no_filter_match");
  assert.equal(result.recommendations.length, 0);
});

test("color harmony scores tonal neutrals higher than clashing Black + Brown", () => {
  const tonal = evaluateColorHarmony(["Ivory", "Taupe", "Charcoal"]);
  const clash = evaluateColorHarmony(["Black", "Brown", "Ivory"]);

  assert.ok(tonal.score > clash.score);
  assert.ok(tonal.reason !== null);
  assert.equal(clash.reason, null);
});
