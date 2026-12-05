import { z } from "zod";
import {
  OCCASIONS,
  OUTFIT_SLOTS,
  SEASONS,
  type ClothingCategory,
  type Occasion,
  type OutfitSlot,
  type Season,
  type WardrobeItem,
} from "../../types/database.ts";
import type { ScoreBreakdown } from "../recommendations/engine.ts";

export const STYLIST_MODES = ["ask", "critique"] as const;
export type StylistMode = (typeof STYLIST_MODES)[number];

export const stylistRequestSchema = z
  .object({
    mode: z.enum(STYLIST_MODES).default("ask"),
    prompt: z
      .string()
      .trim()
      .min(3, "Please enter a styling question or request (at least 3 characters).")
      .max(500, "Your question must be 500 characters or fewer."),
    occasion: z.enum([...OCCASIONS, "All"]).optional(),
    season: z.enum([...SEASONS, "All"]).optional(),
    weather: z
      .string()
      .trim()
      .max(80, "Weather note must be 80 characters or fewer.")
      .optional(),
    targetOutfitId: z.string().uuid("Select a valid saved outfit.").optional(),
  })
  .superRefine((val, ctx) => {
    if (val.mode === "critique" && !val.targetOutfitId) {
      ctx.addIssue({
        code: "custom",
        path: ["targetOutfitId"],
        message: "Select a saved outfit to critique.",
      });
    }
  });

export type StylistRequest = z.infer<typeof stylistRequestSchema>;

/**
 * Sanitized garment representation sent to Gemini.
 * Intentionally excludes user_id, image_url, image_path, and timestamps.
 */
export interface StylistWardrobeItem {
  id: string;
  name: string;
  category: ClothingCategory;
  type: string;
  color: string;
  season: Season;
  occasion: Occasion;
  description: string | null;
}

/**
 * Sanitized saved outfit representation sent to Gemini.
 * Intentionally excludes user_id, images, and timestamps.
 */
export interface StylistSavedOutfit {
  id: string;
  name: string;
  occasion: Occasion;
  season: Season;
  notes: string | null;
  isFavorite: boolean;
  items: Array<{
    slot: OutfitSlot;
    itemId: string;
  }>;
}

/**
 * Non-PII styling context sent to Gemini.
 * Never includes email, full_name, avatar_url, or user ID.
 */
export interface StylistUserContext {
  stylePreference: string;
  defaultSeason: Season;
  wardrobe: StylistWardrobeItem[];
  savedOutfits: StylistSavedOutfit[];
}

export const geminiSuggestedOutfitSchema = z.object({
  title: z.string().trim().min(1).max(120),
  occasion: z.enum(OCCASIONS),
  season: z.enum(SEASONS),
  topId: z.string().uuid(),
  bottomId: z.string().uuid(),
  footwearId: z.string().uuid(),
  outerwearId: z.string().uuid().nullable().optional(),
  accessoryId: z.string().uuid().nullable().optional(),
  explanation: z.string().trim().min(1).max(400),
  whyItWorks: z.array(z.string().trim().min(1).max(180)).min(1).max(4),
});

export const geminiSwapSuggestionSchema = z.object({
  slot: z.enum(OUTFIT_SLOTS),
  suggestedItemId: z.string().uuid(),
  reason: z.string().trim().min(1).max(200),
});

export const geminiOutfitFeedbackSchema = z.object({
  outfitId: z.string().uuid(),
  strengths: z.array(z.string().trim().min(1).max(200)).max(4),
  improvements: z.array(z.string().trim().min(1).max(200)).max(4),
  swapSuggestions: z.array(geminiSwapSuggestionSchema).max(3).default([]),
});

export const geminiStylistResponseSchema = z.object({
  reply: z.string().trim().min(1).max(2000),
  suggestedOutfits: z.array(geminiSuggestedOutfitSchema).max(4).default([]),
  outfitFeedback: geminiOutfitFeedbackSchema.nullable().optional(),
  wardrobeGaps: z.array(z.string().trim().min(1).max(160)).max(4).default([]),
});

export type GeminiStylistResponse = z.infer<typeof geminiStylistResponseSchema>;

export interface GroundedSuggestedOutfit {
  key: string;
  title: string;
  occasion: Occasion;
  season: Season;
  top: WardrobeItem;
  bottom: WardrobeItem;
  footwear: WardrobeItem;
  outerwear: WardrobeItem | null;
  accessory: WardrobeItem | null;
  explanation: string;
  whyItWorks: string[];
  scoreBreakdown: ScoreBreakdown;
}

export interface GroundedSwapSuggestion {
  slot: OutfitSlot;
  suggestedItem: WardrobeItem;
  reason: string;
}

export interface GroundedOutfitFeedback {
  outfitId: string;
  outfitName: string;
  strengths: string[];
  improvements: string[];
  swapSuggestions: GroundedSwapSuggestion[];
}

export interface StylistResult {
  source: "gemini" | "deterministic_fallback";
  model: string | null;
  reply: string;
  suggestedOutfits: GroundedSuggestedOutfit[];
  outfitFeedback: GroundedOutfitFeedback | null;
  wardrobeGaps: string[];
  rejectedSuggestionCount: number;
  warning: string | null;
}
