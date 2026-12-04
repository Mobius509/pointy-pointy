-- Pointy Points — server functions: the writes that must happen together,
-- with their permission checks. Called through the API (/api/v1).
--
-- Each one checks who's asking itself (they run with the owner's rights to
-- write what the app can't, like the points ledger), and records an audit
-- entry. Errors use SQLSTATE codes the API maps to responses:
--   42501 not allowed · P0002 not found · 55000 wrong state · 22023 bad input
--   P0003 too many tries

-- A task can be redone once its completion is undone or denied.
drop index public.completions_once_per_period;
create unique index completions_once_per_period on public.completions (kid_id, task_id, period_key)
  where status in ('pending', 'approved') and task_id is not null;

-- ---------------------------------------------------------------------------
-- Helpers

create function private.audit(hid uuid, action text, subject_type text, subject_id uuid, data jsonb default null)
returns void language sql security definer set search_path = '' as $$
  insert into public.audit_log (household_id, actor_id, action, subject_type, subject_id, data)
  values (hid, (select auth.uid()), action, subject_type, subject_id, data)
$$;

create function private.require_parent(hid uuid) returns void
language plpgsql stable security definer set search_path = '' as $$
begin
  if hid is null or not private.is_parent(hid) then
    raise exception 'Only a parent in this family can do that' using errcode = '42501';
  end if;
end $$;

create function private.require_real_user() returns void
language plpgsql stable set search_path = '' as $$
begin
  if (select auth.uid()) is null or coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'Sign in with your account to do that' using errcode = '42501';
  end if;
end $$;

-- A random code without look-alike characters (no 0/O, 1/I/L).
create function private.random_code(len integer) returns text
language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', (get_byte(b, i) % 31) + 1, 1), '')
  from (select extensions.gen_random_bytes(len) as b) r, generate_series(0, len - 1) as i
$$;

create function private.hash_code(code text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(upper(regexp_replace(code, '[^A-Za-z0-9]', '', 'g')), 'sha256'), 'hex')
$$;

-- Reverse a ledger entry (once), and mark its completion undone.
create function private.reverse_entry(e public.point_entries) returns public.point_entries
language plpgsql security definer set search_path = '' as $$
declare
  r public.point_entries;
begin
  if e.kind = 'reversal' then
    raise exception 'An undo can''t be undone' using errcode = '55000';
  end if;
  if exists (select 1 from public.point_entries x where x.reverses_id = e.id) then
    raise exception 'Already undone' using errcode = '55000';
  end if;
  insert into public.point_entries (household_id, kid_id, amount, kind, label, reverses_id, created_by)
  values (e.household_id, e.kid_id, -e.amount, 'reversal', left('Undo: ' || e.label, 120), e.id, (select auth.uid()))
  returning * into r;
  if e.completion_id is not null then
    update public.completions set status = 'undone' where id = e.completion_id;
  end if;
  return r;
end $$;

-- ---------------------------------------------------------------------------
-- Approvals

create function public.approve_completion(completion_id uuid, points integer default null)
returns public.point_entries
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  c public.completions;
  e public.point_entries;
  v_amount integer;
begin
  select * into c from public.completions where id = approve_completion.completion_id for update;
  if not found or not private.is_parent(c.household_id) then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  if c.status <> 'pending' then
    raise exception 'Already decided' using errcode = '55000';
  end if;
  -- A task is worth what it was when done; a suggestion, what the parent says.
  v_amount := case when c.kind = 'proposal' then approve_completion.points else c.points end;
  if v_amount is null or v_amount not between 0 and 1000 then
    raise exception 'Points must be between 0 and 1000' using errcode = '22023';
  end if;
  update public.completions
    set status = 'approved', points = v_amount, decided_by = (select auth.uid()), decided_at = now()
    where id = c.id;
  insert into public.point_entries (household_id, kid_id, amount, kind, label, completion_id, created_by)
  values (c.household_id, c.kid_id, v_amount, c.kind::text::public.point_kind, c.name, c.id, (select auth.uid()))
  returning * into e;
  perform private.audit(c.household_id, 'completion.approved', 'completion', c.id, jsonb_build_object('points', v_amount));
  return e;
