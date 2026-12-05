-- CLOSETIQ AI Stylist Atomic Daily Rate-Limiting Infrastructure
-- Enforces per-user daily quota across serverless instances without race conditions.

create table if not exists public.stylist_daily_usage (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null default ((pg_catalog.now() at time zone 'utc')::date),
  request_count integer not null default 0 check (request_count >= 0),
  updated_at timestamptz not null default pg_catalog.now(),
  primary key (user_id, usage_date)
);

create index if not exists idx_stylist_daily_usage_date
  on public.stylist_daily_usage(usage_date);

alter table public.stylist_daily_usage enable row level security;

revoke all on table public.stylist_daily_usage
  from public, anon, authenticated;

grant select on table public.stylist_daily_usage
  to authenticated;

-- Authenticated users may read their own usage row, but cannot directly insert,
-- update, or delete rows (mutations happen strictly through consume_stylist_quota).
drop policy if exists "Users can view own stylist daily usage" on public.stylist_daily_usage;
create policy "Users can view own stylist daily usage"
  on public.stylist_daily_usage for select
  using (auth.uid() = user_id);

create or replace function public.consume_stylist_quota(
  p_daily_limit integer default 20
)
returns table (
  allowed boolean,
  used integer,
  daily_limit integer,
  remaining integer,
  reset_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
  v_limit integer;
  v_today date;
  v_reset_at timestamptz;
  v_new_count integer;
  v_current_count integer;
begin
  v_user_id := auth.uid();
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  v_limit := greatest(1, least(coalesce(p_daily_limit, 20), 200));
  v_today := (pg_catalog.now() at time zone 'utc')::date;
  v_reset_at := ((v_today + 1)::timestamp at time zone 'utc');

  insert into public.stylist_daily_usage as u (
    user_id,
    usage_date,
    request_count,
    updated_at
  )
  values (
    v_user_id,
    v_today,
    1,
    pg_catalog.now()
  )
  on conflict (user_id, usage_date) do update
    set request_count = u.request_count + 1,
        updated_at = pg_catalog.now()
    where u.request_count < v_limit
  returning u.request_count into v_new_count;

  if v_new_count is not null then
    return query
    select
      true,
      v_new_count,
      v_limit,
      greatest(0, v_limit - v_new_count),
      v_reset_at;
    return;
  end if;

  select u.request_count
    into v_current_count
  from public.stylist_daily_usage as u
  where u.user_id = v_user_id
    and u.usage_date = v_today;

  v_current_count := coalesce(v_current_count, v_limit);

  return query
  select
    false,
    v_current_count,
    v_limit,
    0,
    v_reset_at;
end;
$$;

revoke all on function public.consume_stylist_quota(integer) from public;
revoke all on function public.consume_stylist_quota(integer) from anon;
grant execute on function public.consume_stylist_quota(integer) to authenticated;
