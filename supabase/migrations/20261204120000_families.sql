-- Pointy Points — schema part 1: families, parents, kids, kid devices.
--
-- Security model (applies to every part):
-- * Every table belongs to a household and has row-level security. The
--   rules call the helpers in the `private` schema (not exposed by the API).
-- * Parents are signed-in Supabase users who are members of a household.
-- * A kid device is an anonymous Supabase sign-in paired to one household
--   (kid_devices). It can see its family and submit "done"; it can't
--   approve, award points or change settings.
-- * Writes that must happen together (create a family, approve a task,
--   award points) go through security-definer functions, never raw inserts.

create schema if not exists private;
grant usage on schema private to authenticated;

-- Nothing is readable without signing in, and functions are callable only
-- where granted explicitly.
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke execute on functions from public;

create type public.member_role as enum ('owner', 'parent');

-- ---------------------------------------------------------------------------
-- Helpers

create function private.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- A short, URL-safe, unguessable id for family links (12 characters).
create function private.random_slug() returns text
language sql volatile set search_path = '' as $$
  select translate(encode(extensions.gen_random_bytes(9), 'base64'), '+/', '-_')
$$;

-- ---------------------------------------------------------------------------
-- Parents

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function private.set_updated_at();

-- A profile for every real (not anonymous) sign-up.
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(new.is_anonymous, false) then
    insert into public.profiles (id, display_name)
    values (new.id, nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''));
  end if;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------------------------------------------------------------------------
-- Households (families) and who's in them

create table public.households (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique default private.random_slug(),
  name text not null check (char_length(name) between 1 and 80),
  timezone text not null default 'America/New_York',
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger households_updated_at before update on public.households
  for each row execute function private.set_updated_at();

create table public.household_members (
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  role public.member_role not null default 'parent',
  created_at timestamptz not null default now(),
  primary key (household_id, user_id)
);
create index household_members_user_idx on public.household_members (user_id);

-- Invites for co-parents: the code itself is only ever shown once; we keep
-- its hash. Accepted through a function (phase 2).
create table public.household_invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  code_hash text not null unique,
  role public.member_role not null default 'parent',
  created_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz not null,
  accepted_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index household_invites_household_idx on public.household_invites (household_id);

-- ---------------------------------------------------------------------------
-- Kids. Only a first name and an avatar: no email, birthday or photo.

create table public.kids (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  avatar text not null default 'pup' check (char_length(avatar) between 1 and 40),
  hue smallint check (hue between 0 and 359),
  initials text check (initials ~ '^[A-Z0-9]{1,3}$'),
  reminder_time time,
  sort_order integer not null default 0,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, household_id) -- lets other tables require "a kid in this family"
);
create index kids_household_idx on public.kids (household_id);
create trigger kids_updated_at before update on public.kids
  for each row execute function private.set_updated_at();

