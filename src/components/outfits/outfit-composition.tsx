import { ColorSwatch } from "@/components/wardrobe/color-swatch";
import { cn } from "@/lib/utils";
import type { OutfitWithItems, WardrobeItem } from "@/types/database";

export interface OutfitSlotsData {
  top?: WardrobeItem | null;
  bottom?: WardrobeItem | null;
  footwear?: WardrobeItem | null;
  outerwear?: WardrobeItem | null;
  accessory?: WardrobeItem | null;
}

export function extractOutfitSlots(outfit: OutfitWithItems): OutfitSlotsData {
  const slots: OutfitSlotsData = {};
  for (const entry of outfit.items) {
    if (entry.slot === "top") slots.top = entry.wardrobe_item;
    if (entry.slot === "bottom") slots.bottom = entry.wardrobe_item;
    if (entry.slot === "footwear") slots.footwear = entry.wardrobe_item;
    if (entry.slot === "outerwear") slots.outerwear = entry.wardrobe_item;
    if (entry.slot === "accessory") slots.accessory = entry.wardrobe_item;
  }
  return slots;
}

function SlotTile({
  label,
  item,
  aspectClass = "aspect-[4/5]",
  compact = false,
}: {
  label: string;
  item?: WardrobeItem | null;
  aspectClass?: string;
  compact?: boolean;
}) {
  if (!item) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/40 p-3 text-center",
          aspectClass
        )}
      >
        <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </span>
        {!compact && (
          <span className="mt-1 text-[11px] text-muted-foreground/70">
            Not selected
          </span>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "group/tile relative overflow-hidden rounded-xl border border-border bg-card",
        aspectClass
      )}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.image_url}
        alt={item.name}
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-300 group-hover/tile:scale-[1.03]"
      />
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C1917]/80 via-[#1C1917]/35 to-transparent px-2.5 py-2">
        <div className="flex items-center gap-1.5">
          <ColorSwatch color={item.color} size="sm" />
          <p className="truncate text-[11px] font-medium text-[#FAF8F5]">
            {item.name}
          </p>
        </div>
        {!compact && (
          <p className="text-[10px] uppercase tracking-[0.1em] text-[#E6DFD5]">
            {label}
          </p>
        )}
      </div>
    </div>
  );
}

export function OutfitComposition({
  slots,
  showEmptyOptional = false,
  compact = false,
  className,
}: {
  slots: OutfitSlotsData;
  showEmptyOptional?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const hasOptional = Boolean(slots.outerwear || slots.accessory || showEmptyOptional);

  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-[#F6F2EB] p-3",
        className
      )}
    >
      <div
        className={cn(
          "grid gap-2.5",
          hasOptional ? "grid-cols-2" : "grid-cols-3"
        )}
      >
        {hasOptional ? (
          <>
            <div className="space-y-2.5">
              <SlotTile
                label="Top"
                item={slots.top}
                aspectClass="aspect-[4/4.3]"
                compact={compact}
              />
              <SlotTile
                label="Bottom"
                item={slots.bottom}
                aspectClass="aspect-[4/4.3]"
                compact={compact}
              />
            </div>
            <div className="space-y-2.5">
              {(slots.outerwear || showEmptyOptional) && (
                <SlotTile
                  label="Outerwear"
                  item={slots.outerwear}
                  aspectClass="aspect-[4/3.1]"
                  compact={compact}
                />
              )}
              <SlotTile
                label="Footwear"
                item={slots.footwear}
                aspectClass="aspect-[4/3.1]"
                compact={compact}
              />
              {(slots.accessory || showEmptyOptional) && (
                <SlotTile
                  label="Accessory"
                  item={slots.accessory}
                  aspectClass="aspect-[4/2.4]"
                  compact={compact}
                />
              )}
            </div>
          </>
        ) : (
          <>
            <SlotTile
              label="Top"
              item={slots.top}
              aspectClass="aspect-[3/4]"
              compact={compact}
            />
            <SlotTile
              label="Bottom"
              item={slots.bottom}
              aspectClass="aspect-[3/4]"
              compact={compact}
            />
            <SlotTile
              label="Footwear"
              item={slots.footwear}
              aspectClass="aspect-[3/4]"
              compact={compact}
            />
          </>
        )}
      </div>
    </div>
  );
}

export function OutfitThumbnailStrip({
  outfit,
  className,
}: {
  outfit: OutfitWithItems;
  className?: string;
}) {
  const ordered = outfit.items.slice(0, 4);
  return (
    <div className={cn("flex items-center -space-x-2", className)}>
      {ordered.map((entry) => (
        <div
          key={entry.id}
          className="h-10 w-10 overflow-hidden rounded-lg border-2 border-card bg-muted shadow-2xs"
          title={entry.wardrobe_item.name}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={entry.wardrobe_item.image_url}
            alt={entry.wardrobe_item.name}
            className="h-full w-full object-cover"
          />
        </div>
      ))}
    </div>
  );
}
