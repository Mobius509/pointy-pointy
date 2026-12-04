-- Pointy Points — schema part 2: tasks, completions, the points ledger.

create type public.task_frequency as enum ('daily', 'weekly', 'biweekly', 'monthly', 'yearly');
create type public.completion_kind as enum ('task', 'proposal');
create type public.completion_status as enum ('pending', 'approved', 'denied');
create type public.point_kind as enum ('task', 'proposal', 'bonus', 'streak_reward', 'adjustment', 'reversal');

-- ---------------------------------------------------------------------------
-- Tasks

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  description text check (char_length(description) <= 280),
  points integer not null check (points between 0 and 1000),
  frequency public.task_frequency not null default 'daily',
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, household_id)
);
create index tasks_household_idx on public.tasks (household_id, sort_order);
create trigger tasks_updated_at before update on public.tasks
  for each row execute function private.set_updated_at();

-- Which kids a task is for. A task with no rows here is for every kid.
create table public.task_assignments (
  task_id uuid not null,
  kid_id uuid not null,
  household_id uuid not null references public.households (id) on delete cascade,
  primary key (task_id, kid_id),
  foreign key (task_id, household_id) references public.tasks (id, household_id) on delete cascade,
  foreign key (kid_id, household_id) references public.kids (id, household_id) on delete cascade
);
create index task_assignments_kid_idx on public.task_assignments (kid_id);

-- ---------------------------------------------------------------------------
-- Completions: a kid says "done" (or suggests something extra) and a parent
-- approves or denies it. Approving writes to the ledger (below).

