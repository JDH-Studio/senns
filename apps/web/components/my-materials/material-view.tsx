"use client";

import { preloadMascot } from "@/components/mascot/mascot";
import { Headphones } from "lucide-react";
import { type FormEvent, useMemo, useRef, useState, useEffect } from "react";
import type { Lesson } from "@semms/api";
import { pluralize } from "@semms/core";
import { AnswerFeedback } from "@/components/attempt/answer-feedback";
import { QuestionLegend } from "@/components/attempt/question-legend";
import { QuestionOptions } from "@/components/attempt/question-options";
import { LessonBlocks } from "@/components/lesson/blocks";
import { ListenBar, useLessonVoice } from "@/components/lesson/listen";
import { MathText } from "@/components/math/math-text";
import { StageProgress } from "@/components/shell/focus-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FooterBar, Group, Screen } from "@/components/ui/list";
import { lessonBlocks, type MyAnswer, type MyMaterial } from "@/lib/my-materials";

export type MaterialTab = "lesson" | "quiz" | "ask";
const tabs: { id: MaterialTab; label: string }[] = [{ id: "lesson", label: "Lesson" }, { id: "quiz", label: "Quiz" }, { id: "ask", label: "Ask" }];

export function MaterialTabs({ tab, onTab, shared }: { tab: MaterialTab; onTab: (tab: MaterialTab) => void; shared?: boolean }) {
  return <nav className="section-tabs" aria-label="Parts of these notes">
    {tabs.filter(({ id }) => !shared || id !== "ask").map(({ id, label }) => <button key={id} type="button" aria-pressed={tab === id} onClick={() => onTab(id)}>{label}</button>)}
  </nav>;
}

/** `sharedBy` names the owner when a study group member is reading. Asking is for the owner only. */
export function MaterialLesson({ material, onTab, sharedBy }: { material: MyMaterial; onTab: (tab: MaterialTab) => void; sharedBy?: string }) {
  const whose = sharedBy ? `${sharedBy}'s` : "your";
  const { key_points: points, sections } = material.lesson;
  const spoken = useMemo(() => ({ title: material.title, blocks: [
    { type: "heading", level: 3, text: "Key points" }, { type: "list", ordered: false, items: points.map((point) => point.text) },
    ...sections.flatMap(lessonBlocks)] }) as unknown as Lesson, [material.title, points, sections]);
  const voice = useLessonVoice(spoken);
  return <Screen narrow>
    <MaterialTabs tab="lesson" onTab={onTab} shared={Boolean(sharedBy)} />
    <Group title="Key points">
      <ol className="key-points">{points.map((point) => <li key={point.text}><span><MathText text={point.text} /></span><span className="page-label">Page {point.page}</span></li>)}</ol>
    </Group>
    <article className="group-box document-sheet">
      {sections.map((section) => <section key={section.heading} className="notes-section">
        <LessonBlocks blocks={lessonBlocks(section)} />
        <span className="page-label">From page {section.page} of {whose} notes</span>
      </section>)}
    </article>
    <p className="screen-pad text-sm text-ink-muted">Written by AI from {whose} notes. It can make mistakes, so check anything important.</p>
    <FooterBar className={voice.open ? "with-listen" : undefined}>
      {voice.open ? <ListenBar voice={voice} /> : voice.supported ? <Button variant="outline" onClick={voice.start}><Headphones size={19} aria-hidden />Listen</Button> : null}
      <Button onClick={() => onTab("quiz")}>Take the quiz</Button>
    </FooterBar>
  </Screen>;
}

