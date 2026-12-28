"use client";

import { useState } from "react";
import { ScreenBar } from "@/components/shell/screen-bar";
import { ShellFrame } from "@/components/shell/shell-frame";
import type { MyMaterial } from "@/lib/my-materials";
import { AddNotes } from "./add-notes";
import { MaterialLibrary } from "./library";
import { MaterialAsk, MaterialLesson, MaterialQuiz, type MaterialTab } from "./material-view";
import "./my-materials.css";

const passage = "Osmosis is the net movement of water molecules through a selectively permeable membrane from a region of higher water potential to a region of lower water potential. A plant cell placed in pure water takes in water and becomes turgid. In a strong salt or sugar solution it loses water and becomes plasmolysed.";
const material: MyMaterial = {
  id: "sample", title: "Cell membrane and transport", course_code: "BIO 101", pages: 9, created_at: "2026-12-28T10:00:00Z", best_score: null, questions_left: 8,
  lesson: {
    key_points: [
      { text: "The cell membrane is a phospholipid bilayer with proteins in it.", page: 1 },
      { text: "Diffusion and osmosis need no energy from the cell.", page: 3 },
      { text: "Active transport moves substances against the gradient and uses ATP.", page: 6 },
      { text: "Plant cells become turgid in pure water. Animal cells burst.", page: 4 },
    ],
    sections: [
      { heading: "What the membrane is made of", page: 1, paragraphs: ["The membrane has two layers of phospholipids. Each one has a head that attracts water and two tails that repel it, so the tails face inwards, away from the water on both sides.", "Proteins sit in this double layer. Some are channels, some carry substances across, and some help cells recognise each other."], points: [], example: null },
      { heading: "Osmosis", page: 4, paragraphs: ["Osmosis is the movement of water through a selectively permeable membrane, from higher to lower water potential."], points: ["In pure water, a plant cell takes in water and becomes turgid.", "In a strong salt solution, it loses water and becomes plasmolysed."], example: "Your notes use raisins left in water: they swell because water moves in through the skin." },
    ],
  },
  questions: [
    { prompt: "What happens to a plant cell placed in a strong salt solution?", options: ["It bursts", "It becomes turgid", "It loses water and becomes plasmolysed", "Nothing changes"], correct: 2, explanation: "The solution outside has a lower water potential, so water leaves the cell.", page: 4 },
    { prompt: "Which process uses ATP?", options: ["Osmosis", "Active transport", "Simple diffusion", "Facilitated diffusion"], correct: 1, explanation: "Active transport moves substances against their gradient.", page: 6 },
  ],
};
const nothing = () => undefined;

export function MyMaterialsPreview({ view }: { view: string }) {
  const [tab, setTab] = useState<MaterialTab>(view === "quiz" || view === "ask" ? view : "lesson");
  const path = view === "list" || view === "empty" ? "/study/materials" : view.startsWith("add") || view === "writing" ? "/study/materials/add" : "/study/materials/sample";
  const row = (id: string, title: string, code: string | null, pages: number, score: number | null, day: string) => ({ id, title, course_code: code, pages, best_score: score, created_at: day, question_count: 10 });
  return <ShellFrame pathname={path} displayName="Tolu Adeyemi">
    {view === "list" || view === "empty" ? <MaterialLibrary list={{ saved_limit: 8, uploads_left: 1, items: view === "empty" ? [] : [
      row("1", "Cell membrane and transport", "BIO 101", 9, 8, "2026-12-28T10:00:00Z"), row("2", "Week 5 handout, limits and continuity", "MTH 101", 14, 6, "2026-12-22T10:00:00Z"), row("3", "Photos of my chemistry notes", "CHM 101", 6, null, "2026-12-19T10:00:00Z")] }} />
      : path.endsWith("add") ? <AddNotes files={view === "add" ? [] : [new File([new Uint8Array(1_840_000)], "BIO 101 week 4 handout.pdf")]} title="Cell membrane and transport" courseId="b" courses={[{ id: "b", code: "BIO 101", title: "General Biology I" }]} agreed={view !== "add"}
        step={view === "writing" ? { at: "writing" } : null} onFiles={nothing} onRemove={nothing} onTitle={nothing} onCourse={nothing} onAgree={nothing} onStart={nothing} onCancel={nothing} />
        : <><ScreenBar title={material.title} back="/study/materials" />
          {tab === "lesson" ? <MaterialLesson material={material} onTab={setTab} /> : tab === "quiz" ? <MaterialQuiz material={material} onTab={setTab} onFinish={nothing} />
            : <MaterialAsk material={material} onTab={setTab} left={8} waiting={null} onAsk={nothing} turns={[
              { question: "Why does a plant cell not burst in water?", answer: "It has a strong cell wall. As water enters by osmosis, the cell swells and presses against the wall, and the wall stops it from bursting. Your notes call this state turgid.", found: true, sources: [{ page: 4, text: passage }, { page: 5, text: passage }] },
              { question: "What is the exam date?", answer: "That isn't in these notes.", found: false, sources: [] }]} />}</>}
  </ShellFrame>;
}
