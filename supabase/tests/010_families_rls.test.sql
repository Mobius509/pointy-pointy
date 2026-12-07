-- Row-level security: one family can never see or change another's data,
-- and a kid device can only do kid things.
begin;
select no_plan();

-- ---------------------------------------------------------------------------
-- Two families. A: parent A, kid Ava, a paired device, a revoked device.
-- B: parent B, kid Ben. Plus a signed-in stranger in no family.
insert into auth.users (id, email, is_anonymous) values
  ('a0000000-0000-0000-0000-00000000000a', 'parent-a@example.test', false),
  ('b0000000-0000-0000-0000-00000000000b', 'parent-b@example.test', false),
  ('c0000000-0000-0000-0000-00000000000c', 'stranger@example.test', false),
  ('d0000000-0000-0000-0000-00000000000d', null, true),  -- A's kid device
  ('e0000000-0000-0000-0000-00000000000e', null, true);  -- A's revoked device

-- Profiles from sign-up: our form sends display_name and terms_accepted;
-- Google / Apple send full_name or name.
insert into auth.users (id, email, is_anonymous, raw_user_meta_data) values
  ('f0000000-0000-0000-0000-00000000000f', 'form@example.test', false, '{"display_name": "Fran", "terms_accepted": true}'),
  ('f1000000-0000-0000-0000-00000000000f', 'google@example.test', false, '{"full_name": "Gus Google", "name": "Gus"}'),
  ('f2000000-0000-0000-0000-00000000000f', 'apple@example.test', false, '{}');
select is((select display_name from public.profiles where id = 'f0000000-0000-0000-0000-00000000000f'), 'Fran', 'sign-up form: name from display_name');
select isnt((select terms_accepted_at from public.profiles where id = 'f0000000-0000-0000-0000-00000000000f'), null, 'sign-up form: terms accepted');
select is((select display_name from public.profiles where id = 'f1000000-0000-0000-0000-00000000000f'), 'Gus Google', 'Google: name from full_name');
select is((select terms_accepted_at from public.profiles where id = 'f1000000-0000-0000-0000-00000000000f'), null, 'Google: terms not yet accepted');
select is((select display_name from public.profiles where id = 'f2000000-0000-0000-0000-00000000000f'), null, 'Apple without a name: no name');

insert into public.households (id, name, timezone) values
  ('11111111-1111-1111-1111-111111111111', 'Family A', 'America/New_York'),
  ('22222222-2222-2222-2222-222222222222', 'Family B', 'Europe/London');
insert into public.household_members (household_id, user_id, role) values
  ('11111111-1111-1111-1111-111111111111', 'a0000000-0000-0000-0000-00000000000a', 'owner'),
  ('22222222-2222-2222-2222-222222222222', 'b0000000-0000-0000-0000-00000000000b', 'owner');