export function MaterialQuiz({ material, onTab, onFinish, sharedBy }: { material: MyMaterial; onTab: (tab: MaterialTab) => void; onFinish: (answers: Record<number, number>) => void; sharedBy?: string }) {
  useEffect(() => preloadMascot("thumbs-up", "sad"), []);
  const all = material.questions;
  const heading = useRef<HTMLHeadingElement>(null);
  const [round, setRound] = useState(() => all.map((_, index) => index));
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [shown, setShown] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const number = round[at];
  const start = (next: number[]) => { setRound(next); setAt(0); setPicked(null); setShown(false); setAnswers({}); };

  if (number === undefined) {
    const missed = round.filter((index) => answers[index] !== all[index]!.correct);
    const right = round.length - missed.length;
    return <Screen narrow>
      <MaterialTabs tab="quiz" onTab={onTab} shared={Boolean(sharedBy)} />
      <Group title={`You got ${right} of ${round.length} right`} note={missed.length ? "Read these parts again, then try them once more." : "Nothing missed. Well done."}>
        {missed.length ? <ol className="key-points">{missed.map((index) => <li key={index}><span><MathText text={all[index]!.prompt} /></span><span className="page-label">Page {all[index]!.page}</span></li>)}</ol> : null}
      </Group>
      <FooterBar>
        <Button variant="outline" onClick={() => start(all.map((_, index) => index))}>Start again</Button>
        {missed.length ? <Button onClick={() => start(missed)}>Try the {missed.length === 1 ? "question" : `${missed.length} questions`} you missed</Button> : <Button onClick={() => onTab("lesson")}>Back to the lesson</Button>}
      </FooterBar>
    </Screen>;
  }
  const question = all[number]!;
  const options = question.options.map((body, index) => ({ id: String(index), body }));
  const next = () => {
    if (at === round.length - 1 && round.length === all.length) onFinish(answers);
    setAt(at + 1); setPicked(null); setShown(false);
    requestAnimationFrame(() => heading.current?.focus());
  };
  return <Screen narrow>
    <div className="notes-quiz-head"><MaterialTabs tab="quiz" onTab={onTab} shared={Boolean(sharedBy)} /><StageProgress value={at + (shown ? 1 : 0)} max={round.length} label="Questions answered" /></div>
    <div className="group-box stage"><div className="stage-middle">
      <QuestionOptions name={`notes-${number}`} legend={<QuestionLegend ref={heading} position={at + 1} total={round.length} prompt={question.prompt} />}
        options={options} value={picked} onChange={setPicked} disabled={shown} reveal={shown ? { correctOptionId: String(question.correct) } : null} />
    </div></div>
    <div aria-live="polite">{shown ? <>
      <AnswerFeedback correct={picked === String(question.correct)} explanation={`${question.explanation} (Page ${question.page} of ${sharedBy ? `${sharedBy}'s` : "your"} notes.)`} options={options} correctOptionId={String(question.correct)} selectedOptionId={picked} animate />
    </> : null}</div>
    <FooterBar>{shown ? <Button onClick={next}>{at === round.length - 1 ? "Finish" : "Next question"}</Button>
      : <Button disabled={picked === null} onClick={() => { setAnswers({ ...answers, [number]: Number(picked) }); setShown(true); }}>Check answer</Button>}</FooterBar>
  </Screen>;
}

export function MaterialAsk({ material, turns, left, waiting, error, onAsk, onTab }: { material: MyMaterial; turns: MyAnswer[]; left: number; waiting: string | null; error?: string | null; onAsk: (question: string) => void; onTab: (tab: MaterialTab) => void }) {
  const [text, setText] = useState("");
  const send = (event: FormEvent) => { event.preventDefault(); if (!text.trim() || waiting) return; onAsk(text.trim()); setText(""); };
  const ideas = material.lesson.sections.slice(0, 3).map((section) => `Explain "${section.heading}" in simple words`);
  return <Screen narrow>
    <MaterialTabs tab="ask" onTab={onTab} />
    <div className="group-box ask-list" aria-live="polite">
      {!turns.length && !waiting ? <>
        <div><h2 className="text-lg font-bold">Ask about these notes</h2><p className="mt-1 text-ink-muted">Answers come only from your notes, with the page they came from.</p></div>
        <div className="ask-ideas">{ideas.map((idea) => <button key={idea} type="button" onClick={() => onAsk(idea)} disabled={!left}>{idea}</button>)}</div>
      </> : null}
      {turns.map((turn, index) => <Turn key={index} turn={turn} />)}
      {waiting ? <div className="ask-turn"><p className="ask-question">{waiting}</p><p className="ask-answer text-ink-muted">Looking through your notes</p></div> : null}
      {error ? <p role="alert" className="text-danger">{error}</p> : null}
    </div>
    <form onSubmit={send} className="contents"><FooterBar className="ask-bar">
      <Input aria-label="Your question" maxLength={300} placeholder={left ? "Ask about your notes" : "Questions open again tomorrow"} value={text} disabled={!left} onChange={(event) => setText(event.target.value)} />
      <Button type="submit" disabled={!text.trim() || !left} loading={Boolean(waiting)}>Ask</Button>
      <p>{left ? `${pluralize(left, "question")} left today` : "You have used today's questions."}</p>
    </FooterBar></form>
  </Screen>;
}

function Turn({ turn }: { turn: MyAnswer }) {
  const [open, setOpen] = useState<number | null>(null);
  return <div className="ask-turn">
    <p className="ask-question">{turn.question}</p>
    <div className="ask-answer"><MathText text={turn.answer} /></div>
    {turn.found && turn.sources.length ? <div className="ask-sources"><span>From</span>
      {turn.sources.map((source, index) => <button key={index} type="button" className="page-label" aria-expanded={open === index} onClick={() => setOpen(open === index ? null : index)}>Page {source.page}</button>)}</div> : null}
    {open !== null ? <blockquote className="ask-passage">{turn.sources[open]!.text}</blockquote> : null}
  </div>;
}