end $$;

create function public.deny_completion(completion_id uuid)
returns public.completions
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  c public.completions;
begin
  select * into c from public.completions where id = deny_completion.completion_id for update;
  if not found or not private.is_parent(c.household_id) then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  if c.status <> 'pending' then
    raise exception 'Already decided' using errcode = '55000';
  end if;
  update public.completions
    set status = 'denied', decided_by = (select auth.uid()), decided_at = now()
    where id = c.id returning * into c;
  perform private.audit(c.household_id, 'completion.denied', 'completion', c.id);
  return c;
end $$;

-- Approve everything a kid has waiting. Suggestions need points:
-- {"<completion id>": 5, …}; ones without are left waiting.
create function public.approve_all(kid_id uuid, proposal_points jsonb default '{}'::jsonb)
returns integer
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  c public.completions;
  n integer := 0;
begin
  perform private.require_parent((select k.household_id from public.kids k where k.id = approve_all.kid_id));
  for c in
    select * from public.completions
    where kid_id = approve_all.kid_id and status = 'pending' order by created_at
  loop
    if c.kind = 'proposal' then
      continue when not (proposal_points ? c.id::text);
      perform public.approve_completion(c.id, (proposal_points ->> c.id::text)::integer);
    else
      perform public.approve_completion(c.id);
    end if;
    n := n + 1;
  end loop;
  return n;
end $$;

-- ---------------------------------------------------------------------------
-- Undo

-- A parent takes back any points entry (a bonus, an approval): its points
-- come off and its task can be done again.
create function public.undo_entry(entry_id uuid)
returns public.point_entries
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  e public.point_entries;
  r public.point_entries;
begin
  select * into e from public.point_entries where id = undo_entry.entry_id for update;
  if not found or not private.is_parent(e.household_id) then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  r := private.reverse_entry(e);
  perform private.audit(e.household_id, 'points.undone', 'point_entry', e.id, jsonb_build_object('amount', e.amount));
  return r;
end $$;

-- Take back a task marked done: pending ones are simply removed (the delete
-- policy covers that); this is for approved ones. A kid's device can do it
-- for this period's tasks; a parent for any.
create function public.recall_completion(completion_id uuid)
returns public.completions
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  c public.completions;
  e public.point_entries;
  t public.tasks;
  tz text;
begin
  select * into c from public.completions where id = recall_completion.completion_id for update;
  if not found or not private.in_household(c.household_id) then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  if c.status <> 'approved' then
    raise exception 'Only an approved task can be taken back' using errcode = '55000';
  end if;
  if not private.is_parent(c.household_id) then
    select * into t from public.tasks where id = c.task_id;
    select h.timezone into tz from public.households h where h.id = c.household_id;
    if c.kind <> 'task' or t.id is null or c.period_key <> private.period_key(t.frequency, tz, now()) then
      raise exception 'Only this period''s tasks can be taken back' using errcode = '42501';
    end if;
  end if;
  select * into e from public.point_entries where completion_id = c.id and kind <> 'reversal' for update;
  if found then
    perform private.reverse_entry(e);
  else
    update public.completions set status = 'undone' where id = c.id;
  end if;
  perform private.audit(c.household_id, 'completion.recalled', 'completion', c.id);
  select * into c from public.completions where id = c.id;
  return c;
end $$;

-- ---------------------------------------------------------------------------
-- Bonuses and goals

create function public.award_bonus(kid_id uuid, points integer, label text, note text default null)
returns public.point_entries
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  hid uuid;
  e public.point_entries;
