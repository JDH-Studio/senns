import { notFound } from "next/navigation";
import { isBoardGame } from "@semms/core";
import { PlayPreview } from "@/components/play/play-preview";
export default async function PlayPreviewPage({ searchParams }: { searchParams: Promise<{ game?: string; level?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const { game, level } = await searchParams;
  const arcade = game === "code-order" || game === "sort-it" || game === "bug-hunt" || game === "mini-crossword";
  return game === "swipe" || arcade ? <PlayPreview game={game} initialLevel={level} /> : <PlayPreview initialLevel={level} game={game === "arrows" || game === "pairs" || (game && isBoardGame(game)) ? game : undefined} />;
}
