-- Celebrations: points a kid earned since their last celebration play on
-- their device next time they open it. celebrated_through marks how far
-- they've seen; kids already here start from now (no backlog).

alter table public.kids add column celebrated_through timestamptz not null default now();

-- The kid's device (or a parent) moves it on after the celebration plays.
-- Never backwards, never past now.
create function public.mark_celebrated(kid_id uuid, through timestamptz)
returns void
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  hid uuid;
begin
  select household_id into hid from public.kids where id = mark_celebrated.kid_id;
  if hid is null or not private.in_household(hid) then
    raise exception 'Not found' using errcode = 'P0002';
  end if;
  update public.kids
    set celebrated_through = greatest(celebrated_through, least(mark_celebrated.through, now()))
    where id = mark_celebrated.kid_id;
end $$;
revoke execute on function public.mark_celebrated(uuid, timestamptz) from public, anon;
grant execute on function public.mark_celebrated(uuid, timestamptz) to authenticated;
