"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useQueries } from "@tanstack/react-query";
import { useSemmsApi, useWordHuntCourses } from "@semms/api/react";
import type { SwipeStatement } from "@semms/core";
import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/input";
import { ScreenBar } from "@/components/shell/screen-bar";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { GENERAL_SWIPE } from "@semms/core";
import { useCoursePlay } from "./course-question";
import { loadGameSounds, playGameSound, wakeGameSound } from "./game-sound";
import "./swipe-game.css";

const GENERAL = "general";
const roundKey = (user: string, course: string) => `scholau:swipe:round:${user}:${course}`;
const NO_SWIPES: SwipeStatement[] = [];
const mix = (items: SwipeStatement[]) => items.map((item, i) => ({ item, sort: Math.random() + i / 10000 })).sort((a, b) => a.sort - b.sort).map(({ item }) => item);
const dealGeneral = () => mix(GENERAL_SWIPE).slice(0, 12);
const subscribeRound = (notify: () => void) => { window.addEventListener("swipe-round-change", notify); return () => window.removeEventListener("swipe-round-change", notify); };
const readRound = (user: string, course: string) => { try { return Math.max(1, Number(localStorage.getItem(roundKey(user, course))) || 1); } catch { return 1; } };

export function SwipeGame({ userId, preview = false }: { userId: string; preview?: boolean }) {
  const courses = useWordHuntCourses(userId);
  const mounted = useSyncExternalStore(() => () => undefined, () => true, () => false);
  const initialDeal = useMemo(() => mounted ? dealGeneral() : NO_SWIPES, [mounted]);
  const [courseId, setCourseId] = useState(GENERAL);
  const round = useSyncExternalStore(subscribeRound, () => readRound(userId, courseId), () => 1);
  const [statements, setStatements] = useState<SwipeStatement[]>([]);
  const [at, setAt] = useState(0);
  const [choice, setChoice] = useState<boolean | null>(null);
  const [score, setScore] = useState(0);
  const [done, setDone] = useState(false);
  const [drag, setDrag] = useState(0);
  const [saveFailed, setSaveFailed] = useState(false);
  const start = useRef<number | null>(null);
  const api = useSemmsApi();
  const available = courses.data?.filter(course => course.lessons > 0) ?? [];
  const checks = useQueries({
    queries: available.map(item => ({
      queryKey: ["course-play", userId, item.id],
      staleTime: 300_000,
      queryFn: async () => {
        const response = await fetch(`/api/course-play?course=${item.id}`);
        if (!response.ok) throw new Error("The course did not load.");
        return await response.json() as { swipe: SwipeStatement[] };
      },
    })),
  });
  const ready = available.filter((_, index) => (checks[index]?.data?.swipe.length ?? 0) >= 6);
  const course = ready.find(item => item.id === courseId);
  const play = useCoursePlay(userId, course?.id);
  const courseStatements = play.data?.swipe ?? NO_SWIPES;
  useEffect(() => { loadGameSounds("switch", "found"); }, []);
  // General is dealt only after hydration; course requests never block this deck.
  const loadingCourse = courseId !== GENERAL
    && (courses.isPending || checks.some(check => check.isPending) || (course && play.isPending));
  const courseError = courseId !== GENERAL && courses.isError;
  const playError = Boolean(course && play.isError);
  const cards = course ? courseStatements : statements.length ? statements : initialDeal;
  const active = cards[at];

  function pickCourse(next: string) {
    setCourseId(next);
    setChoice(null); setDone(false); setAt(0); setScore(0);
    if (next === GENERAL) setStatements(dealGeneral());
  }

  async function answer(value: boolean) {
    if (!active || choice !== null || done) return;
    wakeGameSound();
    const right = value === active.answer;
    setChoice(value); setDrag(value ? 1 : -1); if (right) setScore(n => n + 1);
    playGameSound(right ? "found" : "switch", { volume: right ? .46 : .32 });
    if (!right) { setDrag(0); return; }
    window.setTimeout(async () => {
      if (at + 1 < cards.length) { setAt(n => n + 1); setChoice(null); setDrag(0); return; }
      finishRound();
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 80 : 620);
  }

  async function finishRound() {
    setDone(true);
    if (preview) return;
    try { await api.finishSwipe({ id: crypto.randomUUID(), courseId: course?.id, round }); setSaveFailed(false); }
    catch { setSaveFailed(true); }
  }

  async function retrySave() {
    await finishRound();
  }

  function advance() {
    if (at + 1 >= cards.length) { setAt(cards.length); void finishRound(); return; }
    setAt(n => n + 1); setChoice(null); setDrag(0);
  }

  useEffect(() => {
    function keys(event: KeyboardEvent) {
      if (event.target instanceof HTMLElement && /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
        event.preventDefault();
        if (choice !== null && choice !== active?.answer) advance();
        else void answer(event.key === "ArrowRight");
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });

  function restart() {
    if (!course) setStatements(dealGeneral());
    setAt(0); setChoice(null); setScore(0); setDone(false); setDrag(0);
    const next = round >= 40 ? 1 : round + 1;
    try { localStorage.setItem(roundKey(userId, course?.id ?? GENERAL), String(next)); window.dispatchEvent(new Event("swipe-round-change")); } catch { /* XP still saves on the server. */ }
  }
  function pointerDown(event: React.PointerEvent<HTMLElement>) { if (choice === active?.answer) return; start.current = event.clientX; event.currentTarget.setPointerCapture(event.pointerId); }
  function pointerMove(event: React.PointerEvent<HTMLElement>) { if (start.current === null) return; setDrag(Math.max(-1, Math.min(1, (event.clientX - start.current) / 130))); }
  function pointerUp(event: React.PointerEvent<HTMLElement>) {
    if (choice !== null && choice !== active?.answer) { advance(); return; }
    if (start.current === null) return;
    const distance = event.clientX - start.current; start.current = null;
    if (Math.abs(distance) > 56) void answer(distance > 0); else setDrag(0);
  }

  return <div className="screen swipe-screen">
    <ScreenBar title="Swipe true or false" back="/battles" />
    <div className="swipe-toolbar">
      <NativeSelect aria-label="Course" value={courseId} onChange={event => pickCourse(event.target.value)}>
        <option value={GENERAL}>General</option>
        {ready.map(item => (
          <option key={item.id} value={item.id}>
            {item.code} {item.title}
          </option>
        ))}
      </NativeSelect>
      <span>{done ? cards.length : Math.min(at + 1, cards.length)} / {cards.length}</span>
    </div>
    {loadingCourse ? (
      <LoadingState label="Getting your cards…" />
    ) : courseError ? (
      <ErrorState
        error={courses.error}
        title="Swipe is unavailable right now"
        onRetry={() => void courses.refetch()}
      />
    ) : playError ? (
      <ErrorState
        error={play.error}
        title="These cards did not load"
        onRetry={() => void play.refetch()}
      />
    ) : !cards.length ? (
      <LoadingState label="Getting your cards…" />
    ) : !active || done ? (
      <section className="swipe-result">
        {score >= Math.ceil(cards.length * .8) ? (
          <div className="swipe-confetti" aria-hidden="true">
            {Array.from({ length: 14 }, (_, i) => (
              <i key={i} style={{ "--i": i } as React.CSSProperties} />
            ))}
          </div>
        ) : null}
        <p className="swipe-score">{score} <span>of {cards.length}</span></p>
        <h2>{score === cards.length ? "Perfect run" : "Nice work"}</h2>
        <p>Every swipe helps the facts stick.</p>
        {saveFailed && !preview ? <p role="status">Not saved yet</p> : null}
        {saveFailed && !preview ? (
          <Button variant="outline" onClick={() => void retrySave()}>Retry save</Button>
        ) : null}
        <Button onClick={restart}>Play again</Button>
      </section>
    ) : (
      <>
      <section className="swipe-play">
        <div className="swipe-arrows" aria-hidden="true"><span><X /> False</span><span>True <Check /></span></div>
        <div className="swipe-deck">
        <div className="swipe-card-stack" aria-hidden="true" />
        <article
          key={at}
          className="swipe-card"
          data-choice={choice === null ? undefined : choice === active.answer ? "right" : "wrong"}
          data-flying={choice === active.answer || undefined}
          style={{ transform: `translateX(${drag * 150}px) rotate(${drag * 14}deg)` }}
          onPointerDown={pointerDown}
          onPointerMove={pointerMove}
          onPointerUp={pointerUp}
          onPointerCancel={() => { start.current = null; setDrag(0); }}
        >
          <span className="swipe-drag-label" data-side={drag > 0 ? "true" : "false"} data-visible={Math.abs(drag) > .12 || undefined}>{drag > 0 ? "TRUE" : "FALSE"}</span>
          <p>{active.text}</p>
          {choice === null ? <small>Swipe or choose below</small> : <div className="swipe-feedback"><strong>{choice === active.answer ? "That’s right" : "Not quite"}</strong><span>{active.explanation}</span><small>From {active.lesson}</small></div>}
        </article>
        </div>
        <div className="swipe-actions">{choice !== null && choice !== active.answer ? <Button style={{ gridColumn: "1 / -1" }} onClick={() => advance()}>Next</Button> : <><Button variant="outline" onClick={() => void answer(false)} disabled={choice !== null}><X /> False</Button><Button onClick={() => void answer(true)} disabled={choice !== null}><Check /> True</Button></>}</div>
      </section>
      <p className="swipe-scoreline">{score} right so far</p>
      </>
    )}
  </div>;
}
