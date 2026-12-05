"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Pencil,
  Plus,
  Search,
  Shirt,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ColorSwatch } from "@/components/wardrobe/color-swatch";
import { WardrobeItemForm } from "@/components/wardrobe/wardrobe-item-form";
import { deleteWardrobeItemAction } from "@/lib/actions/wardrobe";
import { cn } from "@/lib/utils";
import {
  CLOTHING_CATEGORIES,
  CLOTHING_COLORS,
  OCCASIONS,
  SEASONS,
  type WardrobeItem,
} from "@/types/database";

export function WardrobeGridClient({
  initialItems,
}: {
  initialItems: WardrobeItem[];
}) {
  const router = useRouter();
  const [items, setItems] = useState<WardrobeItem[]>(initialItems);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [colorFilter, setColorFilter] = useState<string>("All");
  const [seasonFilter, setSeasonFilter] = useState<string>("All");
  const [occasionFilter, setOccasionFilter] = useState<string>("All");

  const [editingItem, setEditingItem] = useState<WardrobeItem | null>(null);
  const [deletingItem, setDeletingItem] = useState<WardrobeItem | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return items.filter((item) => {
      if (categoryFilter !== "All" && item.category !== categoryFilter) {
        return false;
      }
      if (colorFilter !== "All" && item.color !== colorFilter) {
        return false;
      }
      if (seasonFilter !== "All" && item.season !== seasonFilter) {
        return false;
      }
      if (occasionFilter !== "All" && item.occasion !== occasionFilter) {
        return false;
      }
      if (query) {
        const haystack = [
          item.name,
          item.type,
          item.color,
          item.category,
          item.description ?? "",
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(query)) return false;
      }
      return true;
    });
  }, [
    items,
    search,
    categoryFilter,
    colorFilter,
    seasonFilter,
    occasionFilter,
  ]);

  const hasActiveFilters =
    search.trim() !== "" ||
    categoryFilter !== "All" ||
    colorFilter !== "All" ||
    seasonFilter !== "All" ||
    occasionFilter !== "All";

  const clearFilters = () => {
    setSearch("");
    setCategoryFilter("All");
    setColorFilter("All");
    setSeasonFilter("All");
    setOccasionFilter("All");
  };

  const handleConfirmDelete = () => {
    if (!deletingItem) return;
    const target = deletingItem;
    startDeleteTransition(async () => {
      const result = await deleteWardrobeItemAction(target.id);
      if (result.error) {
        toast.error(result.error);
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== target.id));
      setDeletingItem(null);
      toast.success(`${target.name} removed from your wardrobe.`);
      router.refresh();
    });
  };

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-20 text-center">
        <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-full border border-border bg-muted">
          <Shirt className="h-6 w-6 text-taupe" />
        </div>
        <h2 className="font-serif text-2xl font-medium text-foreground">
          Your wardrobe archive is empty
        </h2>
        <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          Photograph and catalog the clothes you already own. Once you add tops,
          bottoms, and footwear, Outfit Studio and Smart Picks come to life.
        </p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/wardrobe/add">
            <Plus className="h-4 w-4" />
            Add Your First Piece
          </Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Category Quick Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(["All", ...CLOTHING_CATEGORIES] as const).map((cat) => {
          const count =
            cat === "All"
              ? items.length
              : items.filter((i) => i.category === cat).length;
          const active = categoryFilter === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={cn(
                "inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium transition-all cursor-pointer",
                active
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-card text-muted-foreground hover:border-taupe hover:text-foreground"
              )}
            >
              <span>{cat}</span>
              <span
                className={cn(
                  "font-mono text-[11px]",
                  active ? "text-primary-foreground/80" : "text-muted-foreground"
                )}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Attribute Filters */}
      <div className="grid gap-3 rounded-2xl border border-border bg-card p-4 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr_auto]">
        <div className="relative sm:col-span-2 lg:col-span-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, fabric, type..."
            className="pl-10"
            aria-label="Search wardrobe items"
          />
        </div>

        <Select value={colorFilter} onValueChange={setColorFilter}>
          <SelectTrigger aria-label="Filter by color">
            <SelectValue placeholder="All Colors" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Colors</SelectItem>
            {CLOTHING_COLORS.map((c) => (
              <SelectItem key={c} value={c}>
                <span className="inline-flex items-center gap-2">
                  <ColorSwatch color={c} />
                  {c}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={seasonFilter} onValueChange={setSeasonFilter}>
          <SelectTrigger aria-label="Filter by season">
            <SelectValue placeholder="All Seasons" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Seasons</SelectItem>
            {SEASONS.map((s) => (
              <SelectItem key={s} value={s}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={occasionFilter} onValueChange={setOccasionFilter}>
          <SelectTrigger aria-label="Filter by occasion">
            <SelectValue placeholder="All Occasions" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="All">All Occasions</SelectItem>
            {OCCASIONS.map((o) => (
              <SelectItem key={o} value={o}>
                {o}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasActiveFilters ? (
          <Button
            type="button"
            variant="ghost"
            onClick={clearFilters}
            className="w-full lg:w-auto"
          >
            <X className="h-4 w-4" />
            Reset
          </Button>
        ) : (
          <div className="hidden lg:flex items-center px-2 text-xs text-muted-foreground">
            <SlidersHorizontal className="h-3.5 w-3.5 mr-1.5" />
            {filteredItems.length} pieces
          </div>
        )}
      </div>

      {/* Results Grid or Filter Empty State */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-6 py-16 text-center">
          <p className="font-serif text-2xl font-medium text-foreground">
            No matching pieces found
          </p>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Adjust your search query or clear active filters to view your
            wardrobe.
          </p>
          <Button
            type="button"
            variant="outline"
            onClick={clearFilters}
            className="mt-5"
          >
            Clear All Filters
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredItems.map((item) => (
            <article
              key={item.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.image_url}
                  alt={item.name}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute right-3 top-3 flex items-center gap-1.5 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    aria-label={`Edit ${item.name}`}
                    onClick={() => setEditingItem(item)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card/95 text-foreground shadow-sm transition hover:bg-card cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${item.name}`}
                    onClick={() => setDeletingItem(item)}
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card/95 text-destructive shadow-sm transition hover:bg-card cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="absolute left-3 bottom-3">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card/95 px-2.5 py-1 text-[11px] font-medium text-foreground backdrop-blur-xs">
                    <ColorSwatch color={item.color} />
                    {item.color}
                  </span>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-4 space-y-3">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-taupe">
                    {item.category} &middot; {item.type}
                  </p>
                  <h3 className="mt-1 font-medium text-foreground line-clamp-1">
                    {item.name}
                  </h3>
                  {item.description && (
                    <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
                      {item.description}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-1.5 pt-1">
                  <Badge variant="outline" className="text-[11px]">
                    {item.season}
                  </Badge>
                  <Badge variant="taupe" className="text-[11px]">
                    {item.occasion}
                  </Badge>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Edit Item Modal */}
      <Dialog
        open={Boolean(editingItem)}
        onOpenChange={(open) => !open && setEditingItem(null)}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Edit Clothing Piece</DialogTitle>
            <DialogDescription>
              Update garment details, classification, or replace its photo.
            </DialogDescription>
          </DialogHeader>
          {editingItem && (
            <WardrobeItemForm
              initialItem={editingItem}
              onCancel={() => setEditingItem(null)}
              onSuccess={(updated) => {
                setItems((prev) =>
                  prev.map((i) => (i.id === updated.id ? updated : i))
                );
                setEditingItem(null);
                router.refresh();
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Modal */}
      <Dialog
        open={Boolean(deletingItem)}
        onOpenChange={(open) => !open && setDeletingItem(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Remove this piece?</DialogTitle>
            <DialogDescription>
              Removing <strong>{deletingItem?.name}</strong> permanently deletes
              it from your wardrobe and removes it from any saved outfits.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDeletingItem(null)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Removing..." : "Remove Piece"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
