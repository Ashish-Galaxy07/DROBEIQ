import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { WardrobeGridClient } from "@/components/wardrobe/wardrobe-grid-client";
import { getWardrobeItems } from "@/lib/data/wardrobe";

export const metadata: Metadata = {
  title: "My Wardrobe",
};

async function WardrobeLoader() {
  const items = await getWardrobeItems();
  return <WardrobeGridClient initialItems={items} />;
}

export default function WardrobePage() {
  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-taupe">
            Collection
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-foreground">
            My Wardrobe
          </h1>
          <p className="text-sm text-muted-foreground">
            Every garment you own, organized by category, color, season, and
            occasion.
          </p>
        </div>

        <Button asChild size="lg">
          <Link href="/wardrobe/add">
            <Plus className="h-4 w-4" />
            Add Clothing
          </Link>
        </Button>
      </div>

      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="flex gap-2">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-8 w-24 rounded-full" />
              ))}
            </div>
            <Skeleton className="h-16 w-full rounded-2xl" />
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="aspect-[3/4] w-full rounded-2xl" />
              ))}
            </div>
          </div>
        }
      >
        <WardrobeLoader />
      </Suspense>
    </div>
  );
}
