-- An approved completion that was taken back (its points reversed). Kept for
-- the history; the task can be done again in the same period. (Its own
-- migration: a new enum value can't be used in the transaction that adds it.)
alter type public.completion_status add value if not exists 'undone';
