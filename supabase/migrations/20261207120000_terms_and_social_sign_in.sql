-- Sign in with Google / Apple, and the parent's terms consent.
--
-- Email sign-up asks for consent on the form (parent or guardian, 18+,
-- Terms and Privacy). Google and Apple can create an account from any sign-in
-- button, so consent is recorded on the profile and asked for when starting a
-- family if it's missing. One rule, enforced here, for web and iOS.

alter table public.profiles add column terms_accepted_at timestamptz;

-- Everyone who signed up before this ticked the box on the sign-up form.
update public.profiles set terms_accepted_at = created_at where terms_accepted_at is null;

-- A profile for every real (not anonymous) sign-up. The name comes from our
-- sign-up form (display_name) or from Google / Apple (full_name, name).
-- Consent comes from our sign-up form (terms_accepted: true).
create or replace function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
begin
  if not coalesce(new.is_anonymous, false) then
    insert into public.profiles (id, display_name, terms_accepted_at)
    values (
      new.id,
      left(coalesce(
        nullif(trim(meta ->> 'display_name'), ''),
        nullif(trim(meta ->> 'full_name'), ''),
        nullif(trim(meta ->> 'name'), '')
      ), 80),
      case when meta ->> 'terms_accepted' = 'true' then now() end
    );
  end if;
  return new;
end $$;

-- Starting a family needs the terms accepted: already (email sign-up), or now
-- (accept_terms, from the setup form).
drop function public.create_household(text, text);
create function public.create_household(name text, timezone text default 'America/New_York', accept_terms boolean default false)
returns public.households
language plpgsql security definer set search_path = '' as $$
declare
  h public.households;
  me uuid := (select auth.uid());
begin
  if me is null
     or coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'Sign in to create a family' using errcode = '42501';
  end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names t where t.name = create_household.timezone) then
    raise exception 'Unknown timezone: %', create_household.timezone using errcode = '22023';
  end if;
  if create_household.accept_terms then
    insert into public.profiles (id, terms_accepted_at) values (me, now())
    on conflict (id) do update set terms_accepted_at = coalesce(public.profiles.terms_accepted_at, now());
  elsif not exists (select 1 from public.profiles p where p.id = me and p.terms_accepted_at is not null) then
    raise exception 'Please confirm you''re the parent or guardian and agree to the terms.' using errcode = '22023';
  end if;
  insert into public.households (name, timezone, created_by)
  values (create_household.name, create_household.timezone, me)
  returning * into h;
  insert into public.household_members (household_id, user_id, role)
  values (h.id, me, 'owner');
  return h;
end $$;
revoke execute on function public.create_household(text, text, boolean) from public, anon;
grant execute on function public.create_household(text, text, boolean) to authenticated;
