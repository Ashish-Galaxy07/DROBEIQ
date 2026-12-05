import type {
  ClothingCategory,
  Occasion,
  Season,
  WardrobeItem,
} from "../../types/database.ts";

export interface RecommendationFilters {
  occasion?: Occasion | "All";
  season?: Season | "All";
  includeOuterwear?: boolean;
  limit?: number;
}

export interface ScoreBreakdown {
  color: number;
  occasion: number;
  season: number;
  styling: number;
  total: number;
}

export interface OutfitRecommendation {
  key: string;
  top: WardrobeItem;
  bottom: WardrobeItem;
  footwear: WardrobeItem;
  outerwear: WardrobeItem | null;
  accessory: WardrobeItem | null;
  occasion: Occasion;
  season: Season;
  score: number;
  breakdown: ScoreBreakdown;
  reasons: string[];
}

export interface RecommendationResult {
  status: "ready" | "incomplete" | "no_filter_match";
  missingCategories: ClothingCategory[];
  recommendations: OutfitRecommendation[];
  message: string | null;
}

type ColorGroup = "neutral" | "warm_earth" | "cool" | "statement";

const NEUTRAL_COLORS = new Set([
  "Ivory",
  "White",
  "Cream",
  "Beige",
  "Taupe",
  "Black",
  "Charcoal",
  "Grey",
  "Navy",
]);

const WARM_EARTH_COLORS = new Set(["Camel", "Brown", "Terracotta", "Olive"]);
const COOL_COLORS = new Set(["Navy", "Blue", "Sage", "Grey", "Charcoal"]);

const LIGHT_NEUTRALS = new Set(["Ivory", "White", "Cream", "Beige"]);
const DARK_NEUTRALS = new Set(["Black", "Charcoal", "Navy"]);

function classifyColor(color: string): ColorGroup {
  if (NEUTRAL_COLORS.has(color)) return "neutral";
  if (WARM_EARTH_COLORS.has(color)) return "warm_earth";
  if (COOL_COLORS.has(color)) return "cool";
  return "statement";
}

function isNeutral(color: string): boolean {
  return NEUTRAL_COLORS.has(color) || color === "Camel" || color === "Brown";
}

const COMPLEMENTARY_PAIRS = new Set([
  "Navy|Camel",
  "Camel|Navy",
  "Navy|Beige",
  "Beige|Navy",
  "Navy|White",
  "White|Navy",
  "Navy|Ivory",
  "Ivory|Navy",
  "Navy|Cream",
  "Cream|Navy",
  "Navy|Burgundy",
  "Burgundy|Navy",
  "Olive|Cream",
  "Cream|Olive",
  "Olive|Beige",
  "Beige|Olive",
  "Olive|Ivory",
  "Ivory|Olive",
  "Olive|White",
  "White|Olive",
  "Olive|Brown",
  "Brown|Olive",
  "Sage|Ivory",
  "Ivory|Sage",
  "Sage|Taupe",
  "Taupe|Sage",
  "Sage|Cream",
  "Cream|Sage",
  "Terracotta|Cream",
  "Cream|Terracotta",
  "Terracotta|Beige",
  "Beige|Terracotta",
  "Terracotta|Blue",
  "Blue|Terracotta",
  "Blue|White",
  "White|Blue",
  "Blue|Beige",
  "Beige|Blue",
  "Blue|Camel",
  "Camel|Blue",
  "Burgundy|Grey",
  "Grey|Burgundy",
  "Burgundy|Charcoal",
  "Charcoal|Burgundy",
  "Burgundy|Cream",
  "Cream|Burgundy",
  "Camel|Ivory",
  "Ivory|Camel",
  "Camel|Black",
  "Black|Camel",
  "Taupe|Ivory",
  "Ivory|Taupe",
  "Taupe|Black",
  "Black|Taupe",
]);

function hasClashingPair(a: string, b: string): boolean {
  const pair = `${a}|${b}`;
  const harshPairs = new Set([
    "Black|Brown",
    "Brown|Black",
    "Terracotta|Burgundy",
    "Burgundy|Terracotta",
    "Navy|Black",
    "Black|Navy",
  ]);
  return harshPairs.has(pair);
}

