"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  BookmarkPlus,
  Check,
  Layers,
  Loader2,
  Plus,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { OutfitComposition } from "@/components/outfits/outfit-composition";
import { createOutfitAction } from "@/lib/actions/outfits";
import {
  generateOutfitRecommendations,
  type OutfitRecommendation,
} from "@/lib/recommendations/engine";
import { cn, getCurrentSeason } from "@/lib/utils";
import {
  OCCASIONS,
  SEASONS,
  type Occasion,
  type Season,
  type WardrobeItem,
} from "@/types/database";

export function RecommendationsClient({
  wardrobeItems,
  defaultSeason,
}: {
  wardrobeItems: WardrobeItem[];
  defaultSeason: Season;
}) {
  const router = useRouter();
  const [occasion, setOccasion] = useState<Occasion | "All">("All");
  const [season, setSeason] = useState<Season | "All">("All");
  const [includeOuterwear, setIncludeOuterwear] = useState(true);
  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const fallbackSeason: Season =
    defaultSeason === "All-Season" ? getCurrentSeason() : defaultSeason;

  const result = useMemo(
    () =>
      generateOutfitRecommendations(
        wardrobeItems,
        {
          occasion,
          season,
          includeOuterwear,
          limit: 9,
        },
        fallbackSeason
      ),
    [wardrobeItems, occasion, season, includeOuterwear, fallbackSeason]
  );

  const handleSaveRecommendation = (rec: OutfitRecommendation) => {
    setSavingKey(rec.key);
    startTransition(async () => {
      const generatedName = `${rec.occasion} ${rec.top.color} & ${rec.bottom.color} Look`;
      const res = await createOutfitAction({
        name: generatedName.slice(0, 120),
        occasion: rec.occasion,
        season: rec.season,
        notes: rec.reasons.join(" · ").slice(0, 500),
        is_favorite: false,
        top_id: rec.top.id,
        bottom_id: rec.bottom.id,
        footwear_id: rec.footwear.id,
        outerwear_id: rec.outerwear?.id ?? null,
        accessory_id: rec.accessory?.id ?? null,
      });

      setSavingKey(null);
      if (res.error) {
        toast.error(res.error);
        return;
      }

      setSavedKeys((prev) => new Set(prev).add(rec.key));
      toast.success("Recommendation saved to your outfits.");
      router.refresh();
    });
  };

  const buildStudioHref = (rec: OutfitRecommendation) => {
    const params = new URLSearchParams({
      top: rec.top.id,
      bottom: rec.bottom.id,
      footwear: rec.footwear.id,
      occasion: rec.occasion,
      season: rec.season,
    });
    if (rec.outerwear) params.set("outerwear", rec.outerwear.id);
    if (rec.accessory) params.set("accessory", rec.accessory.id);
    return `/studio?${params.toString()}`;
  };

  return (
    <div className="space-y-6">
      {/* Filters Bar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(["All", ...OCCASIONS] as const).map((occ) => (
            <button
              key={occ}
              type="button"
              onClick={() => setOccasion(occ)}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                occasion === occ
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-background text-muted-foreground hover:border-taupe hover:text-foreground"
              )}
            >
              {occ}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="w-40">
            <Select
              value={season}
              onValueChange={(v) => setSeason(v as Season | "All")}
            >
              <SelectTrigger aria-label="Filter season">
                <SelectValue placeholder="Season" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="All">Auto ({fallbackSeason})</SelectItem>
                {SEASONS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <label className="flex items-center gap-2.5 text-xs font-medium text-foreground cursor-pointer">
            <Switch
              checked={includeOuterwear}
              onCheckedChange={setIncludeOuterwear}
            />
            Suggest Layering
          </label>

          <Button asChild variant="outline" size="sm">
            <Link href="/stylist">
              <WandSparkles className="h-3.5 w-3.5" />
              Ask AI Stylist
            </Link>
          </Button>
        </div>
      </div>

      {/* Incomplete Wardrobe State */}
      {result.status === "incomplete" && (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-muted">
            <Sparkles className="h-5 w-5 text-taupe" />
          </div>
          <h2 className="font-serif text-2xl font-medium text-foreground">
            Complete your core wardrobe to unlock Smart Picks
          </h2>
          <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-muted-foreground">
            {result.message} CLOSETIQ only recommends real garments you already
            own—never placeholder items.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            {result.missingCategories.map((cat) => (
              <Badge key={cat} variant="taupe">
                Missing: {cat}
              </Badge>
            ))}
          </div>
          <Button asChild size="lg" className="mt-6">
            <Link href="/wardrobe/add">
              <Plus className="h-4 w-4" />
              Add Missing Pieces
            </Link>
          </Button>
        </div>
      )}

      {/* No Filter Match State */}
      {result.status === "no_filter_match" && (
        <div className="rounded-2xl border border-border bg-card px-6 py-16 text-center">
          <h2 className="font-serif text-2xl font-medium text-foreground">
            No combinations fit these exact filters
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {result.message}
          </p>
          <Button
            type="button"
            variant="outline"
            className="mt-5"
            onClick={() => {
              setOccasion("All");
              setSeason("All");
            }}
          >
            Reset Filters
          </Button>
        </div>
      )}

      {/* Recommendations Grid */}
      {result.status === "ready" && (
        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {result.recommendations.map((rec, index) => {
            const isSaved = savedKeys.has(rec.key);
            const isSavingThis = savingKey === rec.key;
            return (
              <Card
                key={rec.key}
                className="flex flex-col justify-between overflow-hidden"
              >
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">
                        #{String(index + 1).padStart(2, "0")}
                      </span>
                      <Badge variant="taupe">{rec.occasion}</Badge>
                      <Badge variant="outline">{rec.season}</Badge>
                    </div>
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

                  <div className="space-y-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe">
                      Why this works
                    </p>
                    <ul className="space-y-1.5 text-xs text-foreground">
                      {rec.reasons.map((reason) => (
                        <li key={reason} className="flex items-start gap-2">
                          <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-taupe" />
                          <span>{reason}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-border bg-muted/40 p-2 text-center">
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">
                        Color
                      </p>
                      <p className="font-mono text-xs font-medium">
                        {rec.breakdown.color}/35
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">
                        Occasion
                      </p>
                      <p className="font-mono text-xs font-medium">
                        {rec.breakdown.occasion}/30
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">
                        Season
                      </p>
                      <p className="font-mono text-xs font-medium">
                        {rec.breakdown.season}/25
                      </p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-muted-foreground">
                        Styling
                      </p>
                      <p className="font-mono text-xs font-medium">
                        {rec.breakdown.styling}/10
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-1">
                    <Button
                      type="button"
                      size="sm"
                      className="flex-1"
                      disabled={isSaved || isSavingThis}
                      onClick={() => handleSaveRecommendation(rec)}
                    >
                      {isSavingThis ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : isSaved ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <BookmarkPlus className="h-3.5 w-3.5" />
                      )}
                      {isSaved ? "Saved" : "Save Outfit"}
                    </Button>
                    <Button asChild type="button" size="sm" variant="outline">
                      <Link href={buildStudioHref(rec)}>
                        <Layers className="h-3.5 w-3.5" />
                        Studio
                      </Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
