import {
  stylistRequestSchema,
  type StylistRequest,
  type StylistResult,
} from "./schemas.ts";

export const DEFAULT_STYLIST_DAILY_LIMIT = 20;
export const MAX_STYLIST_REQUEST_BYTES = 16 * 1024; // 16 KB JSON cap

export interface RateLimitStatus {
  allowed: boolean;
  used: number;
  limit: number;
  remaining: number;
  resetAt: string;
}

export interface StylistHandlerDeps {
  isConfigured: () => boolean;
  getDailyLimit: () => number;
  getAuthenticatedUser: () => Promise<{ id: string } | null>;
  consumeDailyQuota: (dailyLimit: number) => Promise<RateLimitStatus>;
  executeStylist: (
    request: StylistRequest
  ) => Promise<{ data?: StylistResult; error?: string }>;
}

export interface StylistHttpResponse {
  status: number;
  body: Record<string, unknown>;
  headers?: Record<string, string>;
}

export function getStylistDailyLimit(
  envValue: string | undefined = process.env.AI_STYLIST_DAILY_LIMIT
): number {
  if (!envValue) return DEFAULT_STYLIST_DAILY_LIMIT;
  const parsed = Number.parseInt(envValue, 10);
  if (!Number.isFinite(parsed) || parsed < 1) {
    return DEFAULT_STYLIST_DAILY_LIMIT;
  }
  return Math.min(parsed, 200);
}

export async function handleStylistPost({
  rawBody,
  contentLengthHeader,
  deps,
}: {
  rawBody: unknown;
  contentLengthHeader?: string | null;
  deps: StylistHandlerDeps;
}): Promise<StylistHttpResponse> {
  if (!deps.isConfigured()) {
    return {
      status: 503,
      body: { error: "Supabase environment variables are not configured." },
    };
  }

  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (
      Number.isFinite(contentLength) &&
      contentLength > MAX_STYLIST_REQUEST_BYTES
    ) {
      return {
        status: 413,
        body: { error: "Request body is too large." },
      };
    }
  }

  let user: { id: string } | null;
  try {
    user = await deps.getAuthenticatedUser();
  } catch {
    return {
      status: 500,
      body: { error: "Unable to verify user session." },
    };
  }

  if (!user) {
    return {
      status: 401,
      body: { error: "Unauthorized" },
    };
  }

  if (
    rawBody === null ||
    typeof rawBody !== "object" ||
    Array.isArray(rawBody)
  ) {
    return {
      status: 400,
      body: { error: "Invalid request payload." },
    };
  }

  // Strictly parse known fields only; ignores any client-supplied userId,
  // wardrobeItems, or outfits.
  const parsed = stylistRequestSchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      status: 400,
      body: {
        error: parsed.error.issues[0]?.message ?? "Invalid stylist request.",
      },
    };
  }

  const dailyLimit = deps.getDailyLimit();

  let quota: RateLimitStatus;
  try {
    quota = await deps.consumeDailyQuota(dailyLimit);
  } catch {
    return {
      status: 500,
      body: { error: "Unable to verify daily AI Stylist quota." },
    };
  }

  const rateLimitHeaders = {
    "X-RateLimit-Limit": String(quota.limit),
    "X-RateLimit-Remaining": String(quota.remaining),
    "X-RateLimit-Reset": quota.resetAt,
  };

  if (!quota.allowed) {
    const resetMs = Date.parse(quota.resetAt);
    const retryAfterSec = Number.isFinite(resetMs)
      ? Math.max(1, Math.ceil((resetMs - Date.now()) / 1000))
      : 3600;

    return {
      status: 429,
      headers: {
        ...rateLimitHeaders,
        "Retry-After": String(retryAfterSec),
      },
      body: {
        error: `Daily AI Stylist limit of ${quota.limit} requests reached. Please try again tomorrow.`,
        rateLimit: {
          limit: quota.limit,
          used: quota.used,
          remaining: quota.remaining,
          resetAt: quota.resetAt,
        },
      },
    };
  }

  let stylistOutcome: { data?: StylistResult; error?: string };
  try {
    stylistOutcome = await deps.executeStylist(parsed.data);
  } catch {
    return {
      status: 500,
      headers: rateLimitHeaders,
      body: { error: "Unable to process AI Stylist request." },
    };
  }

  if (stylistOutcome.error || !stylistOutcome.data) {
    const isNotFound = stylistOutcome.error
      ?.toLowerCase()
      .includes("not found");
    return {
      status: isNotFound ? 404 : 400,
      headers: rateLimitHeaders,
      body: {
        error: stylistOutcome.error ?? "Unable to process AI Stylist request.",
      },
    };
  }

  return {
    status: 200,
    headers: rateLimitHeaders,
    body: {
      ...stylistOutcome.data,
      rateLimit: {
        limit: quota.limit,
        used: quota.used,
        remaining: quota.remaining,
        resetAt: quota.resetAt,
      },
    },
  };
}
