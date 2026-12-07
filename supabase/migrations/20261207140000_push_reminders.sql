-- Push reminders: register a device for notifications, and remember which
-- day each kid's daily reminder went out (so the job can run often).

alter table public.kids add column last_reminded_on date;

-- A browser / phone signs up for notifications. One row per endpoint: if
-- the same browser was registered by someone else before (a parent signed
-- out, now it's a kid device), it moves to whoever is signed in now.
create function public.register_push(household_id uuid, platform text, endpoint text, keys jsonb default null, kid_id uuid default null)
returns public.push_subscriptions
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  me uuid := (select auth.uid());
  s public.push_subscriptions;
begin
  if me is null or not private.in_household(register_push.household_id) then
    raise exception 'Not in this family' using errcode = '42501';
  end if;
  if register_push.platform not in ('web', 'ios') or char_length(coalesce(register_push.endpoint, '')) not between 1 and 2000 then
    raise exception 'That isn''t a push subscription' using errcode = '22023';
  end if;
  if register_push.kid_id is not null
     and not exists (select 1 from public.kids k where k.id = register_push.kid_id and k.household_id = register_push.household_id) then
    raise exception 'That kid isn''t in this family' using errcode = '22023';
  end if;
  delete from public.push_subscriptions where endpoint = register_push.endpoint;
  insert into public.push_subscriptions (household_id, user_id, kid_id, platform, endpoint, keys)
  values (register_push.household_id, me, register_push.kid_id, register_push.platform, register_push.endpoint, register_push.keys)
  returning * into s;
  return s;
end $$;
revoke execute on function public.register_push(uuid, text, text, jsonb, uuid) from public, anon;
grant execute on function public.register_push(uuid, text, text, jsonb, uuid) to authenticated;
