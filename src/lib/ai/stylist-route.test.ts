import test from "node:test";
import assert from "node:assert/strict";
import { runGroundedStylist } from "./stylist-core.ts";
import {
  DEFAULT_STYLIST_DAILY_LIMIT,
  getStylistDailyLimit,
  handleStylistPost,
  type RateLimitStatus,
  type StylistHandlerDeps,
} from "./stylist-service.ts";
import type { OutfitWithItems, WardrobeItem } from "../../types/database.ts";

const USER_A = "aaaa1111-1111-4111-8111-111111111111";
const USER_B = "bbbb2222-2222-4222-8222-222222222222";
const TOP_A = "11111111-1111-4111-8111-111111111111";
const BOTTOM_A = "22222222-2222-4222-8222-222222222222";
const FOOT_A = "33333333-3333-4333-8333-333333333333";
const OUTFIT_B = "77777777-7777-4777-8777-777777777777";

function makeItem(
  userId: string,
  id: string,
  name: string,
  category: WardrobeItem["category"]
): WardrobeItem {
  return {
    id,
    user_id: userId,
    name,
    category,
    type: "Basic",
    color: "Ivory",
    season: "Autumn",
    occasion: "Casual",
    image_url: `/api/wardrobe/image?path=${userId}/img.jpg`,
    image_path: `${userId}/img.jpg`,
    description: null,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  };
}

const USER_A_WARDROBE: WardrobeItem[] = [
  makeItem(USER_A, TOP_A, "Ivory Tee", "Tops"),
  makeItem(USER_A, BOTTOM_A, "Navy Chinos", "Bottoms"),
  makeItem(USER_A, FOOT_A, "White Sneakers", "Footwear"),
];

const USER_B_OUTFITS: OutfitWithItems[] = [
  {
    id: OUTFIT_B,
    user_id: USER_B,
    name: "User B Secret Look",
    occasion: "Casual",
    season: "Autumn",
    notes: null,
    is_favorite: false,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
    items: [],
  },
];

function createAtomicQuotaTracker(limit = DEFAULT_STYLIST_DAILY_LIMIT) {
  const counts = new Map<string, number>();
  return {
    consume(userId: string): RateLimitStatus {
      const current = counts.get(userId) ?? 0;
      const resetAt = "2026-12-03T00:00:00.000Z";
      if (current >= limit) {
        return {
          allowed: false,
          used: current,
          limit,
          remaining: 0,
          resetAt,
        };
      }
      const next = current + 1;
      counts.set(userId, next);
      return {
        allowed: true,
        used: next,
        limit,
        remaining: Math.max(0, limit - next),
        resetAt,
      };
    },
    getUsed(userId: string) {
      return counts.get(userId) ?? 0;
    },
  };
}

function makeDeps(
  overrides: Partial<StylistHandlerDeps> = {}
): StylistHandlerDeps {
  const tracker = createAtomicQuotaTracker(DEFAULT_STYLIST_DAILY_LIMIT);
  return {
    isConfigured: () => true,
    getDailyLimit: () => DEFAULT_STYLIST_DAILY_LIMIT,
    getAuthenticatedUser: async () => ({ id: USER_A }),
    consumeDailyQuota: async () => tracker.consume(USER_A),
    executeStylist: async (request) =>
      runGroundedStylist({
        request,
        wardrobeItems: USER_A_WARDROBE,
        outfits: [],
        profile: { style_preference: "Minimalist", default_season: "Autumn" },
        generateResponse: async () => ({
          model: "gemini-3.5-flash-lite",
          text: JSON.stringify({
            reply: "Clean everyday combination from your wardrobe.",
            suggestedOutfits: [
              {
                title: "Everyday Ivory & Navy",
                occasion: "Casual",
                season: "Autumn",
                topId: TOP_A,
                bottomId: BOTTOM_A,
                footwearId: FOOT_A,
                explanation: "Balanced neutral tones.",
                whyItWorks: ["Cohesive casual palette"],
              },
            ],
            wardrobeGaps: [],
          }),
        }),
      }),
    ...overrides,
  };
}

test("rejects unauthenticated requests with 401 before consuming quota", async () => {
  let quotaCalled = false;
  const res = await handleStylistPost({
    rawBody: { mode: "ask", prompt: "What should I wear today?" },
    deps: makeDeps({
      getAuthenticatedUser: async () => null,
      consumeDailyQuota: async () => {
        quotaCalled = true;
        throw new Error("Should not consume quota");
      },
    }),
  });

  assert.equal(res.status, 401);
  assert.equal(quotaCalled, false);
});

test("validates invalid request bodies and enforces 500-char prompt limit", async () => {
  const tooLongPrompt = "a".repeat(501);
  const longRes = await handleStylistPost({
    rawBody: { mode: "ask", prompt: tooLongPrompt },
    deps: makeDeps(),
  });
  assert.equal(longRes.status, 400);

  const missingCritiqueOutfit = await handleStylistPost({
    rawBody: { mode: "critique", prompt: "Critique my outfit please." },
    deps: makeDeps(),
  });
  assert.equal(missingCritiqueOutfit.status, 400);

  const nonObjectRes = await handleStylistPost({
    rawBody: ["not", "an", "object"],
    deps: makeDeps(),
  });
  assert.equal(nonObjectRes.status, 400);

  const oversizedRes = await handleStylistPost({
    rawBody: { mode: "ask", prompt: "Valid prompt" },
    contentLengthHeader: String(32 * 1024),
    deps: makeDeps(),
  });
  assert.equal(oversizedRes.status, 413);
});

