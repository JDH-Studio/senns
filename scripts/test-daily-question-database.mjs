import assert from 'node:assert/strict';
import { createEditorialTestDatabase } from './lib/editorial-test-db.mjs';

// A daily question notification opens one question that can be answered once and reviewed later.
const { db, student, course, login, rpc } = await createEditorialTestDatabase();
const [question, version, right, wrong] = [1, 2, 3, 4].map((n) => `00000000-0000-4000-9000-00000000000${n}`);
const owner = async (sql, args = []) => { await db.exec('reset role;set session_replication_role=replica'); const r = await db.query(sql, args); await db.exec('set session_replication_role=origin'); return r.rows; };
try {
  await owner("insert into public.questions(id,course_id,pool,logical_key) values($1,$2,'learning','daily-test')", [question, course]);
  await owner("insert into public.question_versions(id,question_id,version,prompt,status,answer_format,difficulty,usage,reviewed_by,published_at,source_reference) values($1,$2,1,'What is 2 + 2?','published','standard','beginner',array['practice'],$3,now(),'t')", [version, question, student]);
  for (const [id, body, position] of [[right, '4', 1], [wrong, '5', 2]]) await owner('insert into public.question_options(id,question_version_id,position,body,label) values($1,$2,$3,$4,$5)', [id, version, position, body, String(position)]);
  await owner("insert into private.question_answer_keys(question_version_id,correct_option_id,explanation) values($1,$2,'Two pairs make four.')", [version, right]);
  await owner("insert into private.daily_question_history(user_id,question_id,prompt_fingerprint) values($1,$2,'f')", [student, question]);

  await db.exec('reset role');
  await db.query(`select private.notification_event($1,'daily_questions','What is 2 + 2?','/study','k1','academic',$2,now()+interval '1 hour','1 fresh question for you')`, [student, { date: '2020-01-01', question_ids: [version] }]);
  const [note] = await owner('select id,safe_target from public.notifications where user_id=$1', [student]);
  assert.equal(note.safe_target, `/study/daily/${version}`);

  await login(student);
  assert.equal((await rpc('open_notification_v1', [note.id])).target, `/study/daily/${version}`, 'Opens the question, even on a later day');
  let [item] = (await rpc('get_daily_questions_v1', [version])).items;
  assert.equal(item.answer, null);
  assert.equal(item.options.length, 2);
  assert.doesNotMatch(JSON.stringify(item), /correct|pairs/, 'No answer before answering');

  [item] = (await rpc('answer_daily_question_v1', [version, wrong])).items;
  assert.equal(item.answer.is_correct, false);
  assert.equal(item.answer.correct_option_id, right);
  assert.equal(item.answer.explanation, 'Two pairs make four.');
  [item] = (await rpc('answer_daily_question_v1', [version, right])).items;
  assert.equal(item.answer.option_id, wrong, 'The first answer stands');
  assert.equal((await rpc('get_daily_questions_v1')).items[0].answer.option_id, wrong, 'Review later');

  await owner('delete from public.notifications where user_id=$1', [student]);
  await login(student);
  assert.equal((await rpc('get_daily_questions_v1')).items.length, 1, 'Clearing notifications keeps the question');
  await assert.rejects(() => db.query('select * from private.daily_question_answers'), /permission denied/);
  await db.exec('reset role;set role anon');
  await assert.rejects(() => db.query('select public.get_daily_questions_v1()'), /permission denied/);
  console.log('PASS: daily questions.');
} finally { await db.close(); }
