-- "4 in a row": a streak's bonus for four rewards in a row without a break
-- (four weeks, for a reward every 7 days). Points only — no extra ticket.
-- The server works out where a reward falls in the run (domain code) and
-- passes it in; the database adds the bonus on every 4th.

alter table public.streaks
  add column four_in_a_row_points integer not null default 0
    check (four_in_a_row_points between 0 and 5000);

drop function public.grant_streak_reward(uuid, uuid, date);

create function public.grant_streak_reward(streak_id uuid, kid_id uuid, reached_on date, in_a_row integer default null)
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
  if s.four_in_a_row_points > 0 and coalesce(grant_streak_reward.in_a_row, 0) > 0
     and grant_streak_reward.in_a_row % 4 = 0 then
    insert into public.point_entries (household_id, kid_id, amount, kind, label)
    values (s.household_id, grant_streak_reward.kid_id, s.four_in_a_row_points, 'streak_reward',
            left('🔥 ' || s.name || ' — 4 in a row!', 120));
  end if;
  insert into public.arcade_tickets (household_id, kid_id, streak_reward_id) values (s.household_id, grant_streak_reward.kid_id, r.id);
  insert into public.audit_log (household_id, action, subject_type, subject_id, data)
  values (s.household_id, 'streak.reward', 'streak', s.id,
          jsonb_build_object('kid_id', grant_streak_reward.kid_id, 'reached_on', grant_streak_reward.reached_on,
                             'in_a_row', grant_streak_reward.in_a_row));
  return r;
end $$;

revoke execute on function public.grant_streak_reward(uuid, uuid, date, integer) from public, anon, authenticated;
grant execute on function public.grant_streak_reward(uuid, uuid, date, integer) to service_role;
