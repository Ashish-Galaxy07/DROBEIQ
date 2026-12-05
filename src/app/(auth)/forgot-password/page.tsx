import { Suspense } from "react";
import type { Metadata } from "next";
import { BrandLogo } from "@/components/brand-logo";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Forgot Password",
};

function ForgotPasswordContent() {
  return <ForgotPasswordForm isConfigured={isSupabaseConfigured()} />;
}

export default function ForgotPasswordPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-between px-4 py-8 sm:px-8">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <BrandLogo subtitle />
        <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground hidden sm:inline">
          Account Recovery
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center py-10">
        <Suspense
          fallback={
            <div className="h-[380px] w-full max-w-md animate-pulse rounded-2xl border border-border bg-card" />
          }
        >
          <ForgotPasswordContent />
        </Suspense>
      </main>

      <footer className="mx-auto w-full max-w-5xl text-center text-xs text-muted-foreground">
        CLOSETIQ &middot; Private, intentional wardrobe curation
      </footer>
    </div>
  );
}
