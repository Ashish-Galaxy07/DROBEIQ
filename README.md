# CLOSETIQ

**Your wardrobe. Your style. Smarter choices.**

CLOSETIQ is a minimalist, editorial digital wardrobe and personal outfit-planning web application built with Next.js App Router, TypeScript, Tailwind CSS, and Supabase. It helps everyday users catalog the clothes they already own, compose curated outfits visually, receive deterministic explainable outfit recommendations, and plan weekly looks ahead of time.

---

## Feature Overview

- **Authentication & Per-User Isolation**: Email/password registration, login, logout, session refresh via Next.js 16 `proxy.ts`, protected application routes, and strict Supabase Row Level Security (RLS) on all tables and storage buckets.
- **Digital Wardrobe**: Upload clothing photos to private Supabase Storage (`wardrobe-images`) with client & server MIME/size/magic-byte validation (JPEG, PNG, WebP, AVIF up to 5 MB), create/edit/delete items, search by keyword, and filter by category (`Tops`, `Bottoms`, `Footwear`, `Accessories`, `Outerwear`), color, season, and occasion.
- **Outfit Studio**: Build combinations strictly from your own wardrobe items (`Top`, `Bottom`, `Footwear`, optional `Outerwear` and `Accessory`), view a live editorial lookbook composition preview, save outfits, edit saved outfits, delete outfits, and toggle favorites.
- **Smart Outfit Recommendations**: Deterministic, rule-based styling engine evaluating color harmony, occasion formality, seasonal compatibility, and optional layering—returning explainable match scores and handling incomplete wardrobes gracefully without inventing unowned items.
- **AI Stylist (Authenticated)**: Ask Stylist & Outfit Critique modes powered by Google Gemini (`GEMINI_API_KEY`) with structured JSON output, strict wardrobe-ownership grounding, automatic deterministic fallback, and atomic per-user daily rate limiting (`20` requests/day default) backed by PostgreSQL.
- **Weekly Outfit Planner**: Interactive 7-day calendar grid with week navigation, quick outfit assignment by date, edit/remove controls, event notes, and an upcoming outfit plans view.
- **Personalized Dashboard**: Live database metrics (total pieces, saved outfits, favorites, upcoming plans), smart suggestions, favorite looks, recent additions, and guided empty states.
- **Settings & Profile**: Manage display name, style direction, default season focus, and account session.

---

## Technology Stack

- **Frontend**: Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS v4, Radix UI / shadcn-style primitives, Lucide React, Sonner
- **Backend & Persistence**: Supabase PostgreSQL, Supabase Auth, Supabase Storage, Next.js Server Actions & Route Handlers, Zod validation
- **Deployment**: Vercel + Supabase

---

## Project Structure

```text
closetiq/
├── supabase/
│   └── migrations/
│       ├── 202611290001_initial_schema.sql      # Tables, triggers, RLS, Storage bucket & policies
│       ├── 202612020001_security_hardening.sql  # Trigger hardening & profile constraints
│       └── 202612020002_ai_stylist_rate_limit.sql # stylist_daily_usage & consume_stylist_quota RPC
├── src/
│   ├── proxy.ts                              # Next.js 16 session refresh & route protection
│   ├── types/database.ts                     # Domain types & wardrobe constants
│   ├── lib/
│   │   ├── utils.ts                          # Formatting, date/week, & season helpers
│   │   ├── validators.ts                     # Zod schemas & image magic-byte validation
│   │   ├── supabase/                         # Env helper, browser & server clients
│   │   ├── data/wardrobe.ts                  # Server-side Data Access Layer
│   │   ├── actions/                          # Server Actions (auth, wardrobe, outfits, planner)
│   │   ├── ai/                               # Gemini integration, grounding, rate-limit handler & tests
│   │   └── recommendations/                  # Deterministic rule-based styling engine + tests
│   ├── components/
│   │   ├── ui/                               # Reusable shadcn/ui primitives
│   │   ├── layout/                           # Responsive AppShell & navigation
│   │   ├── auth/                             # Login, signup, forgot/reset password forms
│   │   ├── wardrobe/                         # Image upload (client EXIF strip), form, grid & filter UI
│   │   ├── outfits/                          # Visual lookbook composition & Outfit Studio
│   │   ├── recommendations/                  # Smart Picks filter & explanation cards
│   │   ├── stylist/                          # AI Stylist Ask & Critique UI
│   │   ├── planner/                          # Weekly calendar & plan dialogs
│   │   └── settings/                         # Profile preferences form
│   └── app/
│       ├── page.tsx                          # Editorial landing page
│       ├── (auth)/                           # /login, /signup, /forgot-password, /reset-password
│       ├── auth/callback/route.ts            # Supabase auth code/OTP exchange
│       ├── api/wardrobe/                     # /upload (POST) & /image (GET) private proxy
│       ├── api/stylist/route.ts              # POST /api/stylist (authenticated + rate-limited)
│       └── (app)/                            # Protected routes: dashboard, wardrobe, studio, recommendations, stylist, planner, settings
├── .env.example
└── next.config.ts
```

