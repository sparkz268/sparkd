-- Sparkd Day 2. Run in the Supabase SQL editor (resets public app tables).
-- Auth identity is auth.users. Secret lists never leak via RLS.
-- Mutual sparks are created only inside security definer RPCs.

drop view if exists mutual_sparks;
drop function if exists claim_handle(text);
drop function if exists verify_me();
drop function if exists unlock_radar();
drop function if exists my_stats();
drop function if exists my_admirer_clues();
drop function if exists upsert_secret_listing(text, text, text, text);
drop table if exists matches cascade;
drop table if exists search_events cascade;
drop table if exists vibe_notes cascade;
drop table if exists secret_listings cascade;
drop table if exists profiles cascade;

create extension if not exists "pgcrypto";

create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  handle text not null unique,
  verified boolean not null default false,
  verified_at timestamptz,
  city text default 'Bengaluru',
  college text default 'Campus',
  radar_pass boolean not null default false,
  extra_slots int not null default 0,
  created_at timestamptz not null default now(),
  constraint handle_format check (handle ~ '^[a-z0-9._]{2,30}$')
);

create table secret_listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references profiles (id) on delete cascade,
  owner_handle text not null,
  target_handle text not null,
  intent text not null check (intent in ('crush', 'hangout', 'collab')),
  seen_where text,
  like_about text,
  created_at timestamptz not null default now(),
  unique (owner_id, target_handle)
);

create table vibe_notes (
  id uuid primary key default gen_random_uuid(),
  target_handle text not null,
  body text not null check (char_length(body) between 1 and 180),
  created_at timestamptz not null default now()
);

create table search_events (
  id uuid primary key default gen_random_uuid(),
  target_handle text not null,
  created_at timestamptz not null default now()
);

create table matches (
  id text primary key,
  handle_a text not null,
  handle_b text not null,
  pass_code text not null,
  intent_a text,
  seen_a text,
  like_a text,
  intent_b text,
  seen_b text,
  like_b text,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);

create or replace function current_profile()
returns profiles
language sql
stable
security definer
set search_path = public
as $$
  select * from profiles where id = auth.uid();
$$;

create or replace function claim_handle(p_handle text)
returns profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_handle text := lower(regexp_replace(trim(p_handle), '^@+', ''));
  v_row profiles;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  if v_handle !~ '^[a-z0-9._]{2,30}$' then
    raise exception 'invalid_handle';
  end if;
  if exists (select 1 from profiles where id = auth.uid()) then
    select * into v_row from profiles where id = auth.uid();
    return v_row;
  end if;
  insert into profiles (id, handle)
  values (auth.uid(), v_handle)
  returning * into v_row;
  return v_row;
exception
  when unique_violation then
    raise exception 'handle_taken';
end;
$$;

create or replace function verify_me()
returns profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row profiles;
begin
  update profiles
    set verified = true, verified_at = now()
    where id = auth.uid()
  returning * into v_row;
  if not found then
    raise exception 'claim_handle_first';
  end if;
  return v_row;
end;
$$;

create or replace function unlock_radar()
returns profiles
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row profiles;
begin
  update profiles
    set radar_pass = true, extra_slots = greatest(extra_slots, 2)
    where id = auth.uid()
  returning * into v_row;
  if not found then
    raise exception 'claim_handle_first';
  end if;
  return v_row;
end;
$$;

create or replace function my_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_handle text;
begin
  select handle into v_handle from profiles where id = auth.uid();
  if v_handle is null then
    return jsonb_build_object('search_count', 0, 'listed_count', 0, 'note_count', 0);
  end if;
  return jsonb_build_object(
    'search_count', (select count(*) from search_events where target_handle = v_handle),
    'listed_count', (select count(*) from secret_listings where target_handle = v_handle),
    'note_count', (select count(*) from vibe_notes where target_handle = v_handle)
  );
end;
$$;

