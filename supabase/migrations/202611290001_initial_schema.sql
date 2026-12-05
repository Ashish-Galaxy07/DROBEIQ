-- CLOSETIQ Initial Database Schema, RLS Policies, Triggers & Storage Setup
-- Run this migration in your Supabase SQL Editor or via `supabase db push`.

-- Extensions
create extension if not exists "pgcrypto";

-- ============================================================================
-- Helper functions
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

-- ============================================================================
-- 1. Profiles
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text check (full_name is null or char_length(full_name) <= 80),
  avatar_url text,
  style_preference text not null default 'Minimalist'
    check (
      style_preference is not null
      and char_length(trim(style_preference)) between 1 and 60
    ),
  default_season text not null default 'All-Season'
    check (default_season in ('Spring', 'Summer', 'Autumn', 'Winter', 'All-Season')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, avatar_url)
  values (
    new.id,
    pg_catalog.left(
      coalesce(
        nullif(pg_catalog.btrim(new.raw_user_meta_data ->> 'full_name'), ''),
        pg_catalog.split_part(coalesce(new.email, ''), '@', 1)
      ),
      80
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- ============================================================================
-- 2. Wardrobe Items
-- ============================================================================
create table if not exists public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  category text not null check (category in ('Tops', 'Bottoms', 'Footwear', 'Accessories', 'Outerwear')),
  type text not null check (char_length(trim(type)) between 1 and 60),
  color text not null check (char_length(trim(color)) between 1 and 40),
  season text not null check (season in ('Spring', 'Summer', 'Autumn', 'Winter', 'All-Season')),
  occasion text not null check (occasion in ('Casual', 'Formal', 'College', 'Party', 'Everyday')),
  image_url text not null,
  image_path text,
  description text check (description is null or char_length(description) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_wardrobe_items_user_id on public.wardrobe_items(user_id);
create index if not exists idx_wardrobe_items_user_category on public.wardrobe_items(user_id, category);
create index if not exists idx_wardrobe_items_user_created on public.wardrobe_items(user_id, created_at desc);

drop trigger if exists trg_wardrobe_items_updated_at on public.wardrobe_items;
create trigger trg_wardrobe_items_updated_at
  before update on public.wardrobe_items
  for each row execute function public.set_updated_at();

alter table public.wardrobe_items enable row level security;

drop policy if exists "Users can view own wardrobe items" on public.wardrobe_items;
create policy "Users can view own wardrobe items"
  on public.wardrobe_items for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own wardrobe items" on public.wardrobe_items;
create policy "Users can insert own wardrobe items"
  on public.wardrobe_items for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own wardrobe items" on public.wardrobe_items;
create policy "Users can update own wardrobe items"
  on public.wardrobe_items for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own wardrobe items" on public.wardrobe_items;
create policy "Users can delete own wardrobe items"
  on public.wardrobe_items for delete
  using (auth.uid() = user_id);

-- ============================================================================
-- 3. Outfits
-- ============================================================================
create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  occasion text not null check (occasion in ('Casual', 'Formal', 'College', 'Party', 'Everyday')),
  season text not null default 'All-Season'
    check (season in ('Spring', 'Summer', 'Autumn', 'Winter', 'All-Season')),
  notes text check (notes is null or char_length(notes) <= 500),
  is_favorite boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_outfits_user_id on public.outfits(user_id);
create index if not exists idx_outfits_user_favorite on public.outfits(user_id, is_favorite);

drop trigger if exists trg_outfits_updated_at on public.outfits;
create trigger trg_outfits_updated_at
  before update on public.outfits
  for each row execute function public.set_updated_at();

alter table public.outfits enable row level security;

drop policy if exists "Users can view own outfits" on public.outfits;
create policy "Users can view own outfits"
  on public.outfits for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own outfits" on public.outfits;
create policy "Users can insert own outfits"
  on public.outfits for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own outfits" on public.outfits;
create policy "Users can update own outfits"
  on public.outfits for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own outfits" on public.outfits;
create policy "Users can delete own outfits"
  on public.outfits for delete
  using (auth.uid() = user_id);

-- ============================================================================
-- 4. Outfit Items (Join table with slot role & strict ownership enforcement)
-- ============================================================================
create table if not exists public.outfit_items (
  id uuid primary key default gen_random_uuid(),
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  wardrobe_item_id uuid not null references public.wardrobe_items(id) on delete cascade,
  slot text not null check (slot in ('top', 'bottom', 'footwear', 'outerwear', 'accessory')),
  created_at timestamptz not null default now(),
  unique (outfit_id, wardrobe_item_id)
);

create index if not exists idx_outfit_items_outfit_id on public.outfit_items(outfit_id);
create index if not exists idx_outfit_items_wardrobe_item_id on public.outfit_items(wardrobe_item_id);

alter table public.outfit_items enable row level security;

drop policy if exists "Users can view own outfit items" on public.outfit_items;
create policy "Users can view own outfit items"
  on public.outfit_items for select
  using (
    exists (
      select 1 from public.outfits o
      where o.id = outfit_items.outfit_id and o.user_id = auth.uid()
    )
  );

drop policy if exists "Users can insert own outfit items" on public.outfit_items;
create policy "Users can insert own outfit items"
  on public.outfit_items for insert
  with check (
    exists (
      select 1 from public.outfits o
      where o.id = outfit_items.outfit_id and o.user_id = auth.uid()
    )
    and exists (
      select 1 from public.wardrobe_items w
      where w.id = outfit_items.wardrobe_item_id and w.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own outfit items" on public.outfit_items;
create policy "Users can update own outfit items"
  on public.outfit_items for update
  using (
    exists (
      select 1 from public.outfits o
      where o.id = outfit_items.outfit_id and o.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.outfits o
      where o.id = outfit_items.outfit_id and o.user_id = auth.uid()
    )
    and exists (
      select 1 from public.wardrobe_items w
      where w.id = outfit_items.wardrobe_item_id and w.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own outfit items" on public.outfit_items;
create policy "Users can delete own outfit items"
  on public.outfit_items for delete
  using (
    exists (
      select 1 from public.outfits o
      where o.id = outfit_items.outfit_id and o.user_id = auth.uid()
    )
  );

-- ============================================================================
-- 5. Outfit Plans (Weekly calendar entries)
-- ============================================================================
create table if not exists public.outfit_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  outfit_id uuid not null references public.outfits(id) on delete cascade,
  planned_date date not null,
  notes text check (notes is null or char_length(notes) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_outfit_plans_user_date on public.outfit_plans(user_id, planned_date);

drop trigger if exists trg_outfit_plans_updated_at on public.outfit_plans;
create trigger trg_outfit_plans_updated_at
  before update on public.outfit_plans
  for each row execute function public.set_updated_at();

alter table public.outfit_plans enable row level security;

drop policy if exists "Users can view own outfit plans" on public.outfit_plans;
create policy "Users can view own outfit plans"
  on public.outfit_plans for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own outfit plans" on public.outfit_plans;
create policy "Users can insert own outfit plans"
  on public.outfit_plans for insert
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.outfits o
      where o.id = outfit_plans.outfit_id and o.user_id = auth.uid()
    )
  );

drop policy if exists "Users can update own outfit plans" on public.outfit_plans;
create policy "Users can update own outfit plans"
  on public.outfit_plans for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.outfits o
      where o.id = outfit_plans.outfit_id and o.user_id = auth.uid()
    )
  );

drop policy if exists "Users can delete own outfit plans" on public.outfit_plans;
create policy "Users can delete own outfit plans"
  on public.outfit_plans for delete
  using (auth.uid() = user_id);

-- ============================================================================
-- 6. Private Storage Bucket & RLS for Clothing Images
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'wardrobe-images',
  'wardrobe-images',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
)
on conflict (id) do update
set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can view own wardrobe images" on storage.objects;
create policy "Users can view own wardrobe images"
  on storage.objects for select
  using (
    bucket_id = 'wardrobe-images'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can upload own wardrobe images" on storage.objects;
create policy "Users can upload own wardrobe images"
  on storage.objects for insert
  with check (
    bucket_id = 'wardrobe-images'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can update own wardrobe images" on storage.objects;
create policy "Users can update own wardrobe images"
  on storage.objects for update
  using (
    bucket_id = 'wardrobe-images'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'wardrobe-images'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "Users can delete own wardrobe images" on storage.objects;
create policy "Users can delete own wardrobe images"
  on storage.objects for delete
  using (
    bucket_id = 'wardrobe-images'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );
