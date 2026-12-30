import { notFound } from "next/navigation";
import { isBoardGame } from "@semms/core";
import { PuzzlePlayer } from "@/components/play/puzzle-player";
import { requireOnboardedSession } from "@/lib/session";
import { ServiceUnavailable } from "@/components/service-unavailable";
import { SwipeGame } from "@/components/play/swipe-game";
export default async function PuzzlePage({ params, searchParams }: { params: Promise<{ game: string }>; searchParams: Promise<{ level?: string }> }) {
 const { game } = await params;
 if (game !== "arrows" && game !== "pairs" && game !== "swipe" && !isBoardGame(game)) notFound();
 const session = await requireOnboardedSession(`/play/${game}`);
 if (session.kind === "unavailable") return <ServiceUnavailable reference={session.reference} message={session.message} />;
 const { level } = await searchParams;
 return game === "swipe" ? <SwipeGame userId={session.userId} /> : <PuzzlePlayer game={game} userId={session.userId} initialLevel={level} />;
}