export function evaluateColorHarmony(colors: string[]): {
  score: number;
  reason: string | null;
} {
  const unique = Array.from(new Set(colors));
  const [c1, c2, c3] = colors;

  // Penalize harsh clashes
  for (let i = 0; i < colors.length; i++) {
    for (let j = i + 1; j < colors.length; j++) {
      if (hasClashingPair(colors[i], colors[j])) {
        return { score: 14, reason: null };
      }
    }
  }

  const nonNeutrals = unique.filter((c) => !isNeutral(c));
  const allNeutrals = nonNeutrals.length === 0;

  if (allNeutrals) {
    // Tonal neutral palette (e.g., Ivory + Taupe + Brown, or Black + Grey + White)
    const hasContrast =
      colors.some((c) => LIGHT_NEUTRALS.has(c)) &&
      colors.some((c) => DARK_NEUTRALS.has(c) || c === "Brown" || c === "Taupe");
    if (hasContrast || unique.length >= 2) {
      return {
        score: 34,
        reason: `Balanced tonal palette (${unique.slice(0, 3).join(", ")})`,
      };
    }
    return {
      score: 30,
      reason: `Cohesive monochrome ${unique[0]} styling`,
    };
  }

  if (nonNeutrals.length === 1) {
    // Classic 1 accent + neutral anchors
    const pairHit =
      COMPLEMENTARY_PAIRS.has(`${c1}|${c2}`) ||
      COMPLEMENTARY_PAIRS.has(`${c1}|${c3}`) ||
      COMPLEMENTARY_PAIRS.has(`${c2}|${c3}`);
    return {
      score: pairHit ? 35 : 31,
      reason: `Compatible color combination anchored around ${nonNeutrals[0]}`,
    };
  }

  if (nonNeutrals.length === 2) {
    const pair = `${nonNeutrals[0]}|${nonNeutrals[1]}`;
    if (COMPLEMENTARY_PAIRS.has(pair)) {
      return {
        score: 32,
        reason: `Curated ${nonNeutrals[0]} and ${nonNeutrals[1]} color pairing`,
      };
    }
    const groups = nonNeutrals.map(classifyColor);
    if (groups[0] !== "statement" || groups[1] !== "statement") {
      return {
        score: 25,
        reason: `Harmonized ${unique.slice(0, 3).join(" & ")} tones`,
      };
    }
    return { score: 17, reason: null };
  }

  // 3+ distinct non-neutral colors tend to compete
  return { score: 13, reason: null };
}

const FORMALITY_RANK: Record<Occasion, number> = {
  Casual: 1,
  College: 1,
  Everyday: 2,
  Party: 3,
  Formal: 4,
};

function areOccasionsCompatible(a: Occasion, b: Occasion): boolean {
  if (a === b) return true;
  if (a === "Everyday" || b === "Everyday") {
    const other = a === "Everyday" ? b : a;
    return other !== "Formal";
  }
  return Math.abs(FORMALITY_RANK[a] - FORMALITY_RANK[b]) <= 1;
}

export function evaluateOccasionMatch(
  items: WardrobeItem[],
  targetOccasion: Occasion | "All"
): { score: number; resolvedOccasion: Occasion; valid: boolean; reason: string | null } {
  const occasions = items.map((i) => i.occasion);

  if (targetOccasion !== "All") {
    const exactMatches = occasions.filter((o) => o === targetOccasion).length;
    const compatibleCount = occasions.filter((o) =>
      areOccasionsCompatible(o, targetOccasion)
    ).length;

    // Prevent completely mismatched pieces (e.g., Formal + Casual sneakers for Formal)
    if (targetOccasion === "Formal" && occasions.some((o) => o === "Casual" || o === "College")) {
      return {
        score: 0,
        resolvedOccasion: targetOccasion,
        valid: false,
        reason: null,
      };
    }

    if (compatibleCount < 2 || exactMatches === 0) {
      return {
        score: 8,
        resolvedOccasion: targetOccasion,
        valid: compatibleCount === 3,
        reason: null,
      };
    }

    if (exactMatches === 3) {
      return {
        score: 30,
        resolvedOccasion: targetOccasion,
        valid: true,
        reason: `Suitable for ${targetOccasion} occasions`,
      };
    }

    if (exactMatches >= 1 && compatibleCount === 3) {
      return {
        score: 25,
        resolvedOccasion: targetOccasion,
        valid: true,
        reason: `Well-aligned for ${targetOccasion} wear`,
      };
    }

    return {
      score: 19,
      resolvedOccasion: targetOccasion,
      valid: true,
      reason: `Adaptable for ${targetOccasion} styling`,
    };
  }

  // No explicit occasion filter: reward internal cohesion
  const [o1, o2, o3] = occasions;
  const allCompatible =
    areOccasionsCompatible(o1, o2) &&
    areOccasionsCompatible(o2, o3) &&
    areOccasionsCompatible(o1, o3);

  if (!allCompatible) {
    return {
      score: 10,
      resolvedOccasion: o1,
      valid: false,
      reason: null,
    };
  }

  const counts = new Map<Occasion, number>();
  for (const occ of occasions) {
    counts.set(occ, (counts.get(occ) ?? 0) + 1);
  }
  const sorted = Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  const dominant = sorted[0][0] === "Everyday" && sorted[1] ? sorted[1][0] : sorted[0][0];

  const exactAll = sorted[0][1] === 3;
  return {
    score: exactAll ? 28 : 24,
    resolvedOccasion: dominant,
    valid: true,
    reason: exactAll
      ? `Cohesive ${dominant} occasion pairing`
      : `Versatile ${dominant} & Everyday blend`,
  };
}

