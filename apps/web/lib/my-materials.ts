import type { LessonBlock } from "@semms/core";

/** What a student sees about one set of their own notes. Only its owner can ever read it. */
export type MyMaterial = {
  id: string;
  title: string;
  course_code: string | null;
  pages: number;
  created_at: string;
  lesson: MyLesson;
  questions: MyQuestion[];
  best_score: number | null;
  questions_left: number;
};
export type MyMaterialRow = Pick<MyMaterial, "id" | "title" | "course_code" | "pages" | "created_at" | "best_score"> & { question_count: number };
export type MyMaterialList = { items: MyMaterialRow[]; saved_limit: number; uploads_left: number };
export type MyLesson = {
  key_points: { text: string; page: number }[];
  sections: { heading: string; page: number; paragraphs: string[]; points: string[]; example: string | null }[];
};
export type MyQuestion = { prompt: string; options: string[]; correct: number; explanation: string; page: number };
export type MyAnswer = { question: string; answer: string; found: boolean; sources: { page: number; text: string }[] };

/** The same blocks as every other Senns lesson, so reading and listening work the same way. */
export function lessonBlocks(section: MyLesson["sections"][number]): LessonBlock[] {
  return [
    { type: "heading", level: 3, text: section.heading },
    ...section.paragraphs.map((text): LessonBlock => ({ type: "paragraph", text })),
    ...(section.points.length ? [{ type: "list", ordered: false, items: section.points } as LessonBlock] : []),
    ...(section.example ? [{ type: "callout", tone: "example", text: section.example } as LessonBlock] : []),
  ];
}

export const MAX_PAGES = 40;
export const MAX_PICTURES = 12;
export const MAX_LETTERS = 100_000;
/** Vercel takes at most 4.5 MB in one request. */
export const MAX_REQUEST = 4_200_000;
export type SentPage = { page: number; text?: string; picture?: string };
export type SentMaterial = { title: string; offeringId: string | null; pages: SentPage[] };
