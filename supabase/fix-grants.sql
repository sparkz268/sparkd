-- Paste this in Supabase SQL Editor and Run (fixes permission denied).

grant usage on schema public to anon, authenticated;

grant select on table profiles to anon, authenticated;
grant insert, update on table profiles to authenticated;

grant select, insert, update on table secret_listings to authenticated;
grant select, insert on table vibe_notes to anon, authenticated;
grant insert on table search_events to anon, authenticated;
grant select on table search_events to authenticated;
grant select on table matches to authenticated;

grant execute on function claim_handle(text) to authenticated;
grant execute on function verify_me() to authenticated;
grant execute on function unlock_radar() to authenticated;
grant execute on function my_stats() to authenticated;
grant execute on function my_admirer_clues() to authenticated;
grant execute on function upsert_secret_listing(text, text, text, text) to authenticated;
grant execute on function current_profile() to authenticated;

-- Allow reclaiming unverified handles after a lost anonymous session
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
  delete from profiles where handle = v_handle and verified = false;
  insert into profiles (id, handle)
  values (auth.uid(), v_handle)
  returning * into v_row;
  return v_row;
exception
  when unique_violation then
    raise exception 'handle_taken';
end;
$$;

grant execute on function claim_handle(text) to authenticated;

-- Free unverified test handles so you can reclaim @numa.sync
delete from profiles where verified = false;