begin
  select k.household_id into hid from public.kids k where k.id = award_bonus.kid_id;
  perform private.require_parent(hid);
  if award_bonus.points not between 1 and 1000 then
    raise exception 'A bonus is 1 to 1000 points' using errcode = '22023';
  end if;
  insert into public.point_entries (household_id, kid_id, amount, kind, label, note, created_by)
  values (hid, award_bonus.kid_id, award_bonus.points, 'bonus', trim(award_bonus.label), nullif(trim(award_bonus.note), ''), (select auth.uid()))
  returning * into e;
  perform private.audit(hid, 'points.bonus', 'point_entry', e.id, jsonb_build_object('amount', e.amount));
  return e;
end $$;

create function public.redeem_goal(goal_id uuid)
returns public.goals
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  g public.goals;
begin
  select * into g from public.goals where id = redeem_goal.goal_id for update;
  if not found or not private.is_parent(g.household_id) then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  if g.status <> 'active' then
    raise exception 'That goal is already finished' using errcode = '55000';
  end if;
  update public.goals set status = 'redeemed', ended_at = now() where id = g.id returning * into g;
  perform private.audit(g.household_id, 'goal.redeemed', 'goal', g.id);
  return g;
end $$;

-- A goal's progress: points earned while it was running. An undo counts
-- against the goal its original entry counted towards.
create view public.goal_progress with (security_invoker = true) as
  select g.id as goal_id, g.household_id, g.kid_id, g.target_points,
    coalesce(sum(p.amount) filter (
      where coalesce(o.created_at, p.created_at) >= g.started_at
        and (g.ended_at is null or coalesce(o.created_at, p.created_at) < g.ended_at)
    ), 0)::integer as points
  from public.goals g
  left join public.point_entries p on p.kid_id = g.kid_id
  left join public.point_entries o on o.id = p.reverses_id
  group by g.id;

-- ---------------------------------------------------------------------------
-- Kid devices: a parent shows a code; the kid's device (an anonymous
-- sign-in) enters it within 15 minutes.

