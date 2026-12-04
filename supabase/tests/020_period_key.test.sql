-- The database's task periods match the app's (src/lib/time.test.ts).
begin;
select no_plan();

select is(private.period_key('daily', 'America/New_York', '2027-01-01T02:00:00Z'), 'D-2026-12-31', 'daily uses the family''s local date');
select is(private.period_key('monthly', 'America/New_York', '2027-01-01T02:00:00Z'), 'M-2026-12', 'monthly');
select is(private.period_key('yearly', 'America/New_York', '2027-01-01T02:00:00Z'), 'Y-2026', 'yearly');
select is(private.period_key('weekly', 'America/New_York', '2026-12-06T17:00:00Z'), 'W-2026-49', 'Sunday ends a week');
select is(private.period_key('weekly', 'America/New_York', '2026-12-07T17:00:00Z'), 'W-2026-50', 'Monday starts one');
select is(private.period_key('weekly', 'America/New_York', '2026-12-31T17:00:00Z'), 'W-2026-53', 'ISO week 53');
select is(private.period_key('weekly', 'America/New_York', '2027-01-04T17:00:00Z'), 'W-2027-01', 'ISO week 1');
select is(
  private.period_key('biweekly', 'America/New_York', '2026-01-12T17:00:00Z'),
  private.period_key('biweekly', 'America/New_York', '2026-01-19T17:00:00Z'), 'biweekly pairs weeks 3 and 4');
select isnt(
  private.period_key('biweekly', 'America/New_York', '2026-01-05T17:00:00Z'),
  private.period_key('biweekly', 'America/New_York', '2026-01-12T17:00:00Z'), 'weeks 2 and 3 are different pairs');

select * from finish();
rollback;
