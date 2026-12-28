import raw from "./catalog.json";

export type PublicBlock = { type: string; text?: string; title?: string; tone?: string; level?: number; items?: string[] };
export type PublicQuestion = {
  logical_question_key: string;
  prompt: string;
  explanation: string;
  option_explanations?: Record<string, string>;
  course_code: string;
  source_reference: string;
  answer_format: "standard" | "fill_in_gap";
  options?: { label: string; body: string }[];
  correct_option?: string;
  gaps?: { accepted_answers: string[] }[];
  editorial_status?: "corrected" | "flagged" | null;
  usage: string[];
};
export type PublicLesson = {
  slug: string;
  title: string;
  objective: string;
  source: string;
  editorial_status?: "corrected" | "flagged" | null;
  blocks: PublicBlock[];
};
export type PublicTopic = {
  slug: string;
  title: string;
  description: string;
  featured?: boolean;
  lessons: PublicLesson[];
  questions: PublicQuestion[];
};
export type PublicCourse = {
  slug: string;
  code: string;
  title: string;
  description: string;
  topics: PublicTopic[];
};

export const publicCatalog = raw as { courses: PublicCourse[] };
