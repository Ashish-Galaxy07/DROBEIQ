"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Heart,
  Layers,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  WandSparkles,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import {
  OutfitComposition,
  extractOutfitSlots,
} from "@/components/outfits/outfit-composition";
import { ColorSwatch } from "@/components/wardrobe/color-swatch";
import {
  createOutfitAction,
  deleteOutfitAction,
  toggleOutfitFavoriteAction,
  updateOutfitAction,
} from "@/lib/actions/outfits";
import { cn } from "@/lib/utils";
import {
  OCCASIONS,
  SEASONS,
  type ClothingCategory,
  type Occasion,
  type OutfitWithItems,
  type Season,
  type WardrobeItem,
} from "@/types/database";

function ItemPickerGrid({
  title,
  category,
  items,
  selectedId,
  onSelect,
  optional = false,
}: {
  title: string;
  category: ClothingCategory;
  items: WardrobeItem[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  optional?: boolean;
}) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-[0.14em] text-foreground">
            {title}
          </h3>
          {!optional && (
            <span className="text-[11px] text-taupe">Required</span>
          )}
        </div>
        {optional && selectedId && (
          <button
            type="button"
            onClick={() => onSelect(null)}
            className="text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="flex items-center justify-between rounded-xl border border-dashed border-border bg-muted/40 px-4 py-3 text-xs text-muted-foreground">
          <span>No {category.toLowerCase()} in your wardrobe yet.</span>
          <Link
            href="/wardrobe/add"
            className="font-medium text-foreground underline underline-offset-4"
          >
            Add piece
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {items.map((item) => {
            const selected = item.id === selectedId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onSelect(selected && optional ? null : item.id)
                }
                className={cn(
                  "group relative flex items-center gap-2.5 rounded-xl border p-2 text-left transition-all cursor-pointer",
                  selected
                    ? "border-primary bg-[#F6F2EB] ring-1 ring-primary"
                    : "border-border bg-card hover:border-taupe"
                )}
              >
                <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-medium text-foreground">
                    {item.name}
                  </p>
                  <div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
                    <ColorSwatch color={item.color} />
                    <span className="truncate">{item.color}</span>
                  </div>
                </div>
                {selected && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function OutfitStudioClient({
  wardrobeItems,
  initialOutfits,
  initialPreselected,
  initialEditOutfitId,
}: {
  wardrobeItems: WardrobeItem[];
  initialOutfits: OutfitWithItems[];
  initialPreselected?: {
    top?: string;
    bottom?: string;
    footwear?: string;
    outerwear?: string;
    accessory?: string;
    occasion?: Occasion;
    season?: Season;
  };
  initialEditOutfitId?: string;
}) {
  const router = useRouter();
  const [outfits, setOutfits] = useState<OutfitWithItems[]>(initialOutfits);
  const [activeTab, setActiveTab] = useState<string>("compose");

  const editTarget = initialEditOutfitId
    ? initialOutfits.find((o) => o.id === initialEditOutfitId)
    : undefined;
  const editSlots = editTarget ? extractOutfitSlots(editTarget) : undefined;

  const [editingId, setEditingId] = useState<string | null>(
    editTarget?.id ?? null
  );
  const [name, setName] = useState(editTarget?.name ?? "");
  const [occasion, setOccasion] = useState<Occasion>(
    editTarget?.occasion ?? initialPreselected?.occasion ?? "Everyday"
  );
  const [season, setSeason] = useState<Season>(
    editTarget?.season ?? initialPreselected?.season ?? "All-Season"
  );
  const [notes, setNotes] = useState(editTarget?.notes ?? "");
  const [isFavorite, setIsFavorite] = useState(
    editTarget?.is_favorite ?? false
  );

  const [topId, setTopId] = useState<string | null>(
    editSlots?.top?.id ?? initialPreselected?.top ?? null
  );
  const [bottomId, setBottomId] = useState<string | null>(
    editSlots?.bottom?.id ?? initialPreselected?.bottom ?? null
  );
  const [footwearId, setFootwearId] = useState<string | null>(
    editSlots?.footwear?.id ?? initialPreselected?.footwear ?? null
  );
  const [outerwearId, setOuterwearId] = useState<string | null>(
    editSlots?.outerwear?.id ?? initialPreselected?.outerwear ?? null
  );
  const [accessoryId, setAccessoryId] = useState<string | null>(
    editSlots?.accessory?.id ?? initialPreselected?.accessory ?? null
  );

  const [galleryFilter, setGalleryFilter] = useState<"All" | "Favorites">("All");
  const [deletingOutfit, setDeletingOutfit] = useState<OutfitWithItems | null>(
    null
  );
  const [isSaving, startSaving] = useTransition();
  const [isMutating, startMutating] = useTransition();

  const itemsById = useMemo(
    () => new Map(wardrobeItems.map((i) => [i.id, i])),
    [wardrobeItems]
  );

  const tops = useMemo(
    () => wardrobeItems.filter((i) => i.category === "Tops"),
    [wardrobeItems]
  );
  const bottoms = useMemo(
    () => wardrobeItems.filter((i) => i.category === "Bottoms"),
    [wardrobeItems]
  );
  const footwear = useMemo(
    () => wardrobeItems.filter((i) => i.category === "Footwear"),
    [wardrobeItems]
  );
  const outerwear = useMemo(
    () => wardrobeItems.filter((i) => i.category === "Outerwear"),
    [wardrobeItems]
  );
  const accessories = useMemo(
    () => wardrobeItems.filter((i) => i.category === "Accessories"),
    [wardrobeItems]
  );

  const previewSlots = {
    top: topId ? itemsById.get(topId) ?? null : null,
    bottom: bottomId ? itemsById.get(bottomId) ?? null : null,
    footwear: footwearId ? itemsById.get(footwearId) ?? null : null,
    outerwear: outerwearId ? itemsById.get(outerwearId) ?? null : null,
    accessory: accessoryId ? itemsById.get(accessoryId) ?? null : null,
  };

  const resetComposer = () => {
    setEditingId(null);
    setName("");
    setOccasion("Everyday");
    setSeason("All-Season");
    setNotes("");
    setIsFavorite(false);
    setTopId(null);
    setBottomId(null);
    setFootwearId(null);
    setOuterwearId(null);
    setAccessoryId(null);
  };

  const loadOutfitIntoStudio = (outfit: OutfitWithItems) => {
    const slots = extractOutfitSlots(outfit);
    setEditingId(outfit.id);
    setName(outfit.name);
    setOccasion(outfit.occasion);
    setSeason(outfit.season);
    setNotes(outfit.notes ?? "");
    setIsFavorite(outfit.is_favorite);
    setTopId(slots.top?.id ?? null);
    setBottomId(slots.bottom?.id ?? null);
    setFootwearId(slots.footwear?.id ?? null);
    setOuterwearId(slots.outerwear?.id ?? null);
    setAccessoryId(slots.accessory?.id ?? null);
    setActiveTab("compose");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSaveOutfit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!topId || !bottomId || !footwearId) {
      toast.error("Select at least a top, bottom, and footwear item.");
      return;
    }

    startSaving(async () => {
      const payload = {
        name,
        occasion,
        season,
        notes: notes || null,
        is_favorite: isFavorite,
        top_id: topId,
        bottom_id: bottomId,
        footwear_id: footwearId,
        outerwear_id: outerwearId,
        accessory_id: accessoryId,
      };

      if (editingId) {
        const res = await updateOutfitAction(editingId, payload);
        if (res.error) {
          toast.error(res.error);
          return;
        }
        toast.success(`Updated "${name}".`);
        resetComposer();
        router.refresh();
        setActiveTab("saved");
      } else {
        const res = await createOutfitAction(payload);
        if (res.error) {
          toast.error(res.error);
          return;
        }
        toast.success(`Saved "${name}" to your outfits.`);
        resetComposer();
        router.refresh();
        setActiveTab("saved");
      }
    });
  };

  const handleToggleFavorite = (outfit: OutfitWithItems) => {
    const nextVal = !outfit.is_favorite;
    setOutfits((prev) =>
      prev.map((o) =>
        o.id === outfit.id ? { ...o, is_favorite: nextVal } : o
      )
    );
    startMutating(async () => {
      const res = await toggleOutfitFavoriteAction(outfit.id, nextVal);
      if (res.error) {
        toast.error(res.error);
        setOutfits((prev) =>
          prev.map((o) =>
            o.id === outfit.id ? { ...o, is_favorite: !nextVal } : o
          )
        );
        return;
      }
      toast.success(
        nextVal ? "Added to favorites." : "Removed from favorites."
      );
      router.refresh();
    });
  };

  const handleDeleteOutfit = () => {
    if (!deletingOutfit) return;
    const target = deletingOutfit;
    startMutating(async () => {
      const res = await deleteOutfitAction(target.id);
      if (res.error) {
        toast.error(res.error);
        return;
      }
      setOutfits((prev) => prev.filter((o) => o.id !== target.id));
      if (editingId === target.id) {
        resetComposer();
      }
      setDeletingOutfit(null);
      toast.success(`Deleted "${target.name}".`);
      router.refresh();
    });
  };

  const visibleOutfits =
    galleryFilter === "Favorites"
      ? outfits.filter((o) => o.is_favorite)
      : outfits;

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <TabsList>
          <TabsTrigger value="compose">
            {editingId ? "Editing Outfit" : "Compose Outfit"}
          </TabsTrigger>
          <TabsTrigger value="saved">
            Saved Outfits ({outfits.length})
          </TabsTrigger>
        </TabsList>

        {editingId && activeTab === "compose" && (
          <Button type="button" variant="outline" size="sm" onClick={resetComposer}>
            <RotateCcw className="h-3.5 w-3.5" />
            Cancel Edit
          </Button>
        )}
      </div>

      <TabsContent value="compose">
        {wardrobeItems.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <Layers className="mx-auto h-7 w-7 text-taupe" />
            <h2 className="mt-4 font-serif text-2xl font-medium">
              Add clothing before composing outfits
            </h2>
            <p className="mt-2 mx-auto max-w-md text-sm text-muted-foreground">
              Outfit Studio builds combinations exclusively from your own
              wardrobe. Start by adding at least a top, bottom, and footwear.
            </p>
            <Button asChild className="mt-6">
              <Link href="/wardrobe/add">
                <Plus className="h-4 w-4" />
                Add Clothing Item
              </Link>
            </Button>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr] items-start">
            {/* Left Column: Piece Selectors */}
            <Card>
              <CardHeader>
                <CardTitle className="font-serif text-2xl font-medium">
                  Select Garments
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-7">
                <ItemPickerGrid
                  title="1. Top"
                  category="Tops"
                  items={tops}
                  selectedId={topId}
                  onSelect={setTopId}
                />
                <ItemPickerGrid
                  title="2. Bottom"
                  category="Bottoms"
                  items={bottoms}
                  selectedId={bottomId}
                  onSelect={setBottomId}
                />
                <ItemPickerGrid
                  title="3. Footwear"
                  category="Footwear"
                  items={footwear}
                  selectedId={footwearId}
                  onSelect={setFootwearId}
                />
                <ItemPickerGrid
                  title="4. Outerwear (Optional)"
                  category="Outerwear"
                  items={outerwear}
                  selectedId={outerwearId}
                  onSelect={setOuterwearId}
                  optional
                />
                <ItemPickerGrid
                  title="5. Accessory (Optional)"
                  category="Accessories"
                  items={accessories}
                  selectedId={accessoryId}
                  onSelect={setAccessoryId}
                  optional
                />
              </CardContent>
            </Card>

            {/* Right Column: Live Editorial Composition & Metadata */}
            <Card className="lg:sticky lg:top-8">
              <CardHeader className="pb-4">
                <CardTitle className="font-serif text-2xl font-medium">
                  Lookbook Preview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSaveOutfit} className="space-y-5">
                  <OutfitComposition
                    slots={previewSlots}
                    showEmptyOptional
                  />

                  <div className="space-y-2">
                    <Label htmlFor="outfit-name">Outfit Name</Label>
                    <Input
                      id="outfit-name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Gallery Friday Linen Look"
                      required
                      maxLength={120}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>Occasion</Label>
                      <Select
                        value={occasion}
                        onValueChange={(v) => setOccasion(v as Occasion)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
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
                        onValueChange={(v) => setSeason(v as Season)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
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
                    <Label htmlFor="outfit-notes">Styling Notes (Optional)</Label>
                    <Textarea
                      id="outfit-notes"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Roll sleeves once, tuck shirt loosely..."
                      className="min-h-[72px]"
                      maxLength={500}
                    />
                  </div>

                  <div className="flex items-center justify-between rounded-xl border border-border bg-muted/40 px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Mark as Favorite
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Pin this look to your favorites and dashboard.
                      </p>
                    </div>
                    <Switch
                      checked={isFavorite}
                      onCheckedChange={setIsFavorite}
                      aria-label="Mark outfit as favorite"
                    />
                  </div>

                  <Button
                    type="submit"
                    size="lg"
                    className="w-full"
                    disabled={isSaving || !topId || !bottomId || !footwearId}
                  >
                    {isSaving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}
                    {isSaving
                      ? "Saving Look..."
                      : editingId
                        ? "Update Outfit"
                        : "Save Outfit"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        )}
      </TabsContent>

      <TabsContent value="saved" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {(["All", "Favorites"] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setGalleryFilter(filter)}
                className={cn(
                  "rounded-full border px-4 py-1.5 text-xs font-medium transition-colors cursor-pointer",
                  galleryFilter === filter
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                {filter}
              </button>
            ))}
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              resetComposer();
              setActiveTab("compose");
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            New Outfit
          </Button>
        </div>

        {visibleOutfits.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-16 text-center">
            <p className="font-serif text-2xl font-medium text-foreground">
              {galleryFilter === "Favorites"
                ? "No favorite outfits yet"
                : "No saved outfits yet"}
            </p>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {galleryFilter === "Favorites"
                ? "Tap the heart icon on any saved outfit to feature it here."
                : "Compose your first look in the Studio tab or save a Smart Pick."}
            </p>
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {visibleOutfits.map((outfit) => {
              const slots = extractOutfitSlots(outfit);
              return (
                <Card
                  key={outfit.id}
                  className="overflow-hidden flex flex-col justify-between"
                >
                  <CardContent className="p-4 space-y-4">
                    <OutfitComposition slots={slots} compact />

                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-serif text-xl font-medium text-foreground leading-snug">
                            {outfit.name}
                          </h3>
                          {outfit.notes && (
                            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                              {outfit.notes}
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          aria-label={
                            outfit.is_favorite
                              ? "Remove from favorites"
                              : "Add to favorites"
                          }
                          onClick={() => handleToggleFavorite(outfit)}
                          className={cn(
                            "rounded-full p-2 border transition-colors cursor-pointer shrink-0",
                            outfit.is_favorite
                              ? "border-[#E5C6C3] bg-[#FBF2F1] text-[#9F3A34]"
                              : "border-border bg-card text-muted-foreground hover:text-foreground"
                          )}
                        >
                          <Heart
                            className={cn(
                              "h-4 w-4",
                              outfit.is_favorite && "fill-current"
                            )}
                          />
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant="taupe">{outfit.occasion}</Badge>
                        <Badge variant="outline">{outfit.season}</Badge>
                        <Badge variant="secondary">
                          {outfit.items.length} pieces
                        </Badge>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 border-t border-border pt-3">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="flex-1"
                        onClick={() => loadOutfitIntoStudio(outfit)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </Button>
                      <Button asChild type="button" variant="outline" size="sm">
                        <Link href={`/stylist?critique=${outfit.id}`}>
                          <WandSparkles className="h-3.5 w-3.5" />
                          Critique
                        </Link>
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:text-destructive"
                        onClick={() => setDeletingOutfit(outfit)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </TabsContent>

      <Dialog
        open={Boolean(deletingOutfit)}
        onOpenChange={(open) => !open && setDeletingOutfit(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete saved outfit?</DialogTitle>
            <DialogDescription>
              Deleting <strong>{deletingOutfit?.name}</strong> will also remove
              any weekly calendar plans linked to it. Your wardrobe items remain
              untouched.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingOutfit(null)}
              disabled={isMutating}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleDeleteOutfit}
              disabled={isMutating}
            >
              {isMutating ? "Deleting..." : "Delete Outfit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Tabs>
  );
}
