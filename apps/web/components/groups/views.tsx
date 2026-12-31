"use client";

import { Check, Plus } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useState, useEffect } from "react";
import { formatRelative, pluralize } from "@semms/core";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FooterBar, Group as Box, Row, RowValue, Screen } from "@/components/ui/list";
import type { Group, GroupList, GroupMember, GroupPost, ShareableCourse } from "@/lib/groups";
import "@/components/my-materials/my-materials.css";
import "./groups.css";

export type GroupTab = "streak" | "shared" | "members";
const tabs: { id: GroupTab; label: string }[] = [{ id: "streak", label: "Streak" }, { id: "shared", label: "Shared" }, { id: "members", label: "Members" }];
export const GroupTabs = ({ tab, onTab }: { tab: GroupTab; onTab: (tab: GroupTab) => void }) => <nav className="section-tabs" aria-label="Parts of this group">
  {tabs.map(({ id, label }) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => onTab(id)}>{label}</button>)}
</nav>;

const days = (n: number) => pluralize(n, "day");

/** "I've read today", for reading done outside Senns. */
function ReadToday({ note, busy, error, onSend }: { note: string | null; busy: boolean; error?: string | null; onSend: (note: string) => void }) {
  const [text, setText] = useState("");
  const send = (event: FormEvent) => { event.preventDefault(); if (text.trim()) onSend(text.trim()); };
  return <Box title="Read outside Senns?" padded note={note ? undefined : "A textbook or handout counts for your groups. Say what you read."}>
    {note ? <p>You wrote today: {note}</p> : <form onSubmit={send} className="flex flex-col gap-3">
      <Input aria-label="What you read" maxLength={140} placeholder="For example, chapter 3 of my handout" value={text} onChange={(event) => setText(event.target.value)} />
      {error ? <p role="alert" className="text-danger">{error}</p> : null}
      <Button type="submit" variant="outline" disabled={text.trim().length < 3} loading={busy}>I&apos;ve read today</Button>
    </form>}
  </Box>;
}

export function GroupsHome({ list, code, onCode, onJoin, joining, joinError, name, onName, onCreate, creating, createError }: {
  list: GroupList; code: string; onCode: (v: string) => void; onJoin: () => void; joining: boolean; joinError?: string | null;
  name: string; onName: (v: string) => void; onCreate: () => void; creating: boolean; createError?: string | null;
}) {
  const full = list.items.length >= 5;
  // Home's "Create group" and "Join" buttons land on their own box.
  useEffect(() => { document.getElementById(window.location.hash.slice(1))?.focus(); }, []);
  return <Screen narrow>
    {list.items.length ? <Box title="Your groups">
      {list.items.map((group) => <Row key={group.id} href={`/study/groups/${group.id}`} title={group.name} sub={pluralize(group.members, "member")} trail={<RowValue strong>{days(group.streak)}</RowValue>} />)}
    </Box> : <Box title="Read together" padded note="Start a group with your friends and keep a streak. A day counts when more than half of you study."><span /></Box>}
    {full ? <p className="screen-pad text-sm text-ink-muted">You are in 5 groups, which is the most. Leave one to join another.</p> : <>
      <Box title="Join with a code" padded>
        <form className="flex flex-col gap-3" onSubmit={(event) => { event.preventDefault(); onJoin(); }}>
          <Input id="join-group" aria-label="Group code" maxLength={12} autoCapitalize="characters" autoComplete="off" placeholder="The code your friend sent" value={code} onChange={(event) => onCode(event.target.value)} />
          {joinError ? <p role="alert" className="text-danger">{joinError}</p> : null}
          <Button type="submit" variant="outline" disabled={code.trim().length < 6} loading={joining}>Join group</Button>
        </form>
      </Box>
      <Box title="Start a group" padded>
        <form className="flex flex-col gap-3" onSubmit={(event) => { event.preventDefault(); onCreate(); }}>
          <Input id="create-group" aria-label="Group name" maxLength={40} placeholder="Group name" value={name} onChange={(event) => onName(event.target.value)} />
          {createError ? <p role="alert" className="text-danger">{createError}</p> : null}
          <Button type="submit" disabled={name.trim().length < 3} loading={creating}>Create group</Button>
        </form>
      </Box>
    </>}
  </Screen>;
}

