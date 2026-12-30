"use client";
import { CourseArcadeGame } from "./course-arcade-game";
import "./bug-hunt-game.css";
export function BugHuntGame({ userId, preview = false }: { userId: string; preview?: boolean }) { return <CourseArcadeGame game="bug-hunt" userId={userId} preview={preview} />; }
