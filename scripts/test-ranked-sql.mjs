import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

export let testedLeaders;
const db = new PGlite();
try {
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;`);

  for (const filename of (await readdir('supabase/migrations')).filter((name) => name.endsWith('.sql')).sort()) {
    await db.exec(await readFile(`supabase/migrations/${filename}`, 'utf8'));
  }
  const seed = await readFile('supabase/seed.sql', 'utf8');
  await db.exec(seed);
  await db.exec(seed);

  const owner = randomUUID();
  const rival = randomUUID();
  const faster = randomUUID();
  await db.query('insert into auth.users values ($1), ($2), ($3)', [owner, rival, faster]);

  const asPlayer = (uid, sql, args = []) => db.transaction(async (tx) => {
    await tx.exec(uid ? 'set local role authenticated' : 'set local role anon');
    await tx.query("select set_config('request.jwt.claim.sub', $1, true)", [uid ?? '']);
    return (await tx.query(sql, args)).rows;
  });
  const rpc = async (uid, expression, args) => (await asPlayer(uid, `select public.${expression} as result`, args))[0].result;
  const start = (uid, nickname, key = randomUUID()) => rpc(uid, 'create_game_session($1,$2)', [nickname, key]);
  const leaderboard = (uid) => rpc(uid, 'get_leaderboard()', []);
  const question = (uid, id) => rpc(uid, 'get_current_question($1)', [id]);
  const answer = (uid, id, q, a, key = randomUUID()) => rpc(uid, 'submit_answer($1,$2,$3,$4)', [id, q, a, key]);
  const complete = (uid, id) => rpc(uid, 'complete_game_session($1)', [id]);
  const elapse = (id) => db.query("update public.game_sessions set last_scored_at = clock_timestamp() - interval '2 seconds' where id = $1", [id]);
  const bank = (await db.query('select q.id, k.correct_answer_id from public.questions q join mln131_private.answer_keys k on q.id = k.question_id and q.question_bank_version = k.question_bank_version order by q.question_order')).rows;
  assert.equal(bank.length, 14);
  await assert.rejects(start(null, 'Anon'), /permission denied/);
  await assert.rejects(start(owner, '<script>'), /invalid_nickname/);
  const startKey = randomUUID();
  const playerA = await start(owner, 'Bảo An', startKey);
  assert.equal((await start(owner, 'Bảo An', startKey)).sessionId, playerA.sessionId);
  const playerB = await start(rival, 'Minh Hà');
  const playerC = await start(faster, 'Thảo Ly');
  assert.equal((await start(owner, 'Bảo An')).sessionId, playerA.sessionId);
  assert.equal((await leaderboard(null)).length, 0);

  await assert.rejects(question(rival, playerA.sessionId), /session_not_found/);
  await assert.rejects(complete(owner, playerA.sessionId), /session_incomplete/);
  await assert.rejects(asPlayer(owner, 'select * from mln131_private.answer_keys'), /permission denied/);
  await assert.rejects(asPlayer(owner, 'select * from public.answer_options'), /permission denied/);
  await assert.rejects(asPlayer(owner, 'insert into public.game_results(final_score) values (1400)'), /permission denied/);
  await assert.rejects(asPlayer(owner, 'update public.game_sessions set score = 1400 where id = $1', [playerA.sessionId]), /permission denied/);
  assert.deepEqual(await asPlayer(rival, 'select id from public.game_sessions where id = $1', [playerA.sessionId]), []);

  const firstQuestion = await question(owner, playerA.sessionId);
  assert.equal(firstQuestion.answers.length, 3);
  assert.deepEqual(Object.keys(firstQuestion).sort(), ['answers', 'content', 'difficulty', 'id', 'levelId', 'textbookReference', 'usedHint']);
  await assert.rejects(answer(owner, playerA.sessionId, bank[1].id, bank[1].correct_answer_id), /stale_question/);
  await assert.rejects(answer(owner, playerA.sessionId, bank[0].id, bank[1].correct_answer_id), /invalid_answer_option/);
  await assert.rejects(answer(owner, playerA.sessionId, bank[0].id, bank[0].correct_answer_id), /submission_rate_limit/);

  for (const [uid, session, seconds] of [[owner, playerA, 180], [rival, playerB, 90], [faster, playerC, 110]]) {
    await db.query("update public.game_sessions set started_at = clock_timestamp() - $1 * interval '1 second' where id = $2", [seconds, session.sessionId]);
    for (const [index, q] of bank.entries()) {
      const visible = await question(uid, session.sessionId);
      assert.equal(visible.id, q.id);
      if (uid === rival && index === 1) {
        const hint = await rpc(uid, 'request_hint($1,$2)', [session.sessionId, q.id]);
        const repeated = await rpc(uid, 'request_hint($1,$2)', [session.sessionId, q.id]);
        assert.equal(hint.progress.score, 90);
        assert.equal(repeated.progress.hintsUsed, 1);
        assert.equal((await question(uid, session.sessionId)).usedHint, hint.hint);
        await elapse(session.sessionId);
        const wrongId = visible.answers.find((a) => a.id !== q.correct_answer_id).id;
        const key = randomUUID();
        const wrong = await answer(uid, session.sessionId, q.id, wrongId, key);
        assert.equal(wrong.correct, false);
        assert.equal(wrong.explanation, null);
        assert.equal((await answer(uid, session.sessionId, q.id, wrongId, key)).progress.score, 70);
        await assert.rejects(answer(uid, session.sessionId, q.id, q.correct_answer_id, key), /idempotency_key_conflict/);
      }
      await elapse(session.sessionId);
      const key = randomUUID();
      const result = await answer(uid, session.sessionId, q.id, q.correct_answer_id, key);
      assert.equal(result.correct, true);
      assert.equal(result.progress.correctAnswers, index + 1);
      assert.ok(result.explanation);
      const retry = await answer(uid, session.sessionId, q.id, q.correct_answer_id, key);
      assert.equal(retry.progress.score, result.progress.score);
      await assert.rejects(answer(uid, session.sessionId, q.id, q.correct_answer_id), /stale_question/);
    }
    assert.equal(await question(uid, session.sessionId), null);
    const final = await complete(uid, session.sessionId);
    assert.equal(final.score, uid === rival ? 1370 : 1400);
    assert.ok(final.completionTimeMs >= seconds * 1000);
    assert.deepEqual(await complete(uid, session.sessionId), final);
  }
  testedLeaders = await leaderboard(null);
  const rows = await leaderboard(owner);
  assert.deepEqual(rows.map((row) => row.nickname), ['Thảo Ly', 'Bảo An', 'Minh Hà']);
  assert.equal(rows[1].isMe, true);
  assert.equal(Object.hasOwn(rows[1], 'playerId'), false);
  assert.equal((await rpc(owner, 'get_personal_best()', [])).rank, 2);
  assert.equal((await rpc(owner, 'get_personal_history()', [])).length, 1);
  await assert.rejects(asPlayer(rival, 'update public.game_results set final_score = 0 where session_id = $1', [playerA.sessionId]), /permission denied/);
  await assert.rejects(rpc(rival, 'abandon_game_session($1)', [playerA.sessionId]), /session_not_found/);
  // Use only the temporary database to test the final tie-break.
  await db.query("update public.game_results set completion_time_ms=180000, completed_at=case when player_id=$1 then '2026-01-01 12:00+00'::timestamptz else '2026-01-01 12:01+00'::timestamptz end where final_score=1400", [owner]);
  assert.deepEqual((await leaderboard(null)).map(row => row.nickname), ['Bảo An', 'Thảo Ly', 'Minh Hà']);
  assert.equal((await rpc(null, 'get_leaderboard(1, 1)', []))[0].nickname, 'Thảo Ly');
  const incomplete = await start(owner, 'Bảo An');
  await rpc(owner, 'abandon_game_session($1)', [incomplete.sessionId]);
  assert.equal((await leaderboard(null)).length, 3);
  console.log('Ranked SQL passed: seed, anonymous API grants, three players, ownership/RLS, all answers, idempotency, timing, history and leaderboard ordering.');
} finally {
  await db.close();
}
