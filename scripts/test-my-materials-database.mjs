import assert from 'node:assert/strict';
import { createEditorialTestDatabase } from './lib/editorial-test-db.mjs';

// A student's own notes: private, limited each day, searchable and removable.
const { db, admin, student, login, rpc } = await createEditorialTestDatabase();
const one = async (sql, args = []) => (await db.query(sql, args)).rows[0];
const owner = async (fn, back = student) => { await db.exec('reset role;set session_replication_role=replica'); const value = await fn(); await db.exec('set session_replication_role=origin'); await login(back); return value; };
const lesson = { key_points: [{ text: 'Water moves by osmosis', page: 2 }], sections: [] };
const questions = [{ prompt: 'A?', options: ['x', 'y'], correct: 1, explanation: 'why', page: 1 }, { prompt: 'B?', options: ['x', 'y'], correct: 0, explanation: 'why', page: 2 }];
const long = (text) => `${text} ${'filler words about nothing much. '.repeat(40)}`.slice(0, 1500);
const passages = [...Array(12)].map((_, n) => ({ page: n + 1, body: long(n === 6 ? 'Osmosis moves water through a membrane.' : `Topic number ${n}`) }));
const add = async (offering = null, list = passages) => { const { ticket } = await rpc('start_my_material_v1', [offering]); return (await rpc('save_my_material_v1', [ticket, offering, 'My notes', 12, JSON.stringify(lesson), JSON.stringify(questions), JSON.stringify(list)])).id; };
const again = () => owner(() => db.exec("update private.my_material_uses set day=day-1 where true"));
try {
  const { id: offering } = await one("select id from public.course_offerings where status='published' order by id limit 1");
  await login(student);
  await assert.rejects(() => rpc('start_my_material_v1', [offering]), /NOT_ENROLLED|FORBIDDEN|NOT_FOUND/, 'Only a course of your own');
  await owner(async () => { await db.query('insert into public.enrollments(user_id,offering_id) values($1,$2)', [student, offering]); await db.query("insert into public.user_roles(user_id,role) values($1,'student') on conflict do nothing", [student]); });

  assert.equal((await rpc('list_my_materials_v1')).uploads_left, 1);
  const id = await add(offering);
  const list = await rpc('list_my_materials_v1');
  assert.equal(list.items.length, 1); assert.equal(list.uploads_left, 0);
  await assert.rejects(() => rpc('start_my_material_v1', [null]), /RATE_LIMITED/, 'One upload a day');
  await assert.rejects(() => rpc('save_my_material_v1', [id, null, 'Again', 1, '{}', JSON.stringify(questions), JSON.stringify(passages)]), /NOT_FOUND/, 'A ticket works once');

  // Asking finds the page about the question.
  const asked = await rpc('start_my_material_question_v1', [id, 'What does osmosis do?']);
  assert.ok(asked.passages.length <= 8 && asked.passages.some((p) => p.page === 7)); assert.equal(asked.left, 9);
  assert.equal((await rpc('start_my_material_question_v1', [id, 'zebra unicorn'])).passages.length, 0, 'Nothing about it in the notes');
  await rpc('start_my_material_question_v1', [id, "it's 'quoted' & | ! :* <-> \\ (odd)"]);

  // Failed tries are given back, but not for ever.
  await again();
  for (let n = 0; n < 3; n += 1) { const { ticket } = await rpc('start_my_material_v1', [null]); await rpc('fail_my_material_use_v1', [ticket]); }
  await assert.rejects(() => rpc('start_my_material_v1', [null]), /RATE_LIMITED/);
  await again();
  for (let n = 0; n < 10; n += 1) await rpc('finish_my_material_question_v1', [(await rpc('start_my_material_question_v1', [id, 'osmosis water'])).ticket]);
  await assert.rejects(() => rpc('start_my_material_question_v1', [id, 'osmosis water']), /RATE_LIMITED/);

  // The quiz keeps the best score and sends misses to My mistakes.
  assert.equal((await rpc('finish_my_material_quiz_v1', [id, JSON.stringify({ 0: 1, 1: 1 })])).score, 1);
  assert.equal((await rpc('get_my_mistakes_v1')).waiting_count, 1);
  assert.equal((await rpc('get_my_material_v1', [id])).best_score, 1);

  // Nobody else gets in, not even an admin.
  await login(admin);
  for (const [name, args] of [['get_my_material_v1', [id]], ['delete_my_material_v1', [id]], ['start_my_material_question_v1', [id, 'osmosis']], ['finish_my_material_quiz_v1', [id, '{}']]])
    await assert.rejects(() => rpc(name, args), /NOT_FOUND/, name);
  assert.equal((await rpc('list_my_materials_v1')).items.length, 0);
  await assert.rejects(() => db.query('select * from private.my_materials'), /permission denied/);
  const { ticket: theirs } = await rpc('start_my_material_v1', [null]);
  await login(student);
  await assert.rejects(() => rpc('save_my_material_v1', [theirs, null, 'x', 1, '{}', JSON.stringify(questions), JSON.stringify(passages)]), /NOT_FOUND/);

  // Everyone together stops at 100 uploads.
  await again();
  await owner(() => db.query("insert into private.my_material_uses(user_id,kind,day,state) select $1,'upload',private.google_day(),'done' from generate_series(1,100)", [admin]));
  assert.equal((await rpc('list_my_materials_v1')).uploads_left, 0);
  await assert.rejects(() => rpc('start_my_material_v1', [null]), /RATE_LIMITED/);

  // Eight saved at most, then deleting makes room and takes everything with it.
  for (let n = 0; n < 7; n += 1) { await again(); await add(); }
  await again();
  await assert.rejects(() => rpc('start_my_material_v1', [null]), /RATE_LIMITED/);
  await rpc('delete_my_material_v1', [id]);
  assert.equal((await rpc('get_my_mistakes_v1')).waiting_count, 0);
  assert.equal((await owner(() => one('select count(*)::int as n from private.my_material_pages where material_id=$1', [id]))).n, 0);
  await rpc('start_my_material_v1', [null]);
  console.log('My materials database checks passed');
} finally { await db.close?.(); }
