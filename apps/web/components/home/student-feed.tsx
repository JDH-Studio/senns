"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { FileQuestion, Layers, Play } from "lucide-react";
import type { HomeSummary } from "@semms/api";
import { useMyAnnouncements, usePastPapers } from "@semms/api/react";
import { FeedPage } from "@/components/feed/feed-page";
import { SennsMotion } from "@/components/senns-motion";
import { Button } from "@/components/ui/button";
import { GroupReminders } from "@/components/groups/home-reminder";
import { Screen } from "@/components/ui/list";
import { Progress } from "@/components/ui/misc";
import { tipOfTheDay } from "@/lib/daily-tips";
import { useMyFeed } from "@/lib/feed";
import { AnnouncementsFeed } from "./announcements-feed";
import { courseSubject } from "./course-icon";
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
        <MascotCard name={summary.display_name} />
      </div>
      <TodayPanel summary={summary} owner={owner} quiz={quizCourse(summary)} />
    </>}
  </Screen>;
}

function MascotCard({ name }: { name: string }) {
  const [tip] = useState(() => tipOfTheDay());
  const first = name.trim().split(/\s+/)[0];
  return <section className="mascot-card">
    {/* eslint-disable-next-line @next/next/no-img-element -- a still pose from the designer's robot */}
    <img src="/mascot/two-fingers.webp" alt="" width={160} height={160} className="mascot" />
    <div>
      <blockquote>{tip}</blockquote>
      <p>{first ? `Sennie says keep going, ${first}` : "Sennie says keep going"}</p>
    </div>
  </section>;
}

/** The course Home opens on: the one being read, else the first one not finished. */
function suggestedCourse({ enrolled_courses: courses, continue_learning: resume }: HomeSummary) {
  return courses.find((item) => item.offering_id === resume?.offering_id) ?? courses.find((item) => item.lessons_completed < item.lessons_total) ?? courses[0];
}

/** Straight to the course's exam questions; the topic quiz when it has none. */
function useQuizHref(offeringId = "") {
  const paper = usePastPapers(offeringId).data?.[0];
  return `/study/courses/${offeringId}/${paper ? `past-questions/${paper.id}` : "assessments"}`;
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
  const quizHref = useQuizHref(course?.offering_id);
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
  const { Icon, letters } = courseSubject(course.code);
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
    <div className="home-continue" data-tone="blue">
      <div className="home-course">
        <span className="home-course-icon" aria-hidden>{Icon ? <Icon size={28} strokeWidth={2} /> : <b>{letters}</b>}</span>
        <div>
          <h3>{course.title}</h3>
          <p>{total ? done >= total ? `All ${total} lessons done` : `Lesson ${done + 1} of ${total}` : course.code}</p>
          {total ? <Progress label="Course progress" value={(done / total) * 100} /> : null}
        </div>
      </div>
      <div className="home-actions">
        <Button asChild><Link href={href} data-tour="continue"><Play fill="currentColor" aria-hidden />{done || lesson ? "Continue" : "Start"}</Link></Button>
        <Button asChild variant="outline"><Link href={`${base}/flashcards`}><Layers aria-hidden />Cards</Link></Button>
        <Button asChild variant="outline"><Link href={quizHref}><FileQuestion aria-hidden />Quiz</Link></Button>
      </div>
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
