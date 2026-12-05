import { NextResponse } from "next/server";
import { askAuthenticatedStylist } from "@/lib/ai/stylist";
import {
  MAX_STYLIST_REQUEST_BYTES,
  getStylistDailyLimit,
  handleStylistPost,
  type RateLimitStatus,
} from "@/lib/ai/stylist-service";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

interface QuotaRpcRow {
  allowed: boolean;
  used: number;
  daily_limit: number;
  remaining: number;
  reset_at: string;
}

export async function POST(request: Request) {
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase environment variables are not configured." },
      { status: 503 }
    );
  }

  const contentLengthHeader = request.headers.get("content-length");
  if (contentLengthHeader) {
    const contentLength = Number(contentLengthHeader);
    if (
      Number.isFinite(contentLength) &&
      contentLength > MAX_STYLIST_REQUEST_BYTES
    ) {
      return NextResponse.json(
        { error: "Request body is too large." },
        { status: 413 }
      );
    }
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    const rawText = await request.text();
    if (Buffer.byteLength(rawText, "utf8") > MAX_STYLIST_REQUEST_BYTES) {
      return NextResponse.json(
        { error: "Request body is too large." },
        { status: 413 }
      );
    }
    rawBody = JSON.parse(rawText);
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  const result = await handleStylistPost({
    rawBody,
    contentLengthHeader,
    deps: {
      isConfigured: isSupabaseConfigured,
      getDailyLimit: () => getStylistDailyLimit(),
      getAuthenticatedUser: async () => ({ id: user.id }),
      consumeDailyQuota: async (dailyLimit: number): Promise<RateLimitStatus> => {
        const { data, error } = await supabase
          .rpc("consume_stylist_quota", { p_daily_limit: dailyLimit })
          .single();

        if (error || !data) {
          throw new Error("Failed to consume AI Stylist quota.");
        }

        const row = data as QuotaRpcRow;
        return {
          allowed: Boolean(row.allowed),
          used: Number(row.used),
          limit: Number(row.daily_limit),
          remaining: Number(row.remaining),
          resetAt: String(row.reset_at),
        };
      },
      executeStylist: askAuthenticatedStylist,
    },
  });

  return NextResponse.json(result.body, {
    status: result.status,
    headers: result.headers,
  });
}
