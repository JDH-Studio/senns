"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Check, Clock3 } from "lucide-react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { GameIcon } from "@/components/play/game-icon";
import { Button } from "@/components/ui/button";
import { CourseTile, IconLead, Row, RowValue } from "@/components/ui/list";
import styles from "./product-tour.module.css";

const games = ["ayo", "words", "pour", "lights", "arrows", "pairs"] as const;
/** The same four pages as the introduction in the mobile app (src/app/intro.tsx there). The pictures are examples. */
const steps: { title: string; text: string; picture: ReactNode }[] = [
  { title: "Learn your courses", text: "Short lessons for the courses you take. Senns remembers where you stopped.", picture: <div className={styles.box}>
    <div className={styles.course}><CourseTile code="BIO 101" /><div><strong>General Biology I</strong><span className={styles.bar}><i /></span></div></div>
    <Row lead={<span className="step-mark" data-state="completed"><Check size={16} strokeWidth={3} /></span>} title="What living things share" />
    <Row lead={<span className="step-mark" data-state="completed"><Check size={16} strokeWidth={3} /></span>} title="Parts of a cell" />
    <Row highlight lead={<span className="step-mark">3</span>} title="Cell membranes" trail={<RowValue strong>Continue</RowValue>} />
  </div> },
  { title: "Practise before the exam", text: "Take topic quizzes and timed mock exams, and see why each answer is right or wrong.", picture: <div className={`${styles.box} ${styles.quiz}`}>
    <strong>Which part of the cell releases most of its energy?</strong>
    <div className="answer"><span className="answer-letter">A</span><span className="answer-text">Nucleus</span></div>
    <div className="answer" data-state="right"><span className="answer-letter"><Check size={17} strokeWidth={3} /></span><span className="answer-text">Mitochondrion</span></div>
    <div className="answer"><span className="answer-letter">C</span><span className="answer-text">Ribosome</span></div>
  </div> },
  { title: "Plan your day", text: "Add your tasks and count down to your next exam, all on your Home page.", picture: <div className={styles.box}>
    <Row lead={<span className="step-mark" />} title="Read cell division notes" trail={<RowValue>Today</RowValue>} />
    <Row lead={<span className="step-mark" />} title="Finish GST 111 essay" trail={<RowValue>Tomorrow</RowValue>} />
    <Row lead={<IconLead icon={Clock3} tone="amber" />} title="BIO 101 exam" trail={<RowValue strong>9 days left</RowValue>} />
  </div> },
  { title: "Learn through play", text: "Play games made from your courses, or battle a classmate on the same questions.", picture: <div className={`${styles.box} ${styles.games}`}>{games.map(game => <GameIcon key={game} game={game} />)}</div> },
];

export function ProductTour({ owner, ready }: { owner: string; ready: boolean }) {
  const router = useRouter();
  const client = useQueryClient();
  const [step, setStep] = useState(0);
  const [closed, setClosed] = useState(false);
  const [replay, setReplay] = useState(false);
  const [locallyDone, setLocallyDone] = useState(true);
  const dialog = useRef<HTMLDialogElement>(null);
  const key = `scholau.tour.v1:${owner}`;
  const status = useQuery({
    queryKey: ["semms", "product-tour", owner],
    enabled: ready,
    queryFn: async () => {
      const result = await getBrowserSupabase().rpc("get_product_tour_v1");
      if (result.error) throw result.error;
      return result.data as { completed: boolean; profile_ready: boolean };
    },
    staleTime: Infinity,
    retry: 1,
  });
  const finish = useMutation({
    mutationFn: async () => {
      const result = await getBrowserSupabase().rpc("complete_product_tour_v1");
      if (result.error) throw result.error;
    },
    retry: 2,
    onSuccess: () => { client.setQueryData(["semms", "product-tour", owner], { completed: true, profile_ready: true }); },
  });
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setReplay(new URLSearchParams(window.location.search).get("tour") === "1");
      try { setLocallyDone(localStorage.getItem(key) === "done"); } catch { setLocallyDone(false); }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [key]);
  const open = ready && !closed && status.data?.profile_ready === true && (replay || (!locallyDone && !status.data.completed));
  function dismiss() {
    setClosed(true);
    try { localStorage.setItem(key, "done"); } catch { /* Account persistence remains available. */ }
    finish.mutate();
    if (replay) router.replace("/home", { scroll: false });
  }
  // The browser keeps the keyboard inside an open dialog and gives the focus back when it closes.
  useEffect(() => { if (open && dialog.current && !dialog.current.open) { dialog.current.showModal(); dialog.current.focus(); } }, [open]);
  if (!open) return null;
  const current = steps[step] ?? steps[0]!;
  const last = step === steps.length - 1;
  return <dialog ref={dialog} tabIndex={-1} className={styles.tour} aria-label="Introduction to Senns" onCancel={event => { event.preventDefault(); dismiss(); }}>
    <div className={styles.top}>
      {step ? <button type="button" className="text-action" onClick={() => setStep(step - 1)}>Back</button> : <span />}
      {last ? null : <button type="button" className="text-action" onClick={dismiss}>Skip</button>}
    </div>
    <div className={styles.page}>
      <div className={styles.picture} aria-hidden>{current.picture}</div>
      <div aria-live="polite" aria-atomic="true"><h2>{current.title}</h2><p>{current.text}</p></div>
    </div>
    <div className={styles.foot}>
      <div className={styles.dots} role="img" aria-label={`Page ${step + 1} of ${steps.length}`}>{steps.map((item, index) => <i key={item.title} data-on={index === step || undefined} />)}</div>
      <Button block onClick={() => { if (last) dismiss(); else setStep(step + 1); }}>{last ? "Start learning" : "Next"}</Button>
    </div>
  </dialog>;
}