export function GroupStreak({ group, onTab, onRemind, onRead, reading, readError }: {
  group: Group; onTab: (tab: GroupTab) => void; onRemind: (id: string) => void; onRead: (note: string) => void; reading: boolean; readError?: string | null;
}) {
  const me = group.members.find((member) => member.me);
  const alone = group.members.length < 2;
  const trail = (member: GroupMember) => member.studied ? <span className="group-done" role="img" aria-label="Studied today"><Check size={16} strokeWidth={3} aria-hidden /></span>
    : member.me ? null : <button type="button" className="group-link" disabled={member.reminded} onClick={() => onRemind(member.id)}>{member.reminded ? "Reminded" : "Remind"}</button>;
  return <Screen narrow>
    <GroupTabs tab="streak" onTab={onTab} />
    <Box padded>
      <p className="group-streak"><b>{group.streak}</b><span>day group streak</span></p>
      <ol className="group-week" aria-label="This week">{group.week.map((day) => <li key={day.date}>
        <i data-earned={day.earned} data-today={day.today} role="img" aria-label={day.earned ? "Counted" : day.today ? "Today" : "Not counted"}>{day.earned ? <Check size={18} strokeWidth={3} aria-hidden /> : null}</i>
        <span aria-hidden>{"MTWTFSS"[(new Date(`${day.date}T12:00:00Z`).getUTCDay() + 6) % 7]}</span>
      </li>)}</ol>
      <p className="text-sm text-ink-muted">{alone ? "Invite a friend to start the streak. It needs at least two of you."
        : group.studied >= group.needed ? "Today counts. Well done, all of you."
          : `Today counts when ${group.needed} of you study. ${group.studied} ${group.studied === 1 ? "has" : "have"} so far.`}</p>
    </Box>
    <Box title="Today">
      {group.members.map((member) => <Row key={member.id} highlight={member.me} lead={<Avatar name={member.name} path={member.avatar_path} size={40} publicProfile />}
        title={member.me ? "You" : member.name} sub={member.note ? `Read: ${member.note}` : member.studied ? "Studied today" : "Not yet today"} trail={trail(member)} />)}
    </Box>
    {me && !me.studied ? <ReadToday note={group.read_today} busy={reading} error={readError} onSend={onRead} /> : null}
    <FooterBar>{alone ? <Button onClick={() => onTab("members")}>Invite friends</Button> : <Button asChild><Link href="/study">Study now</Link></Button>}</FooterBar>
  </Screen>;
}

export function GroupShared({ posts, onTab, text, onText, onSend, sending, error, onAttach, attached, onDetach, onReport, onDelete }: {
  posts: GroupPost[]; onTab: (tab: GroupTab) => void; text: string; onText: (v: string) => void; onSend: () => void; sending: boolean; error?: string | null;
  onAttach: () => void; attached: string | null; onDetach: () => void; onReport: (post: GroupPost) => void; onDelete: (post: GroupPost) => void;
}) {
  return <Screen narrow>
    <GroupTabs tab="shared" onTab={onTab} />
    {posts.length ? posts.map((post) => <article key={post.id} className="group-box"><div className="group-body group-body-top group-post">
      <header>
        <Avatar name={post.name} path={post.avatar_path} size={40} publicProfile />
        <span className="group-who"><strong>{post.mine ? "You" : post.name}</strong><small>{formatRelative(post.at)}</small></span>
        <button type="button" className="group-link" onClick={() => post.mine ? onDelete(post) : onReport(post)}>{post.mine ? "Delete" : "Report"}</button>
      </header>
      <p>{post.body}</p>
      {post.has_material ? post.material ? <Link className="group-lesson" href={`/study/groups/shared/${post.id}`}>
        <strong>{post.material}</strong><small>Lesson and {pluralize(post.questions ?? 0, "question")}</small>
      </Link> : <p className="text-sm text-ink-muted">This lesson was deleted.</p> : null}
      {post.lesson ? <Link className="group-lesson" href={post.lesson.can_open ? `/study/lessons/${post.lesson.id}` : "/onboarding/courses"}>
        <strong>{post.lesson.title}</strong><small>{post.lesson.can_open ? `Lesson from ${post.lesson.course_code}` : `Add ${post.lesson.course_code} to your courses to open this`}</small>
      </Link> : null}
    </div></article>) : <Box title="Nothing shared yet" padded note="Share a study tip, a lesson from your courses, or one you made in My materials."><span /></Box>}
    <form className="contents" onSubmit={(event) => { event.preventDefault(); onSend(); }}><FooterBar className="ask-bar">
      <Input aria-label="Your tip" maxLength={500} placeholder="Share a tip" value={text} onChange={(event) => onText(event.target.value)} />
      <Button type="submit" disabled={!text.trim()} loading={sending}>Share</Button>
      <p>{error ? <span role="alert" className="text-danger">{error}</span>
        : attached ? <>With the lesson &quot;{attached}&quot;. <button type="button" className="group-link" onClick={onDetach}>Remove</button></>
          : <button type="button" className="group-link" onClick={onAttach}><Plus size={16} className="inline" aria-hidden /> Add a lesson</button>}</p>
    </FooterBar></form>
  </Screen>;
}