create function public.create_pairing_code(household_id uuid)
returns table (code text, expires_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  c text := private.random_code(8);
  exp timestamptz := now() + interval '15 minutes';
begin
  perform private.require_parent(create_pairing_code.household_id);
  insert into private.device_pairing_codes (household_id, code_hash, created_by, expires_at)
  values (create_pairing_code.household_id, private.hash_code(c), (select auth.uid()), exp);
  return query select c, exp;
end $$;

create function public.pair_device(code text, platform text, name text default null)
returns public.kid_devices
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  p private.device_pairing_codes;
  d public.kid_devices;
begin
  if (select auth.uid()) is null or not coalesce(((select auth.jwt()) ->> 'is_anonymous')::boolean, false) then
    raise exception 'Pair from the kid''s device' using errcode = '42501';
  end if;
  select * into p from private.device_pairing_codes
    where code_hash = private.hash_code(pair_device.code) and used_at is null and expires_at > now()
    for update;
  if not found then
    raise exception 'That code didn''t work — ask a parent for a new one' using errcode = 'P0002';
  end if;
  update private.device_pairing_codes set used_at = now() where id = p.id;
  insert into public.kid_devices (household_id, user_id, platform, name, paired_by)
  values (p.household_id, (select auth.uid()), pair_device.platform, nullif(trim(pair_device.name), ''), p.created_by)
  on conflict (user_id) do update
    set household_id = excluded.household_id, platform = excluded.platform, name = excluded.name,
        paired_by = excluded.paired_by, revoked_at = null, created_at = now()
  returning * into d;
  perform private.audit(p.household_id, 'device.paired', 'kid_device', d.id);
  return d;
end $$;

-- ---------------------------------------------------------------------------
-- Kid PINs (4–8 digits). Stored as bcrypt hashes; five wrong tries lock the
-- kid for five minutes.

create function public.set_kid_pin(kid_id uuid, pin text)
returns void
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  hid uuid;
begin
  select k.household_id into hid from public.kids k where k.id = set_kid_pin.kid_id;
  perform private.require_parent(hid);
  if set_kid_pin.pin is null then
    delete from private.kid_pins where kid_id = set_kid_pin.kid_id;
  elsif set_kid_pin.pin !~ '^[0-9]{4,8}$' then
    raise exception 'A PIN is 4 to 8 digits' using errcode = '22023';
  else
    insert into private.kid_pins (kid_id, pin_hash)
    values (set_kid_pin.kid_id, extensions.crypt(set_kid_pin.pin, extensions.gen_salt('bf')))
    on conflict (kid_id) do update
      set pin_hash = excluded.pin_hash, failed_attempts = 0, locked_until = null, updated_at = now();
  end if;
  perform private.audit(hid, case when set_kid_pin.pin is null then 'kid.pin_cleared' else 'kid.pin_set' end, 'kid', set_kid_pin.kid_id);
end $$;

-- Which of a family's kids have a PIN (the PINs themselves stay private).
create function public.kids_with_pin(household_id uuid)
returns setof uuid
language sql stable security definer set search_path = '' as $$
  select p.kid_id from private.kid_pins p
  join public.kids k on k.id = p.kid_id
  where k.household_id = kids_with_pin.household_id and private.in_household(k.household_id)
$$;

create function public.verify_kid_pin(kid_id uuid, pin text)
returns boolean
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  hid uuid;
  p private.kid_pins;
begin
  select k.household_id into hid from public.kids k where k.id = verify_kid_pin.kid_id;
  if hid is null or not private.in_household(hid) then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  select * into p from private.kid_pins where kid_id = verify_kid_pin.kid_id for update;
  if not found then
    return true; -- no PIN set
  end if;
  if p.locked_until > now() then
    raise exception 'Too many tries — wait a few minutes' using errcode = 'P0003';
  end if;
  if extensions.crypt(coalesce(verify_kid_pin.pin, ''), p.pin_hash) = p.pin_hash then
    update private.kid_pins set failed_attempts = 0 where kid_id = p.kid_id;
    return true;
  end if;
  update private.kid_pins
    set failed_attempts = case when p.failed_attempts + 1 >= 5 then 0 else p.failed_attempts + 1 end,
        locked_until = case when p.failed_attempts + 1 >= 5 then now() + interval '5 minutes' else null end
    where kid_id = p.kid_id;
  return false;
end $$;

-- ---------------------------------------------------------------------------
-- Co-parent invites: a link with a code, good for 7 days, used once.

create function public.create_invite(household_id uuid)
returns table (id uuid, code text, expires_at timestamptz)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  c text := private.random_code(10);
  i public.household_invites;
begin
  perform private.require_parent(create_invite.household_id);
  insert into public.household_invites (household_id, code_hash, created_by, expires_at)
  values (create_invite.household_id, private.hash_code(c), (select auth.uid()), now() + interval '7 days')
  returning * into i;
  perform private.audit(i.household_id, 'invite.created', 'invite', i.id);
  return query select i.id, c, i.expires_at;
end $$;

create function public.accept_invite(code text)
returns uuid
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  i public.household_invites;
begin
  perform private.require_real_user();
  select * into i from public.household_invites
    where code_hash = private.hash_code(accept_invite.code)
      and accepted_at is null and revoked_at is null and expires_at > now()
    for update;
  if not found then
    raise exception 'That invite has expired or was already used' using errcode = 'P0002';
  end if;
  insert into public.household_members (household_id, user_id, role)
  values (i.household_id, (select auth.uid()), i.role)
  on conflict (household_id, user_id) do nothing;
  update public.household_invites set accepted_by = (select auth.uid()), accepted_at = now() where id = i.id;
  perform private.audit(i.household_id, 'invite.accepted', 'invite', i.id);
  return i.household_id;
end $$;

-- ---------------------------------------------------------------------------
-- Arcade: use a kid's oldest ticket to play a game.

create function public.use_ticket(kid_id uuid, game text)
returns public.arcade_tickets
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  t public.arcade_tickets;
begin
  select * into t from public.arcade_tickets
    where kid_id = use_ticket.kid_id and used_at is null
    order by earned_at limit 1 for update skip locked;
  if not found or not private.in_household(t.household_id) then
    raise exception 'No tickets left' using errcode = 'P0002';
  end if;
  if use_ticket.game is null or char_length(use_ticket.game) not between 1 and 40 then
    raise exception 'Which game?' using errcode = '22023';
  end if;
  update public.arcade_tickets set used_at = now(), game = use_ticket.game where id = t.id returning * into t;
  return t;
end $$;

-- ---------------------------------------------------------------------------
-- Streak rewards: the server works out a kid's run with the domain code and
-- grants each reward it reached — bonus points and a ticket — once.
-- Server only (service role): a family member can't grant their own.

create function public.grant_streak_reward(streak_id uuid, kid_id uuid, reached_on date)
returns public.streak_rewards
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  s public.streaks;
  r public.streak_rewards;
  e public.point_entries;
begin
  select * into s from public.streaks where id = grant_streak_reward.streak_id;
  if not found or not exists (
    select 1 from public.kids k where k.id = grant_streak_reward.kid_id and k.household_id = s.household_id
  ) then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  insert into public.streak_rewards (household_id, streak_id, kid_id, reached_on)
  values (s.household_id, s.id, grant_streak_reward.kid_id, grant_streak_reward.reached_on)
  on conflict (streak_id, kid_id, reached_on) do nothing
  returning * into r;
  if r.id is null then
    select * into r from public.streak_rewards
      where streak_id = s.id and kid_id = grant_streak_reward.kid_id and reached_on = grant_streak_reward.reached_on;
    return r; -- already granted
  end if;
  if s.bonus_points > 0 then
    insert into public.point_entries (household_id, kid_id, amount, kind, label)
    values (s.household_id, grant_streak_reward.kid_id, s.bonus_points, 'streak_reward',
            left('🔥 ' || s.name || ' — ' || s.days_required || ' days', 120))
    returning * into e;
    update public.streak_rewards set point_entry_id = e.id where id = r.id returning * into r;
  end if;
  insert into public.arcade_tickets (household_id, kid_id, streak_reward_id) values (s.household_id, grant_streak_reward.kid_id, r.id);
  insert into public.audit_log (household_id, action, subject_type, subject_id, data)
  values (s.household_id, 'streak.reward', 'streak', s.id, jsonb_build_object('kid_id', grant_streak_reward.kid_id, 'reached_on', grant_streak_reward.reached_on));
  return r;
end $$;

-- ---------------------------------------------------------------------------
-- Who can call what. Supabase grants new functions to everyone by default;
-- take that back, then grant each one explicitly.

revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;

grant execute on function
  public.create_household(text, text),
  public.approve_completion(uuid, integer),
  public.deny_completion(uuid),
  public.approve_all(uuid, jsonb),
  public.undo_entry(uuid),
  public.recall_completion(uuid),
  public.award_bonus(uuid, integer, text, text),
  public.redeem_goal(uuid),
  public.create_pairing_code(uuid),
  public.pair_device(text, text, text),
  public.set_kid_pin(uuid, text),
  public.kids_with_pin(uuid),
  public.verify_kid_pin(uuid, text),
  public.create_invite(uuid),
  public.accept_invite(text),
  public.use_ticket(uuid, text)
to authenticated;

grant execute on function public.grant_streak_reward(uuid, uuid, date) to service_role;

-- The private helpers: only the ones row-level security calls are callable.
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_parent(uuid), private.is_owner(uuid),
  private.device_household(), private.in_household(uuid) to authenticated;

-- Signed-out: still nothing (covers the new goal_progress view).
revoke all on all tables in schema public from anon;
