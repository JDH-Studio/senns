"use client";

import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { qk } from "@semms/api";
import { usePuzzleLibrary, useSemmsApi, useWordHuntCourses } from "@semms/api/react";
import type { HuntCourse, PuzzleLevel, PuzzleRun } from "@semms/core";
import { ScreenBar } from "@/components/shell/screen-bar";
import { NativeSelect } from "@/components/ui/input";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { courseKey, GENERAL } from "./course-choice";
import { useCoursePlay } from "./course-question";
import { Game } from "./puzzle-player";

type CourseGame = "words" | "pairs";
const TITLE: Record<CourseGame, string> = { words: "Word hunt", pairs: "Pairs" };
/** Courses that made no puzzle, with the lessons they had then. They are left out of the menu until that number changes. */
const skipKey = (game: CourseGame, user: string) => `scholau:${game}:skip:${user}`;
const clearedIn = (game: CourseGame, course: HuntCourse) => (game === "pairs" ? course.pairs_cleared : course.cleared) ?? [];

/** Word hunt or Pairs for one course at a time, made from that course's own lessons, or the general puzzles anyone can play. */
export function CourseGames({ game, userId, initialLevel }: { game: CourseGame; userId: string; initialLevel?: string }) {
  const courses = useWordHuntCourses(userId);
  const [picked, setPicked] = useState<string | null>(() => {
    if (initialLevel) return GENERAL;
    try { return typeof window === "undefined" ? null : localStorage.getItem(courseKey(userId)); } catch { return null; }
  });
  const [skipped, setSkipped] = useState<Record<string, number>>(() => {
    try { return JSON.parse(localStorage.getItem(skipKey(game, userId)) ?? "{}") as Record<string, number>; } catch { return {}; }
  });
  // A course chosen from the menu just now gives way to General. A remembered one gives way to the student's next course.
  const [tapped, setTapped] = useState("");
  function pick(id: string) {
    setPicked(id);
    setTapped(id);
    try { localStorage.setItem(courseKey(userId), id); } catch { /* The choice lasts until the page closes. */ }
  }
  const skip = useCallback((item: HuntCourse) => {
    setSkipped(now => {
      const list = { ...now, [item.id]: item.lessons };
      try { localStorage.setItem(skipKey(game, userId), JSON.stringify(list)); } catch { /* It is found again next time. */ }
      return list;
    });
  }, [game, userId]);
  const title = TITLE[game];
  if (courses.isPending) return <><ScreenBar title={title} back="/battles" /><LoadingState label="Loading your courses…" /></>;
  if (courses.isError) return <><ScreenBar title={title} back="/battles" /><ErrorState error={courses.error} title={`${title} is unavailable right now`} onRetry={() => void courses.refetch()} /></>;
  const ready = courses.data.filter(item => item.lessons > 0 && skipped[item.id] !== item.lessons);
  const course = picked === GENERAL ? undefined : ready.find(item => item.id === picked) ?? (tapped && tapped === picked ? undefined : ready[0]);
  return <div className="screen pairs-screen">
    <ScreenBar title={title} back="/battles" />
    {course
      ? <CourseRounds key={course.id} game={game} course={course} courses={ready} userId={userId} pick={pick} skip={skip} />
      : <GeneralRounds game={game} initialLevel={initialLevel} courses={ready} userId={userId} pick={pick} />}
  </div>;
}

function PickerBar({ value, courses, pick, levels, ordinal, cleared, setLevel }: { value: string; courses: HuntCourse[]; pick: (id: string) => void; levels: PuzzleLevel[]; ordinal?: number; cleared: (level: PuzzleLevel) => boolean; setLevel: (ordinal: number) => void }) {
  return <div className="hunt-bar">
    <NativeSelect aria-label="Course" value={value} onChange={event => pick(event.target.value)}>
      <option value={GENERAL}>General</option>
      {courses.map(item => <option key={item.id} value={item.id}>{item.code} {item.title}</option>)}
    </NativeSelect>
    {ordinal ? <NativeSelect aria-label="Level" value={ordinal} onChange={event => setLevel(Number(event.target.value))}>
      {levels.map(item => <option key={item.id} value={item.ordinal}>Level {item.ordinal}{cleared(item) ? " ✓" : ""}</option>)}
    </NativeSelect> : null}
  </div>;
}

