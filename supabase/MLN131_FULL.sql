-- Family Quest MLN131 | Cài mới trên Supabase
-- Chạy toàn bộ file một lần trong SQL Editor. Không chạy thêm hai migration và seed.sql.
-- Nếu gặp lỗi trùng tên, hãy kiểm tra phần đã cài trước khi tiếp tục.
-- Bật đăng nhập ẩn danh riêng trong Authentication.
-- Tạo lại file này bằng npm run generate:questions.

begin;

-- 1. Tạo bảng, chỉ mục và phân quyền theo người chơi.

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

-- 2. Tạo các hàm quản lý lượt chơi, chấm điểm và xếp hạng.

create function mln131_private.session_json(s public.game_sessions) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'sessionId', s.id, 'nickname', s.nickname_snapshot, 'status', s.status,
    'startedAt', s.started_at, 'levelId', s.current_level, 'questionOrder', s.current_question,
    'bankVersion', s.question_bank_version, 'score', s.score, 'correctAnswers', s.correct_answers,
    'incorrectAttempts', s.incorrect_attempts, 'hintsUsed', s.hints_used,
    'completedQuestionIds', coalesce((select jsonb_agg(p.question_id order by p.id)
      from public.player_progress p where p.session_id = s.id), '[]'::jsonb)
  );
$$;

create function mln131_private.result_json(r public.game_results) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'sessionId', r.session_id, 'nickname', r.nickname_snapshot, 'score', r.final_score,
    'completionTimeMs', r.completion_time_ms, 'questionsCompleted', r.correct_answers,
    'incorrectAttempts', r.incorrect_attempts, 'hintsUsed', r.hints_used, 'completedAt', r.completed_at,
    'bankVersion', r.question_bank_version);
$$;

