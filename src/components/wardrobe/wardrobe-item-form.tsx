"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ClothingImageUpload } from "@/components/wardrobe/clothing-image-upload";
import { ColorSwatch } from "@/components/wardrobe/color-swatch";
import {
  createWardrobeItemAction,
  updateWardrobeItemAction,
} from "@/lib/actions/wardrobe";
import {
  CLOTHING_CATEGORIES,
  CLOTHING_COLORS,
  CLOTHING_TYPES_BY_CATEGORY,
  OCCASIONS,
  SEASONS,
  type ClothingCategory,
  type Occasion,
  type Season,
  type WardrobeItem,
} from "@/types/database";

export function WardrobeItemForm({
  initialItem,
  onSuccess,
  onCancel,
}: {
  initialItem?: WardrobeItem;
  onSuccess?: (item: WardrobeItem) => void;
  onCancel?: () => void;
}) {
  const router = useRouter();
  const isEditing = Boolean(initialItem);

  const [name, setName] = useState(initialItem?.name ?? "");
  const [category, setCategory] = useState<ClothingCategory>(
    initialItem?.category ?? "Tops"
  );
  const [type, setType] = useState(
    initialItem?.type ?? CLOTHING_TYPES_BY_CATEGORY.Tops[0]
  );
  const [color, setColor] = useState(initialItem?.color ?? "Ivory");
  const [season, setSeason] = useState<Season>(
    initialItem?.season ?? "All-Season"
  );
  const [occasion, setOccasion] = useState<Occasion>(
    initialItem?.occasion ?? "Everyday"
  );
  const [imageUrl, setImageUrl] = useState(initialItem?.image_url ?? "");
  const [imagePath, setImagePath] = useState<string | null>(
    initialItem?.image_path ?? null
  );
  const [description, setDescription] = useState(
    initialItem?.description ?? ""
  );
  const [isPending, startTransition] = useTransition();

  const availableTypes = CLOTHING_TYPES_BY_CATEGORY[category];

  const handleCategoryChange = (nextCategory: ClothingCategory) => {
    setCategory(nextCategory);
    const nextTypes = CLOTHING_TYPES_BY_CATEGORY[nextCategory];
    if (!nextTypes.includes(type)) {
      setType(nextTypes[0]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!imageUrl) {
      toast.error("Please upload a clothing photo before saving.");
      return;
    }

    startTransition(async () => {
      const payload = {
        name,
        category,
        type,
        color,
        season,
        occasion,
        image_url: imageUrl,
        image_path: imagePath,
        description: description || null,
      };

      const result = initialItem
        ? await updateWardrobeItemAction(initialItem.id, payload)
        : await createWardrobeItemAction(payload);

      if (result.error || !result.data) {
        toast.error(result.error ?? "Could not save clothing item.");
        return;
      }

      toast.success(
        isEditing
          ? `${result.data.name} updated.`
          : `${result.data.name} added to your wardrobe.`
      );

      if (onSuccess) {
        onSuccess(result.data);
      } else {
        router.push("/wardrobe");
        router.refresh();
      }
    });
  };

  return (
    <form onSubmit={handleSubmit} className="grid gap-8 md:grid-cols-[300px_1fr]">
      <div className="space-y-2">
        <Label>Garment Photo</Label>
        <ClothingImageUpload
          imageUrl={imageUrl}
          onUploaded={({ url, path }) => {
            setImageUrl(url);
            setImagePath(path);
          }}
        />
      </div>

      <div className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="item-name">Item Name</Label>
          <Input
            id="item-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Relaxed Ivory Linen Shirt"
            required
            maxLength={120}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Category</Label>
            <Select
              value={category}
              onValueChange={(v) => handleCategoryChange(v as ClothingCategory)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CLOTHING_CATEGORIES.map((cat) => (
                  <SelectItem key={cat} value={cat}>
                    {cat}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Garment Type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availableTypes.map((itemType) => (
                  <SelectItem key={itemType} value={itemType}>
                    {itemType}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label>Primary Color</Label>
            <Select value={color} onValueChange={setColor}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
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
                {OCCASIONS.map((occ) => (
                  <SelectItem key={occ} value={occ}>
                    {occ}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="item-description">Notes / Fabric (Optional)</Label>
          <Textarea
            id="item-description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Lightweight Italian linen, tailored fit, dry clean only..."
            maxLength={500}
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
          {onCancel && (
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isPending}
            >
              Cancel
            </Button>
          )}
          <Button type="submit" disabled={isPending}>
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Check className="h-4 w-4" />
            )}
            {isPending
              ? isEditing
                ? "Saving..."
                : "Adding Item..."
              : isEditing
                ? "Save Changes"
                : "Add to Wardrobe"}
          </Button>
        </div>
      </div>
    </form>
  );
}