const ADJACENT_SEASONS: Record<Season, Season[]> = {
  Spring: ["Summer", "Autumn", "All-Season"],
  Summer: ["Spring", "All-Season"],
  Autumn: ["Spring", "Winter", "All-Season"],
  Winter: ["Autumn", "All-Season"],
  "All-Season": ["Spring", "Summer", "Autumn", "Winter", "All-Season"],
};

function isSeasonCompatible(itemSeason: Season, target: Season): "exact" | "all" | "adjacent" | "clash" {
  if (itemSeason === target) return "exact";
  if (itemSeason === "All-Season" || target === "All-Season") return "all";
  if (ADJACENT_SEASONS[target].includes(itemSeason)) return "adjacent";
  return "clash";
}

export function evaluateSeasonMatch(
  items: WardrobeItem[],
  targetSeason: Season | "All",
  fallbackSeason: Season
): { score: number; resolvedSeason: Season; valid: boolean; reason: string | null } {
  const effectiveSeason: Season =
    targetSeason === "All" ? fallbackSeason : targetSeason;

  const checks = items.map((item) => isSeasonCompatible(item.season, effectiveSeason));
  if (checks.includes("clash")) {
    // Allow internal seasonal clash check even if targetSeason was All
    if (targetSeason !== "All") {
      return {
        score: 0,
        resolvedSeason: effectiveSeason,
        valid: false,
        reason: null,
      };
    }
    return {
      score: 10,
      resolvedSeason: effectiveSeason,
      valid: false,
      reason: null,
    };
  }

  // Also ensure Summer and Winter items aren't mixed together
  const seasons = items.map((i) => i.season);
  if (seasons.includes("Summer") && seasons.includes("Winter")) {
    return {
      score: 6,
      resolvedSeason: effectiveSeason,
      valid: false,
      reason: null,
    };
  }

  const exactOrAll = checks.filter((c) => c === "exact" || c === "all").length;
  if (exactOrAll === 3) {
    return {
      score: 25,
      resolvedSeason: effectiveSeason,
      valid: true,
      reason: `Appropriate for ${effectiveSeason} weather`,
    };
  }

  return {
    score: 19,
    resolvedSeason: effectiveSeason,
    valid: true,
    reason: `Transitional layering suited for ${effectiveSeason}`,
  };
}

function pickBestOptionalPiece(
  candidates: WardrobeItem[],
  coreItems: WardrobeItem[],
  targetOccasion: Occasion | "All",
  targetSeason: Season
): { item: WardrobeItem | null; bonus: number; reason: string | null } {
  if (candidates.length === 0) return { item: null, bonus: 0, reason: null };

  let best: { item: WardrobeItem; score: number } | null = null;

  for (const candidate of candidates) {
    if (isSeasonCompatible(candidate.season, targetSeason) === "clash") continue;
    if (
      targetOccasion !== "All" &&
      !areOccasionsCompatible(candidate.occasion, targetOccasion)
    ) {
      continue;
    }

    const colorCheck = evaluateColorHarmony([
      ...coreItems.map((i) => i.color),
      candidate.color,
    ]);
    if (colorCheck.score < 22) continue;

    let score = colorCheck.score;
    if (candidate.season === targetSeason || candidate.season === "All-Season") {
      score += 5;
    }
    if (targetOccasion !== "All" && candidate.occasion === targetOccasion) {
      score += 5;
    }

    if (!best || score > best.score) {
      best = { item: candidate, score };
    }
  }

  if (!best) return { item: null, bonus: 0, reason: null };

  const bonus = best.item.category === "Outerwear" ? 5 : 5;
  return {
    item: best.item,
    bonus,
    reason:
      best.item.category === "Outerwear"
        ? `Layered with ${best.item.name} for finish`
        : `Completed with ${best.item.name}`,
  };
}

