import assert from 'node:assert/strict';
import { createEditorialTestDatabase } from './lib/editorial-test-db.mjs';

// Study groups: joining, the shared streak, sharing, reports and who can see what.
const { db, admin, student, login, rpc } = await createEditorialTestDatabase();
const one = async (sql, args = []) => (await db.query(sql, args)).rows[0];
const owner = async (fn, back) => { await db.exec('reset role;set session_replication_role=replica'); const value = await fn(); await db.exec('set session_replication_role=origin'); if (back) await login(back); return value; };
const people = [student, ...[1, 2, 3].map((n) => `00000000-0000-4000-9000-00000000000${n}`)];
const [amaka, bola, chidi, dayo] = people;
const rejects = (run, expected, note) => assert.rejects(run, (error) => expected.test(`${error.message} ${error.detail ?? ''}`), note);
const lesson = { key_points: [{ text: 'Water moves by osmosis', page: 1 }], sections: [] };
const questions = [{ prompt: 'A?', options: ['x', 'y'], correct: 1, explanation: 'why', page: 1 }];
const studied = (user, ago) => db.query("insert into private.reading_checkins(user_id,local_date,note) values($1,private.lagos_date()-$2::int,'Read a chapter') on conflict do nothing", [user, ago]);
try {
  await owner(async () => {
    const dept = await one("select d.id,d.faculty_id,d.university_id from public.departments d join public.universities u on u.id=d.university_id where u.slug like 'adeleke%' order by d.name limit 1");
    const level = (await one('select id from public.levels where university_id=$1 limit 1', [dept.university_id]) ?? await one('select id from public.levels limit 1')).id;
    for (const [n, id] of people.entries()) {
      if (id !== student) {
        await db.query('insert into auth.users(id,email) values($1,$2)', [id, `g${n}@x.test`]);
        await db.query('insert into public.profiles(id,display_name,default_avatar) values($1,$2,0)', [id, `Member ${n}`]);
      }
      await db.query('update public.profiles set university_id=$2,faculty_id=$3,department_id=$4,level_id=$5,academic_period_id=gen_random_uuid(),semester_id=gen_random_uuid() where id=$1', [id, dept.university_id, dept.faculty_id, dept.id, level]);
      await db.query("insert into public.user_roles(user_id,role) values($1,'student') on conflict do nothing", [id]);
      await db.query('delete from private.pending_registrations where user_id=$1', [id]);
    }
  });

  await login(amaka);
  await rejects(() => rpc('create_study_group_v1', ['ab']), /3 to 40/);
  await rejects(() => rpc('create_study_group_v1', ['call 08031234567']), /Phone numbers/);
  const { id: group } = await rpc('create_study_group_v1', ['BCH night readers']);
  const { code } = await rpc('get_study_group_v1', [group]);
  assert.match(code, /^[A-HJ-NP-Z2-9]{6}$/);

  await login(bola);
  await rejects(() => rpc('get_study_group_v1', [group]), /NOT_FOUND|not in this group/, 'Outsiders see nothing');
  await rejects(() => rpc('list_study_group_posts_v1', [group]), /NOT_FOUND|not in this group/);
  assert.equal((await rpc('join_study_group_v1', ['ZZZZZZ'])).id, null);
  assert.equal((await rpc('join_study_group_v1', [`${code.slice(0, 3)} ${code.slice(3)}`.toLowerCase()])).id, group);
  for (const id of [chidi]) { await login(id); await rpc('join_study_group_v1', [code]); }

  // One person alone never earns a day; more than half of the group does.
  await login(amaka);
  await rpc('check_in_reading_v1', ['Read chapter two']);
  let seen = await rpc('get_study_group_v1', [group]);
  assert.deepEqual([seen.studied, seen.needed, seen.streak], [1, 2, 0]);
  await login(bola);
  await rpc('check_in_reading_v1', ['Read my handout']);
  seen = await rpc('get_study_group_v1', [group]);
  assert.deepEqual([seen.studied, seen.needed, seen.streak], [2, 2, 1]);
  await rejects(() => rpc('check_in_reading_v1', ['see www.example.com']), /Links/);

  // Past days are settled and stay, even when someone leaves afterwards.
  await owner(async () => {
    await db.query("update private.study_groups set created_at=now()-interval '5 days', settled_to=private.lagos_date()-5 where id=$1", [group]);
    await db.query("update private.study_group_members set joined_at=now()-interval '5 days' where group_id=$1", [group]);
    for (const ago of [1, 2]) for (const user of [amaka, chidi]) await studied(user, ago);
    await studied(amaka, 3);
  }, amaka);
  assert.equal((await rpc('get_study_group_v1', [group])).streak, 3, 'Two finished days and today');
  await login(chidi);
  await rpc('leave_study_group_v1', [group]);
  await login(amaka);
  assert.equal((await rpc('get_study_group_v1', [group])).streak, 3);

  // Reminders reach only a member who has not studied.
  await login(dayo);
  await rpc('join_study_group_v1', [code]);
  await login(amaka);
  await rejects(() => rpc('remind_study_group_member_v1', [group, chidi]), /NOT_FOUND|cannot remind/);
  await rpc('remind_study_group_member_v1', [group, dayo]);
  await login(dayo);
  assert.equal((await rpc('get_my_group_reminders_v1')).items.length, 1);
  await rpc('check_in_reading_v1', ['Done now']);
  assert.equal((await rpc('get_my_group_reminders_v1')).items.length, 0);

  // Sharing a lesson: members open it, others cannot, and the notes' words stay private.
  await login(amaka);
  const { ticket } = await rpc('start_my_material_v1', [null]);
  await rpc('save_my_material_v1', [ticket, null, 'Enzymes', 1, JSON.stringify(lesson), JSON.stringify(questions), JSON.stringify([{ page: 1, body: 'secret words' }])]);
  const key = '10000000-0000-4000-8000-000000000001';
  const { id: post } = await rpc('create_study_group_post_v1', [group, 'Try my lesson', ticket, key]);
  assert.equal((await rpc('create_study_group_post_v1', [group, 'Try my lesson', ticket, key])).id, post);
  await rejects(() => rpc('create_study_group_post_v1', [group, 'join wa.me/abc', null, '10000000-0000-4000-8000-000000000002']), /Links/);
  await login(bola);
  const shared = await rpc('get_study_group_material_v1', [post]);
  assert.equal(shared.title, 'Enzymes'); assert.ok(!JSON.stringify(shared).includes('secret words'));
  await rejects(() => rpc('create_study_group_post_v1', [group, 'mine', ticket, '10000000-0000-4000-8000-000000000003']), /NOT_FOUND|not yours/);
  await login(chidi);
  await rejects(() => rpc('get_study_group_material_v1', [post]), /NOT_FOUND|no longer shared/);

  // One report hides it from the reporter, two from everyone, until an admin keeps or removes it.
  await login(bola); await rpc('report_study_group_post_v1', [post]);
  assert.equal((await rpc('list_study_group_posts_v1', [group])).items.length, 0);
  await login(amaka);
  assert.equal((await rpc('list_study_group_posts_v1', [group])).items.length, 1);
  await rejects(() => rpc('delete_study_group_post_v1', [post]), /INVALID_STATE|being checked/);
  await rejects(() => rpc('admin_list_study_group_reports_v1'), /FORBIDDEN/);
  await login(dayo); await rpc('report_study_group_post_v1', [post]);
  await login(amaka);
  assert.equal((await rpc('list_study_group_posts_v1', [group])).items.length, 0);
  await login(admin);
  assert.equal((await rpc('admin_list_study_group_reports_v1')).items[0].reports, 2);
  await rpc('admin_decide_study_group_post_v1', [post, true]);
  assert.equal((await rpc('admin_list_study_group_reports_v1')).items.length, 0);
  await login(bola);
  assert.equal((await rpc('list_study_group_posts_v1', [group])).items.length, 1);

  // Senns' own lessons: only from your own courses, and members who take the course can open them.
  const lessonRow = await owner(async () => {
    const row = await one("select id, course_id from public.lessons order by position limit 1");
    await db.query("update public.lesson_versions set status='published', published_at=now(), reviewed_by=$2 where lesson_id=$1", [row.id, admin]);
    const offering = (await one("select id from public.course_offerings where course_id=$1 and status='published'", [row.course_id]))
      ?? (await one("select id from public.course_offerings where status='published' order by id limit 1"));
    await db.query("update public.course_offerings set course_id=$2 where id=$1", [offering.id, row.course_id]);
    await db.query('insert into public.enrollments(user_id,offering_id) values($1,$2) on conflict do nothing', [amaka, offering.id]);
    return row;
  }, bola);
  await rejects(() => rpc('create_study_group_post_v1', [group, 'see this', null, '10000000-0000-4000-8000-000000000004', lessonRow.id]), /NOT_FOUND|own courses/);
  await login(amaka);
  const mine = await rpc('list_shareable_lessons_v1');
  assert.ok(mine.courses.some((c) => c.lessons.some((l) => l.id === lessonRow.id)));
  await rpc('create_study_group_post_v1', [group, 'Read this one', null, '10000000-0000-4000-8000-000000000005', lessonRow.id]);
  assert.equal((await rpc('list_study_group_posts_v1', [group])).items[0].lesson.can_open, true);
  await login(bola);
  const listed = (await rpc('list_study_group_posts_v1', [group])).items[0];
  assert.equal(listed.lesson.id, lessonRow.id); assert.equal(listed.lesson.can_open, false);
  await rejects(() => rpc('delete_study_group_v1', [group]), /FORBIDDEN|started the group/);

  // Only the starter removes people, and they cannot come back.
  await rejects(() => rpc('remove_study_group_member_v1', [group, dayo]), /FORBIDDEN/);
  await login(amaka); await rpc('remove_study_group_member_v1', [group, dayo]);
  await login(dayo);
  assert.equal((await rpc('join_study_group_v1', [code])).id, null);

  // Leaving hands the group on; the last one out deletes it.
  await login(amaka); await rpc('leave_study_group_v1', [group]);
  await login(bola);
  assert.equal((await rpc('get_study_group_v1', [group])).is_owner, true);
  for (let n = 0; n < 4; n += 1) await rpc('create_study_group_v1', [`Group ${n + 1}`]);
  await rejects(() => rpc('create_study_group_v1', ['One too many']), /RATE_LIMITED|5 groups/);
  await rpc('leave_study_group_v1', [group]);
  assert.equal((await owner(() => one('select count(*)::int as n from private.study_groups where id=$1', [group]), bola)).n, 0);
  const { id: doomed } = await rpc('create_study_group_v1', ['Delete me']).catch(async () => { throw new Error('create failed'); });
  await rpc('delete_study_group_v1', [doomed]);
  await rejects(() => rpc('get_study_group_v1', [doomed]), /NOT_FOUND|not in this group/);
  await rejects(() => db.query('select * from private.study_groups'), /permission denied/);
  console.log('Study groups database checks passed');
} finally { await db.close?.(); }