-- PINs are private: no app user can read them (not even parents). Checked
-- through a function with attempt limits (phase 2).
create table private.kid_pins (
  kid_id uuid primary key references public.kids (id) on delete cascade,
  pin_hash text not null,
  failed_attempts integer not null default 0,
  locked_until timestamptz,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Kid devices: an anonymous sign-in paired to one household.

create table public.kid_devices (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null unique references auth.users (id) on delete cascade,
  name text check (char_length(name) <= 60),
  platform text not null check (platform in ('ios', 'web')),
  paired_by uuid references auth.users (id) on delete set null,
  last_seen_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index kid_devices_household_idx on public.kid_devices (household_id);

-- One-time pairing codes a parent shows; redeemed through a function (phase 2).
create table private.device_pairing_codes (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  code_hash text not null unique,
  created_by uuid references auth.users (id) on delete set null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

revoke all on all tables in schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Who's asking? (used by the row-level security rules)

-- A parent in this household.
create function private.is_parent(hid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = hid and m.user_id = (select auth.uid())
  )
$$;

-- The household's owner (can remove parents, delete the family).
create function private.is_owner(hid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.household_members m
    where m.household_id = hid and m.user_id = (select auth.uid()) and m.role = 'owner'
  )
$$;

-- The household this kid device is paired to (null if it isn't one).
create function private.device_household() returns uuid
language sql stable security definer set search_path = '' as $$
  select d.household_id from public.kid_devices d
  where d.user_id = (select auth.uid()) and d.revoked_at is null
$$;

-- A parent or a paired kid device of this household.
create function private.in_household(hid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select private.is_parent(hid) or coalesce(private.device_household() = hid, false)
$$;

grant execute on function private.is_parent(uuid), private.is_owner(uuid),
  private.device_household(), private.in_household(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- Row-level security

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.household_invites enable row level security;
alter table public.kids enable row level security;
alter table public.kid_devices enable row level security;

-- Profiles: your own, and the other parents in your families.
create policy "profiles: own and co-parents" on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or exists (
      select 1 from public.household_members mine
      join public.household_members theirs on theirs.household_id = mine.household_id
      where mine.user_id = (select auth.uid()) and theirs.user_id = profiles.id
    )
  );
create policy "profiles: edit your own" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Households: created through create_household(); parents edit, owners delete.
create policy "households: members see" on public.households for select to authenticated
  using (private.in_household(id));
create policy "households: parents edit" on public.households for update to authenticated
  using (private.is_parent(id)) with check (private.is_parent(id));
create policy "households: owners delete" on public.households for delete to authenticated
  using (private.is_owner(id));

-- Members: parents see each other; owners remove others; anyone but an
-- owner can leave. Joining goes through invites (phase 2).
create policy "members: parents see" on public.household_members for select to authenticated
  using (private.is_parent(household_id));
create policy "members: owners remove, parents leave" on public.household_members for delete to authenticated
  using (
    (private.is_owner(household_id) and user_id <> (select auth.uid()))
    or (user_id = (select auth.uid()) and role <> 'owner')
  );

-- Invites: parents manage them.
create policy "invites: parents see" on public.household_invites for select to authenticated
  using (private.is_parent(household_id));
create policy "invites: parents create" on public.household_invites for insert to authenticated
  with check (private.is_parent(household_id) and created_by = (select auth.uid()) and accepted_at is null);
create policy "invites: parents revoke" on public.household_invites for update to authenticated
  using (private.is_parent(household_id)) with check (private.is_parent(household_id));
create policy "invites: parents delete" on public.household_invites for delete to authenticated
  using (private.is_parent(household_id));

-- Kids: the family sees them; parents manage them.
create policy "kids: family sees" on public.kids for select to authenticated
  using (private.in_household(household_id));
create policy "kids: parents add" on public.kids for insert to authenticated
  with check (private.is_parent(household_id));
create policy "kids: parents edit" on public.kids for update to authenticated
  using (private.is_parent(household_id)) with check (private.is_parent(household_id));
create policy "kids: parents remove" on public.kids for delete to authenticated
  using (private.is_parent(household_id));

-- Devices: parents see and revoke their family's; a device sees itself.
-- Pairing goes through a function (phase 2).
create policy "devices: parents and the device itself see" on public.kid_devices for select to authenticated
  using (private.is_parent(household_id) or user_id = (select auth.uid()));
create policy "devices: parents rename or revoke" on public.kid_devices for update to authenticated
  using (private.is_parent(household_id)) with check (private.is_parent(household_id));
create policy "devices: parents remove" on public.kid_devices for delete to authenticated
  using (private.is_parent(household_id));

-- ---------------------------------------------------------------------------
-- Creating a family: the family and its owner, together.

create function public.create_household(name text, timezone text default 'America/New_York')
returns public.households
language plpgsql security definer set search_path = '' as $$
declare
  h public.households;
begin
  if (select auth.uid()) is null
     or coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'Sign in to create a family' using errcode = '42501';
  end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names t where t.name = create_household.timezone) then
    raise exception 'Unknown timezone: %', create_household.timezone using errcode = '22023';
  end if;
  insert into public.households (name, timezone, created_by)
  values (create_household.name, create_household.timezone, (select auth.uid()))
  returning * into h;
  insert into public.household_members (household_id, user_id, role)
  values (h.id, (select auth.uid()), 'owner');
  return h;
end $$;
grant execute on function public.create_household(text, text) to authenticated;
