import { Suspense } from "react";
import type { Metadata } from "next";
import { BrandLogo } from "@/components/brand-logo";
import { AuthForm } from "@/components/auth/auth-form";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Create Account",
};

function SignupContent() {
  return <AuthForm mode="signup" isConfigured={isSupabaseConfigured()} />;
}

export default function SignupPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col justify-between px-4 py-8 sm:px-8">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
        <BrandLogo subtitle />
        <span className="text-xs uppercase tracking-[0.16em] text-muted-foreground hidden sm:inline">
          Digital Wardrobe Archive
        </span>
      </header>

      <main className="mx-auto flex w-full max-w-5xl flex-1 items-center justify-center py-10">
        <Suspense
          fallback={
            <div className="h-[500px] w-full max-w-md animate-pulse rounded-2xl border border-border bg-card" />
          }
        >
          <SignupContent />
        </Suspense>
      </main>

      <footer className="mx-auto w-full max-w-5xl text-center text-xs text-muted-foreground">
        CLOSETIQ &middot; Private, intentional wardrobe curation
      </footer>
    </div>
  );
}
