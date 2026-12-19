create table if not exists public.leaderboard_scores (
  day date not null,
  version text not null,
  player_id text not null,
  name text not null check (char_length(name) between 1 and 24),
  wiki_name text not null,
  clicks integer not null check (clicks >= 0),
  elapsed_ms integer not null check (elapsed_ms >= 0),
  score integer not null check (score >= 0),
  created_at timestamptz not null default now(),
  primary key (day, version, player_id)
);

create index if not exists leaderboard_scores_ranking_idx
  on public.leaderboard_scores (day, version, score desc, elapsed_ms asc);
