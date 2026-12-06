# DROBEIQ

**Your wardrobe. Your style. Smarter choices.**

[![Live App](https://img.shields.io/badge/Live-drobeiq.vercel.app-1C1917?style=flat-square)](https://drobeiq.vercel.app/)
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-20232A?style=flat-square&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres%20%2B%20Auth%20%2B%20Storage-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![Gemini API](https://img.shields.io/badge/Google_Gemini-AI_Stylist-8E75B2?style=flat-square&logo=googlegemini&logoColor=white)](https://ai.google.dev/)

DROBEIQ is a minimalist, editorial digital wardrobe and personal outfit-planning web application built with Next.js App Router, TypeScript, Tailwind CSS, and Supabase. It helps everyday users catalog the clothes they already own, compose curated outfits visually, receive deterministic explainable outfit recommendations and AI styling advice grounded strictly in owned garments, and plan weekly looks ahead of time.

**Live Application:** [https://drobeiq.vercel.app/](https://drobeiq.vercel.app/) · **Repository:** [https://github.com/Ashish-Galaxy07/DROBEIQ](https://github.com/Ashish-Galaxy07/DROBEIQ)

---

## Table of Contents

- [Screenshots](#screenshots)
- [Feature Overview](#feature-overview)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Database Schema](#database-schema)
- [Supabase Setup & Migrations](#supabase-setup--migrations)
- [Local Development](#local-development)
- [Deploying to Vercel](#deploying-to-vercel)

---

## Screenshots

Genuine application screenshots are tracked in [`screenshots/`](./screenshots/README.md). Capture each view below from the running app and place the PNG files at the documented paths:

| Screen | Route | Target Path | Focus |
| :--- | :--- | :--- | :--- |
| **Landing Page** | `/` | `screenshots/landing.png` | Editorial hero, styling philosophy, and workflow preview |
| **Dashboard** | `/dashboard` | `screenshots/dashboard.png` | Live wardrobe metrics, smart suggestions, and upcoming plans |
| **Digital Wardrobe** | `/wardrobe` | `screenshots/wardrobe.png` | Category tabs, keyword search, color/season/occasion filters |
| **Outfit Studio** | `/studio` | `screenshots/outfit-studio.png` | Slot composer, lookbook proportion preview, and saved gallery |
| **Smart Picks** | `/recommendations` | `screenshots/smart-picks.png` | Deterministic match scoring and compatibility explanations |
| **Weekly Planner** | `/planner` | `screenshots/weekly-planner.png` | 7-day calendar grid with scheduled outfits and notes |
| **AI Stylist** | `/stylist` | `screenshots/ai-stylist.png` | Ask Stylist & Outfit Critique modes with daily quota indicator |

See [`screenshots/README.md`](./screenshots/README.md) for capture guidelines.

---

## Feature Overview

- **Authentication & Per-User Isolation**: Email/password registration, login, forgot/reset password, logout, session refresh via Next.js 16 `proxy.ts`, protected application routes, and strict Supabase Row Level Security (RLS) on all tables and storage buckets.
- **Digital Wardrobe**: Upload clothing photos to private Supabase Storage (`wardrobe-images`) with client-side EXIF metadata stripping, client & server MIME/size/magic-byte validation (`JPEG`, `PNG`, `WebP`, `AVIF` up to `5 MB`), owner-only image proxy delivery (`/api/wardrobe/image`), create/edit/delete items, search by keyword, and filter by category (`Tops`, `Bottoms`, `Footwear`, `Accessories`, `Outerwear`), color, season, and occasion.
- **Outfit Studio**: Build combinations strictly from your own wardrobe items (`Top`, `Bottom`, `Footwear`, optional `Outerwear` and `Accessory`), view a live editorial lookbook composition preview, save outfits, edit saved outfits with rollback compensation, delete outfits, and toggle favorites.
- **Smart Outfit Recommendations**: Deterministic, rule-based styling engine evaluating color harmony, occasion formality, seasonal compatibility, and optional layering—returning explainable match scores and handling incomplete wardrobes gracefully without inventing unowned items.
- **AI Stylist (Authenticated)**: Ask Stylist & Outfit Critique modes powered by Google Gemini (`GEMINI_API_KEY`) with structured JSON output, strict wardrobe-ownership grounding, automatic deterministic fallback, and atomic per-user daily rate limiting (`20` requests/day default) backed by PostgreSQL (`consume_stylist_quota`).
- **Weekly Outfit Planner**: Interactive 7-day calendar grid with week navigation, quick outfit assignment by date, edit/remove controls, event notes, and an upcoming outfit plans view.
- **Personalized Dashboard**: Live database metrics (total pieces, saved outfits, favorites, upcoming plans), smart suggestions, favorite looks, recent additions, and guided empty states.
- **Settings & Profile**: Manage display name, style direction, default season focus, and account session.

---

## Architecture

```mermaid
flowchart LR
  Browser["Browser Client (Next.js React 19 UI)"] -->|"App Router Pages"| Proxy["src/proxy.ts (Session Refresh & Route Guard)"]
  Proxy --> AppRoutes["Protected App Routes (/dashboard, /wardrobe, /studio, /recommendations, /stylist, /planner, /settings)"]
  Browser -->|"Mutations & Auth Forms"| Actions["Next.js Server Actions (auth, wardrobe, outfits, planner)"]
  Browser -->|"POST /api/stylist"| StylistAPI["AI Stylist Route Handler (Auth, Zod, Quota RPC)"]
  Browser -->|"POST /api/wardrobe/upload & GET /api/wardrobe/image"| ImageAPI["Wardrobe Image Routes (Magic-Byte Check & Private Proxy)"]

  AppRoutes --> DAL["Server Data Access Layer (src/lib/data/wardrobe.ts)"]
  AppRoutes --> Engine["Deterministic Engine (src/lib/recommendations/engine.ts)"]

  StylistAPI --> StylistCore["Grounding & Fallback (src/lib/ai/stylist-core.ts)"]
  StylistCore -->|"Structured JSON Prompt (server-only GEMINI_API_KEY)"| Gemini["Google Gemini API"]
  StylistCore -.->|"Quota or API Fallback"| Engine

  Actions --> SupaAuth["Supabase Auth (@supabase/ssr getUser)"]
  DAL --> SupaDB["Supabase PostgreSQL + RLS (profiles, wardrobe_items, outfits, outfit_items, outfit_plans, stylist_daily_usage)"]
  Actions --> SupaDB
  StylistAPI --> SupaAuth
  StylistAPI --> SupaDB
  ImageAPI --> SupaAuth
  ImageAPI --> Storage["Private Supabase Storage (wardrobe-images bucket)"]

  Vercel["Vercel Production (https://drobeiq.vercel.app/)"] -.->|"Hosts & Serves"| AppRoutes
  Vercel -.->|"Hosts & Serves"| StylistAPI
  Vercel -.->|"Hosts & Serves"| ImageAPI
```

### Security Highlights

- Authentication is enforced independently in `src/proxy.ts`, Server Components/Actions (`requireAuthenticatedUser()` via `supabase.auth.getUser()`), API Route Handlers, and PostgreSQL RLS policies.
- Client-supplied `userId`, wardrobe items, and outfits are ignored by `POST /api/stylist`; every AI suggestion is grounded and validated against database-owned items for `auth.uid()`.
- `consume_stylist_quota` runs as `SECURITY DEFINER` with `set search_path = ''` and atomic `ON CONFLICT` updates so concurrent requests cannot bypass daily limits, and no Supabase `service_role` key is used anywhere in the codebase.

---

## Technology Stack

- **Frontend**: Next.js 16 (App Router, Cache Components, Partial Prefetching), React 19, TypeScript, Tailwind CSS v4, Radix UI / shadcn-style primitives, Lucide React, Sonner
- **Backend & Persistence**: Supabase PostgreSQL, Supabase Auth, Supabase Storage, Next.js Server Actions & Route Handlers, Zod validation
- **AI Integration**: `@google/genai` (server-side structured JSON output + deterministic fallback)
- **Deployment**: Vercel + Supabase

---

## Project Structure

```text
DROBEIQ/
├── screenshots/
│   └── README.md                               # Guide & expected filenames for UI screenshots
├── supabase/
│   └── migrations/
│       ├── 202611290001_initial_schema.sql      # Tables, triggers, RLS, Storage bucket & policies
│       ├── 202612020001_security_hardening.sql  # Trigger hardening & profile constraints
│       └── 202612020002_ai_stylist_rate_limit.sql # stylist_daily_usage & consume_stylist_quota RPC
├── src/
│   ├── proxy.ts                                # Next.js 16 session refresh & route protection
│   ├── types/database.ts                       # Domain types & wardrobe constants
│   ├── lib/
│   │   ├── utils.ts                            # Formatting, date/week & season helpers
│   │   ├── validators.ts                       # Zod schemas, origin checks & image magic-byte validation
│   │   ├── validators.test.ts                  # Validator & security helper unit tests
│   │   ├── supabase/                           # Env helper, browser & server clients
│   │   ├── data/wardrobe.ts                    # Server-side Data Access Layer
│   │   ├── actions/                            # Server Actions (auth, wardrobe, outfits, planner)
│   │   ├── ai/                                 # Gemini client, grounding, rate-limit handler & tests
│   │   └── recommendations/                    # Deterministic rule-based styling engine + tests
│   ├── components/
│   │   ├── brand-logo.tsx                      # DROBEIQ minimalist hanger emblem & wordmark
│   │   ├── ui/                                 # Reusable shadcn/ui primitives
│   │   ├── layout/                             # Responsive AppShell & navigation
│   │   ├── auth/                               # Login, signup, forgot/reset password forms
│   │   ├── wardrobe/                           # Image upload (client EXIF strip), form, grid & filters
│   │   ├── outfits/                            # Visual lookbook composition & Outfit Studio
│   │   ├── recommendations/                    # Smart Picks filter & explanation cards
│   │   ├── stylist/                            # AI Stylist Ask & Critique UI
│   │   ├── planner/                            # Weekly calendar & plan dialogs
│   │   └── settings/                           # Profile preferences form
│   └── app/
│       ├── page.tsx                            # Editorial landing page
│       ├── layout.tsx                          # Root layout, fonts, SEO & Open Graph metadata
│       ├── globals.css                         # Warm ivory, charcoal & taupe theme tokens
│       ├── (auth)/                             # /login, /signup, /forgot-password, /reset-password
│       ├── auth/callback/route.ts              # Supabase auth code/OTP exchange
│       ├── api/wardrobe/                       # /upload (POST) & /image (GET) private proxy
│       ├── api/stylist/route.ts                # POST /api/stylist (authenticated + rate-limited)
│       └── (app)/                              # Protected routes: dashboard, wardrobe, studio, recommendations, stylist, planner, settings
├── .env.example                                # Placeholder environment variable template
├── next.config.ts                              # Image remotePatterns, security headers & Turbopack config
├── package.json                                # Scripts, dependencies & Node.js >=22.0.0 engine requirement
└── tsconfig.json                               # TypeScript compiler configuration
```

---

## Database Schema

Defined in `supabase/migrations/202611290001_initial_schema.sql`, hardened in `202612020001_security_hardening.sql`, and extended in `202612020002_ai_stylist_rate_limit.sql`:

1. **`profiles`**: User profile (`id`, `full_name`, `avatar_url`, `style_preference`, `default_season`, timestamps) with auto-creation trigger on `auth.users` signup.
2. **`wardrobe_items`**: User garments (`id`, `user_id`, `name`, `category`, `type`, `color`, `season`, `occasion`, `image_url`, `image_path`, `description`, timestamps).
3. **`outfits`**: Saved outfit metadata (`id`, `user_id`, `name`, `occasion`, `season`, `notes`, `is_favorite`, timestamps).
4. **`outfit_items`**: Join table linking `outfits` and `wardrobe_items` with `slot` (`top`, `bottom`, `footwear`, `outerwear`, `accessory`) and cross-table RLS verifying ownership of both the outfit and the garment.
5. **`outfit_plans`**: Weekly schedule entries (`id`, `user_id`, `outfit_id`, `planned_date`, `notes`, timestamps) with RLS verifying outfit ownership.
6. **`stylist_daily_usage`**: Per-user UTC daily request counter (`user_id`, `usage_date`, `request_count`, `updated_at`) with `SELECT`-only RLS for owners and atomic mutations exclusively through `public.consume_stylist_quota`.
7. **`wardrobe-images` Storage Bucket**: Private bucket (`5 MB` limit, `JPEG/PNG/WebP/AVIF`) scoped per user folder (`{user_id}/*`).

---

## Supabase Setup & Migrations

1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard and execute the migrations in order (or run `supabase db push` if using the Supabase CLI):
   1. `supabase/migrations/202611290001_initial_schema.sql`
   2. `supabase/migrations/202612020001_security_hardening.sql`
   3. `supabase/migrations/202612020002_ai_stylist_rate_limit.sql`
3. Verify under **Storage** that the private `wardrobe-images` bucket (`public = false`) exists.
4. Under **Authentication -> URL Configuration**, set **Site URL** to `http://localhost:3000` for local development (update to `https://drobeiq.vercel.app` for production) and add redirect URLs:
   - `http://localhost:3000/auth/callback`
   - `https://drobeiq.vercel.app/auth/callback`
5. Copy your **Project URL** and **Anon / Publishable Key** from **Project Settings -> API**. (Never use or expose a `service_role` key in client code or `NEXT_PUBLIC_` variables.)

---

## Local Development

**Prerequisites:** Node.js `>=22.0.0` (verified in `package.json`) and a configured Supabase project.

1. Clone the repository and install dependencies:
   ```bash
   git clone https://github.com/Ashish-Galaxy07/DROBEIQ.git
   cd DROBEIQ
   npm install
   ```

2. Create `.env.local` from `.env.example`:
   - **macOS / Linux (bash/zsh):**
     ```bash
     cp .env.example .env.local
     ```
   - **Windows (PowerShell):**
     ```powershell
     Copy-Item .env.example .env.local
     ```

   Fill in your environment variables in `.env.local`:
   ```env
   # Supabase Project Configuration (safe to expose only URL and Anon/Publishable key)
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key

   # Optional: Public site URL for auth callback redirects in production
   NEXT_PUBLIC_SITE_URL=http://localhost:3000

   # Gemini AI Stylist (Server-side only — NEVER prefix with NEXT_PUBLIC_)
   GEMINI_API_KEY=your-gemini-api-key
   GEMINI_MODEL=gemini-3.5-flash-lite
   AI_STYLIST_DAILY_LIMIT=20
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

4. Run unit tests, linting, type-checking, and production build:
   ```bash
   npm test
   npm run lint
   npx tsc --noEmit
   npm run build
   ```

---

## Deploying to Vercel

Live production deployment: **[https://drobeiq.vercel.app/](https://drobeiq.vercel.app/)**

1. Push the verified repository to GitHub (`https://github.com/Ashish-Galaxy07/DROBEIQ`).
2. Import the repository in [vercel.com](https://vercel.com/new) with:
   - **Framework Preset**: `Next.js`
   - **Node.js Version**: `22.x`
   - **Build Command**: `npm run build`
3. Configure Environment Variables in Vercel (**Production** and **Preview**):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (`https://drobeiq.vercel.app`)
   - `GEMINI_API_KEY` *(Server-only secret; do NOT prefix with `NEXT_PUBLIC_`)*
   - `GEMINI_MODEL` *(Optional; defaults to `gemini-3.5-flash-lite`)*
   - `AI_STYLIST_DAILY_LIMIT` *(Optional; defaults to `20`, capped at `200`)*
4. In **Supabase -> Authentication -> URL Configuration**:
   - Set **Site URL** to `https://drobeiq.vercel.app`.
   - Add `https://drobeiq.vercel.app/auth/callback` (and any preview URLs if testing previews) to **Redirect URLs**.
5. Deploy and verify sign-up/login, wardrobe upload & private image loading, Outfit Studio save/edit, and `/stylist` daily rate limiting.
