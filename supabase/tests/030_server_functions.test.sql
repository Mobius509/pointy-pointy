-- Server functions: approvals, undo, bonuses, goals, pairing, PINs,
-- invites, streak rewards and tickets — and who may call each.
begin;
select no_plan();

-- Families A and B (as in 010), plus a not-yet-paired anonymous device.
insert into auth.users (id, email, is_anonymous) values
  ('a0000000-0000-0000-0000-00000000000a', 'parent-a@example.test', false),
  ('b0000000-0000-0000-0000-00000000000b', 'parent-b@example.test', false),
  ('c0000000-0000-0000-0000-00000000000c', 'co-parent@example.test', false),
  ('d0000000-0000-0000-0000-00000000000d', null, true),
  ('f0000000-0000-0000-0000-00000000000f', null, true);
insert into public.households (id, name, timezone) values
  ('11111111-1111-1111-1111-111111111111', 'Family A', 'America/New_York'),
  ('22222222-2222-2222-2222-222222222222', 'Family B', 'Europe/London');
insert into public.household_members (household_id, user_id, role) values
  ('11111111-1111-1111-1111-111111111111', 'a0000000-0000-0000-0000-00000000000a', 'owner'),
  ('22222222-2222-2222-2222-222222222222', 'b0000000-0000-0000-0000-00000000000b', 'owner');
