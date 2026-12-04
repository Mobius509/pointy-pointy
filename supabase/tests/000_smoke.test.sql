-- Database tests (pgTAP), run by `supabase test db` locally and in CI.
-- Phase 1 adds the real ones: row-level security keeping families apart.
begin;
select plan(1);
select has_schema('public');
select * from finish();
rollback;
