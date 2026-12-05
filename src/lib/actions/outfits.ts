"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import { outfitSchema, uuidSchema, type OutfitInput } from "@/lib/validators";
import type { ClothingCategory, OutfitSlot } from "@/types/database";

function buildOutfitSlotRows(outfitId: string, data: OutfitInput) {
  const rows: Array<{
    outfit_id: string;
    wardrobe_item_id: string;
    slot: OutfitSlot;
  }> = [
    { outfit_id: outfitId, wardrobe_item_id: data.top_id, slot: "top" },
    { outfit_id: outfitId, wardrobe_item_id: data.bottom_id, slot: "bottom" },
    {
      outfit_id: outfitId,
      wardrobe_item_id: data.footwear_id,
      slot: "footwear",
    },
  ];

  if (data.outerwear_id) {
    rows.push({
      outfit_id: outfitId,
      wardrobe_item_id: data.outerwear_id,
      slot: "outerwear",
    });
  }
  if (data.accessory_id) {
    rows.push({
      outfit_id: outfitId,
      wardrobe_item_id: data.accessory_id,
      slot: "accessory",
    });
  }

  return rows;
}

const EXPECTED_CATEGORY_BY_SLOT: Record<OutfitSlot, ClothingCategory> = {
  top: "Tops",
  bottom: "Bottoms",
  footwear: "Footwear",
  outerwear: "Outerwear",
  accessory: "Accessories",
};

async function validateOwnedOutfitItems(
  supabase: Awaited<ReturnType<typeof requireAuthenticatedUser>>["supabase"],
  userId: string,
  data: OutfitInput
): Promise<string | null> {
  const requestedSlots: Array<{ id: string; slot: OutfitSlot }> = [
    { id: data.top_id, slot: "top" },
    { id: data.bottom_id, slot: "bottom" },
    { id: data.footwear_id, slot: "footwear" },
    ...(data.outerwear_id
      ? [{ id: data.outerwear_id, slot: "outerwear" as const }]
      : []),
    ...(data.accessory_id
      ? [{ id: data.accessory_id, slot: "accessory" as const }]
      : []),
  ];

  const uniqueIds = new Set(requestedSlots.map((s) => s.id));
  if (uniqueIds.size !== requestedSlots.length) {
    return "Each outfit slot must reference a distinct wardrobe piece.";
  }

  const { data: ownedItems, error } = await supabase
    .from("wardrobe_items")
    .select("id, category")
    .eq("user_id", userId)
    .in("id", Array.from(uniqueIds));

  if (error) {
    return "Unable to verify wardrobe item ownership.";
  }

  if (!ownedItems || ownedItems.length !== uniqueIds.size) {
    return "All selected clothing pieces must belong to your wardrobe.";
  }

  const categoryById = new Map(
    ownedItems.map((item) => [item.id, item.category as ClothingCategory])
  );

  for (const entry of requestedSlots) {
    if (categoryById.get(entry.id) !== EXPECTED_CATEGORY_BY_SLOT[entry.slot]) {
      return `Selected item does not match the ${entry.slot} category.`;
    }
  }

  return null;
}

export async function createOutfitAction(
  input: OutfitInput
): Promise<{ id?: string; error?: string }> {
  const parsed = outfitSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid outfit data." };
  }

  const { supabase, user } = await requireAuthenticatedUser();

  const itemValidationError = await validateOwnedOutfitItems(
    supabase,
    user.id,
    parsed.data
  );
  if (itemValidationError) {
    return { error: itemValidationError };
  }

  const { data: outfit, error: outfitError } = await supabase
    .from("outfits")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      occasion: parsed.data.occasion,
      season: parsed.data.season,
      notes: parsed.data.notes || null,
      is_favorite: parsed.data.is_favorite,
    })
    .select("id")
    .single();

  if (outfitError || !outfit) {
    return { error: "Could not create outfit. Please try again." };
  }

  const slotRows = buildOutfitSlotRows(outfit.id, parsed.data);
  const { error: itemsError } = await supabase
    .from("outfit_items")
    .insert(slotRows);

  if (itemsError) {
    await supabase
      .from("outfits")
      .delete()
      .eq("id", outfit.id)
      .eq("user_id", user.id);
    return { error: "Could not attach wardrobe pieces to outfit." };
  }

  revalidatePath("/studio");
  revalidatePath("/dashboard");
  revalidatePath("/planner");
  revalidatePath("/recommendations");

  return { id: outfit.id };
}

