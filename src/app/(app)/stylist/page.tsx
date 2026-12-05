import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { StylistClient } from "@/components/stylist/stylist-client";
import {
  getOutfits,
  getStylistDailyQuotaStatus,
  getWardrobeItems,
} from "@/lib/data/wardrobe";

export const metadata: Metadata = {
  title: "AI Stylist",
};

async function StylistLoader({
  searchParams,
}: {
  searchParams: Promise<{ critique?: string }>;
}) {
  const [wardrobeItems, outfits, quota, params] = await Promise.all([
    getWardrobeItems(),
    getOutfits(),
    getStylistDailyQuotaStatus(),
    searchParams,
  ]);

  return (
    <StylistClient
      wardrobeItems={wardrobeItems}
      savedOutfits={outfits}
      initialQuota={quota}
      initialCritiqueOutfitId={params.critique}
    />
  );
}

export default function StylistPage({
  searchParams,
}: {
  searchParams: Promise<{ critique?: string }>;
}) {
  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-taupe">
          Personal Styling
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-foreground">
          AI Stylist
        </h1>
        <p className="text-sm text-muted-foreground">
          Ask natural-language styling questions or critique your saved outfits
          using only garments you already own.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-20 w-full rounded-2xl" />
            <div className="grid gap-8 lg:grid-cols-[420px_1fr]">
              <Skeleton className="h-[500px] rounded-2xl" />
              <Skeleton className="h-[500px] rounded-2xl" />
            </div>
          </div>
        }
      >
        <StylistLoader searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
