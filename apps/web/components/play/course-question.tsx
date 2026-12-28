"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useWordHuntCourses } from "@semms/api/react";
import type { CoursePlay, CourseQuestion, HuntCourse } from "@semms/core";
import { Check, X } from "lucide-react";
import { MathText } from "@/components/math/math-text";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/input";
import { shuffleIndexedChoices } from "@/lib/shuffle-options";
import { courseKey, GENERAL } from "./course-choice";

/** What a right answer gives. After a level the question is only practice, so the game goes on either way. */
type Prize = "hint" | "life" | "next";
type Asked = { prize: Prize; give: () => void; question: CourseQuestion; round: number };
export interface CourseQuestions { available: boolean; open: boolean; ask: (prize: Prize, give: () => void) => void; sheet: React.ReactNode }

const TITLE: Record<Prize, string> = { hint: "Answer to get a hint", life: "Answer to win back a life", next: "One quick question" };
const PRIZE: Record<Prize, string> = { hint: "Show my hint", life: "Take my life back", next: "Next level" };
const questionKey = (user: string) => `scholau:questions:course:${user}`;
// Questions already asked since the app was opened, so they come round again only when all have been used.
const asked = new Set<string>();

export function useCoursePlay(userId: string, courseId?: string) {
  return useQuery({
    queryKey: ["course-play", userId, courseId], staleTime: 300_000, enabled: Boolean(courseId),
    queryFn: async () => {
      const response = await fetch(`/api/course-play?course=${courseId}`);
      if (!response.ok) throw new Error("The course did not load.");
      return await response.json() as CoursePlay;
    },
  });
}

function pickQuestion(questions: CourseQuestion[]): CourseQuestion {
  let left = questions.filter(item => !asked.has(item.prompt));
  if (!left.length) {
    questions.forEach(item => asked.delete(item.prompt));
    left = questions;
  }
  const question = left[Math.floor(Math.random() * left.length)]!;
  asked.add(question.prompt);
  return question;
}

/** Questions from one of the student's courses. With no course, or no questions in it, the games go on without them. */
export function useCourseQuestions(userId: string): CourseQuestions {
  const courses = useWordHuntCourses(userId);
  const [picked, setPicked] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const shared = localStorage.getItem(courseKey(userId));
      return localStorage.getItem(questionKey(userId)) ?? (shared === GENERAL ? null : shared);
    } catch { return null; }
  });
  const ready = courses.data?.filter(item => item.lessons > 0) ?? [];
  const course = picked === GENERAL ? undefined : ready.find(item => item.id === picked) ?? ready[0];
  const play = useCoursePlay(userId, course?.id);
  const questions = play.data?.questions ?? [];
  const [now, setNow] = useState<Asked | null>(null);

  function ask(prize: Prize, give: () => void) {
    if (!questions.length) { give(); return; }
    setNow({ prize, give, question: pickQuestion(questions), round: 0 });
  }
  function pick(id: string) {
    setPicked(id);
    try { localStorage.setItem(questionKey(userId), id); } catch { /* The choice lasts until the page closes. */ }
    const prize = now?.prize;
    const give = now?.give;
    setNow(null);
    if (prize === "next") give?.();
  }
  function done(right: boolean) {
    const current = now;
    setNow(null);
    if (current && (right || current.prize === "next")) current.give();
  }

  return {
    available: questions.length > 0, open: now !== null, ask,
    sheet: now && course ? <QuestionSheet key={`${now.question.prompt}:${now.round}`} asked={now} course={course} courses={ready} pick={pick} done={done}
      another={() => setNow({ ...now, question: pickQuestion(questions), round: now.round + 1 })} /> : null,
  };
}

function QuestionSheet({ asked: { prize, question }, course, courses, pick, done, another }: { asked: Asked; course: HuntCourse; courses: HuntCourse[]; pick: (id: string) => void; done: (right: boolean) => void; another: () => void }) {
  const [choices] = useState(() => /\b(?:above|both [A-E]|[A-E] and [A-E])\b/.test(question.options.join(" "))
    ? { options: question.options, correctIndex: question.correct }
    : shuffleIndexedChoices(question.options, question.correct));
  const [chosen, setChosen] = useState<number | null>(null);
  const right = chosen === choices.correctIndex;
  return <Dialog open onOpenChange={open => { if (!open) done(right); }}>
    <DialogContent className="course-question" hideClose tabIndex={-1} onOpenAutoFocus={event => { event.preventDefault(); (event.currentTarget as HTMLElement).focus(); }}>
      <div className="course-question-top">
        <DialogDescription>{TITLE[prize]}</DialogDescription>
        <NativeSelect aria-label="Course for questions" value={course.id} onChange={event => pick(event.target.value)}>
          {courses.map(item => <option key={item.id} value={item.id}>{item.code}</option>)}
          <option value={GENERAL}>No questions</option>
        </NativeSelect>
      </div>
      <DialogTitle className="pr-0"><MathText text={question.prompt} /></DialogTitle>
      <div className="course-question-options">
        {choices.options.map((option, index) => {
          const mark = chosen === null ? undefined : index === choices.correctIndex ? "right" : index === chosen ? "wrong" : "rest";
          return <button key={index} type="button" data-mark={mark} disabled={chosen !== null} onClick={() => setChosen(index)}>
            <span><MathText text={option} /></span>
            {mark === "right" ? <Check size={20} aria-label="Right answer" /> : mark === "wrong" ? <X size={20} aria-label="Your answer" /> : null}
          </button>;
        })}
      </div>
      <div role="status" className="course-question-why">
        {chosen === null ? null : <><strong>{right ? "Correct" : "Not this time"}</strong>{question.explanation ? <p><MathText text={question.explanation} /></p> : null}<p className="text-ink-muted">From {question.lesson}</p></>}
      </div>
      <div className="course-question-foot">
        {chosen === null
          ? <Button variant="outline" onClick={() => done(false)}>{prize === "next" ? "Skip" : "Not now"}</Button>
          : right || prize === "next"
            ? <Button onClick={() => done(right)}>{PRIZE[prize]}</Button>
            : <><Button variant="outline" onClick={() => done(false)}>Not now</Button><Button onClick={another}>Try another question</Button></>}
      </div>
    </DialogContent>
  </Dialog>;
}