export function generateOutfitRecommendations(
  wardrobeItems: WardrobeItem[],
  filters: RecommendationFilters = {},
  currentSeason: Season = "Autumn"
): RecommendationResult {
  const tops = wardrobeItems.filter((item) => item.category === "Tops");
  const bottoms = wardrobeItems.filter((item) => item.category === "Bottoms");
  const footwear = wardrobeItems.filter((item) => item.category === "Footwear");
  const outerwearList = wardrobeItems.filter(
    (item) => item.category === "Outerwear"
  );
  const accessoriesList = wardrobeItems.filter(
    (item) => item.category === "Accessories"
  );

  const missingCategories: ClothingCategory[] = [];
  if (tops.length === 0) missingCategories.push("Tops");
  if (bottoms.length === 0) missingCategories.push("Bottoms");
  if (footwear.length === 0) missingCategories.push("Footwear");

  if (missingCategories.length > 0) {
    return {
      status: "incomplete",
      missingCategories,
      recommendations: [],
      message: `Add at least one item in ${missingCategories.join(
        ", "
      )} to generate complete outfit recommendations.`,
    };
  }

  const targetOccasion = filters.occasion ?? "All";
  const targetSeason = filters.season ?? "All";
  const includeOuterwear = filters.includeOuterwear ?? true;
  const limit = filters.limit ?? 6;

  const candidates: OutfitRecommendation[] = [];

  for (const top of tops) {
    for (const bottom of bottoms) {
      for (const shoe of footwear) {
        const core = [top, bottom, shoe];

        const occasionEval = evaluateOccasionMatch(core, targetOccasion);
        if (!occasionEval.valid) continue;

        const seasonEval = evaluateSeasonMatch(core, targetSeason, currentSeason);
        if (!seasonEval.valid) continue;

        const colorEval = evaluateColorHarmony(core.map((i) => i.color));
        if (colorEval.score < 16) continue;

        const shouldSuggestOuterwear =
          includeOuterwear &&
          (seasonEval.resolvedSeason === "Autumn" ||
            seasonEval.resolvedSeason === "Winter" ||
            seasonEval.resolvedSeason === "Spring" ||
            occasionEval.resolvedOccasion === "Formal");

        const outerwearPick = shouldSuggestOuterwear
          ? pickBestOptionalPiece(
              outerwearList,
              core,
              targetOccasion,
              seasonEval.resolvedSeason
            )
          : { item: null, bonus: 0, reason: null };

        const accessoryPick = pickBestOptionalPiece(
          accessoriesList,
          outerwearPick.item ? [...core, outerwearPick.item] : core,
          targetOccasion,
          seasonEval.resolvedSeason
        );

        const stylingScore = Math.min(
          10,
          outerwearPick.bonus + accessoryPick.bonus
        );
        const total = Math.min(
          100,
          colorEval.score + occasionEval.score + seasonEval.score + stylingScore
        );

        const reasons = [
          colorEval.reason,
          occasionEval.reason,
          seasonEval.reason,
          outerwearPick.reason ?? accessoryPick.reason,
        ].filter((r): r is string => Boolean(r));

        if (reasons.length === 0) {
          reasons.push("Clean silhouette across your owned pieces");
        }

        candidates.push({
          key: `${top.id}_${bottom.id}_${shoe.id}`,
          top,
          bottom,
          footwear: shoe,
          outerwear: outerwearPick.item,
          accessory: accessoryPick.item,
          occasion: occasionEval.resolvedOccasion,
          season: seasonEval.resolvedSeason,
          score: total,
          breakdown: {
            color: colorEval.score,
            occasion: occasionEval.score,
            season: seasonEval.score,
            styling: stylingScore,
            total,
          },
          reasons,
        });
      }
    }
  }

  if (candidates.length === 0) {
    return {
      status: "no_filter_match",
      missingCategories: [],
      recommendations: [],
      message:
        "No complete outfits matched the selected filters. Try broadening the occasion or season, or add complementary pieces to your wardrobe.",
    };
  }

  candidates.sort((a, b) => b.score - a.score);

  // Encourage diversity across top & bottom combinations in top results
  const selected: OutfitRecommendation[] = [];
  const topUsage = new Map<string, number>();
  const bottomUsage = new Map<string, number>();

  for (const candidate of candidates) {
    if (selected.length >= limit) break;
    const tCount = topUsage.get(candidate.top.id) ?? 0;
    const bCount = bottomUsage.get(candidate.bottom.id) ?? 0;
    if (tCount < 2 && bCount < 2) {
      selected.push(candidate);
      topUsage.set(candidate.top.id, tCount + 1);
      bottomUsage.set(candidate.bottom.id, bCount + 1);
    }
  }

  // Fill remaining slots if diversity filter left room
  if (selected.length < limit) {
    const selectedKeys = new Set(selected.map((s) => s.key));
    for (const candidate of candidates) {
      if (selected.length >= limit) break;
      if (!selectedKeys.has(candidate.key)) {
        selected.push(candidate);
        selectedKeys.add(candidate.key);
      }
    }
  }

  return {
    status: "ready",
    missingCategories: [],
    recommendations: selected,
    message: null,
  };
}
