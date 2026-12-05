import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { Button } from "@/components/ui/button";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Reset Password",
};

async function ResetPasswordContent({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await connection();
  const params = await searchParams;
  const configured = isSupabaseConfigured();

  let hasValidSession = false;
  if (configured && params.error !== "recovery_link_invalid") {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    hasValidSession = Boolean(user && !error);
  }

  if (!configured) {
    return <ResetPasswordForm isConfigured={false} />;
  }

  if (!hasValidSession) {
    return (
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
        <div className="mb-6 space-y-2">
          <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-taupe">
            Link Expired or Invalid
          </p>
          <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
            Request a new reset link
          </h1>
          <p className="text-sm text-muted-foreground">
            Your password reset link may have expired or already been used.
            Request a fresh link to continue updating your password.
          </p>
        </div>

        <Button asChild size="lg" className="w-full">
          <Link href="/forgot-password">
            Request Reset Link
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>

        <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 font-medium text-foreground underline underline-offset-4 hover:text-taupe"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return <ResetPasswordForm isConfigured />;
}

export default function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-between px-4 py-8 sm:px-8">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <BrandLogo subtitle />
        <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground hidden sm:inline">
          Password Reset
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center py-10">
        <Suspense
          fallback={
            <div className="h-[420px] w-full max-w-md animate-pulse rounded-2xl border border-border bg-card" />
          }
        >
          <ResetPasswordContent searchParams={searchParams} />
        </Suspense>
      </main>

      <footer className="mx-auto w-full max-w-5xl text-center text-xs text-muted-foreground">
        CLOSETIQ &middot; Private, intentional wardrobe curation
      </footer>
    </div>
  );
}