/** The mixed puzzles that need no course. */
function GeneralRounds({ game, initialLevel, courses, userId, pick }: { game: CourseGame; initialLevel?: string; courses: HuntCourse[]; userId: string; pick: (id: string) => void }) {
  const library = usePuzzleLibrary(userId);
  const levels = library.data?.levels.filter(item => item.game === game) ?? [];
  const cleared = (item: PuzzleLevel) => Boolean(library.data?.progress.some(done => done.level_id === item.id));
  const [picked, setPicked] = useState<number | null>(null);
  const level = levels.find(item => item.ordinal === picked) ?? levels.find(item => item.id === initialLevel) ?? levels.find(item => !cleared(item)) ?? levels[0];
  // Stay on the level being played after it counts as finished.
  if (level && picked === null) setPicked(level.ordinal);
  return <>
    <PickerBar value={GENERAL} courses={courses} pick={pick} levels={levels} ordinal={level?.ordinal} cleared={cleared} setLevel={setPicked} />
    {level
      ? <Game key={level.id} level={level} userId={userId} cloud={library.data?.runs.find(run => run.level_id === level.id)} hasNext={levels.some(item => item.ordinal === level.ordinal + 1)} next={() => setPicked(level.ordinal + 1)} />
      : library.isPending ? <LoadingState label="Loading puzzles…" />
        : <ErrorState error={library.error} title="These puzzles did not load" onRetry={() => void library.refetch()} />}
  </>;
}

function CourseRounds({ game, course, courses, userId, pick, skip }: { game: CourseGame; course: HuntCourse; courses: HuntCourse[]; userId: string; pick: (id: string) => void; skip: (course: HuntCourse) => void }) {
  const api = useSemmsApi();
  const qc = useQueryClient();
  const hunts = useQuery({
    queryKey: ["word-hunt", userId, course.id], staleTime: 300_000, enabled: game === "words",
    queryFn: async () => {
      const response = await fetch(`/api/word-hunt?course=${course.id}`);
      if (!response.ok) throw new Error("The puzzles did not load.");
      return (await response.json() as { levels: PuzzleLevel[] }).levels;
    },
  });
  const play = useCoursePlay(userId, game === "pairs" ? course.id : undefined);
  const source = game === "pairs" ? play : hunts;
  const levels = (game === "pairs" ? play.data?.pairs : hunts.data) ?? [];
  // The round stays put while it is played, even after it counts as finished.
  const [round, setRound] = useState<number | null>(null);
  const [first] = useState(() => clearedIn(game, course));
  const level = levels.find(item => item.ordinal === round) ?? levels.find(item => !first.includes(item.ordinal)) ?? levels[0];
  const ordinal = level?.ordinal ?? 0;
  const save = useCallback(async (run: PuzzleRun) => {
    if (!run.completed) return run;
    const { cleared } = await (game === "pairs" ? api.finishCoursePairs : api.finishWordHunt)({ id: run.id, courseId: course.id, round: ordinal });
    qc.setQueryData<HuntCourse[]>(qk.wordHunts(userId), list => list?.map(item => item.id === course.id ? { ...item, [game === "pairs" ? "pairs_cleared" : "cleared"]: cleared } : item));
    return run;
  }, [api, course.id, game, ordinal, qc, userId]);
  const empty = source.isSuccess && !levels.length;
  useEffect(() => { if (empty) skip(course); }, [course, empty, skip]);

  return <>
    <PickerBar value={course.id} courses={courses} pick={pick} levels={levels} ordinal={level?.ordinal} cleared={item => clearedIn(game, course).includes(item.ordinal)} setLevel={setRound} />
    {level
      ? <Game key={level.id} level={level} userId={userId} save={save} hasNext={levels.some(item => item.ordinal === ordinal + 1)} next={() => setRound(ordinal + 1)} />
      : source.isError ? <ErrorState error={source.error} title="This puzzle did not load" onRetry={() => void source.refetch()} />
        : <LoadingState label="Making your puzzle…" />}
  </>;
}
