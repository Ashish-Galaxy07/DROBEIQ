"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowRight,
  BookmarkPlus,
  Check,
  CloudSun,
  Layers,
  Loader2,
  Plus,
  Send,
  Shirt,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  OutfitComposition,
  extractOutfitSlots,
} from "@/components/outfits/outfit-composition";
import { ColorSwatch } from "@/components/wardrobe/color-swatch";
import { createOutfitAction } from "@/lib/actions/outfits";
import type {
  GroundedSuggestedOutfit,
  StylistMode,
  StylistResult,
} from "@/lib/ai/schemas";
import { cn } from "@/lib/utils";
import {
  OCCASIONS,
  SEASONS,
  type Occasion,
  type OutfitSlot,
  type OutfitWithItems,
  type Season,
  type WardrobeItem,
} from "@/types/database";

const ASK_PROMPT_CHIPS = [
  "Suggest a casual outfit for college.",
  "What should I wear for a cool, rainy workday?",
  "Style an effortless evening party look from my closet.",
  "What key staples am I missing for everyday versatility?",
] as const;

const CRITIQUE_PROMPT_CHIPS = [
  "How can I elevate this outfit using items I already own?",
  "Does the color palette and formality feel cohesive?",
  "Suggest a cleaner footwear or outerwear swap from my wardrobe.",
] as const;

interface RateLimitDisplay {
  limit: number;
  used: number;
  remaining: number;
  resetAt?: string;
}

type StylistApiResponse = StylistResult & {
  rateLimit?: RateLimitDisplay;
  error?: string;
};

