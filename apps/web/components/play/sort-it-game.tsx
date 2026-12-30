"use client";
import { CourseArcadeGame } from "./course-arcade-game";
import "./sort-it-game.css";
export function SortItGame({ userId, preview = false }: { userId: string; preview?: boolean }) { return <CourseArcadeGame game="sort-it" userId={userId} preview={preview} />; }
