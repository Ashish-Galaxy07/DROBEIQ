"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowRight, Lock, Mail, User } from "lucide-react";
import {
  signInAction,
  signUpAction,
  type AuthActionResult,
} from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const INITIAL_STATE: AuthActionResult = {};

export function AuthForm({
  mode,
  nextPath,
  initialError,
  initialSuccess,
  isConfigured,
}: {
  mode: "login" | "signup";
  nextPath?: string;
  initialError?: string;
  initialSuccess?: string;
  isConfigured: boolean;
}) {
  const action = mode === "login" ? signInAction : signUpAction;
  const [state, formAction, isPending] = useActionState(action, INITIAL_STATE);

  const errorMessage = state.error ?? initialError;
  const successMessage = state.success ?? (state.error ? undefined : initialSuccess);

  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
      <div className="mb-7 space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-taupe">
          {mode === "login" ? "Welcome Back" : "Begin Your Archive"}
        </p>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
          {mode === "login"
            ? "Sign in to your wardrobe"
            : "Create your CLOSETIQ account"}
        </h1>
        <p className="text-sm text-muted-foreground">
          {mode === "login"
            ? "Access your digitized garments, curated outfits, and weekly plans."
            : "Organize your real clothing pieces and plan effortless outfits every day."}
        </p>
      </div>

      {!isConfigured && (
        <div className="mb-5 rounded-xl border border-[#DFC9B5] bg-[#F9F3EC] p-4 text-xs leading-relaxed text-[#5C4530]">
          <p className="font-semibold mb-1">Supabase connection required</p>
          <p>
            Configure <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
            and <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
            in <code className="font-mono">.env.local</code> to enable
            authentication and database persistence.
          </p>
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-[#E5C6C3] bg-[#FBF2F1] px-4 py-3 text-sm text-destructive"
        >
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-[#C7DCCF] bg-[#EEF6F1] px-4 py-3 text-sm text-[#2F5941]"
        >
          {successMessage}
        </div>
      )}

      <form action={formAction} className="space-y-4">
        {nextPath && <input type="hidden" name="next" value={nextPath} />}

        {mode === "signup" && (
          <div className="space-y-2">
            <Label htmlFor="fullName">Full Name</Label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="fullName"
                name="fullName"
                type="text"
                autoComplete="name"
                placeholder="Aarav Mehta"
                required
                className="pl-10"
              />
            </div>
          </div>
        )}

        <div className="space-y-2">
          <Label htmlFor="email">Email Address</Label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              className="pl-10"
            />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="password">Password</Label>
            {mode === "login" && (
              <Link
                href="/forgot-password"
                className="text-xs font-medium text-taupe underline-offset-4 hover:text-foreground hover:underline"
              >
                Forgot password?
              </Link>
            )}
          </div>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete={
                mode === "login" ? "current-password" : "new-password"
              }
              placeholder={
                mode === "login" ? "Enter your password" : "Minimum 8 characters"
              }
              minLength={mode === "login" ? 6 : 8}
              required
              className="pl-10"
            />
          </div>
        </div>

        <Button
          type="submit"
          size="lg"
          disabled={isPending}
          className="mt-2 w-full"
        >
          {isPending
            ? mode === "login"
              ? "Signing in..."
              : "Creating account..."
            : mode === "login"
              ? "Sign In"
              : "Create Account"}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

      <div className="mt-6 border-t border-border pt-5 text-center text-sm text-muted-foreground">
        {mode === "login" ? (
          <>
            New to CLOSETIQ?{" "}
            <Link
              href="/signup"
              className="font-medium text-foreground underline underline-offset-4 hover:text-taupe"
            >
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-medium text-foreground underline underline-offset-4 hover:text-taupe"
            >
              Sign in
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
