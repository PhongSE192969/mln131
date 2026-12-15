begin;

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

commit;
