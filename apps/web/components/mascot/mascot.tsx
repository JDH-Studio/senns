"use client";

import { useEffect, useState } from "react";
import { loadMascotSound, playMascotSound } from "@/lib/feedback-sounds";
import "./mascot.css";

/** The designer's animations (public/mascot). Every one is a 512 square with the feet in the same spot. */
const length = {
  resting: 0,
  waving: 1533,
  "thumbs-up": 0,
  sad: 0,
  dancing: 0,
  "pointing-left": 0,
  "pointing-right": 0,
  "mini-resting-and-blinking": 0,
  "mini-waving": 1533,
} as const;
export type MascotName = keyof typeof length;
const sounds: Partial<Record<MascotName, "thumbs" | "sad" | "hello" | "point" | "dance">> = { "thumbs-up": "thumbs", sad: "sad", dancing: "dance", waving: "hello", "pointing-left": "point", "pointing-right": "point" };

/** Changed animations and sounds get a new number, so a phone does not keep the old file. */
const version = "2";
const files = new Map<MascotName, Promise<Blob>>();
function film(name: MascotName) {
  let file = files.get(name);
  if (!file) {
    file = fetch(`/mascot/${name}.webp?v=${version}`).then((response) => (response.ok ? response.blob() : Promise.reject(new Error("Missing animation"))));
    files.set(name, file);
    file.catch(() => files.delete(name));
  }
  return file;
}

/** Fetches what a screen is about to show, so the robot answers at once. */
export function preloadMascot(...names: MascotName[]) {
  if (still()) return;
  for (const name of names) {
    void film(name).catch(() => undefined);
    const effect = sounds[name];
    if (effect) loadMascotSound(effect);
  }
}

/** Students who ask for less motion, or are saving data, get the still picture. */
function still() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;
}

/**
 * Length 0: the file decides (resting and dancing repeat; thumbs up, sad and pointing hold their last picture).
 * The others play once, then stand still. `sound` plays the matching sound as the movement starts.
 * A browser does not restart an animated picture it has already shown, so each showing gets its own copy of the file.
 */
export function Mascot({ name, size, className, sound = false }: { name: MascotName; size: number; className?: string; sound?: boolean }) {
  const rest = name.startsWith("mini-") ? "/mascot/mini-rest.png" : "/mascot/rest.png";
  const [shown, setShown] = useState<{ name: MascotName; src: string }>();
  useEffect(() => {
    if (still()) return;
    let stopped = false;
    let url = "";
    let timer = 0;
    void film(name).then((blob) => {
      if (stopped) return;
      url = URL.createObjectURL(blob);
      setShown({ name, src: url });
      if (length[name]) timer = window.setTimeout(() => setShown({ name, src: rest }), length[name] + 100);
    }).catch(() => { /* The still picture stays. */ });
    return () => { stopped = true; window.clearTimeout(timer); if (url) URL.revokeObjectURL(url); };
  }, [name, rest]);
  const effect = sound ? sounds[name] : undefined;
  const playing = shown?.name === name;
  useEffect(() => (effect && playing ? playMascotSound(effect) : undefined), [effect, playing]);
  // eslint-disable-next-line @next/next/no-img-element -- an animated picture must be used as it is
  return <img src={shown?.name === name ? shown.src : rest} alt="" width={size} height={size} className={className ? `mascot ${className}` : "mascot"} draggable={false} />;
}
