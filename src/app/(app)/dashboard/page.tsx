import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  Heart,
  Layers,
  Plus,
  Shirt,
  Sparkles,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  OutfitComposition,
  OutfitThumbnailStrip,
  extractOutfitSlots,
} from "@/components/outfits/outfit-composition";
import { ColorSwatch } from "@/components/wardrobe/color-swatch";
import {
  getOutfitPlans,
  getOutfits,
  getUserProfile,
  getWardrobeItems,
} from "@/lib/data/wardrobe";
import { generateOutfitRecommendations } from "@/lib/recommendations/engine";
import { formatShortDate, getCurrentSeason, toISODate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function DashboardContent() {
  const [{ email, profile }, wardrobeItems, outfits, allPlans] =
    await Promise.all([
      getUserProfile(),
      getWardrobeItems(),
      getOutfits(),
      getOutfitPlans(),
    ]);

  const todayIso = toISODate(new Date());
  const upcomingPlans = allPlans.filter((p) => p.planned_date >= todayIso);

  const firstName =
    profile?.full_name?.trim().split(/\s+/)[0] ||
    email.split("@")[0] ||
    "there";

  const favoriteOutfits = outfits.filter((o) => o.is_favorite);
  const recentItems = wardrobeItems.slice(0, 4);

  const fallbackSeason =
    profile?.default_season && profile.default_season !== "All-Season"
      ? profile.default_season
      : getCurrentSeason();

  const recommendationResult = generateOutfitRecommendations(
    wardrobeItems,
    { limit: 2 },
    fallbackSeason
  );

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-taupe">
            Personal Overview &middot; {fallbackSeason} Edit
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight text-foreground">
            Welcome back, {firstName}
          </h1>
          <p className="text-sm text-muted-foreground">
            Your wardrobe inventory, planned week, and curated suggestions at a
            glance.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Button asChild variant="outline">
            <Link href="/studio">
              <Layers className="h-4 w-4" />
              Open Studio
            </Link>
          </Button>
          <Button asChild>
            <Link href="/wardrobe/add">
              <Plus className="h-4 w-4" />
              Add Clothing
            </Link>
          </Button>
        </div>
      </div>

      {/* Real Database Statistics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2 flex-row items-center justify-between space-y-0">
            <CardDescription className="text-xs uppercase tracking-[0.12em]">
              Wardrobe Pieces
            </CardDescription>
            <Shirt className="h-4 w-4 text-taupe" />
          </CardHeader>
          <CardContent>
            <p className="font-serif text-4xl font-medium text-foreground">
              {wardrobeItems.length}
            </p>
            <Link
              href="/wardrobe"
              className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              Browse collection <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex-row items-center justify-between space-y-0">
            <CardDescription className="text-xs uppercase tracking-[0.12em]">
              Saved Outfits
            </CardDescription>
            <Layers className="h-4 w-4 text-taupe" />
          </CardHeader>
          <CardContent>
            <p className="font-serif text-4xl font-medium text-foreground">
              {outfits.length}
            </p>
            <Link
              href="/studio"
              className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              Compose new look <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex-row items-center justify-between space-y-0">
            <CardDescription className="text-xs uppercase tracking-[0.12em]">
              Favorite Outfits
            </CardDescription>
            <Heart className="h-4 w-4 text-taupe" />
          </CardHeader>
          <CardContent>
            <p className="font-serif text-4xl font-medium text-foreground">
              {favoriteOutfits.length}
            </p>
            <p className="mt-2 text-xs text-muted-foreground">
              Pinned signature looks
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex-row items-center justify-between space-y-0">
            <CardDescription className="text-xs uppercase tracking-[0.12em]">
              Upcoming Plans
            </CardDescription>
            <CalendarDays className="h-4 w-4 text-taupe" />
          </CardHeader>
          <CardContent>
            <p className="font-serif text-4xl font-medium text-foreground">
              {upcomingPlans.length}
            </p>
            <Link
              href="/planner"
              className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
            >
              Open weekly calendar <ArrowRight className="h-3 w-3" />
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Onboarding Empty State if Wardrobe is Empty */}
      {wardrobeItems.length === 0 ? (
        <Card className="border-dashed bg-card/70">
          <CardContent className="flex flex-col items-center justify-center px-6 py-16 text-center">
            <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-border bg-muted">
              <Shirt className="h-6 w-6 text-taupe" />
            </div>
            <h2 className="font-serif text-2xl font-medium">
              Start building your digital wardrobe
            </h2>
            <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
              Your CLOSETIQ dashboard updates automatically from your real
              items. Add a few tops, bottoms, and footwear pieces to unlock
              Outfit Studio, Smart Picks, and your weekly calendar.
            </p>
            <Button asChild size="lg" className="mt-6">
              <Link href="/wardrobe/add">
                <Plus className="h-4 w-4" />
                Add Your First Clothing Piece
              </Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr]">
          {/* Smart Outfit Suggestions */}
          <Card>
            <CardHeader className="flex-row items-center justify-between space-y-0">
              <div>
                <CardTitle className="font-serif text-2xl font-medium">
                  Smart Outfit Suggestions
                </CardTitle>
                <CardDescription>
                  Curated from pieces you own for {fallbackSeason}
                </CardDescription>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link href="/recommendations">
                  <Sparkles className="h-3.5 w-3.5" />
                  Explore All
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {recommendationResult.status !== "ready" ? (
                <div className="rounded-xl border border-dashed border-border bg-muted/40 p-6 text-center">
                  <p className="text-sm font-medium text-foreground">
                    {recommendationResult.message}
                  </p>
                  <Button asChild size="sm" variant="outline" className="mt-4">
                    <Link href="/wardrobe/add">Add Missing Category</Link>
                  </Button>
                </div>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2">
                  {recommendationResult.recommendations.map((rec) => (
                    <div
                      key={rec.key}
                      className="rounded-xl border border-border bg-background/60 p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <Badge variant="taupe">{rec.occasion}</Badge>
                        <Badge variant="success" className="font-mono">
                          {rec.score}% Match
                        </Badge>
                      </div>
                      <OutfitComposition
                        slots={{
                          top: rec.top,
                          bottom: rec.bottom,
                          footwear: rec.footwear,
                          outerwear: rec.outerwear,
                          accessory: rec.accessory,
                        }}
                        compact
                      />
                      <p className="text-xs text-muted-foreground line-clamp-2">
                        {rec.reasons[0]}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Upcoming Plans + Favorites */}
          <div className="space-y-6">
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="font-serif text-2xl font-medium">
                    Upcoming Plans
                  </CardTitle>
                  <CardDescription>Your scheduled looks ahead</CardDescription>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/planner">View Calendar</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {upcomingPlans.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-border bg-muted/40 p-5 text-center">
                    <p className="text-xs text-muted-foreground">
                      No upcoming outfits scheduled yet.
                    </p>
                    <Button
                      asChild
                      variant="outline"
                      size="sm"
                      className="mt-3"
                    >
                      <Link href="/planner">Plan This Week</Link>
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {upcomingPlans.slice(0, 4).map((plan) => (
                      <div
                        key={plan.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <OutfitThumbnailStrip outfit={plan.outfit} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-foreground">
                              {plan.outfit.name}
                            </p>
                            <p className="font-mono text-[11px] text-taupe">
                              {formatShortDate(plan.planned_date)}
                            </p>
                          </div>
                        </div>
                        <Badge variant="outline">{plan.outfit.occasion}</Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <div>
                  <CardTitle className="font-serif text-2xl font-medium">
                    Favorite Outfits
                  </CardTitle>
                  <CardDescription>Your pinned go-to looks</CardDescription>
                </div>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/studio">Studio</Link>
                </Button>
              </CardHeader>
              <CardContent>
                {favoriteOutfits.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Mark an outfit as a favorite in Outfit Studio to pin it
                    here.
                  </p>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {favoriteOutfits.slice(0, 2).map((outfit) => (
                      <Link
                        key={outfit.id}
                        href={`/studio?edit=${outfit.id}`}
                        className="group rounded-xl border border-border bg-background/60 p-3 transition hover:border-taupe"
                      >
                        <OutfitComposition
                          slots={extractOutfitSlots(outfit)}
                          compact
                        />
                        <p className="mt-2.5 truncate text-sm font-medium text-foreground">
                          {outfit.name}
                        </p>
                        <p className="text-[11px] text-taupe">
                          {outfit.occasion} &middot; {outfit.season}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Recently Added Clothing */}
      {recentItems.length > 0 && (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle className="font-serif text-2xl font-medium">
                Recently Added Clothing
              </CardTitle>
              <CardDescription>
                Latest additions to your digital archive
              </CardDescription>
            </div>
            <Button asChild variant="ghost" size="sm">
              <Link href="/wardrobe">
                View All <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {recentItems.map((item) => (
                <div
                  key={item.id}
                  className="overflow-hidden rounded-xl border border-border bg-background/50"
                >
                  <div className="aspect-[3/4] w-full overflow-hidden bg-muted">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.image_url}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="p-3">
                    <p className="truncate text-xs font-medium text-foreground">
                      {item.name}
                    </p>
                    <div className="mt-1 flex items-center gap-1.5 text-[11px] text-muted-foreground">
                      <ColorSwatch color={item.color} />
                      <span className="truncate">
                        {item.category} &middot; {item.color}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-8">
          <Skeleton className="h-16 w-80" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
          <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr]">
            <Skeleton className="h-[420px] rounded-xl" />
            <Skeleton className="h-[420px] rounded-xl" />
          </div>
        </div>
      }
    >
      <DashboardContent />
    </Suspense>
  );
}