create table public.completions (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  kid_id uuid not null,
  task_id uuid,
  kind public.completion_kind not null,
  name text not null check (char_length(name) between 1 and 120), -- the task's name then, or the kid's words
  points integer check (points between 0 and 1000), -- the task's points then; a proposal's are set on approval
  period_key text, -- the task's period ("D-2026-12-04", "W-2026-49"): one per period
  completed_on date not null, -- the day, in the family's timezone
  status public.completion_status not null default 'pending',
  note text check (char_length(note) <= 280),
  submitted_by uuid references auth.users (id) on delete set null,
  decided_by uuid references auth.users (id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  unique (id, household_id),
  foreign key (kid_id, household_id) references public.kids (id, household_id) on delete cascade,
  foreign key (task_id, household_id) references public.tasks (id, household_id) on delete set null (task_id),
  check (kind = 'task' or task_id is null),
  check (kind = 'proposal' or period_key is not null),
  check ((status = 'pending') = (decided_at is null))
);
create index completions_household_status_idx on public.completions (household_id, status, created_at desc);
create index completions_kid_day_idx on public.completions (kid_id, completed_on desc);
-- A task counts once per kid per period (a denied one can be redone).
create unique index completions_once_per_period on public.completions (kid_id, task_id, period_key)
  where status <> 'denied' and task_id is not null;

-- The period a moment falls in, for a task's frequency, in the family's
-- timezone. Must match computePeriodKey in src/lib/time.ts (tested on both
-- sides): "D-2026-12-04", "W-2026-49" (ISO weeks, Monday first),
-- "BW-2026-24" (pairs of ISO weeks), "M-2026-12", "Y-2026".
create function private.period_key(freq public.task_frequency, tz text, at timestamptz)
returns text language sql stable set search_path = '' as $$
  select case freq
    when 'daily' then 'D-' || to_char(d, 'YYYY-MM-DD')
    when 'weekly' then 'W-' || to_char(d, 'IYYY') || '-' || to_char(d, 'IW')
    when 'biweekly' then 'BW-' || to_char(d, 'IYYY') || '-'
      || lpad(((to_char(d, 'IW')::integer - 1) / 2)::text, 2, '0')
    when 'monthly' then 'M-' || to_char(d, 'YYYY-MM')
    when 'yearly' then 'Y-' || to_char(d, 'YYYY')
  end
  from (select (at at time zone tz)::date as d) local_day
$$;

-- A new completion is filled in from the task by the database, so the app
-- can't choose the points or the period: the task must be active and for
-- this kid, and it's always "now" in the family's timezone.
create function private.prepare_completion() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  t public.tasks;
  tz text;
begin
  select h.timezone into tz from public.households h where h.id = new.household_id;
  new.completed_on := (now() at time zone tz)::date;
  new.created_at := now();
  if new.kind = 'proposal' then
    new.points := null; -- a parent sets them when approving
    new.period_key := null;
    return new;
  end if;
  select * into t from public.tasks where id = new.task_id and household_id = new.household_id;
  if not found or not t.active then
    raise exception 'That task isn''t available' using errcode = '23503';
  end if;
  if exists (select 1 from public.task_assignments a where a.task_id = t.id)
     and not exists (select 1 from public.task_assignments a where a.task_id = t.id and a.kid_id = new.kid_id) then
    raise exception 'That task isn''t for this kid' using errcode = '42501';
  end if;
  new.name := t.name;
  new.points := t.points;
  new.period_key := private.period_key(t.frequency, tz, now());
  return new;
end $$;
create trigger completions_prepare before insert on public.completions
  for each row execute function private.prepare_completion();

-- ---------------------------------------------------------------------------
-- The points ledger. Append-only: points are never edited — an undo is a
-- 'reversal' entry. A kid's balance is the sum of their entries. Written
-- only by server functions (phase 2); the app can only read it.

create table public.point_entries (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  kid_id uuid not null,
  amount integer not null check (amount between -100000 and 100000),
  kind public.point_kind not null,
  label text not null check (char_length(label) between 1 and 120),
  note text check (char_length(note) <= 280),
  completion_id uuid,
  reverses_id uuid unique references public.point_entries (id) on delete cascade, -- undone at most once
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  foreign key (kid_id, household_id) references public.kids (id, household_id) on delete cascade,
  foreign key (completion_id, household_id) references public.completions (id, household_id) on delete set null (completion_id),
  check ((kind = 'reversal') = (reverses_id is not null))
);
create index point_entries_kid_idx on public.point_entries (kid_id, created_at desc);
create index point_entries_household_idx on public.point_entries (household_id, created_at desc);
create unique index point_entries_one_per_completion on public.point_entries (completion_id)
  where completion_id is not null and kind <> 'reversal';

-- Each kid's balance.
create view public.kid_balances with (security_invoker = true) as
  select k.id as kid_id, k.household_id, coalesce(sum(p.amount), 0)::integer as balance
  from public.kids k
  left join public.point_entries p on p.kid_id = k.id
  group by k.id, k.household_id;

-- ---------------------------------------------------------------------------
-- Row-level security

alter table public.tasks enable row level security;
alter table public.task_assignments enable row level security;
alter table public.completions enable row level security;
alter table public.point_entries enable row level security;

create policy "tasks: family sees" on public.tasks for select to authenticated
  using (private.in_household(household_id));
create policy "tasks: parents add" on public.tasks for insert to authenticated
  with check (private.is_parent(household_id));
create policy "tasks: parents edit" on public.tasks for update to authenticated
  using (private.is_parent(household_id)) with check (private.is_parent(household_id));
create policy "tasks: parents remove" on public.tasks for delete to authenticated
  using (private.is_parent(household_id));

create policy "assignments: family sees" on public.task_assignments for select to authenticated
  using (private.in_household(household_id));
create policy "assignments: parents add" on public.task_assignments for insert to authenticated
  with check (private.is_parent(household_id));
create policy "assignments: parents remove" on public.task_assignments for delete to authenticated
  using (private.is_parent(household_id));

-- Completions: the family sees them. A kid device or a parent can say
-- "done" (always pending, by the one signed in); it can be taken back while
-- pending. Approving and denying go through functions (phase 2).
create policy "completions: family sees" on public.completions for select to authenticated
  using (private.in_household(household_id));
create policy "completions: family submits" on public.completions for insert to authenticated
  with check (
    private.in_household(household_id)
    and status = 'pending'
    and decided_by is null
    and submitted_by = (select auth.uid())
  );
create policy "completions: take back while pending" on public.completions for delete to authenticated
  using (private.in_household(household_id) and status = 'pending');

create policy "ledger: family sees" on public.point_entries for select to authenticated
  using (private.in_household(household_id));

-- Belt and braces: the ledger can't be changed from the app at all.
revoke insert, update, delete, truncate on public.point_entries from authenticated, anon;
revoke update, truncate on public.completions from authenticated, anon;
