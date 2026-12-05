-- CLOSETIQ Incremental Security Hardening Migration
-- Safe to rerun on existing databases that already ran 202611290001_initial_schema.sql.
-- NOTE: Does not modify or truncate existing profile rows; aborts with a clear
-- violation report if existing rows fail the new length/nullability constraints.

-- 1. Harden trigger functions with empty search_path and pg_catalog qualification
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- updated_at columns are timestamptz; pg_catalog.now() returns timestamptz
  -- directly without session-timezone conversion shifts.
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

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

-- 2. Validate existing public.profiles data before adding scoped constraints
do $$
declare
  v_bad_full_name_count bigint := 0;
  v_bad_style_count bigint := 0;
  v_has_full_name_constraint boolean := false;
  v_has_style_constraint boolean := false;
begin
  select exists (
    select 1
    from pg_catalog.pg_constraint c
    join pg_catalog.pg_class t on t.oid = c.conrelid
    join pg_catalog.pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'profiles'
      and c.conname = 'profiles_full_name_length_check'
  ) into v_has_full_name_constraint;

  select exists (
    select 1
    from pg_catalog.pg_constraint c
    join pg_catalog.pg_class t on t.oid = c.conrelid
    join pg_catalog.pg_namespace n on n.oid = t.relnamespace
    where n.nspname = 'public'
      and t.relname = 'profiles'
      and c.conname = 'profiles_style_preference_length_check'
  ) into v_has_style_constraint;

  if not v_has_full_name_constraint then
    select count(*)
      into v_bad_full_name_count
    from public.profiles
    where full_name is not null
      and char_length(full_name) > 80;
  end if;

  if not v_has_style_constraint then
    select count(*)
      into v_bad_style_count
    from public.profiles
    where style_preference is null
      or char_length(btrim(style_preference)) < 1
      or char_length(btrim(style_preference)) > 60;
  end if;

  if v_bad_full_name_count > 0 or v_bad_style_count > 0 then
    raise exception
      'Cannot add profile length constraints without modifying existing data. Violations found in public.profiles -> full_name > 80 chars: % row(s), style_preference null or trimmed length outside 1..60 chars: % row(s). Inspect and resolve offending rows manually (or add constraints as NOT VALID while remediating) before re-running.',
      v_bad_full_name_count,
      v_bad_style_count;
  end if;

  if not v_has_full_name_constraint then
    alter table public.profiles
      add constraint profiles_full_name_length_check
      check (full_name is null or char_length(full_name) <= 80);
  end if;

  if not v_has_style_constraint then
    alter table public.profiles
      add constraint profiles_style_preference_length_check
      check (
        style_preference is not null
        and char_length(btrim(style_preference)) between 1 and 60
      );
  end if;
end;
$$;

-- 3. Preserve and harden storage ownership policies on private wardrobe-images bucket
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