export function StylistClient({
  wardrobeItems,
  savedOutfits,
  initialQuota,
  initialCritiqueOutfitId,
}: {
  wardrobeItems: WardrobeItem[];
  savedOutfits: OutfitWithItems[];
  initialQuota: RateLimitDisplay;
  initialCritiqueOutfitId?: string;
}) {
  const router = useRouter();
  const initialCritiqueTarget =
    initialCritiqueOutfitId &&
    savedOutfits.some((o) => o.id === initialCritiqueOutfitId)
      ? initialCritiqueOutfitId
      : savedOutfits[0]?.id ?? "";

  const [mode, setMode] = useState<StylistMode>(
    initialCritiqueOutfitId && initialCritiqueTarget ? "critique" : "ask"
  );
  const [prompt, setPrompt] = useState(
    initialCritiqueOutfitId && initialCritiqueTarget
      ? CRITIQUE_PROMPT_CHIPS[0]
      : ""
  );
  const [occasion, setOccasion] = useState<Occasion | "All">("All");
  const [season, setSeason] = useState<Season | "All">("All");
  const [weather, setWeather] = useState("");
  const [targetOutfitId, setTargetOutfitId] = useState(initialCritiqueTarget);

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAuthError, setIsAuthError] = useState(false);
  const [rateLimit, setRateLimit] = useState<RateLimitDisplay>(initialQuota);
  const [result, setResult] = useState<StylistResult | null>(null);

  const [savedKeys, setSavedKeys] = useState<Set<string>>(new Set());
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [, startSaveTransition] = useTransition();

  const ownedItemsById = useMemo(
    () => new Map(wardrobeItems.map((item) => [item.id, item])),
    [wardrobeItems]
  );

  const selectedCritiqueOutfit = useMemo(
    () => savedOutfits.find((o) => o.id === targetOutfitId) ?? null,
    [savedOutfits, targetOutfitId]
  );

  // Defense-in-depth: ensure UI only renders outfits whose pieces exist in ownedItemsById
  const verifiedOutfits = useMemo(() => {
    if (!result) return [];
    return result.suggestedOutfits.filter(
      (outfit) =>
        ownedItemsById.has(outfit.top.id) &&
        ownedItemsById.has(outfit.bottom.id) &&
        ownedItemsById.has(outfit.footwear.id) &&
        (!outfit.outerwear || ownedItemsById.has(outfit.outerwear.id)) &&
        (!outfit.accessory || ownedItemsById.has(outfit.accessory.id))
    );
  }, [result, ownedItemsById]);

  const verifiedSwaps = useMemo(() => {
    if (!result?.outfitFeedback) return [];
    return result.outfitFeedback.swapSuggestions.filter((swap) =>
      ownedItemsById.has(swap.suggestedItem.id)
    );
  }, [result, ownedItemsById]);

  const isQuotaExhausted = rateLimit.remaining <= 0;

  const handleModeChange = (nextMode: string) => {
    const typedMode = nextMode === "critique" ? "critique" : "ask";
    setMode(typedMode);
    setErrorMessage(null);
    setIsAuthError(false);
    if (
      typedMode === "critique" &&
      (!prompt.trim() ||
        ASK_PROMPT_CHIPS.includes(
          prompt.trim() as (typeof ASK_PROMPT_CHIPS)[number]
        ))
    ) {
      setPrompt(CRITIQUE_PROMPT_CHIPS[0]);
    } else if (
      typedMode === "ask" &&
      CRITIQUE_PROMPT_CHIPS.includes(
        prompt.trim() as (typeof CRITIQUE_PROMPT_CHIPS)[number]
      )
    ) {
      setPrompt("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsAuthError(false);

    const trimmedPrompt = prompt.trim();
    if (trimmedPrompt.length < 3) {
      setErrorMessage(
        "Please enter a styling question or request (at least 3 characters)."
      );
      return;
    }
    if (trimmedPrompt.length > 500) {
      setErrorMessage("Your question must be 500 characters or fewer.");
      return;
    }
    if (mode === "critique" && !targetOutfitId) {
      setErrorMessage("Select a saved outfit to critique.");
      return;
    }
    if (isQuotaExhausted) {
      setErrorMessage(
        `Daily AI Stylist limit of ${rateLimit.limit} requests reached. Please try again tomorrow.`
      );
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch("/api/stylist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode,
          prompt: trimmedPrompt,
          occasion,
          season,
          weather: weather.trim() || undefined,
          targetOutfitId: mode === "critique" ? targetOutfitId : undefined,
        }),
      });

      const payload = (await response.json()) as StylistApiResponse;

      if (payload.rateLimit) {
        setRateLimit(payload.rateLimit);
      }

      if (response.status === 401) {
        setIsAuthError(true);
        setErrorMessage("Your session has expired. Please sign in again.");
        return;
      }

      if (!response.ok) {
        const message =
          payload.error ?? "Unable to generate styling advice right now.";
        setErrorMessage(message);
        if (response.status === 429) {
          toast.error(message);
        }
        return;
      }

      setResult(payload);
    } catch {
      setErrorMessage("Network error while contacting AI Stylist.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSaveSuggestedOutfit = (outfit: GroundedSuggestedOutfit) => {
    setSavingKey(outfit.key);
    startSaveTransition(async () => {
      const res = await createOutfitAction({
        name: outfit.title.slice(0, 120),
        occasion: outfit.occasion,
        season: outfit.season,
        notes: outfit.explanation.slice(0, 500),
        is_favorite: false,
        top_id: outfit.top.id,
        bottom_id: outfit.bottom.id,
        footwear_id: outfit.footwear.id,
        outerwear_id: outfit.outerwear?.id ?? null,
        accessory_id: outfit.accessory?.id ?? null,
      });

      setSavingKey(null);
      if (res.error) {
        toast.error(res.error);
        return;
      }

      setSavedKeys((prev) => new Set(prev).add(outfit.key));
      toast.success(`Saved "${outfit.title}" to your outfits.`);
      router.refresh();
    });
  };

  const buildStudioHref = (outfit: GroundedSuggestedOutfit) => {
    const params = new URLSearchParams({
      top: outfit.top.id,
      bottom: outfit.bottom.id,
      footwear: outfit.footwear.id,
      occasion: outfit.occasion,
      season: outfit.season,
    });
    if (outfit.outerwear) params.set("outerwear", outfit.outerwear.id);
    if (outfit.accessory) params.set("accessory", outfit.accessory.id);
    return `/studio?${params.toString()}`;
  };

  const buildSwapStudioHref = (
    outfit: OutfitWithItems,
    slot: OutfitSlot,
    replacementId: string
  ) => {
    const slots = extractOutfitSlots(outfit);
    const params = new URLSearchParams({
      occasion: outfit.occasion,
      season: outfit.season,
    });
    const topId = slot === "top" ? replacementId : slots.top?.id;
    const bottomId = slot === "bottom" ? replacementId : slots.bottom?.id;
    const footwearId = slot === "footwear" ? replacementId : slots.footwear?.id;
    const outerwearId =
      slot === "outerwear" ? replacementId : slots.outerwear?.id;
    const accessoryId =
      slot === "accessory" ? replacementId : slots.accessory?.id;

    if (topId) params.set("top", topId);
    if (bottomId) params.set("bottom", bottomId);
    if (footwearId) params.set("footwear", footwearId);
    if (outerwearId) params.set("outerwear", outerwearId);
    if (accessoryId) params.set("accessory", accessoryId);
    return `/studio?${params.toString()}`;
  };

  return (
    <div className="space-y-8">
      {/* Quota & Ownership Notice Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-border bg-muted">
            <WandSparkles className="h-4 w-4 text-taupe" />
          </div>
          <div>
            <p className="text-sm font-medium text-foreground">
              Grounded in your {wardrobeItems.length} owned wardrobe{" "}
              {wardrobeItems.length === 1 ? "piece" : "pieces"}
            </p>
            <p className="text-xs text-muted-foreground">
              Suggestions reference only garments you own—never invented items.
            </p>
          </div>
        </div>

        <Badge
          variant={isQuotaExhausted ? "outline" : "taupe"}
          className={cn(
            "font-mono self-start sm:self-center",
            isQuotaExhausted && "border-[#E5C6C3] bg-[#FBF2F1] text-destructive"
          )}
        >
          {rateLimit.remaining}/{rateLimit.limit} requests remaining today
        </Badge>
      </div>

      {/* Empty Wardrobe State */}
      {wardrobeItems.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-border bg-muted">
            <Shirt className="h-5 w-5 text-taupe" />
          </div>
          <h2 className="font-serif text-2xl font-medium text-foreground">
            Your digital wardrobe is empty
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            Add clothing pieces you own first so AI Stylist can build outfits
            and critique combinations from your real collection.
          </p>
          <Button asChild size="lg" className="mt-6">
            <Link href="/wardrobe/add">
              <Plus className="h-4 w-4" />
              Add Your First Piece
            </Link>
          </Button>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[420px_1fr] items-start">
          {/* Left Panel: Mode Tabs & Request Form */}
          <Card className="lg:sticky lg:top-8">
            <CardHeader className="pb-4">
              <CardTitle className="font-serif text-2xl font-medium">
                Styling Session
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <Tabs value={mode} onValueChange={handleModeChange}>
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="ask">Ask Stylist</TabsTrigger>
                  <TabsTrigger value="critique">Outfit Critique</TabsTrigger>
                </TabsList>

                <TabsContent value="ask" className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                      Quick Prompts
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {ASK_PROMPT_CHIPS.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setPrompt(chip)}
                          className={cn(
                            "rounded-full border px-3 py-1 text-left text-xs transition-colors cursor-pointer",
                            prompt === chip
                              ? "border-primary bg-primary text-primary-foreground"
                              : "border-border bg-background text-muted-foreground hover:border-taupe hover:text-foreground"
                          )}
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="critique" className="space-y-4">
                  {savedOutfits.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border bg-muted/40 p-4 text-center space-y-3">
                      <p className="text-xs text-muted-foreground">
                        Save an outfit in Outfit Studio first to request AI
                        critique and swap suggestions.
                      </p>
                      <Button asChild size="sm" variant="outline">
                        <Link href="/studio">
                          <Layers className="h-3.5 w-3.5" />
                          Open Outfit Studio
                        </Link>
                      </Button>
                    </div>
                  ) : (
                    <>
                      <div className="space-y-2">
                        <Label>Saved Outfit to Critique</Label>
                        <Select
                          value={targetOutfitId}
                          onValueChange={setTargetOutfitId}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Choose a saved outfit" />
                          </SelectTrigger>
                          <SelectContent>
                            {savedOutfits.map((outfit) => (
                              <SelectItem key={outfit.id} value={outfit.id}>
                                {outfit.name} ({outfit.occasion})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      {selectedCritiqueOutfit && (
                        <OutfitComposition
                          slots={extractOutfitSlots(selectedCritiqueOutfit)}
                          compact
                        />
                      )}

                      <div className="space-y-2">
                        <p className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                          Feedback Focus
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {CRITIQUE_PROMPT_CHIPS.map((chip) => (
                            <button
                              key={chip}
                              type="button"
                              onClick={() => setPrompt(chip)}
                              className={cn(
                                "rounded-full border px-3 py-1 text-left text-xs transition-colors cursor-pointer",
                                prompt === chip
                                  ? "border-primary bg-primary text-primary-foreground"
                                  : "border-border bg-background text-muted-foreground hover:border-taupe hover:text-foreground"
                              )}
                            >
                              {chip}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </TabsContent>
              </Tabs>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="stylist-prompt">
                      {mode === "ask"
                        ? "What are you dressing for?"
                        : "What feedback would you like?"}
                    </Label>
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {prompt.length}/500
                    </span>
                  </div>
                  <Textarea
                    id="stylist-prompt"
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    placeholder={
                      mode === "ask"
                        ? "e.g., Casual outfit for a breezy college lecture day..."
                        : "e.g., How can I make this look sharper for evening?"
                    }
                    maxLength={500}
                    rows={3}
                    disabled={
                      isLoading ||
                      (mode === "critique" && savedOutfits.length === 0)
                    }
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label>Occasion</Label>
                    <Select
                      value={occasion}
                      onValueChange={(v) => setOccasion(v as Occasion | "All")}
                    >
                      <SelectTrigger aria-label="Occasion filter">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="All">Any Occasion</SelectItem>
                        {OCCASIONS.map((o) => (
                          <SelectItem key={o} value={o}>
                            {o}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Season</Label>
                    <Select
                      value={season}
                      onValueChange={(v) => setSeason(v as Season | "All")}
                    >
                      <SelectTrigger aria-label="Season filter">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="All">Auto / Current</SelectItem>
                        {SEASONS.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="stylist-weather">
                    Weather / Setting Note (Optional)
                  </Label>
                  <div className="relative">
                    <CloudSun className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="stylist-weather"
                      value={weather}
                      onChange={(e) => setWeather(e.target.value)}
                      placeholder="e.g., 16°C, light rain, air-conditioned office"
                      maxLength={80}
                      className="pl-10"
                    />
                  </div>
                </div>

                {errorMessage && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#E5C6C3] bg-[#FBF2F1] px-4 py-3 text-xs leading-relaxed text-destructive space-y-2"
                  >
                    <p className="flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{errorMessage}</span>
                    </p>
                    {isAuthError && (
                      <Link
                        href="/login?next=/stylist"
                        className="inline-flex items-center gap-1 font-medium underline underline-offset-4"
                      >
                        Sign in again <ArrowRight className="h-3 w-3" />
                      </Link>
                    )}
                  </div>
                )}

                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={
                    isLoading ||
                    isQuotaExhausted ||
                    (mode === "critique" && savedOutfits.length === 0)
                  }
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  {isLoading
                    ? mode === "critique"
                      ? "Reviewing Outfit..."
                      : "Styling Your Wardrobe..."
                    : isQuotaExhausted
                      ? "Daily Limit Reached"
                      : mode === "critique"
                        ? "Get Outfit Feedback"
                        : "Ask AI Stylist"}
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Right Panel: Loading, Empty, or Grounded AI Response */}
          <div className="space-y-6">
            {isLoading && (
              <div className="space-y-5">
                <Skeleton className="h-36 w-full rounded-2xl" />
                <div className="grid gap-5 md:grid-cols-2">
                  <Skeleton className="h-[420px] rounded-2xl" />
                  <Skeleton className="h-[420px] rounded-2xl" />
                </div>
              </div>
            )}

            {!isLoading && !result && (
              <Card className="border-dashed bg-card/70">
                <CardContent className="flex flex-col items-center justify-center px-6 py-20 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-border bg-muted">
                    <Sparkles className="h-6 w-6 text-taupe" />
                  </div>
                  <h2 className="font-serif text-2xl font-medium text-foreground">
                    Ask a question or critique a look
                  </h2>
                  <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                    Describe your occasion, weather, or mood on the left. AI
                    Stylist pairs clothes exclusively from your real closet and
                    explains why each combination works.
                  </p>
                </CardContent>
              </Card>
            )}

            {!isLoading && result && (
              <div className="space-y-6">
                {/* Deterministic Fallback or Filtered Notice */}
                {result.warning && (
                  <div
                    role="status"
                    className="rounded-xl border border-[#DFC9B5] bg-[#F9F3EC] px-4 py-3 text-xs leading-relaxed text-[#5C4530]"
                  >
                    {result.warning}
                  </div>
                )}

                {/* Stylist Editorial Reply */}
                <Card>
                  <CardHeader className="pb-3 flex-row flex-wrap items-center justify-between gap-2 space-y-0">
                    <div className="flex items-center gap-2">
                      <WandSparkles className="h-4 w-4 text-taupe" />
                      <CardTitle className="font-serif text-2xl font-medium">
                        Stylist Notes
                      </CardTitle>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge
                        variant={
                          result.source === "gemini" ? "taupe" : "secondary"
                        }
                      >
                        {result.source === "gemini"
                          ? "AI Stylist"
                          : "Deterministic Fallback"}
                      </Badge>
                      {result.model && (
                        <Badge variant="outline" className="font-mono text-[11px]">
                          {result.model}
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm leading-relaxed text-foreground whitespace-pre-line">
                      {result.reply}
                    </p>
                  </CardContent>
                </Card>

                {/* Outfit Critique Feedback & Swap Suggestions */}
                {result.outfitFeedback && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="font-serif text-2xl font-medium">
                        Critique: {result.outfitFeedback.outfitName}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      <div className="grid gap-4 md:grid-cols-2">
                        {result.outfitFeedback.strengths.length > 0 && (
                          <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe">
                              What Works Well
                            </p>
                            <ul className="space-y-1.5 text-xs text-foreground">
                              {result.outfitFeedback.strengths.map((point) => (
                                <li
                                  key={point}
                                  className="flex items-start gap-2"
                                >
                                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#3E6B52]" />
                                  <span>{point}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {result.outfitFeedback.improvements.length > 0 && (
                          <div className="rounded-xl border border-border bg-muted/30 p-4 space-y-2">
                            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe">
                              Refinements
                            </p>
                            <ul className="space-y-1.5 text-xs text-foreground">
                              {result.outfitFeedback.improvements.map(
                                (point) => (
                                  <li
                                    key={point}
                                    className="flex items-start gap-2"
                                  >
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-taupe" />
                                    <span>{point}</span>
                                  </li>
                                )
                              )}
                            </ul>
                          </div>
                        )}
                      </div>

                      {verifiedSwaps.length > 0 && (
                        <div className="space-y-3">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-taupe">
                            Owned Wardrobe Swap Suggestions
                          </p>
                          <div className="grid gap-3 sm:grid-cols-2">
                            {verifiedSwaps.map((swap) => {
                              const critiquedOutfit = savedOutfits.find(
                                (o) => o.id === result.outfitFeedback?.outfitId
                              );
                              return (
                                <div
                                  key={`${swap.slot}-${swap.suggestedItem.id}`}
                                  className="flex items-center justify-between gap-3 rounded-xl border border-border bg-background/70 p-3"
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    <div className="h-14 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-muted">
                                      {/* eslint-disable-next-line @next/next/no-img-element */}
                                      <img
                                        src={swap.suggestedItem.image_url}
                                        alt={swap.suggestedItem.name}
                                        className="h-full w-full object-cover"
                                      />
                                    </div>
                                    <div className="min-w-0">
                                      <Badge
                                        variant="outline"
                                        className="text-[10px] uppercase"
                                      >
                                        Swap {swap.slot}
                                      </Badge>
                                      <p className="mt-1 truncate text-xs font-medium text-foreground">
                                        {swap.suggestedItem.name}
                                      </p>
                                      <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                                        <ColorSwatch
                                          color={swap.suggestedItem.color}
                                        />
                                        <span className="line-clamp-2">
                                          {swap.reason}
                                        </span>
                                      </p>
                                    </div>
                                  </div>

                                  {critiquedOutfit && (
                                    <Button
                                      asChild
                                      size="sm"
                                      variant="outline"
                                      className="shrink-0"
                                    >
                                      <Link
                                        href={buildSwapStudioHref(
                                          critiquedOutfit,
                                          swap.slot,
                                          swap.suggestedItem.id
                                        )}
                                      >
                                        Try
                                      </Link>
                                    </Button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* Grounded Suggested Outfits */}
                {verifiedOutfits.length > 0 && (
                  <div className="space-y-4">
                    <h2 className="font-serif text-2xl font-medium text-foreground">
                      Suggested Outfits From Your Wardrobe
                    </h2>
                    <div className="grid gap-6 md:grid-cols-2">
                      {verifiedOutfits.map((outfit) => {
                        const isSaved = savedKeys.has(outfit.key);
                        const isSavingThis = savingKey === outfit.key;
                        return (
                          <Card
                            key={outfit.key}
                            className="flex flex-col justify-between overflow-hidden"
                          >
                            <CardContent className="p-5 space-y-4">
                              <div className="flex items-start justify-between gap-2">
                                <div className="space-y-1">
                                  <h3 className="font-serif text-xl font-medium text-foreground leading-snug">
                                    {outfit.title}
                                  </h3>
                                  <div className="flex flex-wrap gap-1.5">
                                    <Badge variant="taupe">
                                      {outfit.occasion}
                                    </Badge>
                                    <Badge variant="outline">
                                      {outfit.season}
                                    </Badge>
                                  </div>
                                </div>
                                <Badge
                                  variant="success"
                                  className="font-mono shrink-0"
                                >
                                  {outfit.scoreBreakdown.total}% Match
                                </Badge>
                              </div>

                              <OutfitComposition
                                slots={{
                                  top: outfit.top,
                                  bottom: outfit.bottom,
                                  footwear: outfit.footwear,
                                  outerwear: outfit.outerwear,
                                  accessory: outfit.accessory,
                                }}
                                compact
                              />

                              <p className="text-xs leading-relaxed text-muted-foreground">
                                {outfit.explanation}
                              </p>

                              <ul className="space-y-1.5 text-xs text-foreground">
                                {outfit.whyItWorks.map((reason) => (
                                  <li
                                    key={reason}
                                    className="flex items-start gap-2"
                                  >
                                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-taupe" />
                                    <span>{reason}</span>
                                  </li>
                                ))}
                              </ul>

                              <div className="flex items-center gap-2 pt-1">
                                <Button
                                  type="button"
                                  size="sm"
                                  className="flex-1"
                                  disabled={isSaved || isSavingThis}
                                  onClick={() =>
                                    handleSaveSuggestedOutfit(outfit)
                                  }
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
                                <Button
                                  asChild
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                >
                                  <Link href={buildStudioHref(outfit)}>
                                    <Layers className="h-3.5 w-3.5" />
                                    Open in Studio
                                  </Link>
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Conceptual Wardrobe Gaps (Explicitly Separate from Owned Items) */}
                {result.wardrobeGaps.length > 0 && (
                  <Card>
                    <CardHeader className="pb-3 flex-row items-center justify-between space-y-0">
                      <div>
                        <CardTitle className="font-serif text-xl font-medium">
                          Optional Wardrobe Additions
                        </CardTitle>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Ideas for future pieces (not currently in your closet)
                        </p>
                      </div>
                      <Button asChild size="sm" variant="outline">
                        <Link href="/wardrobe/add">
                          <Plus className="h-3.5 w-3.5" />
                          Add Item
                        </Link>
                      </Button>
                    </CardHeader>
                    <CardContent>
                      <ul className="space-y-1.5 text-xs text-foreground">
                        {result.wardrobeGaps.map((gap) => (
                          <li key={gap} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-taupe" />
                            <span>{gap}</span>
                          </li>
                        ))}
                      </ul>
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
