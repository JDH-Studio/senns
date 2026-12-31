"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { UserRound } from "lucide-react";
import type { HomeSummary } from "@semms/api";
import { useMyAnnouncements } from "@semms/api/react";
import { FeedPage } from "@/components/feed/feed-page";
import { SennsMotion } from "@/components/senns-motion";
import { Button } from "@/components/ui/button";
import { GroupReminders } from "@/components/groups/home-reminder";
import { Screen } from "@/components/ui/list";
import { tipOfTheDay } from "@/lib/daily-tips";
import { useMyFeed } from "@/lib/feed";
import { groupKeys, groupsApi } from "@/lib/groups";
import { AnnouncementsFeed } from "./announcements-feed";
import "@/components/mascot/mascot.css";
import { TodayPanel } from "./today-panel";

/** Home answers two questions: what do I study next, and what is on today. Everything else lives on Study, Play or Profile. */
export function StudentFeed({ summary, owner }: { summary: HomeSummary; owner?: string }) {
  const tab = useSearchParams().get("tab");
  // Closed, or not released yet: no tab.
  const feedOpen = useMyFeed().data?.open === true;
  const showFeed = tab === "feed" && feedOpen;
  const showNews = tab === "announcements";
  const unread = useMyAnnouncements().data?.announcements.filter((item) => !item.read_at).length ?? 0;
  return <Screen className="home-screen">
    <nav className="home-tabs" aria-label="Home">
      <Link href="/home" scroll={false} aria-current={showNews || showFeed ? undefined : "page"}>For you</Link>
      <Link href="/home?tab=announcements" scroll={false} aria-current={showNews ? "page" : undefined}>
        Announcements{unread ? <b aria-label={`${unread} unread`}>{unread > 9 ? "9+" : unread}</b> : null}
      </Link>
      {feedOpen ? <Link href="/home?tab=feed" scroll={false} aria-current={showFeed ? "page" : undefined}>Feed</Link> : null}
    </nav>
    {showFeed ? <FeedPage /> : showNews ? <AnnouncementsFeed /> : <>
      <div className="home-column">
        <GroupReminders />
        <ContinueCard summary={summary} />
        <BattleCard />
        <QuoteSlides name={summary.display_name} />
        <StudyGroupCard />
      </div>
      <TodayPanel summary={summary} owner={owner} quiz={quizCourse(summary)} />
    </>}
  </Screen>;
}

/** Today's line beside Sennie, and a second one a swipe away. */
function QuoteSlides({ name }: { name: string }) {
  const [tips] = useState(() => [tipOfTheDay(), tipOfTheDay(Date.now() + 90 * 86_400_000)]);
  const [at, setAt] = useState(0);
  const first = name.trim().split(/\s+/)[0];
  return <section className="home-quotes">
    <div className="home-slides" tabIndex={0} aria-label="Study tips" onScroll={(event) => setAt(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}>
      {tips.map((tip) => <div key={tip} className="mascot-card">
        {/* eslint-disable-next-line @next/next/no-img-element -- a still pose from the designer's robot */}
        <img src="/mascot/two-fingers.webp" alt="" width={176} height={176} className="mascot" />
        <div>
          <blockquote>“{tip}”</blockquote>
          <p>{first ? `Keep going, ${first}` : "Keep going"}</p>
        </div>
      </div>)}
    </div>
    <span className="home-dots" aria-hidden>{tips.map((tip, index) => <i key={tip} data-on={index === at || undefined} />)}</span>
  </section>;
}

function StudyGroupCard() {
  const list = useQuery({ queryKey: groupKeys.list, queryFn: groupsApi.list, retry: false });
  if (!list.data) return null;
  const group = list.data.items[0];
  return <section className="home-group">
    <div className="home-group-head">
      <div>
        <h2>{group ? group.name : "Your study group"}</h2>
        <p>{group ? `${group.members} ${group.members === 1 ? "member" : "members"}, ${group.streak} day streak` : "Learn together with friends"}</p>
      </div>
      <span className="home-faces" aria-hidden>{[0, 1, 2].map((face) => <i key={face}><UserRound size={18} /></i>)}</span>
    </div>
    <div className="home-group-actions">
      {group ? <Link href={`/study/groups/${group.id}`}>Open group</Link> : <><Link href="/study/groups#create-group">Create group</Link><Link href="/study/groups#join-group" data-outline>Join</Link></>}
    </div>
  </section>;
}

/** The course Home opens on: the one being read, else the first one not finished. */
function suggestedCourse({ enrolled_courses: courses, continue_learning: resume }: HomeSummary) {
  return courses.find((item) => item.offering_id === resume?.offering_id) ?? courses.find((item) => item.lessons_completed < item.lessons_total) ?? courses[0];
}

function quizCourse(summary: HomeSummary) {
  const course = suggestedCourse(summary);
  return course ? { offeringId: course.offering_id, title: course.title } : undefined;
}

function ContinueCard({ summary }: { summary: HomeSummary }) {
  const [picked, setPicked] = useState<string | null>(null);
  const courses = summary.enrolled_courses;
  const resume = summary.continue_learning;
  const suggested = suggestedCourse(summary);
  const course = courses.find((item) => item.offering_id === picked) ?? suggested;
  const lesson = resume && course?.offering_id === resume.offering_id ? resume : null;
  const isFirstDay = !picked && !courses.some((item) => item.lessons_completed > 0) && !lesson;

  if (!course) return <section className="home-continue">
    <div>
      <SennsMotion name="look" className="size-24" />
      <h2>Choose your courses</h2>
      <Button asChild block><Link href="/onboarding/courses">Browse courses</Link></Button>
    </div>
  </section>;

  const base = `/study/courses/${course.offering_id}`;
  const href = lesson ? `/study/lessons/${lesson.lesson_id}` : base;
  const total = course.lessons_total;
  const done = course.lessons_completed;
  // The suggested course comes first, so the one on the card is always in view.
  const chips = suggested ? [suggested, ...courses.filter((item) => item !== suggested)] : courses;
  return <section className="home-study">
    <div className="home-section-head">
      <h2 className="home-heading">{isFirstDay ? "Start studying" : "Continue studying"}</h2>
      <Link href="/study">See all</Link>
    </div>
    {courses.length > 1 ? <div className="course-chips" role="group" aria-label="Choose a course">
      {chips.map((item) => <button key={item.offering_id} type="button" aria-pressed={item === course} aria-label={`${item.code}, ${item.title}`} onClick={() => setPicked(item.offering_id)}>{item.code}</button>)}
    </div> : null}
    <div className="home-next">
      <Link href={base} className="home-next-text">
        <h3>{lesson?.title ?? course.title}</h3>
        <p>{total ? `${lesson ? course.title : course.code} · ${done} of ${total}` : course.code}</p>
      </Link>
      <Link href={href} className="home-next-go" data-tour="continue">{done || lesson ? "Continue" : "Start"}</Link>
    </div>
  </section>;
}

function BattleCard() {
  return <section className="home-battle">
    <div>
      <h2>Ready for a 1v1?</h2>
      <p>Challenge a coursemate today.</p>
    </div>
    <Link href="/battles/lobby" prefetch={false}>Battle</Link>
  </section>;
}
