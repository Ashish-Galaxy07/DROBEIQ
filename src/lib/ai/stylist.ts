import "server-only";

import {
  getOutfits,
  getUserProfile,
  getWardrobeItems,
} from "@/lib/data/wardrobe";
import { generateStylistJson } from "@/lib/ai/gemini";
import type { StylistRequest, StylistResult } from "@/lib/ai/schemas";
import { runGroundedStylist } from "@/lib/ai/stylist-core";

/**
 * Authenticated server-side AI Stylist entrypoint.
 * Always loads the logged-in user's real wardrobe and outfits via RLS-protected queries.
 */
export async function askAuthenticatedStylist(
  request: StylistRequest
): Promise<{ data?: StylistResult; error?: string }> {
  const [wardrobeItems, outfits, { profile }] = await Promise.all([
    getWardrobeItems(),
    getOutfits(),
    getUserProfile(),
  ]);

  return runGroundedStylist({
    request,
    wardrobeItems,
    outfits,
    profile,
    generateResponse: generateStylistJson,
  });
}