create or replace function my_admirer_clues()
returns table (
  listing_id uuid,
  intent text,
  first_letter text,
  city text,
  college text,
  blurred text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_me profiles;
begin
  select * into v_me from profiles where id = auth.uid();
  if not found then
    return;
  end if;
  return query
  select
    l.id,
    l.intent,
    case when v_me.radar_pass then upper(left(p.handle, 1)) else null end,
    case when v_me.radar_pass then coalesce(p.city, 'Bengaluru') else null end,
    case when v_me.radar_pass then coalesce(p.college, 'Campus') else null end,
    case
      when v_me.radar_pass then upper(left(p.handle, 1)) || repeat('•', greatest(length(p.handle) - 1, 3))
      else '••••••'
    end
  from secret_listings l
  join profiles p on p.id = l.owner_id
  where l.target_handle = v_me.handle;
end;
$$;

create or replace function upsert_secret_listing(
  p_target text,
  p_intent text,
  p_seen text,
  p_like text
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_me profiles;
  v_target text := lower(regexp_replace(trim(p_target), '^@+', ''));
  v_count int;
  v_cap int;
  v_mine secret_listings;
  v_other secret_listings;
  v_match_id text;
  v_left text;
  v_right text;
  v_now timestamptz := now();
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  select * into v_me from profiles where id = auth.uid();
  if not found then
    raise exception 'claim_handle_first';
  end if;
  if v_target !~ '^[a-z0-9._]{2,30}$' then
    raise exception 'invalid_handle';
  end if;
  if v_target = v_me.handle then
    raise exception 'cannot_list_self';
  end if;
  if p_intent not in ('crush', 'hangout', 'collab') then
    raise exception 'bad_intent';
  end if;

  select count(*) into v_count from secret_listings where owner_id = v_me.id;
  v_cap := 3 + coalesce(v_me.extra_slots, 0);
  if not exists (
    select 1 from secret_listings where owner_id = v_me.id and target_handle = v_target
  ) and v_count >= v_cap then
    raise exception 'slot_limit';
  end if;

  insert into secret_listings (owner_id, owner_handle, target_handle, intent, seen_where, like_about)
  values (v_me.id, v_me.handle, v_target, p_intent, nullif(p_seen, ''), nullif(p_like, ''))
  on conflict (owner_id, target_handle) do update
    set intent = excluded.intent,
        seen_where = excluded.seen_where,
        like_about = excluded.like_about
  returning * into v_mine;

  select * into v_other
  from secret_listings
  where owner_handle = v_target and target_handle = v_me.handle;

  if found then
    v_left := least(v_me.handle, v_target);
    v_right := greatest(v_me.handle, v_target);
    v_match_id := v_left || '__' || v_right;
    insert into matches (
      id, handle_a, handle_b, pass_code, created_at, expires_at,
      intent_a, seen_a, like_a, intent_b, seen_b, like_b
    )
    values (
      v_match_id,
      v_left,
      v_right,
      'SPK-' || upper(substr(v_left, 1, 3)) || upper(substr(v_right, 1, 3)) || '-' || to_char(v_now, 'HH24MI'),
      v_now,
      v_now + interval '72 hours',
      case when v_me.handle = v_left then v_mine.intent else v_other.intent end,
      case when v_me.handle = v_left then v_mine.seen_where else v_other.seen_where end,
      case when v_me.handle = v_left then v_mine.like_about else v_other.like_about end,
      case when v_me.handle = v_left then v_other.intent else v_mine.intent end,
      case when v_me.handle = v_left then v_other.seen_where else v_mine.seen_where end,
      case when v_me.handle = v_left then v_other.like_about else v_mine.like_about end
    )
    on conflict (id) do nothing;
    return jsonb_build_object('ok', true, 'match_id', v_match_id);
  end if;

  return jsonb_build_object('ok', true, 'match_id', null);
end;
$$;

alter table profiles enable row level security;
alter table secret_listings enable row level security;
alter table vibe_notes enable row level security;
alter table search_events enable row level security;
alter table matches enable row level security;

create policy "public read profiles" on profiles for select using (true);
create policy "owner insert profile" on profiles for insert with check (id = auth.uid());
create policy "owner update profile" on profiles for update using (id = auth.uid());

create policy "owner reads listings" on secret_listings
  for select using (owner_id = auth.uid());
create policy "owner inserts listings" on secret_listings
  for insert with check (owner_id = auth.uid());
create policy "owner updates listings" on secret_listings
  for update using (owner_id = auth.uid());

create policy "public read vibe notes" on vibe_notes for select using (true);
create policy "anyone drop vibe note" on vibe_notes for insert with check (true);

create policy "insert searches" on search_events for insert with check (true);
create policy "read own search counter" on search_events
  for select using (
    target_handle = (select handle from profiles where id = auth.uid())
  );

create policy "participants read matches" on matches
  for select using (
    handle_a = (select handle from profiles where id = auth.uid())
    or handle_b = (select handle from profiles where id = auth.uid())
  );

grant execute on function claim_handle(text) to authenticated;
grant execute on function verify_me() to authenticated;
grant execute on function unlock_radar() to authenticated;
grant execute on function my_stats() to authenticated;
grant execute on function my_admirer_clues() to authenticated;
grant execute on function upsert_secret_listing(text, text, text, text) to authenticated;
grant execute on function current_profile() to authenticated;
