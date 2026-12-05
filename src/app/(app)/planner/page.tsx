import { Suspense } from "react";
import type { Metadata } from "next";
import { Skeleton } from "@/components/ui/skeleton";
import { PlannerClient } from "@/components/planner/planner-client";
import { getOutfitPlans, getOutfits } from "@/lib/data/wardrobe";
import { toISODate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Outfit Planner",
};

async function PlannerLoader() {
  const [plans, outfits] = await Promise.all([getOutfitPlans(), getOutfits()]);
  const todayIso = toISODate(new Date());

  return (
    <PlannerClient
      initialPlans={plans}
      outfits={outfits}
      initialTodayIso={todayIso}
    />
  );
}

export default function PlannerPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-taupe">
          Schedule
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-foreground">
          Weekly Outfit Planner
        </h1>
        <p className="text-sm text-muted-foreground">
          Assign saved outfits across your week to eliminate morning decision
          fatigue.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="space-y-6">
            <Skeleton className="h-16 w-full rounded-2xl" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-7">
              {Array.from({ length: 7 }).map((_, i) => (
                <Skeleton key={i} className="h-[220px] rounded-2xl" />
              ))}
            </div>
          </div>
        }
      >
        <PlannerLoader />
      </Suspense>
    </div>
  );
}
