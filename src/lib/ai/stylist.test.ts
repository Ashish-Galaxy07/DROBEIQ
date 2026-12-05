import test from "node:test";
import assert from "node:assert/strict";
import { stylistRequestSchema } from "./schemas.ts";
import { prepareStylistContext, runGroundedStylist } from "./stylist-core.ts";
import type { OutfitWithItems, WardrobeItem } from "../../types/database.ts";

const TOP_ID = "11111111-1111-4111-8111-111111111111";
const BOTTOM_ID = "22222222-2222-4222-8222-222222222222";
const FOOTWEAR_ID = "33333333-3333-4333-8333-333333333333";
const OUTERWEAR_ID = "44444444-4444-4444-8444-444444444444";
const ACCESSORY_ID = "55555555-5555-4555-8555-555555555555";
const OUTFIT_ID = "66666666-6666-4666-8666-666666666666";
const FABRICATED_ID = "99999999-9999-4999-8999-999999999999";

function makeItem(
  overrides: Partial<WardrobeItem> & Pick<WardrobeItem, "id" | "name" | "category">
): WardrobeItem {
  return {
    user_id: "user-secret-uid",
    type: "Oxford Shirt",
    color: "Ivory",
    season: "Autumn",
    occasion: "Formal",
    image_url: "/api/wardrobe/image?path=user-secret-uid/private.jpg",
    image_path: "user-secret-uid/private.jpg",
    description: "Tailored organic cotton",
    created_at: "2026-11-29T00:00:00Z",
    updated_at: "2026-11-29T00:00:00Z",
    ...overrides,
  };
}

const SAMPLE_WARDROBE: WardrobeItem[] = [
  makeItem({
    id: TOP_ID,
    name: "Ivory Oxford Shirt",
    category: "Tops",
    color: "Ivory",
  }),
  makeItem({
    id: BOTTOM_ID,
    name: "Charcoal Tailored Trousers",
    category: "Bottoms",
    type: "Tailored Trousers",
    color: "Charcoal",
  }),
  makeItem({
    id: FOOTWEAR_ID,
    name: "Black Leather Loafers",
    category: "Footwear",
    type: "Leather Loafers",
    color: "Black",
  }),
  makeItem({
    id: OUTERWEAR_ID,
    name: "Camel Wool Blazer",
    category: "Outerwear",
    type: "Tailored Blazer",
    color: "Camel",
  }),
  makeItem({
    id: ACCESSORY_ID,
    name: "Minimalist Watch",
    category: "Accessories",
    type: "Minimalist Watch",
    color: "Black",
  }),
];

const SAMPLE_OUTFITS: OutfitWithItems[] = [
  {
    id: OUTFIT_ID,
    user_id: "user-secret-uid",
    name: "Gallery Presentation",
    occasion: "Formal",
    season: "Autumn",
    notes: "Keep cuffs neat",
    is_favorite: true,
    created_at: "2026-11-29T00:00:00Z",
    updated_at: "2026-11-29T00:00:00Z",
    items: [
      {
        id: "oi-1",
        outfit_id: OUTFIT_ID,
        wardrobe_item_id: TOP_ID,
        slot: "top",
        wardrobe_item: SAMPLE_WARDROBE[0],
      },
      {
        id: "oi-2",
        outfit_id: OUTFIT_ID,
        wardrobe_item_id: BOTTOM_ID,
        slot: "bottom",
        wardrobe_item: SAMPLE_WARDROBE[1],
      },
      {
        id: "oi-3",
        outfit_id: OUTFIT_ID,
        wardrobe_item_id: FOOTWEAR_ID,
        slot: "footwear",
        wardrobe_item: SAMPLE_WARDROBE[2],
      },
    ],
  },
];

test("validates stylistRequestSchema for ask and critique modes", () => {
  assert.equal(
    stylistRequestSchema.safeParse({
      mode: "ask",
      prompt: "What should I wear to an autumn gallery opening?",
    }).success,
    true
  );

  assert.equal(
    stylistRequestSchema.safeParse({
      mode: "ask",
      prompt: "hi",
    }).success,
    false
  );

  assert.equal(
    stylistRequestSchema.safeParse({
      mode: "critique",
      prompt: "How can I elevate this outfit?",
    }).success,
    false
  );

  assert.equal(
    stylistRequestSchema.safeParse({
      mode: "critique",
      prompt: "How can I elevate this outfit?",
      targetOutfitId: OUTFIT_ID,
    }).success,
    true
  );
});

