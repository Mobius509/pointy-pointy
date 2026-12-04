-- Pointy Points — schema part 3: goals, streaks, arcade tickets, scores.

create type public.goal_status as enum ('active', 'redeemed', 'cancelled');

-- ---------------------------------------------------------------------------
-- Goals and their milestones (small rewards on the way).
-- How many goals a kid can have at once is a plan rule, checked on the server.

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  kid_id uuid not null,
  name text not null check (char_length(name) between 1 and 80),
  emoji text check (char_length(emoji) <= 16),
  target_points integer not null check (target_points between 1 and 1000000),
  status public.goal_status not null default 'active',
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, household_id),
  foreign key (kid_id, household_id) references public.kids (id, household_id) on delete cascade,
  check ((status = 'active') = (ended_at is null))
);
create index goals_kid_idx on public.goals (kid_id, status);
create trigger goals_updated_at before update on public.goals
  for each row execute function private.set_updated_at();

create table public.goal_milestones (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  goal_id uuid not null,
  name text not null check (char_length(name) between 1 and 60),
  emoji text check (char_length(emoji) <= 16),
  points integer not null check (points >= 1),
  sort_order integer not null default 0,
  foreign key (goal_id, household_id) references public.goals (id, household_id) on delete cascade
);
create index goal_milestones_goal_idx on public.goal_milestones (goal_id, points);

-- ---------------------------------------------------------------------------
-- Streaks: daily tasks done so many days in a row earn bonus points and an
-- arcade ticket. The streak maths lives in the domain code (phase 2).

create table public.streaks (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  days_required integer not null check (days_required between 2 and 365),
  bonus_points integer not null default 0 check (bonus_points between 0 and 1000),
  tasks_needed integer check (tasks_needed >= 1), -- null: every task in it
  skip_weekends boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, household_id)
);
create index streaks_household_idx on public.streaks (household_id);
create trigger streaks_updated_at before update on public.streaks
  for each row execute function private.set_updated_at();

create table public.streak_tasks (
  streak_id uuid not null,
  task_id uuid not null,
  household_id uuid not null references public.households (id) on delete cascade,
  primary key (streak_id, task_id),
  foreign key (streak_id, household_id) references public.streaks (id, household_id) on delete cascade,
  foreign key (task_id, household_id) references public.tasks (id, household_id) on delete cascade
);

-- Days a parent counted anyway (sick day, holiday).
create table public.streak_excused_days (
  streak_id uuid not null,
  kid_id uuid not null,
  day date not null,
  household_id uuid not null references public.households (id) on delete cascade,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (streak_id, kid_id, day),
  foreign key (streak_id, household_id) references public.streaks (id, household_id) on delete cascade,
  foreign key (kid_id, household_id) references public.kids (id, household_id) on delete cascade
);

-- Each reward a kid's run reached (every N days). Written by the server.
create table public.streak_rewards (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  streak_id uuid not null,
  kid_id uuid not null,
  reached_on date not null,
  point_entry_id uuid references public.point_entries (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (id, household_id),
  unique (streak_id, kid_id, reached_on),
  foreign key (streak_id, household_id) references public.streaks (id, household_id) on delete cascade,
  foreign key (kid_id, household_id) references public.kids (id, household_id) on delete cascade
);

-- ---------------------------------------------------------------------------
-- Arcade: a ticket per streak reward; using one plays a game.

create table public.arcade_tickets (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  kid_id uuid not null,
  streak_reward_id uuid unique,
  earned_at timestamptz not null default now(),
  used_at timestamptz,
  game text check (char_length(game) <= 40),
  foreign key (kid_id, household_id) references public.kids (id, household_id) on delete cascade,
  foreign key (streak_reward_id, household_id) references public.streak_rewards (id, household_id) on delete set null (streak_reward_id)
);
create index arcade_tickets_kid_idx on public.arcade_tickets (kid_id, used_at);

-- Scores in the family's games: a kid's, or a parent's (if the family lets
-- parents play for the high score).
create table public.game_scores (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  game text not null check (char_length(game) between 1 and 40),
  score integer not null check (score >= 0),
  kid_id uuid,
  user_id uuid references auth.users (id) on delete cascade,
  initials text check (initials ~ '^[A-Z0-9]{1,3}$'),
  created_at timestamptz not null default now(),
  foreign key (kid_id, household_id) references public.kids (id, household_id) on delete cascade,
  check ((kid_id is null) <> (user_id is null))
);
create index game_scores_best_idx on public.game_scores (household_id, game, score desc);