create function public.create_game_session(p_nickname text, p_start_key uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  nickname_value text := btrim(regexp_replace(p_nickname, '[[:space:]]+', ' ', 'g'));
  bank text;
  first_level text;
  s public.game_sessions%rowtype;
begin
  if uid is null then raise exception 'authentication_required' using errcode = '42501'; end if;
  if p_start_key is null or nickname_value is null or char_length(nickname_value) not between 2 and 16
     or nickname_value !~ '^[[:alnum:] _-]+$' then
    raise exception 'invalid_nickname_or_request' using errcode = '22023';
  end if;
  insert into public.profiles(id, nickname) values(uid, nickname_value)
    on conflict (id) do update set nickname = excluded.nickname, updated_at = clock_timestamp();

  -- The profile upsert serializes starts from multiple tabs for this identity.
  select * into s from public.game_sessions where player_id = uid and start_key = p_start_key;
  if found then return mln131_private.session_json(s); end if;
  select * into s from public.game_sessions where player_id = uid and status = 'active';
  if found then return mln131_private.session_json(s); end if;
  if (select count(*) from public.game_sessions where player_id = uid and started_at > now() - interval '1 hour') >= 12 then
    raise exception 'session_rate_limit' using errcode = 'P0001';
  end if;
  select version into bank from mln131_private.question_banks where active;
  select level_id into first_level from public.questions where question_bank_version = bank and question_order = 1;
  if first_level is null or (select count(*) from mln131_private.answer_keys where question_bank_version = bank) <> 14
     or exists (select 1 from public.questions q where q.question_bank_version = bank and
       (select count(*) from public.answer_options a where a.question_bank_version = bank and a.question_id = q.id) <> 3) then
    raise exception 'question_bank_unavailable' using errcode = 'P0001';
  end if;
  insert into public.game_sessions(player_id, start_key, nickname_snapshot, current_level, question_bank_version)
    values(uid, p_start_key, nickname_value, first_level, bank) returning * into s;
  return mln131_private.session_json(s);
end;
$$;

create function public.get_game_progress(p_session_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s public.game_sessions%rowtype;
begin
  select * into s from public.game_sessions where id = p_session_id and player_id = auth.uid();
  if not found then raise exception 'session_not_found' using errcode = '42501'; end if;
  return mln131_private.session_json(s);
end;
$$;

create function public.get_current_question(p_session_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare s public.game_sessions%rowtype;
begin
  select * into s from public.game_sessions where id = p_session_id and player_id = auth.uid();
  if not found then raise exception 'session_not_found' using errcode = '42501'; end if;
  if s.status <> 'active' or s.current_question = 15 then return null; end if;
  return (select jsonb_build_object(
    'id', q.id, 'levelId', q.level_id, 'content', q.question_text, 'textbookReference', q.textbook_reference,
    'difficulty', q.difficulty,
    'answers', (select jsonb_agg(jsonb_build_object('id', a.id, 'text', a.answer_text) order by a.id)
       from public.answer_options a where a.question_bank_version = q.question_bank_version and a.question_id = q.id),
    'usedHint', (select k.hint from mln131_private.hint_requests h join mln131_private.answer_keys k
      using (question_bank_version, question_id) where h.session_id = s.id and h.question_id = q.id)
  ) from public.questions q where q.question_bank_version = s.question_bank_version and q.question_order = s.current_question);
end;
$$;

create function public.submit_answer(p_session_id uuid, p_question_id text, p_answer_id text, p_idempotency_key uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.game_sessions%rowtype;
  a public.answer_attempts%rowtype;
  q public.questions%rowtype;
  k mln131_private.answer_keys%rowtype;
  correct boolean;
  new_score integer;
  next_level text;
begin
  select * into s from public.game_sessions where id = p_session_id and player_id = auth.uid() for update;
  if not found then raise exception 'session_not_found' using errcode = '42501'; end if;
  if p_idempotency_key is null or p_question_id is null or p_answer_id is null then
    raise exception 'invalid_submission' using errcode = '22023';
  end if;
  select * into a from public.answer_attempts where session_id = s.id and idempotency_key = p_idempotency_key;
  if found then
    if a.question_id <> p_question_id or a.selected_answer_id <> p_answer_id then
      raise exception 'idempotency_key_conflict' using errcode = '22023';
    end if;
    select * into k from mln131_private.answer_keys where question_bank_version = s.question_bank_version and question_id = a.question_id;
    return jsonb_build_object('correct', a.is_correct, 'scoreChange', a.score_change,
      'explanation', case when a.is_correct then k.explanation end, 'example', case when a.is_correct then k.example end,
      'progress', mln131_private.session_json(s));
  end if;

  select * into q from public.questions where question_bank_version = s.question_bank_version and question_order = s.current_question;
  if s.status <> 'active' or q.id is distinct from p_question_id then
    raise exception 'stale_question' using errcode = 'P0001';
  end if;
  if not exists (select 1 from public.answer_options where question_bank_version = q.question_bank_version
    and question_id = q.id and id = p_answer_id) then
    raise exception 'invalid_answer_option' using errcode = '22023';
  end if;
  if s.incorrect_attempts >= 100 or clock_timestamp() < s.last_scored_at + interval '1.5 seconds' then
    raise exception 'submission_rate_limit' using errcode = 'P0001';
  end if;
  select * into strict k from mln131_private.answer_keys where question_bank_version = q.question_bank_version and question_id = q.id;
  correct := p_answer_id = k.correct_answer_id;
  new_score := greatest(0, least(1400, s.score + case when correct then 100 else -20 end));
  insert into public.answer_attempts(session_id, question_bank_version, question_id, selected_answer_id, is_correct, score_change, score_after, idempotency_key)
    values(s.id, q.question_bank_version, q.id, p_answer_id, correct, new_score - s.score, new_score, p_idempotency_key) returning * into a;
  if correct then
    insert into public.player_progress(session_id, question_bank_version, level_id, question_id, points_awarded)
      values(s.id, q.question_bank_version, q.level_id, q.id, 100);
    select level_id into next_level from public.questions where question_bank_version = q.question_bank_version and question_order = q.question_order + 1;
  end if;
  update public.game_sessions set score = new_score, last_scored_at = clock_timestamp(),
    current_level = coalesce(next_level, s.current_level),
    current_question = s.current_question + (case when correct then 1 else 0 end),
    correct_answers = s.correct_answers + (case when correct then 1 else 0 end),
    incorrect_attempts = s.incorrect_attempts + (case when correct then 0 else 1 end)
    where id = s.id returning * into s;
  return jsonb_build_object('correct', correct, 'scoreChange', a.score_change,
    'explanation', case when correct then k.explanation end, 'example', case when correct then k.example end,
    'progress', mln131_private.session_json(s));
end;
$$;

create function public.request_hint(p_session_id uuid, p_question_id text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.game_sessions%rowtype;
  hint_text text;
  inserted integer;
begin
  select * into s from public.game_sessions where id = p_session_id and player_id = auth.uid() for update;
  if not found then raise exception 'session_not_found' using errcode = '42501'; end if;
  select k.hint into hint_text from mln131_private.answer_keys k
    join public.questions q on q.question_bank_version = k.question_bank_version and q.id = k.question_id
    where k.question_bank_version = s.question_bank_version and k.question_id = p_question_id and q.question_order = s.current_question;
  if s.status <> 'active' or hint_text is null then raise exception 'stale_question' using errcode = 'P0001'; end if;
  insert into mln131_private.hint_requests(session_id, question_bank_version, question_id)
    values(s.id, s.question_bank_version, p_question_id) on conflict (session_id, question_id) do nothing;
  get diagnostics inserted = row_count;
  if inserted = 1 then
    update public.game_sessions set hints_used = s.hints_used + 1, score = greatest(0, s.score - 10)
      where id = s.id returning * into s;
  end if;
  return jsonb_build_object('hint', hint_text, 'progress', mln131_private.session_json(s));
end;
$$;

create function public.complete_game_session(p_session_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  s public.game_sessions%rowtype;
  r public.game_results%rowtype;
  finished timestamptz := clock_timestamp();
begin
  select * into s from public.game_sessions where id = p_session_id and player_id = auth.uid() for update;
  if not found then raise exception 'session_not_found' using errcode = '42501'; end if;
  select * into r from public.game_results where session_id = s.id;
  if found then return mln131_private.result_json(r); end if;
  if s.status <> 'active' or s.correct_answers <> 14 or s.current_question <> 15
    or (select count(*) from public.player_progress where session_id = s.id) <> 14 then
    raise exception 'session_incomplete' using errcode = 'P0001';
  end if;
  finished := clock_timestamp();
  update public.game_sessions set status = 'completed', finished_at = finished where id = s.id;
  insert into public.game_results(session_id, player_id, question_bank_version, nickname_snapshot, final_score,
    completion_time_ms, correct_answers, incorrect_attempts, hints_used, completed_at)
    values(s.id, s.player_id, s.question_bank_version, s.nickname_snapshot, s.score,
      greatest(1, floor(extract(epoch from finished - s.started_at) * 1000)::bigint),
      s.correct_answers, s.incorrect_attempts, s.hints_used, finished) returning * into r;
  return mln131_private.result_json(r);
end;
$$;

create function public.abandon_game_session(p_session_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare s public.game_sessions%rowtype;
begin
  select * into s from public.game_sessions where id = p_session_id and player_id = auth.uid() for update;
  if not found then raise exception 'session_not_found' using errcode = '42501'; end if;
  if s.status = 'active' then
    update public.game_sessions set status = 'abandoned', finished_at = clock_timestamp() where id = s.id;
  end if;
  return s.status <> 'completed';
end;
$$;

create function mln131_private.ranked_players()
returns table (rank bigint, player_id uuid, result public.game_results)
language sql stable set search_path = '' as $$
  with best as (
    select distinct on (r.player_id) r as result
      from public.game_results r
      join mln131_private.question_banks b on b.version = r.question_bank_version and b.active
      join public.game_sessions s on s.id = r.session_id and s.status = 'completed' and s.correct_answers = 14
      order by r.player_id, r.final_score desc, r.completion_time_ms, r.completed_at, r.id
  )
  select row_number() over (order by (result).final_score desc, (result).completion_time_ms, (result).completed_at, (result).id),
    (result).player_id, result from best;
$$;

create function public.get_leaderboard(p_limit integer default 10, p_offset integer default 0) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(row_data order by rank), '[]'::jsonb) from (
    select p.rank, jsonb_build_object('rank', p.rank, 'nickname', (p.result).nickname_snapshot,
      'score', (p.result).final_score, 'completionTimeMs', (p.result).completion_time_ms,
      'completedAt', (p.result).completed_at,
      'isMe', coalesce(p.player_id = (select auth.uid()), false)) as row_data
    from mln131_private.ranked_players() p order by p.rank
    limit least(greatest(coalesce(p_limit, 10), 1), 50) offset least(greatest(coalesce(p_offset, 0), 0), 10000)
  ) page;
$$;

create function public.get_personal_best() returns jsonb
language sql stable security definer set search_path = '' as $$
  select mln131_private.result_json(p.result) || jsonb_build_object('rank', p.rank)
    from mln131_private.ranked_players() p where p.player_id = (select auth.uid());
$$;

create function public.get_personal_history(p_limit integer default 10, p_offset integer default 0) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(mln131_private.result_json(page) order by page.completed_at desc, page.id), '[]'::jsonb)
  from (select r.* from public.game_results r where r.player_id = (select auth.uid())
    order by r.completed_at desc, r.id limit least(greatest(coalesce(p_limit, 10), 1), 50)
    offset least(greatest(coalesce(p_offset, 0), 0), 10000)) page;
$$;

revoke execute on all functions in schema mln131_private from public, anon, authenticated;
revoke execute on function public.create_game_session(text, uuid), public.get_game_progress(uuid),
  public.get_current_question(uuid), public.submit_answer(uuid, text, text, uuid), public.request_hint(uuid, text),
  public.complete_game_session(uuid), public.abandon_game_session(uuid), public.get_leaderboard(integer, integer),
  public.get_personal_best(), public.get_personal_history(integer, integer) from public, anon, authenticated;
grant execute on function public.create_game_session(text, uuid), public.get_game_progress(uuid),
  public.get_current_question(uuid), public.submit_answer(uuid, text, text, uuid), public.request_hint(uuid, text),
  public.complete_game_session(uuid), public.abandon_game_session(uuid), public.get_personal_best(),
  public.get_personal_history(integer, integer) to authenticated;
grant execute on function public.get_leaderboard(integer, integer) to anon, authenticated;

-- 3. Nạp dữ liệu màn chơi, câu hỏi, lựa chọn, đáp án và gợi ý.

insert into public.levels (id, name, description, level_order) values
  ('level-1', 'Thành phố chuyển mình', 'Gia đình Việt Nam chuyển từ mô hình truyền thống sang gia đình hạt nhân quy mô nhỏ. Biến đổi này tăng bình đẳng và riêng tư, đồng thời đặt ra yêu cầu gìn giữ kết nối và giá trị tốt đẹp.', 1),
  ('level-2', 'Phòng thí nghiệm sự sống', 'Bốn chức năng gia đình cùng biến đổi: sinh con chủ động; kinh tế hướng ra thị trường; giáo dục kết hợp đạo đức với tri thức hiện đại; tình cảm và hạnh phúc cá nhân được coi trọng.', 2),
  ('level-3', 'Khu phố kết nối', 'Quan hệ gia đình hiện đại đa dạng hơn về vai trò lãnh đạo và quyền quyết định. Bình đẳng, chia sẻ và hài hòa lợi ích giữa các thế hệ là nền tảng kết nối.', 3),
  ('level-4', 'Thành phố tương lai', 'Phát triển gia đình cần sự lãnh đạo và nhận thức xã hội, nền tảng kinh tế vững, kết hợp truyền thống với tiến bộ, và phong trào gia đình văn hóa thực chất.', 4)
on conflict do nothing;

insert into mln131_private.question_banks (version, active) values ('mln131-ch7-v1', not exists (select 1 from mln131_private.question_banks where active)) on conflict (version) do nothing;

insert into public.questions (question_bank_version, id, level_id, question_text, question_order, difficulty, textbook_reference) values
  ('mln131-ch7-v1', 'l1-q1', 'level-1', 'Xu hướng phổ biến về quy mô gia đình Việt Nam hiện nay là gì?', 1, 'easy', 'Chương 7, III.1, tr. 257–259'),
  ('mln131-ch7-v1', 'l1-q2', 'level-1', 'Nhóm yếu tố nào tác động mạnh đến sự biến đổi tương đối toàn diện của gia đình Việt Nam?', 2, 'easy', 'Chương 7, phần mở đầu mục III và III.1, tr. 257–259'),
  ('mln131-ch7-v1', 'l1-q3', 'level-1', 'Nhận định nào phản ánh đầy đủ tác động của quá trình gia đình thu nhỏ?', 3, 'easy', 'Chương 7, III.1, tr. 258–259'),
  ('mln131-ch7-v1', 'l2-q1', 'level-2', 'Một cặp vợ chồng chủ động chọn thời điểm sinh con và số con phù hợp thể hiện biến đổi nào?', 4, 'easy', 'Chương 7, III.2.a, tr. 259–260'),
  ('mln131-ch7-v1', 'l2-q2', 'level-2', 'Bước chuyển đầu tiên của kinh tế gia đình được giáo trình nêu là gì?', 5, 'medium', 'Chương 7, III.2.b, tr. 260–261'),
  ('mln131-ch7-v1', 'l2-q3', 'level-2', 'Nội dung giáo dục gia đình hiện nay có xu hướng thay đổi như thế nào?', 6, 'medium', 'Chương 7, III.2.c, tr. 261–262'),
  ('mln131-ch7-v1', 'l2-q4', 'level-2', 'Yếu tố nào ngày càng quan trọng đối với độ bền vững và hạnh phúc của gia đình hiện đại?', 7, 'medium', 'Chương 7, III.2.d, tr. 262–264'),
  ('mln131-ch7-v1', 'l3-q1', 'level-3', 'Vợ chồng cùng tạo thu nhập, chia sẻ việc nhà và bàn bạc quyết định thể hiện điều gì?', 8, 'medium', 'Chương 7, III.3, tr. 264–266'),
  ('mln131-ch7-v1', 'l3-q2', 'level-3', 'Những mô hình chủ gia đình nào cùng tồn tại trong gia đình Việt Nam hiện nay?', 9, 'medium', 'Chương 7, III.3, tr. 265–266'),
  ('mln131-ch7-v1', 'l3-q3', 'level-3', 'Trước mâu thuẫn lợi ích giữa các thế hệ, hướng xử lý phù hợp là gì?', 10, 'medium', 'Chương 7, III.2–III.3, tr. 263–266'),
  ('mln131-ch7-v1', 'l4-q1', 'level-4', 'Phương hướng đầu tiên trong xây dựng và phát triển gia đình Việt Nam là gì?', 11, 'medium', 'Chương 7, III.4, phương hướng thứ nhất, tr. 266–267'),
  ('mln131-ch7-v1', 'l4-q2', 'level-4', 'Nội dung trọng tâm của phương hướng phát triển kinh tế – xã hội đối với gia đình là gì?', 12, 'medium', 'Chương 7, III.4, phương hướng thứ hai, tr. 267'),
  ('mln131-ch7-v1', 'l4-q3', 'level-4', 'Xây dựng gia đình Việt Nam hiện đại cần kết hợp những giá trị nào?', 13, 'medium', 'Chương 7, III.4, phương hướng thứ ba, tr. 267–268'),
  ('mln131-ch7-v1', 'l4-q4', 'level-4', 'Để nâng cao chất lượng phong trào xây dựng gia đình văn hóa cần chú ý điều gì?', 14, 'medium', 'Chương 7, III.4, phương hướng thứ tư, tr. 268–269')
on conflict do nothing;

insert into public.answer_options (question_bank_version, question_id, id, answer_text) values
  ('mln131-ch7-v1', 'l1-q1', 'l1-q1-a', 'Quy mô thu nhỏ, gia đình hạt nhân trở nên phổ biến'),
  ('mln131-ch7-v1', 'l1-q1', 'l1-q1-b', 'Gia đình ba, bốn thế hệ ngày càng chiếm ưu thế tuyệt đối'),
  ('mln131-ch7-v1', 'l1-q1', 'l1-q1-c', 'Quy mô và kết cấu gia đình hoàn toàn không thay đổi'),
  ('mln131-ch7-v1', 'l1-q2', 'l1-q2-a', 'Chỉ do sở thích riêng của từng gia đình'),
  ('mln131-ch7-v1', 'l1-q2', 'l1-q2-b', 'Kinh tế thị trường, công nghiệp hóa, hiện đại hóa, hội nhập và khoa học công nghệ'),
  ('mln131-ch7-v1', 'l1-q2', 'l1-q2-c', 'Chỉ do thay đổi thời tiết và điều kiện tự nhiên'),
  ('mln131-ch7-v1', 'l1-q3', 'l1-q3-a', 'Chỉ tạo thuận lợi, không phát sinh thách thức nào'),
  ('mln131-ch7-v1', 'l1-q3', 'l1-q3-b', 'Chỉ làm mất mọi giá trị của gia đình truyền thống'),
  ('mln131-ch7-v1', 'l1-q3', 'l1-q3-c', 'Tăng bình đẳng và riêng tư, nhưng có thể làm các thành viên xa cách và ít giao tiếp'),
  ('mln131-ch7-v1', 'l2-q1', 'l2-q1-a', 'Chức năng tái sản xuất con người được thực hiện chủ động, tự giác'),
  ('mln131-ch7-v1', 'l2-q1', 'l2-q1-b', 'Gia đình từ bỏ hoàn toàn chức năng tái sản xuất'),
  ('mln131-ch7-v1', 'l2-q1', 'l2-q1-c', 'Việc sinh con chỉ còn phụ thuộc vào phong tục cũ'),
  ('mln131-ch7-v1', 'l2-q2', 'l2-q2-a', 'Từ kinh tế hàng hóa trở lại hoàn toàn tự cấp tự túc'),
  ('mln131-ch7-v1', 'l2-q2', 'l2-q2-b', 'Từ kinh tế tự cấp tự túc sang kinh tế hàng hóa'),
  ('mln131-ch7-v1', 'l2-q2', 'l2-q2-c', 'Từ đơn vị tiêu dùng sang không còn hoạt động kinh tế'),
  ('mln131-ch7-v1', 'l2-q3', 'l2-q3-a', 'Chỉ dạy ứng xử trong dòng họ, không cần kiến thức mới'),
  ('mln131-ch7-v1', 'l2-q3', 'l2-q3-b', 'Gia đình giao toàn bộ trách nhiệm giáo dục cho nhà trường'),
  ('mln131-ch7-v1', 'l2-q3', 'l2-q3-c', 'Kết hợp đạo đức, ứng xử với kiến thức khoa học và công cụ hội nhập thế giới'),
  ('mln131-ch7-v1', 'l2-q4', 'l2-q4-a', 'Chỉ sự ràng buộc về nghĩa vụ giữa các thành viên'),
  ('mln131-ch7-v1', 'l2-q4', 'l2-q4-b', 'Sự hòa hợp tình cảm và hạnh phúc chính đáng của mỗi thành viên'),
  ('mln131-ch7-v1', 'l2-q4', 'l2-q4-c', 'Chỉ số tài sản mà gia đình sở hữu'),
  ('mln131-ch7-v1', 'l3-q1', 'l3-q1-a', 'Bình đẳng và cùng chia sẻ quyền quyết định giữa vợ chồng'),
  ('mln131-ch7-v1', 'l3-q1', 'l3-q1-b', 'Mọi quyền lực bắt buộc chỉ thuộc về người chồng'),
  ('mln131-ch7-v1', 'l3-q1', 'l3-q1-c', 'Gia đình không cần người chịu trách nhiệm'),
  ('mln131-ch7-v1', 'l3-q2', 'l3-q2-a', 'Chỉ người chồng làm chủ gia đình'),
  ('mln131-ch7-v1', 'l3-q2', 'l3-q2-b', 'Người chồng, người vợ, hoặc cả hai vợ chồng cùng làm chủ'),
  ('mln131-ch7-v1', 'l3-q2', 'l3-q2-c', 'Chỉ người có tuổi cao nhất được làm chủ'),
  ('mln131-ch7-v1', 'l3-q3', 'l3-q3-a', 'Buộc thế hệ trẻ luôn từ bỏ mọi nhu cầu cá nhân'),
  ('mln131-ch7-v1', 'l3-q3', 'l3-q3-b', 'Tách biệt hoàn toàn các thế hệ để tránh trao đổi'),
  ('mln131-ch7-v1', 'l3-q3', 'l3-q3-c', 'Hình thành chuẩn mực mới, hài hòa lợi ích giữa các thành viên và xã hội'),
  ('mln131-ch7-v1', 'l4-q1', 'l4-q1-a', 'Giảm vai trò của các cấp ủy và chính quyền đối với công tác gia đình'),
  ('mln131-ch7-v1', 'l4-q1', 'l4-q1-b', 'Tăng cường sự lãnh đạo của Đảng, nâng cao nhận thức xã hội về gia đình'),
  ('mln131-ch7-v1', 'l4-q1', 'l4-q1-c', 'Chỉ giao nhiệm vụ xây dựng gia đình cho từng cá nhân'),
  ('mln131-ch7-v1', 'l4-q2', 'l4-q2-a', 'Nâng cao đời sống vật chất, củng cố kinh tế hộ và hỗ trợ gia đình khó khăn'),
  ('mln131-ch7-v1', 'l4-q2', 'l4-q2-b', 'Chấm dứt mọi hình thức kinh tế hộ gia đình'),
  ('mln131-ch7-v1', 'l4-q2', 'l4-q2-c', 'Chỉ hỗ trợ những hộ đã có quy mô sản xuất lớn'),
  ('mln131-ch7-v1', 'l4-q3', 'l4-q3-a', 'Loại bỏ toàn bộ truyền thống để chỉ tiếp nhận cái mới'),
  ('mln131-ch7-v1', 'l4-q3', 'l4-q3-b', 'Giữ nguyên mọi tập quán cũ, không tiếp nhận tiến bộ'),
  ('mln131-ch7-v1', 'l4-q3', 'l4-q3-c', 'Kế thừa giá trị truyền thống tốt đẹp và tiếp thu tiến bộ của nhân loại'),
  ('mln131-ch7-v1', 'l4-q4', 'l4-q4-a', 'Chạy theo số lượng danh hiệu để đạt thành tích cao'),
  ('mln131-ch7-v1', 'l4-q4', 'l4-q4-b', 'Tiêu chí thiết thực; bình xét công bằng, dân chủ và tránh hình thức'),
  ('mln131-ch7-v1', 'l4-q4', 'l4-q4-c', 'Áp dụng tiêu chí khác nhau tùy ý cho từng gia đình')
on conflict do nothing;

insert into mln131_private.answer_keys (question_bank_version, question_id, correct_answer_id, hint, explanation, example) values
  ('mln131-ch7-v1', 'l1-q1', 'l1-q1-a', 'Hãy nghĩ đến số thế hệ thường cùng sống dưới một mái nhà hiện nay.', 'Gia đình đơn, hay gia đình hạt nhân gồm cha mẹ và con cái, đang phổ biến hơn; quy mô và số thành viên có xu hướng thu nhỏ.', 'Nhiều hộ gia đình đô thị hiện gồm hai thế hệ cùng sống trong một căn hộ.'),
  ('mln131-ch7-v1', 'l1-q2', 'l1-q2-b', 'Nguyên nhân gắn với quá trình phát triển kinh tế, xã hội và công nghệ của đất nước.', 'Kinh tế thị trường định hướng xã hội chủ nghĩa, công nghiệp hóa, hiện đại hóa, toàn cầu hóa, hội nhập và khoa học công nghệ cùng tác động đến gia đình.', null),
  ('mln131-ch7-v1', 'l1-q3', 'l1-q3-c', 'Đáp án đúng phải thể hiện cả mặt tích cực lẫn thách thức.', 'Quy mô nhỏ đề cao bình đẳng nam nữ và đời sống riêng tư, nhưng cũng có thể tạo khoảng cách, khó gìn giữ tình cảm và giá trị văn hóa truyền thống.', 'Các thành viên có không gian riêng nhưng cần chủ động dành thời gian trò chuyện cùng nhau.'),
  ('mln131-ch7-v1', 'l2-q1', 'l2-q1-a', 'Từ khóa của mục này là “chủ động” và “tự giác”.', 'Thành tựu y học và kế hoạch hóa giúp gia đình chủ động, tự giác xác định số lượng con và thời điểm sinh con.', 'Hai vợ chồng chuẩn bị sức khỏe, tài chính và thời gian chăm sóc trước khi sinh con.'),
  ('mln131-ch7-v1', 'l2-q2', 'l2-q2-b', 'Phân biệt sản xuất chỉ để dùng trong nhà với sản xuất để trao đổi.', 'Kinh tế gia đình chuyển từ đơn vị khép kín sản xuất cho nhu cầu của mình sang sản xuất hàng hóa đáp ứng nhu cầu của người khác và xã hội.', 'Một hộ không chỉ trồng rau để dùng mà còn chuẩn hóa sản phẩm để bán ra thị trường.'),
  ('mln131-ch7-v1', 'l2-q3', 'l2-q3-c', 'Đáp án đúng không loại bỏ đạo đức truyền thống mà mở rộng thêm tri thức hiện đại.', 'Giáo dục gia đình vẫn coi trọng đạo đức, đồng thời hướng tới khoa học hiện đại và trang bị công cụ để con cái hòa nhập với thế giới.', 'Cha mẹ phối hợp với nhà trường, cùng dạy kỹ năng số, trách nhiệm và cách ứng xử.'),
  ('mln131-ch7-v1', 'l2-q4', 'l2-q4-b', 'Hãy chọn yếu tố đáp ứng nhu cầu tâm lý và duy trì tình cảm.', 'Ngoài trách nhiệm và nghĩa vụ, gia đình hiện đại còn cần sự hòa hợp tình cảm, hạnh phúc cá nhân và sinh hoạt tự do chính đáng của mỗi thành viên.', 'Các thành viên lắng nghe, chia sẻ áp lực và hỗ trợ sức khỏe tinh thần cho nhau.'),
  ('mln131-ch7-v1', 'l3-q1', 'l3-q1-a', 'Tình huống nhấn mạnh sự tham gia của cả hai người.', 'Bên cạnh mô hình người chồng làm chủ, gia đình hiện nay còn có mô hình người vợ làm chủ và hai vợ chồng cùng làm chủ.', 'Hai vợ chồng cùng thống nhất kế hoạch tài chính, chăm sóc con và phân chia việc nhà.'),
  ('mln131-ch7-v1', 'l3-q2', 'l3-q2-b', 'Không còn chỉ một mô hình quyền lực duy nhất như trong gia đình truyền thống.', 'Giáo trình nêu ba mô hình cùng tồn tại: người chồng, người vợ, và cả hai vợ chồng cùng làm chủ gia đình.', null),
  ('mln131-ch7-v1', 'l3-q3', 'l3-q3-c', 'Mục tiêu là dung hòa, không tuyệt đối hóa lợi ích của một phía.', 'Những biến đổi hiện đại đòi hỏi chuẩn mực mới nhằm hài hòa lợi ích giữa các thành viên, các thế hệ, gia đình và xã hội.', 'Cha mẹ và con cái trao đổi để cân bằng lựa chọn nghề nghiệp với trách nhiệm gia đình.'),
  ('mln131-ch7-v1', 'l4-q1', 'l4-q1-b', 'Phương hướng này bắt đầu từ vai trò lãnh đạo và nhận thức của toàn xã hội.', 'Cần tăng cường sự lãnh đạo của Đảng, tuyên truyền nâng cao nhận thức và đưa mục tiêu công tác gia đình vào chiến lược, kế hoạch phát triển.', null),
  ('mln131-ch7-v1', 'l4-q2', 'l4-q2-a', 'Chọn giải pháp vừa nâng đời sống vừa hỗ trợ nhóm cần ưu tiên.', 'Phát triển kinh tế – xã hội phải góp phần ổn định kinh tế gia đình, hỗ trợ gia đình khó khăn và tạo điều kiện tiếp cận vốn, sản xuất.', 'Hộ khó khăn được tiếp cận vốn phù hợp để chuyển đổi sản xuất và nâng cao thu nhập.'),
  ('mln131-ch7-v1', 'l4-q3', 'l4-q3-c', 'Đáp án đúng là sự kết hợp có chọn lọc giữa truyền thống và hiện đại.', 'Cần duy trì nét đẹp có ích, khắc phục hủ tục và kết hợp giá trị truyền thống tốt đẹp với giá trị tiên tiến của gia đình hiện đại.', 'Giữ tinh thần hiếu nghĩa, tương trợ nhưng thực hiện bình đẳng giới và tôn trọng lựa chọn cá nhân.'),
  ('mln131-ch7-v1', 'l4-q4', 'l4-q4-b', 'Chất lượng thật quan trọng hơn số lượng danh hiệu.', 'Phong trào cần tiêu chí thống nhất, thiết thực, bình xét công bằng và dân chủ; phải tránh chạy theo thành tích không phản ánh thực chất.', 'Cộng đồng đánh giá dựa trên đời sống hòa thuận, nghĩa vụ công dân và tinh thần tương trợ thực tế.')
on conflict do nothing;

-- 4. Kiểm tra dữ liệu trước khi lưu.
do $verify$
begin
  if (select count(*) from public.levels) <> 4
     or (select count(*) from public.questions) <> 14
     or (select count(*) from mln131_private.answer_keys) <> 14
     or not exists (select 1 from mln131_private.question_banks where active and version = 'mln131-ch7-v1')
     or exists (
       select 1 from public.questions q
       where (select count(*) from public.answer_options a
              where a.question_bank_version = q.question_bank_version and a.question_id = q.id) <> 3
     ) then
    raise exception 'Dữ liệu MLN131 chưa đầy đủ. Hủy cài đặt.';
  end if;
  perform public.get_leaderboard(10, 0);
end;
$verify$;

notify pgrst, 'reload schema';

commit;

select 'MLN131 OK' as status,
       (select count(*) from public.levels) as levels,
       (select count(*) from public.questions) as questions,
       (select count(*) from public.answer_options) as options,
       (select count(*) from mln131_private.answer_keys) as answer_keys;
