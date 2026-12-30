"use client";
import { CourseArcadeGame } from "./course-arcade-game";
import "./mini-crossword-game.css";
export function MiniCrosswordGame({ userId, preview = false }: { userId: string; preview?: boolean }) { return <CourseArcadeGame game="mini-crossword" userId={userId} preview={preview} />; }