/** What goes in the "Add a lesson" box: Senns' own lessons by course, or the student's own. */
export function LessonPicker({ courses, mine, onPick }: {
  courses: ShareableCourse[] | null; mine: { id: string; title: string; course_code?: string | null }[] | null;
  onPick: (picked: { kind: "lesson" | "material"; id: string; title: string }) => void;
}) {
  const [own, setOwn] = useState(false);
  const [course, setCourse] = useState<ShareableCourse | null>(null);
  return <div className="flex min-h-0 flex-col gap-2">
    <nav className="section-tabs" aria-label="Where the lesson is from">
      <button type="button" aria-pressed={!own} onClick={() => setOwn(false)}>My courses</button>
      <button type="button" aria-pressed={own} onClick={() => setOwn(true)}>My materials</button>
    </nav>
    <div className="group-pick">
      {own ? mine?.length ? mine.map((item) => <Row key={item.id} title={item.title} sub={item.course_code ?? undefined} onClick={() => onPick({ kind: "material", id: item.id, title: item.title })} />)
        : <p className="text-ink-muted">{mine ? "You have not added any notes yet." : "Loading your notes"}</p>
        : course ? <>
          <button type="button" className="group-link" onClick={() => setCourse(null)}>All courses</button>
          {course.lessons.map((item) => <Row key={item.id} title={item.title} onClick={() => onPick({ kind: "lesson", id: item.id, title: item.title })} />)}
        </> : courses?.length ? courses.map((item) => <Row key={item.id} title={item.code} sub={item.title} onClick={() => setCourse(item)} />)
          : <p className="text-ink-muted">{courses ? "Choose your courses first, then their lessons show here." : "Loading your lessons"}</p>}
    </div>
  </div>;
}

export function GroupMembers({ group, onTab, onCopy, copied, onRemove, onLeave, onDelete }: {
  group: Group; onTab: (tab: GroupTab) => void; onCopy: () => void; copied: boolean; onRemove: (member: GroupMember) => void; onLeave: () => void; onDelete: () => void;
}) {
  return <Screen narrow>
    <GroupTabs tab="members" onTab={onTab} />
    <Box title="Group code" padded>
      <span className="group-code">{group.code}</span>
      <p className="text-center text-sm text-ink-muted">Anyone with this code can join. A group holds 20 people.</p>
      <Button onClick={onCopy}>{copied ? "Copied" : "Copy invite link"}</Button>
    </Box>
    <Box title="Members">
      {group.members.map((member) => <Row key={member.id} lead={<Avatar name={member.name} path={member.avatar_path} size={40} publicProfile />}
        title={member.me ? "You" : member.name} sub={member.owner ? "Started the group" : undefined}
        trail={group.is_owner && !member.me ? <button type="button" className="group-link" onClick={() => onRemove(member)}>Remove</button> : null} />)}
    </Box>
    <Box padded>
      <Button variant="outline" onClick={onLeave}>Leave group</Button>
      {group.is_owner ? <Button variant="danger-outline" onClick={onDelete}>Delete group</Button> : null}
    </Box>
  </Screen>;
}
