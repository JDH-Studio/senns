import assert from 'node:assert/strict';
import { createEditorialTestDatabase } from './lib/editorial-test-db.mjs';

// Invite links: one code per student, and each new account counts once.
const { db, student, login, rpc } = await createEditorialTestDatabase();
const [friend, late, other] = [1, 2, 3].map((n) => `00000000-0000-4000-9000-00000000000${n}`);
const owner = async (sql, args = []) => { await db.exec('reset role;set session_replication_role=replica'); const r = await db.query(sql, args); await db.exec('set session_replication_role=origin'); return r.rows; };
try {
  for (const [id, age, name] of [[friend, '1 hour', 'Tobi Friend'], [late, '30 days', 'Old Account'], [other, '1 hour', 'student_abc']]) {
    await owner(`insert into auth.users(id,email,created_at,raw_user_meta_data) values($1,$2,now()-interval '${age}','{}')`, [id, `${id}@x.test`]);
    await owner('insert into public.profiles(id,display_name,default_avatar) values($1,$2,0)', [id, name]);
  }
  await owner('update auth.users set created_at=now() where id=$1', [student]);

  await login(student);
  const { code } = await rpc('get_my_invites_v1');
  assert.match(code, /^[A-HJ-NP-Z2-9]{8}$/);
  assert.equal((await rpc('get_my_invites_v1')).code, code, 'The link never changes');
  assert.equal(await rpc('claim_invite_v1', [code]), false, 'No inviting yourself');
  assert.deepEqual(await rpc('get_invite_v1', [code.toLowerCase()]), { name: 'Editorial' });
  assert.equal(await rpc('get_invite_v1', ['AAAAAAAA']), null);

  await login(late);
  assert.equal(await rpc('claim_invite_v1', [code]), false, 'Old accounts do not count');
  await login(friend);
  assert.equal(await rpc('claim_invite_v1', [code]), true);
  assert.equal(await rpc('claim_invite_v1', [code]), false, 'Counts once');
  await login(other);
  await owner("update auth.users set raw_user_meta_data=jsonb_build_object('invite_code',$2::text) where id=$1", [other, code]);
  await login(other);
  assert.equal(await rpc('claim_invite_v1', [null]), true, 'Code saved at sign-up works without a cookie');

  await login(student);
  const mine = await rpc('get_my_invites_v1');
  assert.equal(mine.joined, 2);
  assert.deepEqual(mine.people.map((p) => p.name).sort(), ['Tobi Friend', 'student_abc']);
  await assert.rejects(() => db.query('select * from private.invites'), /permission denied/);
  await db.exec('reset role;set role anon');
  await assert.rejects(() => db.query('select public.get_my_invites_v1()'), /permission denied/);
  console.log('PASS: invite links.');
} finally { await db.close(); }
