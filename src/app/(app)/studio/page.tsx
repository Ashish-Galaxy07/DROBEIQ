import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { OutfitStudioClient } from "@/components/outfits/outfit-studio-client";
import { getOutfits, getWardrobeItems } from "@/lib/data/wardrobe";
import { OCCASIONS, SEASONS, type Occasion, type Season } from "@/types/database";

export const metadata: Metadata = {
  title: "Outfit Studio",
};

interface StudioSearchParams {
  edit?: string;
  top?: string;
  bottom?: string;
  footwear?: string;
  outerwear?: string;
  accessory?: string;
  occasion?: string;
  season?: string;
}

async function StudioLoader({
  searchParams,
}: {
  searchParams: Promise<StudioSearchParams>;
}) {
  const [wardrobeItems, outfits, params] = await Promise.all([
    getWardrobeItems(),
    getOutfits(),
    searchParams,
  ]);

  const validOccasion = OCCASIONS.includes(params.occasion as Occasion)
    ? (params.occasion as Occasion)
    : undefined;
  const validSeason = SEASONS.includes(params.season as Season)
    ? (params.season as Season)
    : undefined;

  return (
    <OutfitStudioClient
      wardrobeItems={wardrobeItems}
      initialOutfits={outfits}
      initialEditOutfitId={params.edit}
      initialPreselected={{
        top: params.top,
        bottom: params.bottom,
        footwear: params.footwear,
        outerwear: params.outerwear,
        accessory: params.accessory,
        occasion: validOccasion,
        season: validSeason,
      }}
    />
  );
}

export default function StudioPage({
  searchParams,
}: {
  searchParams: Promise<StudioSearchParams>;
}) {
  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-taupe">
          Curation
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-foreground">
          Outfit Studio
        </h1>
        <p className="text-sm text-muted-foreground">
          Pair pieces from your actual wardrobe, preview visual proportions,
          and save looks for your week.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr]">
            <Skeleton className="h-[540px] rounded-2xl" />
            <Skeleton className="h-[540px] rounded-2xl" />
          </div>
        }
      >
        <StudioLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
