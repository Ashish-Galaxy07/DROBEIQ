import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import {
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Layers,
  ShieldCheck,
  Shirt,
  Sparkles,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";

async function HeaderAuthActions() {
  await connection();

  if (!isSupabaseConfigured()) {
    return (
      <div className="flex items-center gap-3">
        <Button asChild variant="ghost" size="sm">
          <Link href="/login">Sign In</Link>
        </Button>
        <Button asChild size="sm">
          <Link href="/signup">Get Started</Link>
        </Button>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    return (
      <Button asChild size="sm">
        <Link href="/dashboard">
          Open Studio
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Button asChild variant="ghost" size="sm">
        <Link href="/login">Sign In</Link>
      </Button>
      <Button asChild size="sm">
        <Link href="/signup">Get Started</Link>
      </Button>
    </div>
  );
}

const CAPABILITIES = [
  {
    icon: Shirt,
    title: "Digital Wardrobe Archive",
    description:
      "Photograph your garments once and organize them by category, type, color, season, and occasion with instant filtering.",
  },
  {
    icon: Layers,
    title: "Editorial Outfit Studio",
    description:
      "Compose looks using pieces you genuinely own—pair tops, bottoms, footwear, outerwear, and accessories in a live visual layout.",
  },
  {
    icon: Sparkles,
    title: "Explainable Smart Picks",
    description:
      "Rule-based styling intelligence evaluates color harmony, occasion formality, and seasonal fit—never inventing clothes you do not own.",
  },
  {
    icon: CalendarDays,
    title: "Weekly Outfit Planner",
    description:
      "Schedule saved looks onto your weekly calendar in advance and eliminate morning decision fatigue.",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-border/80 bg-background/90 backdrop-blur-md">
        <div className="mx-auto flex h-18 max-w-6xl items-center justify-between px-4 sm:px-8">
          <BrandLogo />
          <nav className="hidden md:flex items-center gap-8 text-xs font-medium uppercase tracking-[0.14em] text-muted-foreground">
            <a href="#capabilities" className="hover:text-foreground transition-colors">
              Capabilities
            </a>
            <a href="#philosophy" className="hover:text-foreground transition-colors">
              Philosophy
            </a>
            <a href="#workflow" className="hover:text-foreground transition-colors">
              Workflow
            </a>
          </nav>
          <Suspense
            fallback={
              <div className="h-9 w-28 animate-pulse rounded-lg bg-muted" />
            }
          >
            <HeaderAuthActions />
          </Suspense>
        </div>
      </header>

      <main className="flex-1">
        {/* Editorial Hero */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-8 sm:py-22">
          <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:items-center">
            <div className="space-y-6">
              <Badge variant="taupe" className="px-3 py-1">
                Personal Digital Wardrobe &amp; Planner
              </Badge>

              <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-medium tracking-tight text-foreground leading-[1.08]">
                Your wardrobe.
                <br />
                Your style.
                <br />
                <span className="text-taupe italic">Smarter choices.</span>
              </h1>

              <p className="max-w-xl text-base sm:text-lg leading-relaxed text-muted-foreground">
                CLOSETIQ transforms the clothes already hanging in your closet
                into a quiet, organized studio. Catalog every piece, compose
                intentional outfits, receive transparent recommendations, and
                plan your entire week.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button asChild size="lg">
                  <Link href="/signup">
                    Create Free Wardrobe
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <Link href="/login">Sign In</Link>
                </Button>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-3 text-xs text-muted-foreground">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-taupe" />
                  Private per-user storage
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-taupe" />
                  100% owned-garment styling
                </span>
              </div>
            </div>

            {/* Editorial Lookbook Concept Card (Explicitly labeled sample preview) */}
            <div className="rounded-3xl border border-border bg-card p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-taupe">
                    Editorial Concept Preview
                  </p>
                  <p className="font-serif text-xl font-medium text-foreground">
                    Autumn Gallery Capsule
                  </p>
                </div>
                <Badge variant="success" className="font-mono">
                  96% Harmony
                </Badge>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-2xl bg-[#F5F1EA] p-4">
                {/* Illustrated minimalist garment flat-lay cards */}
                <div className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between">
                  <svg viewBox="0 0 120 110" className="h-24 w-full" aria-hidden="true">
                    <path
                      d="M36 18 L48 12 Q60 20 72 12 L84 18 L104 34 L94 52 L82 44 L82 96 L38 96 L38 44 L26 52 L16 34 Z"
                      fill="#F7F4EC"
                      stroke="#8B7B6B"
                      strokeWidth="2"
                    />
                    <path d="M60 18 L60 96" stroke="#D6CFC5" strokeWidth="1.5" />
                  </svg>
                  <div className="pt-2">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-taupe">
                      Top
                    </p>
                    <p className="text-xs font-medium text-foreground">
                      Ivory Oxford Shirt
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between">
                  <svg viewBox="0 0 120 110" className="h-24 w-full" aria-hidden="true">
                    <path
                      d="M34 16 L86 16 L96 42 L84 48 L78 36 L78 96 L42 96 L42 36 L36 48 L24 42 Z"
                      fill="#C19A6B"
                      fillOpacity="0.28"
                      stroke="#8B7B6B"
                      strokeWidth="2"
                    />
                  </svg>
                  <div className="pt-2">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-taupe">
                      Outerwear
                    </p>
                    <p className="text-xs font-medium text-foreground">
                      Camel Wool Blazer
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between">
                  <svg viewBox="0 0 120 110" className="h-24 w-full" aria-hidden="true">
                    <path
                      d="M36 14 L84 14 L88 96 L65 96 L60 44 L55 96 L32 96 Z"
                      fill="#3B3937"
                      fillOpacity="0.88"
                      stroke="#1C1917"
                      strokeWidth="2"
                    />
                  </svg>
                  <div className="pt-2">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-taupe">
                      Bottom
                    </p>
                    <p className="text-xs font-medium text-foreground">
                      Charcoal Tailored Trousers
                    </p>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-card p-4 flex flex-col justify-between">
                  <svg viewBox="0 0 120 110" className="h-24 w-full" aria-hidden="true">
                    <path
                      d="M28 62 Q40 48 54 62 L92 72 Q98 76 96 86 L24 86 Z"
                      fill="#6B4C3B"
                      fillOpacity="0.85"
                      stroke="#1C1917"
                      strokeWidth="2"
                    />
                  </svg>
                  <div className="pt-2">
                    <p className="text-[10px] uppercase tracking-[0.12em] text-taupe">
                      Footwear
                    </p>
                    <p className="text-xs font-medium text-foreground">
                      Espresso Leather Loafers
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
                <p className="font-medium text-foreground">
                  Explainable Styling Note
                </p>
                <p>
                  &ldquo;Balanced tonal palette (Ivory, Camel, Charcoal) &middot;
                  Tailored for Formal &amp; Everyday transitions.&rdquo;
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Capabilities */}
        <section
          id="capabilities"
          className="border-t border-border bg-card/60 py-18"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-8 space-y-10">
            <div className="max-w-2xl space-y-2">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-taupe">
                Core Platform
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight">
                Designed for effortless daily dressing
              </h2>
            </div>

            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {CAPABILITIES.map((cap) => {
                const Icon = cap.icon;
                return (
                  <div
                    key={cap.title}
                    className="rounded-2xl border border-border bg-card p-6 space-y-3"
                  >
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-muted">
                      <Icon className="h-4 w-4 text-taupe" />
                    </div>
                    <h3 className="font-serif text-xl font-medium">
                      {cap.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {cap.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Philosophy & Workflow */}
        <section id="philosophy" className="py-18">
          <div className="mx-auto max-w-6xl px-4 sm:px-8 grid gap-10 lg:grid-cols-2 items-center">
            <div className="space-y-4">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-taupe">
                Styling Philosophy
              </p>
              <h2 className="font-serif text-3xl sm:text-4xl font-medium tracking-tight">
                Re-discover the potential in what you already own
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-muted-foreground">
                Instead of pushing shopping links or opaque black-box prompts,
                CLOSETIQ scores combinations deterministically using color
                theory, garment formality, and seasonal compatibility—strictly
                across your personal wardrobe inventory.
              </p>
            </div>

            <div
              id="workflow"
              className="rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-5"
            >
              {[
                {
                  step: "01",
                  title: "Digitize your pieces",
                  detail:
                    "Upload garment photos and tag color, season, and occasion.",
                },
                {
                  step: "02",
                  title: "Compose or discover",
                  detail:
                    "Build combinations in Outfit Studio or filter Smart Picks.",
                },
                {
                  step: "03",
                  title: "Plan your week",
                  detail:
                    "Assign outfits to calendar dates and dress with clarity.",
                },
              ].map((row) => (
                <div
                  key={row.step}
                  className="flex items-start gap-4 border-b border-border/70 pb-4 last:border-none last:pb-0"
                >
                  <span className="font-mono text-xs font-medium text-taupe pt-1">
                    {row.step}
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground">
                      {row.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {row.detail}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-border bg-card/50 py-8">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-center justify-between gap-4 px-4 sm:px-8 text-xs text-muted-foreground">
          <BrandLogo />
          <p>Your wardrobe. Your style. Smarter choices.</p>
        </div>
      </footer>
    </div>
  );
}
