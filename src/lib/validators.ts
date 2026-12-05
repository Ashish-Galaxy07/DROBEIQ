import { z } from "zod";
import {
  CLOTHING_CATEGORIES,
  OCCASIONS,
  SEASONS,
} from "../types/database.ts";

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const wardrobeItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Please enter a name for this piece.")
    .max(120, "Name must be 120 characters or fewer."),
  category: z.enum(CLOTHING_CATEGORIES, {
    error: "Select a valid category.",
  }),
  type: z
    .string()
    .trim()
    .min(1, "Please specify the clothing type.")
    .max(60, "Type must be 60 characters or fewer."),
  color: z
    .string()
    .trim()
    .min(1, "Please choose a color.")
    .max(40, "Color must be 40 characters or fewer."),
  season: z.enum(SEASONS, {
    error: "Select a valid season.",
  }),
  occasion: z.enum(OCCASIONS, {
    error: "Select a valid occasion.",
  }),
  image_url: z
    .string()
    .trim()
    .min(1, "Please upload a clothing photo."),
  image_path: z.string().trim().nullable().optional(),
  description: z
    .string()
    .trim()
    .max(500, "Description must be 500 characters or fewer.")
    .optional()
    .nullable(),
});

export type WardrobeItemInput = z.infer<typeof wardrobeItemSchema>;

export const outfitSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Please give this outfit a name.")
    .max(120, "Outfit name must be 120 characters or fewer."),
  occasion: z.enum(OCCASIONS, {
    error: "Select an occasion.",
  }),
  season: z.enum(SEASONS).default("All-Season"),
  notes: z
    .string()
    .trim()
    .max(500, "Notes must be 500 characters or fewer.")
    .optional()
    .nullable(),
  is_favorite: z.boolean().default(false),
  top_id: z.string().uuid("Select a top for your outfit."),
  bottom_id: z.string().uuid("Select a bottom for your outfit."),
  footwear_id: z.string().uuid("Select footwear for your outfit."),
  outerwear_id: z.string().uuid().optional().nullable(),
  accessory_id: z.string().uuid().optional().nullable(),
});

export type OutfitInput = z.infer<typeof outfitSchema>;

export const outfitPlanSchema = z.object({
  outfit_id: z.string().uuid("Select a saved outfit."),
  planned_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use a valid YYYY-MM-DD date."),
  notes: z
    .string()
    .trim()
    .max(300, "Notes must be 300 characters or fewer.")
    .optional()
    .nullable(),
});

export type OutfitPlanInput = z.infer<typeof outfitPlanSchema>;

export const profileUpdateSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(1, "Name cannot be empty.")
    .max(80, "Name must be 80 characters or fewer."),
  style_preference: z
    .string()
    .trim()
    .min(1, "Style preference is required.")
    .max(60, "Style preference must be 60 characters or fewer."),
  default_season: z.enum(SEASONS),
});

export type ProfileUpdateInput = z.infer<typeof profileUpdateSchema>;

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters."),
});

export const signupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Please enter your full name.")
    .max(80, "Name must be 80 characters or fewer."),
  email: z.string().trim().email("Enter a valid email address."),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(72, "Password must be 72 characters or fewer."),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(72, "Password must be 72 characters or fewer."),
    confirmPassword: z
      .string()
      .min(1, "Please confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export const uuidSchema = z.string().uuid("Invalid identifier.");

const WARDROBE_FILENAME_RE = /^[a-zA-Z0-9_-]+\.(jpg|jpeg|png|webp|avif)$/;

export function isOwnedWardrobeImagePath(
  path: string | null | undefined,
  userId: string
): path is string {
  if (!path || !userId) return false;
  if (path.includes("..") || path.includes("\\") || path.includes("\0")) {
    return false;
  }
  const prefix = `${userId}/`;
  if (!path.startsWith(prefix)) return false;
  const filename = path.slice(prefix.length);
  return WARDROBE_FILENAME_RE.test(filename);
}

export function buildWardrobeImageUrl(path: string): string {
  return `/api/wardrobe/image?path=${encodeURIComponent(path)}`;
}

export function sanitizeRedirectPath(
  next: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!next || typeof next !== "string") return fallback;
  if (
    !next.startsWith("/") ||
    next.startsWith("//") ||
    next.startsWith("/\\") ||
    /[\r\n\t\0\\]/.test(next)
  ) {
    return fallback;
  }
  try {
    const parsed = new URL(next, "https://closetiq.local");
    if (parsed.origin !== "https://closetiq.local") {
      return fallback;
    }
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

export function resolveSafeOrigin({
  configuredSiteUrl,
  vercelUrl,
  requestOrigin,
  forwardedHost,
  host,
  forwardedProto,
}: {
  configuredSiteUrl?: string;
  vercelUrl?: string;
  requestOrigin?: string | null;
  forwardedHost?: string | null;
  host?: string | null;
  forwardedProto?: string | null;
}): string {
  const allowedHosts = new Set(["localhost", "127.0.0.1"]);

  let fallbackOrigin = "http://localhost:3000";
  if (configuredSiteUrl) {
    try {
      const parsed = new URL(configuredSiteUrl);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        allowedHosts.add(parsed.hostname);
        fallbackOrigin = parsed.origin;
      }
    } catch {
      // Ignore malformed env var and use local fallback
    }
  } else if (vercelUrl) {
    const normalized = vercelUrl.replace(/^https?:\/\//, "").split("/")[0];
    if (normalized) {
      allowedHosts.add(normalized.split(":")[0]);
      fallbackOrigin = `https://${normalized}`;
    }
  }

  const candidate =
    requestOrigin ??
    (forwardedHost ?? host
      ? `${forwardedProto === "https" ? "https" : "http"}://${forwardedHost ?? host}`
      : null);

  if (candidate) {
    try {
      const parsed = new URL(candidate);
      if (
        (parsed.protocol === "http:" || parsed.protocol === "https:") &&
        allowedHosts.has(parsed.hostname)
      ) {
        return parsed.origin;
      }
    } catch {
      // Fall back to configured origin
    }
  }

  return fallbackOrigin;
}

export function validateImageFileClient(file: File): string | null {
  if (
    !ALLOWED_IMAGE_MIME_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
    )
  ) {
    return "Unsupported file format. Please upload a JPEG, PNG, WebP, or AVIF image.";
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return "Image exceeds the 5 MB file size limit.";
  }
  return null;
}

export function detectImageMimeFromBytes(bytes: Uint8Array): string | null {
  if (bytes.length < 12) return null;
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  ) {
    return "image/png";
  }
  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  // AVIF: ....ftypavif or ....ftypavis
  if (
    bytes[4] === 0x66 &&
    bytes[5] === 0x74 &&
    bytes[6] === 0x79 &&
    bytes[7] === 0x70
  ) {
    const brand = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    if (brand === "avif" || brand === "avis" || brand === "mif1") {
      return "image/avif";
    }
  }
  return null;
}
