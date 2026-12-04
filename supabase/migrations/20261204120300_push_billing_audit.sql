-- Pointy Points — schema part 4: push notifications, plans, audit log.

-- ---------------------------------------------------------------------------
-- Push: each signed-in parent or kid device registers its own.

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  kid_id uuid,
  platform text not null check (platform in ('web', 'ios')),
  endpoint text not null unique, -- web push endpoint, or the APNs device token
  keys jsonb, -- web push keys
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  foreign key (kid_id, household_id) references public.kids (id, household_id) on delete cascade
);
create index push_subscriptions_household_idx on public.push_subscriptions (household_id);

alter table public.push_subscriptions enable row level security;
create policy "push: your own" on public.push_subscriptions for select to authenticated
  using (user_id = (select auth.uid()));
create policy "push: register your own" on public.push_subscriptions for insert to authenticated
  with check (user_id = (select auth.uid()) and private.in_household(household_id));
create policy "push: remove your own" on public.push_subscriptions for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Plans. One row per family, "free" from the start. Changed only by the
-- billing webhooks (App Store, Dodo) on the server; the app reads it.

create table public.entitlements (
  household_id uuid primary key references public.households (id) on delete cascade,
  plan text not null default 'free' check (plan in ('free', 'plus')),
  status text not null default 'active'
    check (status in ('active', 'trialing', 'past_due', 'cancelled', 'expired')),
  source text not null default 'none' check (source in ('none', 'apple', 'dodo', 'manual')),
  current_period_end timestamptz,
  external_ref text, -- the subscription's id at Apple / Dodo
  updated_at timestamptz not null default now()
);
create trigger entitlements_updated_at before update on public.entitlements
  for each row execute function private.set_updated_at();

create function private.create_entitlement() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.entitlements (household_id) values (new.id);
  return new;
end $$;
create trigger households_entitlement after insert on public.households
  for each row execute function private.create_entitlement();

alter table public.entitlements enable row level security;
create policy "plan: family sees" on public.entitlements for select to authenticated
  using (private.in_household(household_id));
revoke insert, update, delete, truncate on public.entitlements from authenticated, anon;

-- ---------------------------------------------------------------------------
-- Audit log: who did what (approvals, undos, plan changes, removals).
-- Written by server functions; parents can read their family's.

create table public.audit_log (
  id bigint generated always as identity primary key,
  household_id uuid not null references public.households (id) on delete cascade,
  actor_id uuid references auth.users (id) on delete set null,
  action text not null check (char_length(action) between 1 and 60),
  subject_type text,
  subject_id uuid,
  data jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_household_idx on public.audit_log (household_id, created_at desc);

alter table public.audit_log enable row level security;
create policy "audit: parents see" on public.audit_log for select to authenticated
  using (private.is_parent(household_id));
revoke insert, update, delete, truncate on public.audit_log from authenticated, anon;

-- ---------------------------------------------------------------------------
-- Finally: no anonymous (signed-out) access to anything.

revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;
