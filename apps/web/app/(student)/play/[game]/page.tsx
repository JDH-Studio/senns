import { notFound } from "next/navigation";
import { isBoardGame } from "@semms/core";
import { PuzzlePlayer } from "@/components/play/puzzle-player";
import { requireOnboardedSession } from "@/lib/session";
import { ServiceUnavailable } from "@/components/service-unavailable";
import { SwipeGame } from "@/components/play/swipe-game";
import { CodeOrderGame } from "@/components/play/code-order-game";
import { SortItGame } from "@/components/play/sort-it-game";
import { BugHuntGame } from "@/components/play/bug-hunt-game";
import { MiniCrosswordGame } from "@/components/play/mini-crossword-game";
export default async function PuzzlePage({ params, searchParams }: { params: Promise<{ game: string }>; searchParams: Promise<{ level?: string }> }) {
 const { game } = await params;
 if (game !== "arrows" && game !== "pairs" && game !== "swipe" && game !== "code-order" && game !== "sort-it" && game !== "bug-hunt" && game !== "mini-crossword" && !isBoardGame(game)) notFound();
 const session = await requireOnboardedSession(`/play/${game}`);
 if (session.kind === "unavailable") return <ServiceUnavailable reference={session.reference} message={session.message} />;
 const { level } = await searchParams;
 if (game === "swipe") return <SwipeGame userId={session.userId} />;
 if (game === "code-order") return <CodeOrderGame userId={session.userId} />;
 if (game === "sort-it") return <SortItGame userId={session.userId} />;
 if (game === "bug-hunt") return <BugHuntGame userId={session.userId} />;
 if (game === "mini-crossword") return <MiniCrosswordGame userId={session.userId} />;
 return <PuzzlePlayer game={game} userId={session.userId} initialLevel={level} />;
}