-- ---------------------------------------------------------------------------
-- Row-level security

alter table public.goals enable row level security;
alter table public.goal_milestones enable row level security;
alter table public.streaks enable row level security;
alter table public.streak_tasks enable row level security;
alter table public.streak_excused_days enable row level security;
alter table public.streak_rewards enable row level security;
alter table public.arcade_tickets enable row level security;
alter table public.game_scores enable row level security;

-- Family sees; parents manage: goals, milestones, streaks, their tasks, excused days.
create policy "goals: family sees" on public.goals for select to authenticated using (private.in_household(household_id));
create policy "goals: parents add" on public.goals for insert to authenticated with check (private.is_parent(household_id));
create policy "goals: parents edit" on public.goals for update to authenticated using (private.is_parent(household_id)) with check (private.is_parent(household_id));
create policy "goals: parents remove" on public.goals for delete to authenticated using (private.is_parent(household_id));

create policy "milestones: family sees" on public.goal_milestones for select to authenticated using (private.in_household(household_id));
create policy "milestones: parents add" on public.goal_milestones for insert to authenticated with check (private.is_parent(household_id));
create policy "milestones: parents edit" on public.goal_milestones for update to authenticated using (private.is_parent(household_id)) with check (private.is_parent(household_id));
create policy "milestones: parents remove" on public.goal_milestones for delete to authenticated using (private.is_parent(household_id));

create policy "streaks: family sees" on public.streaks for select to authenticated using (private.in_household(household_id));
create policy "streaks: parents add" on public.streaks for insert to authenticated with check (private.is_parent(household_id));
create policy "streaks: parents edit" on public.streaks for update to authenticated using (private.is_parent(household_id)) with check (private.is_parent(household_id));
create policy "streaks: parents remove" on public.streaks for delete to authenticated using (private.is_parent(household_id));

create policy "streak tasks: family sees" on public.streak_tasks for select to authenticated using (private.in_household(household_id));
create policy "streak tasks: parents add" on public.streak_tasks for insert to authenticated with check (private.is_parent(household_id));
create policy "streak tasks: parents remove" on public.streak_tasks for delete to authenticated using (private.is_parent(household_id));

create policy "excused days: family sees" on public.streak_excused_days for select to authenticated using (private.in_household(household_id));
create policy "excused days: parents add" on public.streak_excused_days for insert to authenticated
  with check (private.is_parent(household_id) and created_by = (select auth.uid()));
create policy "excused days: parents remove" on public.streak_excused_days for delete to authenticated using (private.is_parent(household_id));

-- Rewards and tickets: written by the server; the family reads them.
create policy "rewards: family sees" on public.streak_rewards for select to authenticated using (private.in_household(household_id));
create policy "tickets: family sees" on public.arcade_tickets for select to authenticated using (private.in_household(household_id));
revoke insert, update, delete, truncate on public.streak_rewards, public.arcade_tickets from authenticated, anon;

-- Scores: the family sees them. A kid device posts its kids' scores; a
-- parent posts their own. Parents can clear them.
create policy "scores: family sees" on public.game_scores for select to authenticated using (private.in_household(household_id));
create policy "scores: post" on public.game_scores for insert to authenticated
  with check (
    (kid_id is not null and private.device_household() = household_id)
    or (user_id = (select auth.uid()) and private.is_parent(household_id))
  );
create policy "scores: parents clear" on public.game_scores for delete to authenticated using (private.is_parent(household_id));
revoke update on public.game_scores from authenticated, anon;