test("prepareStylistContext strips image URLs, image paths, user IDs, and PII", () => {
  const ctx = prepareStylistContext({
    wardrobeItems: SAMPLE_WARDROBE,
    outfits: SAMPLE_OUTFITS,
    profile: {
      style_preference: "Minimalist",
      default_season: "Autumn",
    },
  });

  const serialized = JSON.stringify(ctx);
  assert.equal(serialized.includes("user-secret-uid"), false);
  assert.equal(serialized.includes("/api/wardrobe/image"), false);
  assert.equal(serialized.includes("private.jpg"), false);
  assert.equal(ctx.wardrobe.length, 5);
  assert.equal(ctx.wardrobe[0].id, TOP_ID);
});

test("accepts valid Gemini structured output and enriches with deterministic score breakdown", async () => {
  const res = await runGroundedStylist({
    request: {
      mode: "critique",
      prompt: "Critique my gallery outfit and suggest a layered upgrade.",
      targetOutfitId: OUTFIT_ID,
    },
    wardrobeItems: SAMPLE_WARDROBE,
    outfits: SAMPLE_OUTFITS,
    profile: { style_preference: "Minimalist", default_season: "Autumn" },
    generateResponse: async () => ({
      model: "gemini-3.5-flash-lite",
      text: JSON.stringify({
        reply:
          "Your Ivory Oxford Shirt and Charcoal Trousers form a crisp tonal foundation. Adding the Camel Wool Blazer elevates it for Autumn.",
        suggestedOutfits: [
          {
            title: "Layered Gallery Edit",
            occasion: "Formal",
            season: "Autumn",
            topId: TOP_ID,
            bottomId: BOTTOM_ID,
            footwearId: FOOTWEAR_ID,
            outerwearId: OUTERWEAR_ID,
            accessoryId: ACCESSORY_ID,
            explanation: "Balanced ivory, camel, and charcoal tones.",
            whyItWorks: [
              "Compatible neutral & warm camel palette",
              "Suited for Formal Autumn layering",
            ],
          },
        ],
        outfitFeedback: {
          outfitId: OUTFIT_ID,
          strengths: ["Strong light-dark contrast between ivory and charcoal"],
          improvements: ["Add an outer layer for cooler gallery interiors"],
          swapSuggestions: [
            {
              slot: "outerwear",
              suggestedItemId: OUTERWEAR_ID,
              reason: "Camel blazer adds warmth and tailored structure.",
            },
          ],
        },
        wardrobeGaps: [],
      }),
    }),
  });

  assert.equal(res.error, undefined);
  assert.ok(res.data);
  assert.equal(res.data.source, "gemini");
  assert.equal(res.data.suggestedOutfits.length, 1);
  assert.equal(res.data.suggestedOutfits[0].top.id, TOP_ID);
  assert.equal(res.data.suggestedOutfits[0].outerwear?.id, OUTERWEAR_ID);
  assert.ok(res.data.suggestedOutfits[0].scoreBreakdown.total >= 85);
  assert.equal(res.data.outfitFeedback?.swapSuggestions.length, 1);
  assert.equal(res.data.rejectedSuggestionCount, 0);
});

test("rejects fabricated wardrobe IDs and falls back safely when all AI outfits are invalid", async () => {
  const res = await runGroundedStylist({
    request: {
      mode: "ask",
      prompt: "Suggest a formal outfit for tonight.",
      occasion: "Formal",
      season: "Autumn",
    },
    wardrobeItems: SAMPLE_WARDROBE,
    outfits: SAMPLE_OUTFITS,
    profile: { style_preference: "Minimalist", default_season: "Autumn" },
    generateResponse: async () => ({
      model: "gemini-3.5-flash-lite",
      text: JSON.stringify({
        reply: "Try this combination.",
        suggestedOutfits: [
          {
            title: "Hallucinated Look",
            occasion: "Formal",
            season: "Autumn",
            topId: FABRICATED_ID,
            bottomId: BOTTOM_ID,
            footwearId: FOOTWEAR_ID,
            explanation: "Invented shirt.",
            whyItWorks: ["Classic look"],
          },
        ],
        wardrobeGaps: [],
      }),
    }),
  });

  assert.equal(res.error, undefined);
  assert.ok(res.data);
  assert.equal(res.data.source, "deterministic_fallback");
  assert.ok(res.data.suggestedOutfits.length > 0);
  assert.equal(res.data.suggestedOutfits[0].top.id, TOP_ID);
});