test("enforces cross-user data isolation and ignores client-supplied userId/wardrobeItems", async () => {
  const spoofedItemId = "88888888-8888-4888-8888-888888888888";
  let receivedRequestKeys: string[] = [];

  const spoofRes = await handleStylistPost({
    rawBody: {
      mode: "ask",
      prompt: "Suggest a casual outfit.",
      userId: USER_B,
      wardrobeItems: [makeItem(USER_B, spoofedItemId, "Spoofed Jacket", "Tops")],
      outfits: USER_B_OUTFITS,
    },
    deps: makeDeps({
      executeStylist: async (req) => {
        receivedRequestKeys = Object.keys(req);
        return runGroundedStylist({
          request: req,
          wardrobeItems: USER_A_WARDROBE,
          outfits: [],
          profile: null,
          generateResponse: async () => ({
            model: "gemini-3.5-flash-lite",
            text: JSON.stringify({
              reply: "Grounded for User A only.",
              suggestedOutfits: [
                {
                  title: "User A Look",
                  occasion: "Casual",
                  season: "Autumn",
                  topId: TOP_A,
                  bottomId: BOTTOM_A,
                  footwearId: FOOT_A,
                  explanation: "Owned by User A.",
                  whyItWorks: ["Owned pieces"],
                },
              ],
              wardrobeGaps: [],
            }),
          }),
        });
      },
    }),
  });

  assert.equal(spoofRes.status, 200);
  assert.equal(receivedRequestKeys.includes("userId"), false);
  assert.equal(receivedRequestKeys.includes("wardrobeItems"), false);
  assert.equal(receivedRequestKeys.includes("outfits"), false);

  // User A attempting to critique User B's outfit must fail with 404
  const crossUserCritique = await handleStylistPost({
    rawBody: {
      mode: "critique",
      prompt: "Critique this outfit.",
      targetOutfitId: OUTFIT_B,
    },
    deps: makeDeps(),
  });
  assert.equal(crossUserCritique.status, 404);
});

test("enforces daily rate limit of 20 requests and rejects 21st with 429", async () => {
  const tracker = createAtomicQuotaTracker(20);
  const deps = makeDeps({
    consumeDailyQuota: async () => tracker.consume(USER_A),
  });

  for (let i = 1; i <= 20; i++) {
    const res = await handleStylistPost({
      rawBody: { mode: "ask", prompt: `Styling question #${i}` },
      deps,
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers?.["X-RateLimit-Remaining"], String(20 - i));
  }

  const blocked = await handleStylistPost({
    rawBody: { mode: "ask", prompt: "Styling question #21" },
    deps,
  });
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers?.["X-RateLimit-Remaining"], "0");
  assert.ok(blocked.headers?.["Retry-After"]);
});

test("handles concurrent requests without exceeding daily rate limit", async () => {
  const tracker = createAtomicQuotaTracker(20);
  const deps = makeDeps({
    consumeDailyQuota: async () => tracker.consume(USER_A),
  });

  const responses = await Promise.all(
    Array.from({ length: 30 }, (_, idx) =>
      handleStylistPost({
        rawBody: { mode: "ask", prompt: `Concurrent prompt ${idx + 1}` },
        deps,
      })
    )
  );

  const succeeded = responses.filter((r) => r.status === 200);
  const rateLimited = responses.filter((r) => r.status === 429);

  assert.equal(succeeded.length, 20);
  assert.equal(rateLimited.length, 10);
  assert.equal(tracker.getUsed(USER_A), 20);
});

test("Gemini quota failure uses deterministic fallback without bypassing rate limits", async () => {
  const tracker = createAtomicQuotaTracker(20);
  const res = await handleStylistPost({
    rawBody: { mode: "ask", prompt: "Give me an autumn look." },
    deps: makeDeps({
      consumeDailyQuota: async () => tracker.consume(USER_A),
      executeStylist: async (request) =>
        runGroundedStylist({
          request,
          wardrobeItems: USER_A_WARDROBE,
          outfits: [],
          profile: { style_preference: "Minimalist", default_season: "Autumn" },
          generateResponse: async () => {
            throw new Error("RESOURCE_EXHAUSTED: Gemini quota exceeded (429)");
          },
        }),
    }),
  });

  assert.equal(res.status, 200);
  assert.equal(res.body.source, "deterministic_fallback");
  assert.equal(tracker.getUsed(USER_A), 1);
  assert.deepEqual(res.body.rateLimit, {
    limit: 20,
    used: 1,
    remaining: 19,
    resetAt: "2026-12-03T00:00:00.000Z",
  });
});

test("fails closed with 500 on database quota or wardrobe fetch failures", async () => {
  let geminiInvoked = false;
  const quotaDbFailure = await handleStylistPost({
    rawBody: { mode: "ask", prompt: "What should I wear today?" },
    deps: makeDeps({
      consumeDailyQuota: async () => {
        throw new Error("Postgres connection lost");
      },
      executeStylist: async () => {
        geminiInvoked = true;
        throw new Error("Should not execute stylist");
      },
    }),
  });

  assert.equal(quotaDbFailure.status, 500);
  assert.equal(geminiInvoked, false);

  const wardrobeDbFailure = await handleStylistPost({
    rawBody: { mode: "ask", prompt: "What should I wear today?" },
    deps: makeDeps({
      executeStylist: async () => {
        throw new Error("Failed to fetch wardrobe items");
      },
    }),
  });

  assert.equal(wardrobeDbFailure.status, 500);
});

test("parses AI_STYLIST_DAILY_LIMIT safely with 20 default", () => {
  assert.equal(getStylistDailyLimit(undefined), 20);
  assert.equal(getStylistDailyLimit("invalid"), 20);
  assert.equal(getStylistDailyLimit("0"), 20);
  assert.equal(getStylistDailyLimit("35"), 35);
  assert.equal(getStylistDailyLimit("999"), 200);
});
