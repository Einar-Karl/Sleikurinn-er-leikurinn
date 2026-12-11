-- Daily-challenge leaderboard. Run once in the SQL editor of a DEDICATED Supabase project
-- (the same project used for online rooms is fine). Then fill js/net-config.js.
-- Anyone may read; anyone may add ONE score per nickname/game/day for today (UTC ±1 day).
-- Honest limit: scores are sent by the browser, so a determined cheater can post fake numbers.
-- Good enough for a friendly leaderboard; add a server-side check before offering prizes.
create table if not exists public.daily_scores (
  id         bigint generated always as identity primary key,
  day        date    not null,
  game       text    not null check (char_length(game) between 1 and 20),
  nick       text    not null check (char_length(nick) between 1 and 16),
  score      numeric not null check (score >= 0 and score <= 1000000000),
  created_at timestamptz not null default now(),
  unique (day, game, nick)
);
create index if not exists daily_scores_rank on public.daily_scores (day, game, score);
alter table public.daily_scores enable row level security;
create policy "anyone can read scores" on public.daily_scores for select using (true);
create policy "anyone can add a score for today" on public.daily_scores for insert
  with check (day between (now() at time zone 'utc')::date - 1 and (now() at time zone 'utc')::date + 1);
