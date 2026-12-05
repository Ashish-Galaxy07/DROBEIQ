import { getStylistDailyLimit } from "@/lib/ai/stylist-service";
import { requireAuthenticatedUser } from "@/lib/supabase/server";
import type {
  OutfitItemEntry,
  OutfitPlan,
  OutfitWithItems,
  Profile,
  WardrobeItem,
} from "@/types/database";

export async function getUserProfile(): Promise<{
  email: string;
  profile: Profile | null;
}> {
  const { supabase, user } = await requireAuthenticatedUser();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  return {
    email: user.email ?? "",
    profile: (data as Profile | null) ?? null,
  };
}

export async function getWardrobeItems(): Promise<WardrobeItem[]> {
  const { supabase, user } = await requireAuthenticatedUser();
  const { data, error } = await supabase
    .from("wardrobe_items")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch wardrobe items: ${error.message}`);
  }

  return (data as WardrobeItem[]) ?? [];
}

interface RawOutfitRow {
  id: string;
  user_id: string;
  name: string;
  occasion: OutfitWithItems["occasion"];
  season: OutfitWithItems["season"];
  notes: string | null;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
  outfit_items: Array<{
    id: string;
    outfit_id: string;
    wardrobe_item_id: string;
    slot: OutfitItemEntry["slot"];
    wardrobe_item: WardrobeItem | null;
  }> | null;
}

function mapRawOutfit(row: RawOutfitRow): OutfitWithItems {
  const validItems: OutfitItemEntry[] = (row.outfit_items ?? [])
    .filter(
      (entry): entry is Omit<OutfitItemEntry, "wardrobe_item"> & {
        wardrobe_item: WardrobeItem;
      } => Boolean(entry.wardrobe_item)
    )
    .map((entry) => ({
      id: entry.id,
      outfit_id: entry.outfit_id,
      wardrobe_item_id: entry.wardrobe_item_id,
      slot: entry.slot,
      wardrobe_item: entry.wardrobe_item,
    }));

  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    occasion: row.occasion,
    season: row.season,
    notes: row.notes,
    is_favorite: row.is_favorite,
    created_at: row.created_at,
    updated_at: row.updated_at,
    items: validItems,
  };
}

export async function getOutfits(): Promise<OutfitWithItems[]> {
  const { supabase, user } = await requireAuthenticatedUser();
  const { data, error } = await supabase
    .from("outfits")
    .select(
      `
      *,
      outfit_items (
        id,
        outfit_id,
        wardrobe_item_id,
        slot,
        wardrobe_item:wardrobe_items (*)
      )
    `
    )
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to fetch outfits: ${error.message}`);
  }

  return ((data as unknown as RawOutfitRow[]) ?? []).map(mapRawOutfit);
}

interface RawOutfitPlanRow {
  id: string;
  user_id: string;
  outfit_id: string;
  planned_date: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  outfit: RawOutfitRow | null;
}

export async function getOutfitPlans(
  startDate?: string,
  endDate?: string
): Promise<OutfitPlan[]> {
  const { supabase, user } = await requireAuthenticatedUser();
  let query = supabase
    .from("outfit_plans")
    .select(
      `
      *,
      outfit:outfits (
        *,
        outfit_items (
          id,
          outfit_id,
          wardrobe_item_id,
          slot,
          wardrobe_item:wardrobe_items (*)
        )
      )
    `
    )
    .eq("user_id", user.id)
    .order("planned_date", { ascending: true });

  if (startDate) {
    query = query.gte("planned_date", startDate);
  }
  if (endDate) {
    query = query.lte("planned_date", endDate);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(`Failed to fetch outfit plans: ${error.message}`);
  }

  return ((data as unknown as RawOutfitPlanRow[]) ?? [])
    .filter((row): row is RawOutfitPlanRow & { outfit: RawOutfitRow } =>
      Boolean(row.outfit)
    )
    .map((row) => ({
      id: row.id,
      user_id: row.user_id,
      outfit_id: row.outfit_id,
      planned_date: row.planned_date,
      notes: row.notes,
      created_at: row.created_at,
      updated_at: row.updated_at,
      outfit: mapRawOutfit(row.outfit),
    }));
}

export async function getStylistDailyQuotaStatus(): Promise<{
  limit: number;
  used: number;
  remaining: number;
}> {
  const { supabase, user } = await requireAuthenticatedUser();
  const limit = getStylistDailyLimit();
  const todayUtc = new Date().toISOString().slice(0, 10);

  const { data } = await supabase
    .from("stylist_daily_usage")
    .select("request_count")
    .eq("user_id", user.id)
    .eq("usage_date", todayUtc)
    .maybeSingle();

  const used =
    typeof data?.request_count === "number" ? data.request_count : 0;

  return {
    limit,
    used,
    remaining: Math.max(0, limit - used),
  };
}