test("rejects wrong categories and duplicate items while preserving valid suggestions", async () => {
  const res = await runGroundedStylist({
    request: {
      mode: "ask",
      prompt: "Give me two formal options.",
    },
    wardrobeItems: SAMPLE_WARDROBE,
    outfits: SAMPLE_OUTFITS,
    profile: { style_preference: "Minimalist", default_season: "Autumn" },
    generateResponse: async () => ({
      model: "gemini-3.5-flash-lite",
      text: JSON.stringify({
        reply: "Here are your options.",
        suggestedOutfits: [
          {
            title: "Wrong Category Look",
            occasion: "Formal",
            season: "Autumn",
            topId: BOTTOM_ID, // Wrong category (Bottoms instead of Tops)
            bottomId: TOP_ID,
            footwearId: FOOTWEAR_ID,
            explanation: "Swapped categories.",
            whyItWorks: ["Test"],
          },
          {
            title: "Duplicate Item Look",
            occasion: "Formal",
            season: "Autumn",
            topId: TOP_ID,
            bottomId: TOP_ID, // Duplicate + wrong category
            footwearId: FOOTWEAR_ID,
            explanation: "Duplicate ID.",
            whyItWorks: ["Test"],
          },
          {
            title: "Valid Grounded Look",
            occasion: "Formal",
            season: "Autumn",
            topId: TOP_ID,
            bottomId: BOTTOM_ID,
            footwearId: FOOTWEAR_ID,
            explanation: "Clean verified pairing.",
            whyItWorks: ["Owned items only"],
          },
        ],
        outfitFeedback: {
          outfitId: OUTFIT_ID,
          strengths: ["Cohesive"],
          improvements: [],
          swapSuggestions: [
            {
              slot: "footwear",
              suggestedItemId: ACCESSORY_ID, // Wrong category for footwear
              reason: "Should be rejected",
            },
            {
              slot: "outerwear",
              suggestedItemId: FABRICATED_ID, // Fabricated ID
              reason: "Should be rejected",
            },
          ],
        },
        wardrobeGaps: [],
      }),
    }),
  });

  assert.ok(res.data);
  assert.equal(res.data.source, "gemini");
  assert.equal(res.data.suggestedOutfits.length, 1);
  assert.equal(res.data.suggestedOutfits[0].title, "Valid Grounded Look");
  assert.equal(res.data.outfitFeedback?.swapSuggestions.length, 0);
  assert.equal(res.data.rejectedSuggestionCount, 4);
});

test("falls back deterministically on malformed JSON or schema-invalid responses", async () => {
  const malformedRes = await runGroundedStylist({
    request: { mode: "ask", prompt: "What should I wear today?" },
    wardrobeItems: SAMPLE_WARDROBE,
    outfits: SAMPLE_OUTFITS,
    profile: null,
    generateResponse: async () => ({
      model: "gemini-3.5-flash-lite",
      text: "Here is my advice: {not valid json",
    }),
  });

  assert.ok(malformedRes.data);
  assert.equal(malformedRes.data.source, "deterministic_fallback");
  assert.ok(malformedRes.data.suggestedOutfits.length > 0);

  const schemaInvalidRes = await runGroundedStylist({
    request: { mode: "ask", prompt: "What should I wear today?" },
    wardrobeItems: SAMPLE_WARDROBE,
    outfits: SAMPLE_OUTFITS,
    profile: null,
    generateResponse: async () => ({
      model: "gemini-3.5-flash-lite",
      text: JSON.stringify({ unexpectedField: true }),
    }),
  });

  assert.ok(schemaInvalidRes.data);
  assert.equal(schemaInvalidRes.data.source, "deterministic_fallback");
  assert.ok(schemaInvalidRes.data.suggestedOutfits.length > 0);
});

test("falls back deterministically on Gemini errors without inventing missing wardrobe categories", async () => {
  const completeFallback = await runGroundedStylist({
    request: { mode: "ask", prompt: "Style an outfit for work." },
    wardrobeItems: SAMPLE_WARDROBE,
    outfits: SAMPLE_OUTFITS,
    profile: null,
    generateResponse: async () => {
      throw new Error("GEMINI_API_KEY missing or upstream 503");
    },
  });

  assert.ok(completeFallback.data);
  assert.equal(completeFallback.data.source, "deterministic_fallback");
  assert.ok(completeFallback.data.suggestedOutfits.length > 0);
  assert.ok(completeFallback.data.warning);

  // Incomplete wardrobe (no footwear) must return 0 outfits and never invent shoes
  const incompleteWardrobe = SAMPLE_WARDROBE.filter(
    (item) => item.category !== "Footwear"
  );
  const incompleteFallback = await runGroundedStylist({
    request: { mode: "ask", prompt: "Style an outfit for work." },
    wardrobeItems: incompleteWardrobe,
    outfits: [],
    profile: null,
    generateResponse: async () => {
      throw new Error("API down");
    },
  });

  assert.ok(incompleteFallback.data);
  assert.equal(incompleteFallback.data.source, "deterministic_fallback");
  assert.equal(incompleteFallback.data.suggestedOutfits.length, 0);
  assert.ok(
    incompleteFallback.data.wardrobeGaps.some((g) => g.includes("Footwear"))
  );
});