---

## Database Schema

Defined in `supabase/migrations/202611290001_initial_schema.sql`:

1. **`profiles`**: User profile (`id`, `full_name`, `avatar_url`, `style_preference`, `default_season`, timestamps) with auto-creation trigger on `auth.users` signup.
2. **`wardrobe_items`**: User garments (`id`, `user_id`, `name`, `category`, `type`, `color`, `season`, `occasion`, `image_url`, `image_path`, `description`, timestamps).
3. **`outfits`**: Saved outfit metadata (`id`, `user_id`, `name`, `occasion`, `season`, `notes`, `is_favorite`, timestamps).
4. **`outfit_items`**: Join table linking `outfits` and `wardrobe_items` with `slot` (`top`, `bottom`, `footwear`, `outerwear`, `accessory`) and cross-table RLS verifying ownership of both the outfit and the garment.
5. **`outfit_plans`**: Weekly schedule entries (`id`, `user_id`, `outfit_id`, `planned_date`, `notes`, timestamps) with RLS verifying outfit ownership.
6. **`wardrobe-images` Storage Bucket**: Private bucket (`5 MB` limit, `JPEG/PNG/WebP/AVIF`) scoped per user folder (`{user_id}/*`).

---

## Supabase Setup & Migrations

1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase Dashboard and execute the migrations in order (or run `supabase db push` if using the Supabase CLI):
   1. `supabase/migrations/202611290001_initial_schema.sql`
   2. `supabase/migrations/202612020001_security_hardening.sql`
   3. `supabase/migrations/202612020002_ai_stylist_rate_limit.sql`
3. Verify under **Storage** that the private `wardrobe-images` bucket (`public = false`) exists.
4. Under **Authentication -> URL Configuration**, set **Site URL** to `http://localhost:3000` (update to your production domain when deploying) and add `/auth/callback` redirect URLs (`http://localhost:3000/auth/callback` and `https://your-app.vercel.app/auth/callback`).
5. Copy your **Project URL** and **Anon / Publishable Key** from **Project Settings -> API**. (Never use or expose a `service_role` key in client code or `NEXT_PUBLIC_` variables.)

---

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example`:
   ```bash
   cp .env.example .env.local
   ```
   Fill in (requires Node.js `>=22.0.0`):
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-key
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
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

1. Push the verified repository to GitHub.
2. Import the repository in [vercel.com](https://vercel.com/new) (Framework Preset: **Next.js**, Node.js Version: **22.x**, Build Command: `npm run build`).
3. Configure Environment Variables in Vercel (**All Environments** or **Production** + **Preview**):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `NEXT_PUBLIC_SITE_URL` (set to your canonical production `https://your-domain.vercel.app` URL)
   - `GEMINI_API_KEY` (Server-only secret; do NOT prefix with `NEXT_PUBLIC_`)
   - `GEMINI_MODEL` (Optional; defaults to `gemini-3.5-flash-lite`)
   - `AI_STYLIST_DAILY_LIMIT` (Optional; defaults to `20`, capped at `200`)
4. In **Supabase -> Authentication -> URL Configuration**:
   - Set **Site URL** to your production domain (`https://your-domain.vercel.app`).
   - Add `https://your-domain.vercel.app/auth/callback` (and any preview URLs if testing previews) to **Redirect URLs**.
5. Deploy and verify sign-up/login, wardrobe upload & private image loading, Outfit Studio save/edit, and `/stylist` daily rate limiting.