insert into public.kids (id, household_id, name) values
  ('aaaa0000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Ava'),
  ('bbbb0000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'Ben');
insert into public.kid_devices (household_id, user_id, platform) values
  ('11111111-1111-1111-1111-111111111111', 'd0000000-0000-0000-0000-00000000000d', 'ios');
insert into public.tasks (id, household_id, name, points, frequency) values
  ('aaaa1111-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Make bed', 5, 'daily'),
  ('aaaa1111-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Homework', 10, 'daily');
insert into public.streaks (id, household_id, name, days_required, bonus_points, four_in_a_row_points) values
  ('5555aaaa-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Mornings', 5, 20, 50);

set local role authenticated;

-- ---------------------------------------------------------------------------
-- The device marks two tasks done and suggests something extra.
set local request.jwt.claims to '{"sub":"d0000000-0000-0000-0000-00000000000d","role":"authenticated","is_anonymous":true}';
insert into public.completions (household_id, kid_id, task_id, kind, name, completed_on, submitted_by) values
  ('11111111-1111-1111-1111-111111111111', 'aaaa0000-0000-0000-0000-000000000001', 'aaaa1111-0000-0000-0000-000000000001', 'task', 'x', current_date, 'd0000000-0000-0000-0000-00000000000d'),
  ('11111111-1111-1111-1111-111111111111', 'aaaa0000-0000-0000-0000-000000000001', 'aaaa1111-0000-0000-0000-000000000002', 'task', 'x', current_date, 'd0000000-0000-0000-0000-00000000000d');
insert into public.completions (household_id, kid_id, kind, name, completed_on, submitted_by) values
  ('11111111-1111-1111-1111-111111111111', 'aaaa0000-0000-0000-0000-000000000001', 'proposal', 'Did the laundry', current_date, 'd0000000-0000-0000-0000-00000000000d');

select throws_ok(
  $$select public.approve_completion((select id from public.completions where name = 'Make bed'))$$,
  'P0002', null, 'a kid device can''t approve');
select throws_ok(
  $$select public.award_bonus('aaaa0000-0000-0000-0000-000000000001', 50, 'Free points')$$,
  '42501', null, 'a kid device can''t award a bonus');

-- ---------------------------------------------------------------------------
-- Parent B can't touch family A.
set local request.jwt.claims to '{"sub":"b0000000-0000-0000-0000-00000000000b","role":"authenticated","is_anonymous":false}';
select throws_ok(
  $$select public.approve_completion('00000000-0000-0000-0000-000000000000'::uuid)$$,
  'P0002', null, 'approving something that isn''t there');
select throws_ok(
  $$select public.award_bonus('aaaa0000-0000-0000-0000-000000000001', 50, 'Other family')$$,
  '42501', null, 'parent B can''t give family A''s kid points');
select throws_ok(
  $$select public.set_kid_pin('aaaa0000-0000-0000-0000-000000000001', '1234')$$,
  '42501', null, 'parent B can''t set family A''s kid''s PIN');
select throws_ok(
  $$select public.create_pairing_code('11111111-1111-1111-1111-111111111111')$$,
  '42501', null, 'parent B can''t make pairing codes for family A');

-- ---------------------------------------------------------------------------
-- Parent A approves, denies, undoes, awards.
set local request.jwt.claims to '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated","is_anonymous":false}';

select is(
  (select amount from public.approve_completion((select id from public.completions where name = 'Make bed'))),
  5, 'approving a task adds its points');
select throws_ok(
  $$select public.approve_completion((select id from public.completions where name = 'Make bed'))$$,
  '55000', null, 'it can''t be approved twice');
select throws_ok(
  $$select public.approve_completion((select id from public.completions where name = 'Did the laundry'))$$,
  '22023', null, 'a suggestion needs points');
select is(
  (select amount from public.approve_completion((select id from public.completions where name = 'Did the laundry'), 7)),
  7, 'a suggestion is worth what the parent says');
select is(
  (select status::text from public.deny_completion((select id from public.completions where name = 'Homework'))),
  'denied', 'a parent can deny');
select results_eq('select balance from public.kid_balances where kid_id = ''aaaa0000-0000-0000-0000-000000000001''', array[12], 'balance: 5 + 7');

select lives_ok(
  $$select public.undo_entry((select id from public.point_entries where label = 'Did the laundry'))$$,
  'a parent can undo points');
select throws_ok(
  $$select public.undo_entry((select id from public.point_entries where label = 'Did the laundry'))$$,
  '55000', null, '…only once');
select throws_ok(
  $$select public.undo_entry((select id from public.point_entries where kind = 'reversal'))$$,
  '55000', null, 'an undo can''t be undone');
select results_eq('select balance from public.kid_balances where kid_id = ''aaaa0000-0000-0000-0000-000000000001''', array[5], 'balance after the undo: 5');
select is((select status::text from public.completions where name = 'Did the laundry'), 'undone', 'the undone suggestion is marked undone');

select is((select amount from public.award_bonus('aaaa0000-0000-0000-0000-000000000001', 3, ' Helped Grandma ')), 3, 'a parent can award a bonus');
select is((select label from public.point_entries where kind = 'bonus'), 'Helped Grandma', '…with its label tidied');
select throws_ok(
  $$select public.award_bonus('aaaa0000-0000-0000-0000-000000000001', 0, 'Nothing')$$,
  '22023', null, 'a bonus is at least 1 point');

-- Goals count the points earned while they run; redeeming finishes them.
insert into public.goals (id, household_id, kid_id, name, target_points)
values ('60a10000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'aaaa0000-0000-0000-0000-000000000001', 'Bike', 100);
select is((select points from public.goal_progress where goal_id = '60a10000-0000-0000-0000-000000000001'), 8, 'goal progress: points while it runs');
select is((select status::text from public.redeem_goal('60a10000-0000-0000-0000-000000000001')), 'redeemed', 'a parent can redeem a goal');
select throws_ok(
  $$select public.redeem_goal('60a10000-0000-0000-0000-000000000001')$$,
  '55000', null, '…once');

-- ---------------------------------------------------------------------------
-- The device takes back today's approved task; then can do it again.
set local request.jwt.claims to '{"sub":"d0000000-0000-0000-0000-00000000000d","role":"authenticated","is_anonymous":true}';
select is(
  (select status::text from public.recall_completion((select id from public.completions where name = 'Make bed' and status = 'approved'))),
  'undone', 'a kid can take back today''s approved task');
select results_eq('select balance from public.kid_balances where kid_id = ''aaaa0000-0000-0000-0000-000000000001''', array[3], '…and its points come off');
select lives_ok(
  $$insert into public.completions (household_id, kid_id, task_id, kind, name, completed_on, submitted_by)
    values ('11111111-1111-1111-1111-111111111111', 'aaaa0000-0000-0000-0000-000000000001', 'aaaa1111-0000-0000-0000-000000000001', 'task', 'x', current_date, 'd0000000-0000-0000-0000-00000000000d')$$,
  '…and mark it done again');

-- ---------------------------------------------------------------------------
-- Approve all: tasks, and suggestions given points.
set local request.jwt.claims to '{"sub":"d0000000-0000-0000-0000-00000000000d","role":"authenticated","is_anonymous":true}';
insert into public.completions (household_id, kid_id, kind, name, completed_on, submitted_by) values
  ('11111111-1111-1111-1111-111111111111', 'aaaa0000-0000-0000-0000-000000000001', 'proposal', 'Fed the dog', current_date, 'd0000000-0000-0000-0000-00000000000d'),
  ('11111111-1111-1111-1111-111111111111', 'aaaa0000-0000-0000-0000-000000000001', 'proposal', 'Tidied up', current_date, 'd0000000-0000-0000-0000-00000000000d');
set local request.jwt.claims to '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated","is_anonymous":false}';
select is(
  public.approve_all('aaaa0000-0000-0000-0000-000000000001',
    jsonb_build_object((select id from public.completions where name = 'Fed the dog')::text, 4)),
  2, 'approve all: the task and the suggestion with points');
select is((select status::text from public.completions where name = 'Tidied up'), 'pending', '…a suggestion without points waits');

-- ---------------------------------------------------------------------------
-- PINs
select lives_ok($$select public.set_kid_pin('aaaa0000-0000-0000-0000-000000000001', '2468')$$, 'a parent sets a PIN');
select throws_ok($$select public.set_kid_pin('aaaa0000-0000-0000-0000-000000000001', '12ab')$$, '22023', null, 'a PIN is 4–8 digits');
select results_eq($$select * from public.kids_with_pin('11111111-1111-1111-1111-111111111111')$$, array['aaaa0000-0000-0000-0000-000000000001'::uuid], 'parents can see who has a PIN');

set local request.jwt.claims to '{"sub":"d0000000-0000-0000-0000-00000000000d","role":"authenticated","is_anonymous":true}';
select is(public.verify_kid_pin('aaaa0000-0000-0000-0000-000000000001', '2468'), true, 'the right PIN works');
select is(public.verify_kid_pin('aaaa0000-0000-0000-0000-000000000001', '0000'), false, 'a wrong PIN doesn''t');
select public.verify_kid_pin('aaaa0000-0000-0000-0000-000000000001', '0000') from generate_series(1, 4);
select throws_ok(
  $$select public.verify_kid_pin('aaaa0000-0000-0000-0000-000000000001', '2468')$$,
  'P0003', null, 'five wrong tries lock it, even for the right PIN');
select throws_ok(
  $$select public.verify_kid_pin('bbbb0000-0000-0000-0000-000000000001', '1234')$$,
  'P0002', null, 'a device can''t try another family''s kid''s PIN');

-- ---------------------------------------------------------------------------
-- Pairing a new device
set local request.jwt.claims to '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated","is_anonymous":false}';
create temporary table pairing on commit drop as
  select code from public.create_pairing_code('11111111-1111-1111-1111-111111111111');
grant select on pairing to authenticated;
select is((select char_length(code) from pairing), 8, 'a pairing code is 8 characters');
select throws_ok($$select public.pair_device((select code from pairing), 'ios')$$, '42501', null, 'a parent''s own sign-in can''t be paired as a kid device');

set local request.jwt.claims to '{"sub":"f0000000-0000-0000-0000-00000000000f","role":"authenticated","is_anonymous":true}';
select is((select count(*)::int from public.households), 0, 'before pairing, the new device sees nothing');
select throws_ok($$select public.pair_device('WRONGCOD', 'ios')$$, 'P0002', null, 'a wrong code doesn''t pair');
select lives_ok($$select public.pair_device(lower((select code from pairing)), 'ios', 'Ava''s iPad')$$, 'the right code pairs (any case)');
select results_eq('select name from public.households', array['Family A'], 'after pairing, it sees its family');
select throws_ok($$select public.pair_device((select code from pairing), 'ios')$$, 'P0002', null, 'a code works once');

-- ---------------------------------------------------------------------------
-- Co-parent invites
set local request.jwt.claims to '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated","is_anonymous":false}';
create temporary table invite on commit drop as
  select code from public.create_invite('11111111-1111-1111-1111-111111111111');
grant select on invite to authenticated;

set local request.jwt.claims to '{"sub":"f0000000-0000-0000-0000-00000000000f","role":"authenticated","is_anonymous":true}';
select throws_ok($$select public.accept_invite((select code from invite))$$, '42501', null, 'a kid device can''t accept a parent invite');

set local request.jwt.claims to '{"sub":"c0000000-0000-0000-0000-00000000000c","role":"authenticated","is_anonymous":false}';
select is(public.accept_invite((select code from invite)), '11111111-1111-1111-1111-111111111111'::uuid, 'an invite makes you a parent in the family');
select results_eq('select name from public.kids', array['Ava'], 'the new parent sees the family''s kids');
select throws_ok($$select public.accept_invite((select code from invite))$$, 'P0002', null, 'an invite works once');

-- ---------------------------------------------------------------------------
-- Streak rewards: the server only.
select throws_ok(
  $$select public.grant_streak_reward('5555aaaa-0000-0000-0000-000000000001', 'aaaa0000-0000-0000-0000-000000000001', current_date)$$,
  '42501', null, 'a parent can''t grant a streak reward');
reset role;
set local role service_role;
select lives_ok(
  $$select public.grant_streak_reward('5555aaaa-0000-0000-0000-000000000001', 'aaaa0000-0000-0000-0000-000000000001', current_date)$$,
  'the server grants a reward');
select lives_ok(
  $$select public.grant_streak_reward('5555aaaa-0000-0000-0000-000000000001', 'aaaa0000-0000-0000-0000-000000000001', current_date)$$,
  '…and granting it again is harmless');
select is((select count(*)::int from public.streak_rewards), 1, 'one reward');
select is((select count(*)::int from public.arcade_tickets), 1, 'one ticket');
select is((select sum(amount)::int from public.point_entries where kind = 'streak_reward'), 20, 'the streak''s bonus points, once');
select lives_ok(
  $$select public.grant_streak_reward('5555aaaa-0000-0000-0000-000000000001', 'aaaa0000-0000-0000-0000-000000000001', current_date - 5, 3)$$,
  'a 3rd reward in a row');
select is((select sum(amount)::int from public.point_entries where kind = 'streak_reward'), 40, '…gets the usual points only');
select lives_ok(
  $$select public.grant_streak_reward('5555aaaa-0000-0000-0000-000000000001', 'aaaa0000-0000-0000-0000-000000000001', current_date - 10, 4)$$,
  'a 4th reward in a row');
select is((select sum(amount)::int from public.point_entries where kind = 'streak_reward'), 110, '…adds the 4-in-a-row bonus');
select is((select count(*)::int from public.arcade_tickets), 3, 'the bonus is points only — one ticket per reward');

reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"d0000000-0000-0000-0000-00000000000d","role":"authenticated","is_anonymous":true}';
select is((select game from public.use_ticket('aaaa0000-0000-0000-0000-000000000001', 'worm')), 'worm', 'a kid uses a ticket to play');
select lives_ok($$select public.use_ticket('aaaa0000-0000-0000-0000-000000000001', 'worm')$$, 'a second ticket');
select lives_ok($$select public.use_ticket('aaaa0000-0000-0000-0000-000000000001', 'worm')$$, 'a third ticket');
select throws_ok($$select public.use_ticket('aaaa0000-0000-0000-0000-000000000001', 'worm')$$, 'P0002', null, '…and then has none left');

-- Scores: one per used ticket, for that ticket's game.
select throws_ok(
  $$insert into public.game_scores (household_id, game, score, kid_id) values ('11111111-1111-1111-1111-111111111111', 'worm', 99, 'aaaa0000-0000-0000-0000-000000000001')$$,
  '42501', null, 'a kid''s score needs a ticket');
select lives_ok(
  $$insert into public.game_scores (household_id, game, score, kid_id, ticket_id)
    values ('11111111-1111-1111-1111-111111111111', 'worm', 12, 'aaaa0000-0000-0000-0000-000000000001',
            (select id from public.arcade_tickets where game = 'worm' order by used_at limit 1))$$,
  'a kid posts the score from a ticket they used');
select throws_ok(
  $$insert into public.game_scores (household_id, game, score, kid_id, ticket_id)
    values ('11111111-1111-1111-1111-111111111111', 'worm', 13, 'aaaa0000-0000-0000-0000-000000000001',
            (select id from public.arcade_tickets where game = 'worm' order by used_at limit 1))$$,
  '23505', null, '…once');
select throws_ok(
  $$insert into public.game_scores (household_id, game, score, kid_id, ticket_id)
    values ('11111111-1111-1111-1111-111111111111', 'pong', 13, 'aaaa0000-0000-0000-0000-000000000001',
            (select id from public.arcade_tickets where game = 'worm' order by used_at desc limit 1))$$,
  '42501', null, '…and only for the game the ticket was used on');

-- ---------------------------------------------------------------------------
-- Push: the device registers for Ava's reminders; family B can't.
set local request.jwt.claims to '{"sub":"d0000000-0000-0000-0000-00000000000d","role":"authenticated","is_anonymous":true}';
select is(
  (select kid_id from public.register_push('11111111-1111-1111-1111-111111111111', 'web', 'https://push.example/1', '{"p256dh":"x","auth":"y"}', 'aaaa0000-0000-0000-0000-000000000001')),
  'aaaa0000-0000-0000-0000-000000000001'::uuid, 'a kid device registers for a kid''s reminders');
select throws_ok(
  $$select public.register_push('11111111-1111-1111-1111-111111111111', 'web', 'https://push.example/2', null, 'bbbb0000-0000-0000-0000-000000000001')$$,
  '22023', null, '…only for a kid in its family');
set local request.jwt.claims to '{"sub":"b0000000-0000-0000-0000-00000000000b","role":"authenticated","is_anonymous":false}';
select throws_ok(
  $$select public.register_push('11111111-1111-1111-1111-111111111111', 'web', 'https://push.example/3')$$,
  '42501', null, 'parent B can''t register in family A');
select lives_ok(
  $$select public.register_push('22222222-2222-2222-2222-222222222222', 'web', 'https://push.example/1')$$,
  'the same browser, signed in as someone else, moves to them');
select is((select count(*)::int from public.push_subscriptions where endpoint = 'https://push.example/1'), 1, '…one row per endpoint');

-- ---------------------------------------------------------------------------
-- Celebrations: the device marks Ava's as seen; family B can't.
set local request.jwt.claims to '{"sub":"d0000000-0000-0000-0000-00000000000d","role":"authenticated","is_anonymous":true}';
select lives_ok($$select public.mark_celebrated('aaaa0000-0000-0000-0000-000000000001', now() + interval '1 day')$$, 'the kid''s device marks the celebration seen');
select ok((select celebrated_through <= now() from public.kids where id = 'aaaa0000-0000-0000-0000-000000000001'), '…never past now');
set local request.jwt.claims to '{"sub":"b0000000-0000-0000-0000-00000000000b","role":"authenticated","is_anonymous":false}';
select throws_ok($$select public.mark_celebrated('aaaa0000-0000-0000-0000-000000000001', now())$$, 'P0002', null, 'parent B can''t touch family A''s kid');

-- ---------------------------------------------------------------------------
-- Signed out: no functions, no progress.
reset role;
set local role anon;
select throws_ok($$select public.create_household('Anon', 'UTC')$$, '42501', null, 'signed out can''t call functions');
select throws_ok($$select * from public.goal_progress$$, '42501', null, 'signed out can''t read goal progress');

reset role;
select * from finish();
rollback;
