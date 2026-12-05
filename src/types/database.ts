export const CLOTHING_CATEGORIES = [
  "Tops",
  "Bottoms",
  "Footwear",
  "Accessories",
  "Outerwear",
] as const;

export type ClothingCategory = (typeof CLOTHING_CATEGORIES)[number];

export const CLOTHING_TYPES_BY_CATEGORY: Record<ClothingCategory, readonly string[]> = {
  Tops: [
    "T-Shirt",
    "Oxford Shirt",
    "Linen Shirt",
    "Blouse",
    "Knit Sweater",
    "Polo",
    "Turtleneck",
    "Hoodie",
    "Cardigan",
    "Tank Top",
  ],
  Bottoms: [
    "Tailored Trousers",
    "Chinos",
    "Denim Jeans",
    "Pleated Skirt",
    "Midi Skirt",
    "Shorts",
    "Linen Pants",
    "Cargo Pants",
  ],
  Footwear: [
    "Minimal Sneakers",
    "Leather Loafers",
    "Chelsea Boots",
    "Oxford Shoes",
    "Heels",
    "Ballet Flats",
    "Sandals",
    "Running Shoes",
  ],
  Accessories: [
    "Leather Tote",
    "Crossbody Bag",
    "Leather Belt",
    "Minimalist Watch",
    "Cashmere Scarf",
    "Sunglasses",
    "Cap",
    "Structured Clutch",
  ],
  Outerwear: [
    "Tailored Blazer",
    "Trench Coat",
    "Wool Overcoat",
    "Denim Jacket",
    "Leather Jacket",
    "Bomber Jacket",
    "Quilted Vest",
  ],
};

export const CLOTHING_COLORS = [
  "Ivory",
  "White",
  "Cream",
  "Beige",
  "Taupe",
  "Camel",
  "Brown",
  "Black",
  "Charcoal",
  "Grey",
  "Navy",
  "Blue",
  "Olive",
  "Sage",
  "Burgundy",
  "Terracotta",
] as const;

export type ClothingColor = (typeof CLOTHING_COLORS)[number];

export const COLOR_HEX_MAP: Record<string, string> = {
  Ivory: "#F7F4EC",
  White: "#FFFFFF",
  Cream: "#EFE7D6",
  Beige: "#DFD3BF",
  Taupe: "#9B8D7E",
  Camel: "#C19A6B",
  Brown: "#6B4C3B",
  Black: "#1A1918",
  Charcoal: "#3B3937",
  Grey: "#8E8C88",
  Navy: "#223047",
  Blue: "#4E709D",
  Olive: "#626B46",
  Sage: "#92A087",
  Burgundy: "#6D2832",
  Terracotta: "#B55D43",
};

export const SEASONS = [
  "Spring",
  "Summer",
  "Autumn",
  "Winter",
  "All-Season",
] as const;

export type Season = (typeof SEASONS)[number];

export const OCCASIONS = [
  "Casual",
  "Formal",
  "College",
  "Party",
  "Everyday",
] as const;

export type Occasion = (typeof OCCASIONS)[number];

export const OUTFIT_SLOTS = [
  "top",
  "bottom",
  "footwear",
  "outerwear",
  "accessory",
] as const;

export type OutfitSlot = (typeof OUTFIT_SLOTS)[number];

export interface Profile {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  style_preference: string;
  default_season: Season;
  created_at: string;
  updated_at: string;
}

export interface WardrobeItem {
  id: string;
  user_id: string;
  name: string;
  category: ClothingCategory;
  type: string;
  color: string;
  season: Season;
  occasion: Occasion;
  image_url: string;
  image_path: string | null;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface OutfitItemEntry {
  id: string;
  outfit_id: string;
  wardrobe_item_id: string;
  slot: OutfitSlot;
  wardrobe_item: WardrobeItem;
}

export interface Outfit {
  id: string;
  user_id: string;
  name: string;
  occasion: Occasion;
  season: Season;
  notes: string | null;
  is_favorite: boolean;
  created_at: string;
  updated_at: string;
}

export interface OutfitWithItems extends Outfit {
  items: OutfitItemEntry[];
}

export interface OutfitPlan {
  id: string;
  user_id: string;
  outfit_id: string;
  planned_date: string;
  notes: string | null;
  created_at: string;
  updated_at: string;
  outfit: OutfitWithItems;
}
