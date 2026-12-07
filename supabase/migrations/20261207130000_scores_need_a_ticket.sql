-- A kid's score comes from a game they spent a ticket on: one score per
-- ticket, for the game the ticket was used on. (A parent's own scores need
-- no ticket.) Stops scores being posted without playing.

alter table public.game_scores
  add column ticket_id uuid unique references public.arcade_tickets (id) on delete set null;

drop policy "scores: post" on public.game_scores;
create policy "scores: post" on public.game_scores for insert to authenticated
  with check (
    (
      kid_id is not null
      and private.device_household() = household_id
      and exists (
        select 1 from public.arcade_tickets t
        where t.id = game_scores.ticket_id
          and t.kid_id = game_scores.kid_id
          and t.game = game_scores.game
          and t.used_at is not null
      )
    )
    or (user_id = (select auth.uid()) and private.is_parent(household_id))
  );
