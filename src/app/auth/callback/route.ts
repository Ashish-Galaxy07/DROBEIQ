import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { resolveSafeOrigin, sanitizeRedirectPath } from "@/lib/validators";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "signup",
  "invite",
  "magiclink",
  "recovery",
  "email_change",
  "email",
]);

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const origin = resolveSafeOrigin({
    configuredSiteUrl: process.env.NEXT_PUBLIC_SITE_URL,
    vercelUrl: process.env.VERCEL_URL,
    forwardedHost: request.headers.get("x-forwarded-host"),
    host: request.headers.get("host"),
    forwardedProto: request.headers.get("x-forwarded-proto"),
  });

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const rawType = searchParams.get("type");
  const type =
    rawType && ALLOWED_OTP_TYPES.has(rawType as EmailOtpType)
      ? (rawType as EmailOtpType)
      : null;

  const rawNext = searchParams.get("next");
  const safeNext = sanitizeRedirectPath(rawNext, "/dashboard");

  if (isSupabaseConfigured()) {
    const supabase = await createClient();

    if (code) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${origin}${safeNext}`);
      }
    } else if (tokenHash && type) {
      const { error } = await supabase.auth.verifyOtp({
        token_hash: tokenHash,
        type,
      });
      if (!error) {
        const destination =
          type === "recovery" && !rawNext ? "/reset-password" : safeNext;
        return NextResponse.redirect(`${origin}${destination}`);
      }
    }
  }

  if (safeNext === "/reset-password" || type === "recovery") {
    return NextResponse.redirect(
      `${origin}/reset-password?error=recovery_link_invalid`
    );
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
