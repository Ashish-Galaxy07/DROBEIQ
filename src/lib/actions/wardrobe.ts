"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import {
  buildWardrobeImageUrl,
  isOwnedWardrobeImagePath,
  uuidSchema,
  wardrobeItemSchema,
  type WardrobeItemInput,
} from "@/lib/validators";
import type { WardrobeItem } from "@/types/database";

function resolveValidatedImagePath(
  imagePath: string | null | undefined,
  imageUrl: string,
  userId: string
): string | null {
  if (isOwnedWardrobeImagePath(imagePath, userId)) {
    return imagePath;
  }

  if (imageUrl.startsWith("/api/wardrobe/image?")) {
    try {
      const parsedUrl = new URL(imageUrl, "https://closetiq.local");
      const urlPath = parsedUrl.searchParams.get("path");
      if (isOwnedWardrobeImagePath(urlPath, userId)) {
        return urlPath;
      }
    } catch {
      return null;
    }
  }

  return null;
}

export async function createWardrobeItemAction(
  input: WardrobeItemInput
): Promise<{ data?: WardrobeItem; error?: string }> {
  const parsed = wardrobeItemSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid item details." };
  }

  const { supabase, user } = await requireAuthenticatedUser();

  const validImagePath = resolveValidatedImagePath(
    parsed.data.image_path,
    parsed.data.image_url,
    user.id
  );

  if (!validImagePath) {
    return {
      error: "Invalid garment image reference. Please re-upload your photo.",
    };
  }

  const canonicalImageUrl = buildWardrobeImageUrl(validImagePath);

  const { data, error } = await supabase
    .from("wardrobe_items")
    .insert({
      user_id: user.id,
      name: parsed.data.name,
      category: parsed.data.category,
      type: parsed.data.type,
      color: parsed.data.color,
      season: parsed.data.season,
      occasion: parsed.data.occasion,
      image_url: canonicalImageUrl,
      image_path: validImagePath,
      description: parsed.data.description || null,
    })
    .select("*")
    .single();

  if (error) {
    return { error: "Could not save clothing item. Please try again." };
  }

  revalidatePath("/wardrobe");
  revalidatePath("/dashboard");
  revalidatePath("/studio");
  revalidatePath("/recommendations");

  return { data: data as WardrobeItem };
}

export async function updateWardrobeItemAction(
  id: string,
  input: WardrobeItemInput
): Promise<{ data?: WardrobeItem; error?: string }> {
  if (!uuidSchema.safeParse(id).success) {
    return { error: "Invalid wardrobe item identifier." };
  }

  const parsed = wardrobeItemSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid item details." };
  }

  const { supabase, user } = await requireAuthenticatedUser();

  const { data: existing } = await supabase
    .from("wardrobe_items")
    .select("image_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existing) {
    return { error: "Wardrobe item not found." };
  }

  const validImagePath = resolveValidatedImagePath(
    parsed.data.image_path ?? existing.image_path,
    parsed.data.image_url,
    user.id
  );

  if (!validImagePath) {
    return {
      error: "Invalid garment image reference. Please re-upload your photo.",
    };
  }

  const canonicalImageUrl = buildWardrobeImageUrl(validImagePath);

  const { data, error } = await supabase
    .from("wardrobe_items")
    .update({
      name: parsed.data.name,
      category: parsed.data.category,
      type: parsed.data.type,
      color: parsed.data.color,
      season: parsed.data.season,
      occasion: parsed.data.occasion,
      image_url: canonicalImageUrl,
      image_path: validImagePath,
      description: parsed.data.description || null,
    })
    .eq("id", id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) {
    return { error: "Could not update clothing item. Please try again." };
  }

  if (
    existing.image_path &&
    existing.image_path !== validImagePath &&
    isOwnedWardrobeImagePath(existing.image_path, user.id)
  ) {
    await supabase.storage
      .from("wardrobe-images")
      .remove([existing.image_path]);
  }

  revalidatePath("/wardrobe");
  revalidatePath("/dashboard");
  revalidatePath("/studio");
  revalidatePath("/recommendations");
  revalidatePath("/planner");

  return { data: data as WardrobeItem };
}

export async function deleteWardrobeItemAction(
  id: string
): Promise<{ error?: string }> {
  if (!uuidSchema.safeParse(id).success) {
    return { error: "Invalid wardrobe item identifier." };
  }

  const { supabase, user } = await requireAuthenticatedUser();

  const { data: existing } = await supabase
    .from("wardrobe_items")
    .select("image_path")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!existing) {
    return { error: "Wardrobe item not found." };
  }

  const { error } = await supabase
    .from("wardrobe_items")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { error: "Could not delete clothing item. Please try again." };
  }

  if (isOwnedWardrobeImagePath(existing.image_path, user.id)) {
    await supabase.storage
      .from("wardrobe-images")
      .remove([existing.image_path]);
  }

  revalidatePath("/wardrobe");
  revalidatePath("/dashboard");
  revalidatePath("/studio");
  revalidatePath("/recommendations");
  revalidatePath("/planner");

  return {};
}
