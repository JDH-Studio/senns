"use client";
import { CourseArcadeGame } from "./course-arcade-game";
import "./code-order-game.css";
export function CodeOrderGame({ userId, preview = false }: { userId: string; preview?: boolean }) { return <CourseArcadeGame game="code-order" userId={userId} preview={preview} />; }
