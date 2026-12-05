"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import {
  outfitPlanSchema,
  uuidSchema,
  type OutfitPlanInput,
} from "@/lib/validators";

export async function createOutfitPlanAction(
  input: OutfitPlanInput
): Promise<{ id?: string; error?: string }> {
  const parsed = outfitPlanSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid plan details." };
  }

  const { supabase, user } = await requireAuthenticatedUser();

  const { data: ownedOutfit } = await supabase
    .from("outfits")
    .select("id")
    .eq("id", parsed.data.outfit_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!ownedOutfit) {
    return { error: "Selected outfit does not belong to your account." };
  }

  const { data, error } = await supabase
    .from("outfit_plans")
    .insert({
      user_id: user.id,
      outfit_id: parsed.data.outfit_id,
      planned_date: parsed.data.planned_date,
      notes: parsed.data.notes || null,
    })
    .select("id")
    .single();

  if (error) {
    return { error: "Could not schedule outfit. Please try again." };
  }

  revalidatePath("/planner");
  revalidatePath("/dashboard");

  return { id: data?.id };
}

export async function updateOutfitPlanAction(
  planId: string,
  input: OutfitPlanInput
): Promise<{ error?: string }> {
  if (!uuidSchema.safeParse(planId).success) {
    return { error: "Invalid plan identifier." };
  }

  const parsed = outfitPlanSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Invalid plan details." };
  }

  const { supabase, user } = await requireAuthenticatedUser();

  const { data: ownedOutfit } = await supabase
    .from("outfits")
    .select("id")
    .eq("id", parsed.data.outfit_id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!ownedOutfit) {
    return { error: "Selected outfit does not belong to your account." };
  }

  const { data, error } = await supabase
    .from("outfit_plans")
    .update({
      outfit_id: parsed.data.outfit_id,
      planned_date: parsed.data.planned_date,
      notes: parsed.data.notes || null,
    })
    .eq("id", planId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { error: "Outfit plan not found." };
  }

  revalidatePath("/planner");
  revalidatePath("/dashboard");

  return {};
}

export async function deleteOutfitPlanAction(
  planId: string
): Promise<{ error?: string }> {
  if (!uuidSchema.safeParse(planId).success) {
    return { error: "Invalid plan identifier." };
  }

  const { supabase, user } = await requireAuthenticatedUser();

  const { data, error } = await supabase
    .from("outfit_plans")
    .delete()
    .eq("id", planId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { error: "Outfit plan not found." };
  }

  revalidatePath("/planner");
  revalidatePath("/dashboard");

  return {};
}