insert into public.kids (id, household_id, name) values
  ('aaaa0000-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Ava'),
  ('bbbb0000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'Ben');
insert into private.kid_pins (kid_id, pin_hash) values ('aaaa0000-0000-0000-0000-000000000001', 'hash');
insert into public.kid_devices (household_id, user_id, platform, revoked_at) values
  ('11111111-1111-1111-1111-111111111111', 'd0000000-0000-0000-0000-00000000000d', 'ios', null),
  ('11111111-1111-1111-1111-111111111111', 'e0000000-0000-0000-0000-00000000000e', 'web', now());
insert into public.tasks (id, household_id, name, points, frequency) values
  ('aaaa1111-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Make bed', 5, 'daily'),
  ('aaaa1111-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Old task', 5, 'daily'),
  ('bbbb1111-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'Feed cat', 3, 'daily');
update public.tasks set active = false where id = 'aaaa1111-0000-0000-0000-000000000002';
insert into public.point_entries (household_id, kid_id, amount, kind, label) values
  ('11111111-1111-1111-1111-111111111111', 'aaaa0000-0000-0000-0000-000000000001', 10, 'bonus', 'Helped out'),
  ('22222222-2222-2222-2222-222222222222', 'bbbb0000-0000-0000-0000-000000000001', 7, 'bonus', 'Helped out');

-- Every table has row-level security, and every family got a free plan.
select is(
  (select count(*)::int from pg_tables where schemaname = 'public' and not rowsecurity), 0,
  'every public table has row-level security');
select is((select count(*)::int from public.entitlements where plan = 'free'), 2, 'new families start on the free plan');

-- ---------------------------------------------------------------------------
-- Parent A
set local role authenticated;
set local request.jwt.claims to '{"sub":"a0000000-0000-0000-0000-00000000000a","role":"authenticated","is_anonymous":false}';

select results_eq('select name from public.households', array['Family A'], 'parent A sees only family A');
select results_eq('select name from public.kids', array['Ava'], 'parent A sees only their kids');
select is((select count(*)::int from public.tasks where household_id = '22222222-2222-2222-2222-222222222222'), 0, 'parent A sees none of family B''s tasks');
select results_eq('select balance from public.kid_balances', array[10], 'parent A sees only their kids'' balances');
select is((select count(*)::int from public.entitlements), 1, 'parent A sees only their plan');

select lives_ok(
  $$insert into public.tasks (household_id, name, points) values ('11111111-1111-1111-1111-111111111111', 'Brush teeth', 2)$$,
  'parent A can add a task to family A');
select throws_ok(
  $$insert into public.tasks (household_id, name, points) values ('22222222-2222-2222-2222-222222222222', 'Sneaky', 2)$$,
  '42501', null, 'parent A cannot add a task to family B');
select is_empty(
  $$update public.households set name = 'Hacked' where id = '22222222-2222-2222-2222-222222222222' returning 1$$,
  'parent A cannot rename family B');
select is_empty(
  $$delete from public.kids where id = 'bbbb0000-0000-0000-0000-000000000001' returning 1$$,
  'parent A cannot remove family B''s kid');
select throws_ok(
  $$insert into public.goals (household_id, kid_id, name, target_points) values ('11111111-1111-1111-1111-111111111111', 'bbbb0000-0000-0000-0000-000000000001', 'Mixed up', 100)$$,
  '23503', null, 'a goal can''t mix family A with family B''s kid');
select throws_ok(
  $$insert into public.point_entries (household_id, kid_id, amount, kind, label) values ('11111111-1111-1111-1111-111111111111', 'aaaa0000-0000-0000-0000-000000000001', 1000, 'bonus', 'Free points')$$,
  '42501', null, 'parents can''t write the ledger directly (server functions only)');
select throws_ok('select * from private.kid_pins', '42501', null, 'parents can''t read kid PINs');
select throws_ok(
  $$update public.entitlements set plan = 'plus'$$,
  '42501', null, 'parents can''t give themselves the paid plan');

select throws_ok($$select public.create_household('Second family', 'America/Chicago')$$, '22023', null,
  'a parent who hasn''t accepted the terms can''t start a family');
select lives_ok($$select public.create_household('Second family', 'America/Chicago', true)$$, 'accepting the terms, a parent can create another family');
select isnt((select terms_accepted_at from public.profiles where id = 'a0000000-0000-0000-0000-00000000000a'), null, '…which records the consent');
select lives_ok($$select public.create_household('Third family', 'UTC')$$, '…and isn''t asked again');
select is(
  (select role::text from public.household_members m join public.households h on h.id = m.household_id where h.name = 'Second family'),
  'owner', '…and is its owner');
select throws_ok($$select public.create_household('Nowhere', 'Mars/Olympus')$$, '22023', null, 'an unknown timezone is refused');

-- ---------------------------------------------------------------------------
-- Parent B
set local request.jwt.claims to '{"sub":"b0000000-0000-0000-0000-00000000000b","role":"authenticated","is_anonymous":false}';
select results_eq('select name from public.households', array['Family B'], 'parent B sees only family B');
select is((select count(*)::int from public.profiles where id = 'a0000000-0000-0000-0000-00000000000a'), 0, 'parent B can''t see parent A''s profile');

-- ---------------------------------------------------------------------------
-- A's kid device
set local request.jwt.claims to '{"sub":"d0000000-0000-0000-0000-00000000000d","role":"authenticated","is_anonymous":true}';
select results_eq('select name from public.households', array['Family A'], 'the device sees its family');
select is((select count(*)::int from public.tasks where household_id = '22222222-2222-2222-2222-222222222222'), 0, 'the device sees none of family B''s tasks');
select is((select count(*)::int from public.household_members), 0, 'the device can''t list the parents');

select lives_ok(
  $$insert into public.completions (household_id, kid_id, task_id, kind, name, points, period_key, completed_on, submitted_by)
    values ('11111111-1111-1111-1111-111111111111', 'aaaa0000-0000-0000-0000-000000000001', 'aaaa1111-0000-0000-0000-000000000001',
            'task', 'Made bed x100', 999, 'D-2000-01-01', '2000-01-01', 'd0000000-0000-0000-0000-00000000000d')$$,
  'the device can mark a task done');
select results_eq(
  $$select name, points, period_key like 'D-%' and period_key <> 'D-2000-01-01', completed_on <> '2000-01-01', status::text from public.completions$$,
  $$values ('Make bed'::text, 5, true, true, 'pending'::text)$$,
  'the database sets the name, points, period and day from the task — not the device');
select throws_ok(
  $$insert into public.completions (household_id, kid_id, task_id, kind, name, completed_on, submitted_by)
    values ('11111111-1111-1111-1111-111111111111', 'aaaa0000-0000-0000-0000-000000000001', 'aaaa1111-0000-0000-0000-000000000001',
            'task', 'Again', current_date, 'd0000000-0000-0000-0000-00000000000d')$$,
  '23505', null, 'a task counts once per period');
select throws_ok(
  $$insert into public.completions (household_id, kid_id, task_id, kind, name, completed_on, submitted_by)
    values ('11111111-1111-1111-1111-111111111111', 'aaaa0000-0000-0000-0000-000000000001', 'aaaa1111-0000-0000-0000-000000000002',
            'task', 'Old', current_date, 'd0000000-0000-0000-0000-00000000000d')$$,
  '23503', null, 'a paused task can''t be marked done');
select throws_ok(
  $$insert into public.completions (household_id, kid_id, kind, name, completed_on, status, decided_at, submitted_by)
    values ('11111111-1111-1111-1111-111111111111', 'aaaa0000-0000-0000-0000-000000000001', 'proposal', 'Self-approved', current_date,
            'approved', now(), 'd0000000-0000-0000-0000-00000000000d')$$,
  '42501', null, 'the device can''t approve its own');
select throws_ok(
  $$insert into public.completions (household_id, kid_id, kind, name, completed_on, submitted_by)
    values ('22222222-2222-2222-2222-222222222222', 'bbbb0000-0000-0000-0000-000000000001', 'proposal', 'Other family', current_date,
            'd0000000-0000-0000-0000-00000000000d')$$,
  '42501', null, 'the device can''t submit for family B');
select throws_ok(
  $$insert into public.tasks (household_id, name, points) values ('11111111-1111-1111-1111-111111111111', 'Free candy', 1000)$$,
  '42501', null, 'the device can''t add tasks');
select is_empty(
  $$update public.kids set name = 'Renamed' returning 1$$,
  'the device can''t edit kids');
select throws_ok($$select public.create_household('Kid family', 'UTC')$$, '42501', null, 'a kid device can''t create a family');
select throws_ok(
  $$insert into public.game_scores (household_id, game, score, kid_id, initials) values ('11111111-1111-1111-1111-111111111111', 'worm', 21, 'aaaa0000-0000-0000-0000-000000000001', 'AV')$$,
  '42501', null, 'the device can''t post a score without a ticket (030 posts one with)');

-- ---------------------------------------------------------------------------
-- A revoked device, a stranger, and nobody signed in
set local request.jwt.claims to '{"sub":"e0000000-0000-0000-0000-00000000000e","role":"authenticated","is_anonymous":true}';
select is((select count(*)::int from public.households), 0, 'a revoked device sees nothing');
select is((select count(*)::int from public.kids), 0, '…not even the kids');

set local request.jwt.claims to '{"sub":"c0000000-0000-0000-0000-00000000000c","role":"authenticated","is_anonymous":false}';
select is((select count(*)::int from public.households), 0, 'a stranger sees no families');
select is((select count(*)::int from public.point_entries), 0, 'a stranger sees no points');

reset role;
set local role anon;
select throws_ok('select * from public.kids', '42501', null, 'signed out: no access at all');

reset role;
select * from finish();
rollback;
