"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import { Check, X } from "lucide-react";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { Mascot, preloadMascot, type MascotName } from "@/components/mascot/mascot";
import { Button } from "@/components/ui/button";
import styles from "./product-tour.module.css";

/** The robot shows a new student around Home: hello, first lesson, first question, streak, goodbye. */
const steps: { text: string; robot: MascotName; target?: string; ask?: boolean }[] = [
  { text: "Hi, I’m Sennie, your study buddy. Let me show you around.", robot: "waving" },
  { text: "Your lessons start here. Senns remembers where you stopped.", robot: "pointing-left", target: "continue" },
  { text: "Try one. Which reading method helps you find one fact quickly?", robot: "resting", ask: true },
  { text: "This is your streak. Study a little every day to keep it going.", robot: "pointing-right", target: "streak" },
  { text: "Lost? Tap me in the corner of your course pages.", robot: "waving" },
];
const options = ["Skimming", "Scanning", "Proofreading"];
const size = 150;
/** Stands the robot so that its finger touches the lit part. The numbers are where the finger is in the designer's 512 picture. */
function beside(name: MascotName, box: { top: number; left: number; width: number; height: number }): CSSProperties {
  const up = name === "pointing-right"; // the streak sits at the top, so this one reaches up to it
  const x = ((up ? 394 : 117) / 512) * size;
  const y = (265 / 512) * size;
  const toX = up ? box.left + 6 : box.left + box.width - 2;
  const toY = up ? box.top + box.height - 4 : box.top + box.height / 2;
  return { position: "fixed", left: toX - x, top: toY - y, transformOrigin: `${x}px ${y}px`, transform: up ? "rotate(-35deg)" : undefined };
}

export function ProductTour({ owner, ready }: { owner: string; ready: boolean }) {
  const router = useRouter();
  const client = useQueryClient();
  const asked = useSearchParams().get("tour") === "1";
  const [step, setStep] = useState(0);
  const [answer, setAnswer] = useState<number | null>(null);
  const [spot, setSpot] = useState<{ top: number; left: number; width: number; height: number } | null>(null);
  const [closed, setClosed] = useState(false);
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
      try { setLocallyDone(localStorage.getItem(key) === "done"); } catch { setLocallyDone(false); }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [key]);
  const open = ready && status.data?.profile_ready === true && (asked || (!closed && !locallyDone && !status.data.completed));
  function dismiss() {
    setClosed(true);
    try { localStorage.setItem(key, "done"); } catch { /* Account persistence remains available. */ }
    finish.mutate();
    setStep(0);
    setAnswer(null);
    if (asked) router.replace("/home", { scroll: false });
  }
  // The browser keeps the keyboard inside an open dialog and gives the focus back when it closes.
  useEffect(() => { if (open && dialog.current && !dialog.current.open) { dialog.current.showModal(); dialog.current.focus(); } }, [open]);
  const current = steps[step] ?? steps[0]!;
  const last = step === steps.length - 1;
  const target = open ? current.target : undefined;
  // Everything the tour shows is fetched as it opens, so no step waits for its picture.
  useEffect(() => { if (open) preloadMascot("waving", "pointing-left", "pointing-right", "thumbs-up", "sad"); }, [open]);
  // Follows the lit part of Home. Where there is none (no courses yet), the robot just talks.
  useEffect(() => {
    if (!target) return;
    const element = document.querySelector<HTMLElement>(`[data-tour="${target}"]`);
    element?.scrollIntoView({ block: "nearest" });
    const measure = () => {
      const box = element?.getBoundingClientRect();
      setSpot(box?.width ? { top: box.top - 6, left: box.left - 6, width: box.width + 12, height: box.height + 12 } : null);
    };
    const frame = window.requestAnimationFrame(measure);
    window.addEventListener("resize", measure);
    return () => { window.cancelAnimationFrame(frame); window.removeEventListener("resize", measure); };
  }, [target]);
  if (!open) return null;
  const lit = current.target ? spot : null;
  // The robot takes whichever half of the screen the lit part is not in.
  const high = lit ? lit.top + lit.height / 2 > window.innerHeight / 2 : false;
  const robot = current.ask && answer !== null ? (answer === 1 ? "thumbs-up" : "sad") : current.robot;
  const text = current.ask && answer !== null ? (answer === 1 ? "Correct! It is scanning." : "Not quite. It is scanning. You’ll get the next one.") : current.text;
  return <dialog ref={dialog} tabIndex={-1} className={styles.tour} data-lit={lit ? true : undefined} data-high={high || undefined} aria-label="Introduction to Senns" onCancel={event => { event.preventDefault(); dismiss(); }}>
    {lit ? <div className={styles.spot} style={lit as CSSProperties} aria-hidden /> : null}
    <button type="button" className={styles.skip} onClick={dismiss}>{last ? <X size={20} aria-label="Close" /> : "Skip"}</button>
    <div className={styles.guide}>
      <div className={styles.bubble} aria-live="polite" aria-atomic="true">
        <p>{text}</p>
        {current.ask ? <div className={styles.options}>{options.map((option, index) => <button key={option} type="button" disabled={answer !== null} data-state={answer === null ? undefined : index === 1 ? "right" : index === answer ? "wrong" : undefined} onClick={() => setAnswer(index)}>{option}{answer !== null && index === 1 ? <Check size={16} aria-label="correct" /> : null}</button>)}</div> : null}
        <div className={styles.foot}>
          {step ? <button type="button" className="text-action" onClick={() => setStep(step - 1)}>Back</button> : <span />}
          <span className={styles.dots} role="img" aria-label={`Step ${step + 1} of ${steps.length}`}>{steps.map((item, index) => <i key={item.text} data-on={index === step || undefined} />)}</span>
          <Button size="sm" onClick={() => { if (last) dismiss(); else setStep(step + 1); }}>{last ? "Start learning" : "Next"}</Button>
        </div>
      </div>
      {lit && current.robot.startsWith("pointing") ? null : <Mascot key={`${step}-${robot}`} sound name={robot} size={190} />}
    </div>
    {lit && current.robot.startsWith("pointing") ? <div style={beside(current.robot, lit)}><Mascot key={step} sound name={current.robot} size={size} /></div> : null}
  </dialog>;
}
