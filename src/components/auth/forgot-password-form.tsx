"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Mail } from "lucide-react";
import {
  forgotPasswordAction,
  type AuthActionResult,
} from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const INITIAL_STATE: AuthActionResult = {};

export function ForgotPasswordForm({
  isConfigured,
}: {
  isConfigured: boolean;
}) {
  const [state, formAction, isPending] = useActionState(
    forgotPasswordAction,
    INITIAL_STATE
  );

  return (
    <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-sm">
      <div className="mb-7 space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-taupe">
          Account Recovery
        </p>
        <h1 className="font-serif text-3xl font-medium tracking-tight text-foreground">
          Forgot your password?
        </h1>
        <p className="text-sm text-muted-foreground">
          Enter the email associated with your CLOSETIQ account and we&apos;ll
          send a secure link to reset your password.
        </p>
      </div>

      {!isConfigured && (
        <div className="mb-5 rounded-xl border border-[#DFC9B5] bg-[#F9F3EC] p-4 text-xs leading-relaxed text-[#5C4530]">
          <p className="font-semibold mb-1">Supabase connection required</p>
          <p>
            Configure <code className="font-mono">NEXT_PUBLIC_SUPABASE_URL</code>{" "}
            and <code className="font-mono">NEXT_PUBLIC_SUPABASE_ANON_KEY</code>{" "}
            in <code className="font-mono">.env.local</code> to send password
            reset emails.
          </p>
        </div>
      )}

      {state.error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-[#E5C6C3] bg-[#FBF2F1] px-4 py-3 text-sm text-destructive"
        >
          {state.error}
        </div>
      )}

      {state.success && (
        <div
          role="status"
          className="mb-5 rounded-xl border border-[#C7DCCF] bg-[#EEF6F1] px-4 py-3 text-sm text-[#2F5941]"
        >
          {state.success}
        </div>
      )}

      <form action={formAction} className="space-y-4">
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

        <Button
          type="submit"
          size="lg"
          disabled={isPending}
          className="mt-2 w-full"
        >
          {isPending ? "Sending reset link..." : "Send Reset Link"}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </form>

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
