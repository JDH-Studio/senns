"use client";
import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { SemmsApiProvider } from "@semms/api/react";
import type { SemmsApi } from "@semms/api";
import type { PuzzleGame } from "@semms/core";
import { PuzzlePlayer } from "./puzzle-player";
import { PlayCatalog } from "./play-catalog";
import { ShellFrame } from "@/components/shell/shell-frame";
import { SwipeGame } from "./swipe-game";
import { CodeOrderGame } from "./code-order-game";
import { SortItGame } from "./sort-it-game";
import { BugHuntGame } from "./bug-hunt-game";
import { MiniCrosswordGame } from "./mini-crossword-game";

/** Development-only fixture: the browser test intercepts every request. */
type PreviewGame = PuzzleGame | "swipe" | "code-order" | "sort-it" | "bug-hunt" | "mini-crossword";
export function PlayPreview({ game, initialLevel }: { game?: PreviewGame; initialLevel?: string }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { retry: false } } }));
  const [api] = useState(() => {
    async function request(action: string, args?: unknown) {
      const response = await fetch(`/__play-fixture/${action}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(args ?? {}) });
      if (!response.ok) throw new Error("Run through the Play browser test.");
      return response.json();
    }
    return {
      getHomeSummary: () => request("home"),
      getPuzzleLibrary: () => request("library"),
      getWordHuntCourses: async () => [{
        id: "preview-course",
        code: "BIO 101",
        title: "Living things",
        lessons: 3,
        cleared: [],
        pairs_cleared: [],
      }],
      finishWordHunt: (args: unknown) => request("finish", args),
      finishCoursePairs: (args: unknown) => request("finish-pairs", args),
      finishSwipe: async () => ({ saved: true }),
      savePuzzleRun: (args: unknown) => request("save", args),
      getMyProfile: async () => ({ id: "play-preview", display_name: "Learner" }),
      getLeaderboard: () => request("leaderboard"),
      getBattleInvitations: () => request("invitations"),
      getMyLiveBattle: async () => null,
    } as unknown as SemmsApi;
  });
  return (
    <QueryClientProvider client={client}>
      <SemmsApiProvider api={api}>
        <ShellFrame
          pathname={game ? `/play/${game}` : "/battles"}
          displayName="Learner"
        >
          {game === "swipe" ? (
            <SwipeGame userId="play-preview" preview />
          ) : game === "code-order" ? (
            <CodeOrderGame userId="play-preview" preview />
          ) : game === "sort-it" ? (
            <SortItGame userId="play-preview" preview />
          ) : game === "bug-hunt" ? (
            <BugHuntGame userId="play-preview" preview />
          ) : game === "mini-crossword" ? (
            <MiniCrosswordGame userId="play-preview" preview />
          ) : game ? (
            <PuzzlePlayer
              game={game}
              userId="play-preview"
              initialLevel={initialLevel}
            />
          ) : (
            <PlayCatalog />
          )}
        </ShellFrame>
      </SemmsApiProvider>
    </QueryClientProvider>
  );
}
