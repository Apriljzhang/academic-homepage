create table if not exists public.vibe_q_sort_submissions (
  id uuid primary key default gen_random_uuid(),
  seminar_key text not null default 'create-use-investigate-2026-11-30',
  set_version text not null,
  participant_code uuid not null unique,
  role text not null check (char_length(role) between 1 and 80),
  sector text not null check (char_length(sector) between 1 and 80),
  pd_exposure text not null check (char_length(pd_exposure) between 1 and 80),
  ai_experience text not null check (char_length(ai_experience) between 1 and 80),
  sort_scores jsonb not null,
  postsort jsonb not null,
  created_at timestamptz not null default now(),
  constraint vibe_q_sort_scores_array check (jsonb_typeof(sort_scores) = 'array'),
  constraint vibe_q_sort_postsort_object check (jsonb_typeof(postsort) = 'object')
);

alter table public.vibe_q_sort_submissions enable row level security;
revoke all on table public.vibe_q_sort_submissions from anon, authenticated;
grant all on table public.vibe_q_sort_submissions to service_role;

comment on table public.vibe_q_sort_submissions is
  'Anonymous teaching-demonstration Q sorts from the 30 November 2026 University of Macau seminar. Not ethics-approved research data.';

create index if not exists vibe_q_sort_submissions_created_at_idx
  on public.vibe_q_sort_submissions (created_at desc);
