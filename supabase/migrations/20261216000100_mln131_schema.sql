begin;

create schema mln131_private;
revoke all on schema mln131_private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 16),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.levels (
  id text primary key,
  name text not null,
  description text not null,
  level_order smallint not null unique check (level_order between 1 and 4)
);

create table mln131_private.question_banks (
  version text primary key,
  active boolean not null default false,
  created_at timestamptz not null default now()
);
create unique index mln131_one_active_bank on mln131_private.question_banks (active) where active;

create table public.questions (
  question_bank_version text not null references mln131_private.question_banks(version),
  id text not null,
  level_id text not null references public.levels(id),
  question_text text not null,
  question_order smallint not null check (question_order between 1 and 14),
  difficulty text not null check (difficulty in ('easy', 'medium')),
  textbook_reference text not null,
  primary key (question_bank_version, id),
  unique (question_bank_version, question_order),
  unique (question_bank_version, id, level_id)
);

create table public.answer_options (
  question_bank_version text not null,
  question_id text not null,
  id text not null,
  answer_text text not null,
  primary key (question_bank_version, question_id, id),
  foreign key (question_bank_version, question_id) references public.questions(question_bank_version, id)
);

create table mln131_private.answer_keys (
  question_bank_version text not null,
  question_id text not null,
  correct_answer_id text not null,
  hint text not null,
  explanation text not null,
  example text,
  primary key (question_bank_version, question_id),
  foreign key (question_bank_version, question_id, correct_answer_id)
    references public.answer_options(question_bank_version, question_id, id)
);

create table public.game_sessions (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.profiles(id) on delete cascade,
  start_key uuid not null,
  nickname_snapshot text not null,
  status text not null default 'active' check (status in ('active', 'completed', 'abandoned')),
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  current_level text not null references public.levels(id),
  current_question smallint not null default 1 check (current_question between 1 and 15),
  question_bank_version text not null references mln131_private.question_banks(version),
  score integer not null default 0 check (score between 0 and 1400),
  correct_answers smallint not null default 0 check (correct_answers between 0 and 14),
  incorrect_attempts smallint not null default 0 check (incorrect_attempts between 0 and 100),
  hints_used smallint not null default 0 check (hints_used between 0 and 14),
  last_scored_at timestamptz not null default now(),
  unique (player_id, start_key),
  unique (id, question_bank_version),
  unique (id, player_id, question_bank_version),
  check ((status = 'active') = (finished_at is null)),
  check (current_question = correct_answers + 1)
);
create unique index mln131_one_active_session on public.game_sessions(player_id) where status = 'active';
create index mln131_session_starts on public.game_sessions(player_id, started_at desc);

create table public.player_progress (
  id bigint generated always as identity primary key,
  session_id uuid not null,
  question_bank_version text not null,
  level_id text not null,
  question_id text not null,
  completed_at timestamptz not null default now(),
  points_awarded integer not null check (points_awarded = 100),
  unique (session_id, question_id),
  foreign key (session_id, question_bank_version) references public.game_sessions(id, question_bank_version) on delete cascade,
  foreign key (question_bank_version, question_id, level_id) references public.questions(question_bank_version, id, level_id)
);

create table public.answer_attempts (
  id bigint generated always as identity primary key,
  session_id uuid not null,
  question_bank_version text not null,
  question_id text not null,
  selected_answer_id text not null,
  is_correct boolean not null,
  score_change integer not null check (score_change between -20 and 100),
  score_after integer not null check (score_after between 0 and 1400),
  idempotency_key uuid not null,
  submitted_at timestamptz not null default now(),
  unique (session_id, idempotency_key),
  foreign key (session_id, question_bank_version) references public.game_sessions(id, question_bank_version) on delete cascade,
  foreign key (question_bank_version, question_id, selected_answer_id) references public.answer_options(question_bank_version, question_id, id)
);
create unique index mln131_one_correct_attempt on public.answer_attempts(session_id, question_id) where is_correct;

create table mln131_private.hint_requests (
  session_id uuid not null,
  question_bank_version text not null,
  question_id text not null,
  requested_at timestamptz not null default now(),
  primary key (session_id, question_id),
  foreign key (session_id, question_bank_version) references public.game_sessions(id, question_bank_version) on delete cascade,
  foreign key (question_bank_version, question_id) references public.questions(question_bank_version, id)
);

create table public.game_results (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null unique,
  player_id uuid not null,
  question_bank_version text not null,
  nickname_snapshot text not null,
  final_score integer not null check (final_score between 0 and 1400),
  completion_time_ms bigint not null check (completion_time_ms > 0),
  correct_answers smallint not null check (correct_answers = 14),
  incorrect_attempts smallint not null check (incorrect_attempts >= 0),
  hints_used smallint not null check (hints_used between 0 and 14),
  completed_at timestamptz not null default now(),
  foreign key (session_id, player_id, question_bank_version)
    references public.game_sessions(id, player_id, question_bank_version) on delete cascade
);
create index mln131_player_best on public.game_results
  (question_bank_version, player_id, final_score desc, completion_time_ms, completed_at, id);
create index mln131_player_history on public.game_results(player_id, completed_at desc, id);

alter table public.profiles enable row level security;
alter table public.levels enable row level security;
alter table public.questions enable row level security;
alter table public.answer_options enable row level security;
alter table public.game_sessions enable row level security;
alter table public.player_progress enable row level security;
alter table public.answer_attempts enable row level security;
alter table public.game_results enable row level security;
alter table mln131_private.question_banks enable row level security;
alter table mln131_private.answer_keys enable row level security;
alter table mln131_private.hint_requests enable row level security;

revoke all on public.profiles, public.levels, public.questions, public.answer_options, public.game_sessions,
  public.player_progress, public.answer_attempts, public.game_results from public, anon, authenticated;
revoke all on all tables in schema mln131_private from public, anon, authenticated;
grant select on public.profiles, public.game_sessions, public.player_progress, public.answer_attempts, public.game_results to authenticated;

create policy mln131_own_profile on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy mln131_own_sessions on public.game_sessions for select to authenticated using (player_id = (select auth.uid()));
create policy mln131_own_progress on public.player_progress for select to authenticated using (
  exists (select 1 from public.game_sessions s where s.id = session_id and s.player_id = (select auth.uid()))
);
create policy mln131_own_attempts on public.answer_attempts for select to authenticated using (
  exists (select 1 from public.game_sessions s where s.id = session_id and s.player_id = (select auth.uid()))
);
create policy mln131_own_result on public.game_results for select to authenticated using (player_id = (select auth.uid()));

commit;
