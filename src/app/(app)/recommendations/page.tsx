import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { RecommendationsClient } from "@/components/recommendations/recommendations-client";
import { getUserProfile, getWardrobeItems } from "@/lib/data/wardrobe";

export const metadata: Metadata = {
  title: "Smart Recommendations",
};

async function RecommendationsLoader() {
  const [wardrobeItems, { profile }] = await Promise.all([
    getWardrobeItems(),
    getUserProfile(),
  ]);

  return (
    <RecommendationsClient
      wardrobeItems={wardrobeItems}
      defaultSeason={profile?.default_season ?? "All-Season"}
    />
  );
}

export default function RecommendationsPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-taupe">
          Deterministic Styling Engine
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-foreground">
          Smart Outfit Recommendations
        </h1>
        <p className="text-sm text-muted-foreground">
          Explainable combinations scored across color harmony, occasion fit,
          and seasonal layering—built strictly from clothes you own.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-16 w-full rounded-2xl" />
            <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} className="h-[460px] rounded-2xl" />
              ))}
            </div>
          </div>
        }
      >
        <RecommendationsLoader />
      </Suspense>
    </div>
  );
}