export async function updateOutfitAction(
  outfitId: string,
  input: OutfitInput
): Promise<{ error?: string }> {
  if (!uuidSchema.safeParse(outfitId).success) {
    return { error: "Invalid outfit identifier." };
  }

  const parsed = outfitSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid outfit data." };
  }

  const { supabase, user } = await requireAuthenticatedUser();

  const { data: existing } = await supabase
    .from("outfits")
    .select(
      "id, name, occasion, season, notes, is_favorite, outfit_items(wardrobe_item_id, slot)"
    )
    .eq("id", outfitId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existing) {
    return { error: "Outfit not found." };
  }

  const itemValidationError = await validateOwnedOutfitItems(
    supabase,
    user.id,
    parsed.data
  );
  if (itemValidationError) {
    return { error: itemValidationError };
  }

  const rollbackOutfitMetadata = async () => {
    await supabase
      .from("outfits")
      .update({
        name: existing.name,
        occasion: existing.occasion,
        season: existing.season,
        notes: existing.notes,
        is_favorite: existing.is_favorite,
      })
      .eq("id", outfitId)
      .eq("user_id", user.id);
  };

  const { error: updateError } = await supabase
    .from("outfits")
    .update({
      name: parsed.data.name,
      occasion: parsed.data.occasion,
      season: parsed.data.season,
      notes: parsed.data.notes || null,
      is_favorite: parsed.data.is_favorite,
    })
    .eq("id", outfitId)
    .eq("user_id", user.id);

  if (updateError) {
    return { error: "Could not update outfit. Please try again." };
  }

  const { error: clearError } = await supabase
    .from("outfit_items")
    .delete()
    .eq("outfit_id", outfitId);

  if (clearError) {
    await rollbackOutfitMetadata();
    return { error: "Could not update outfit garments. Please try again." };
  }

  const { error: insertError } = await supabase
    .from("outfit_items")
    .insert(buildOutfitSlotRows(outfitId, parsed.data));

  if (insertError) {
    const previousItems = (
      (existing.outfit_items as Array<{
        wardrobe_item_id: string;
        slot: OutfitSlot;
      }> | null) ?? []
    ).map((entry) => ({
      outfit_id: outfitId,
      wardrobe_item_id: entry.wardrobe_item_id,
      slot: entry.slot,
    }));

    if (previousItems.length > 0) {
      await supabase.from("outfit_items").insert(previousItems);
    }
    await rollbackOutfitMetadata();
    return { error: "Could not save updated outfit garments." };
  }

  revalidatePath("/studio");
  revalidatePath("/stylist");
  revalidatePath("/dashboard");
  revalidatePath("/planner");

  return {};
}

export async function toggleOutfitFavoriteAction(
  outfitId: string,
  nextFavorite: boolean
): Promise<{ error?: string }> {
  if (!uuidSchema.safeParse(outfitId).success || typeof nextFavorite !== "boolean") {
    return { error: "Invalid favorite request." };
  }

  const { supabase, user } = await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("outfits")
    .update({ is_favorite: nextFavorite })
    .eq("id", outfitId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { error: "Outfit not found." };
  }

  revalidatePath("/studio");
  revalidatePath("/dashboard");
  revalidatePath("/planner");

  return {};
}

export async function deleteOutfitAction(
  outfitId: string
): Promise<{ error?: string }> {
  if (!uuidSchema.safeParse(outfitId).success) {
    return { error: "Invalid outfit identifier." };
  }

  const { supabase, user } = await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("outfits")
    .delete()
    .eq("id", outfitId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { error: "Outfit not found." };
  }

  revalidatePath("/studio");
  revalidatePath("/dashboard");
  revalidatePath("/planner");

  return {};
}
