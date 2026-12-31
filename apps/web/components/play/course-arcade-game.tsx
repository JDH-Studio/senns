"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { courseArcade, GENERAL_ARCADE_LESSON, type BugPuzzle, type CrosswordPuzzle, type OrderedPuzzle, type SortPuzzle } from "@semms/core";
import { useSemmsApi, useWordHuntCourses } from "@semms/api/react";
import { Button } from "@/components/ui/button";
import { NativeSelect } from "@/components/ui/input";
import { ScreenBar } from "@/components/shell/screen-bar";
import { MathText } from "@/components/math/math-text";
import { freshFirst, markSeen } from "./fresh";
import { loadGameSounds, playGameSound, wakeGameSound } from "./game-sound";
import "./course-arcade-game.css";

export type ArcadeKind = "code-order" | "sort-it" | "bug-hunt" | "mini-crossword";
type Deck = { codeOrder: OrderedPuzzle[]; sortIt: SortPuzzle[]; bugHunt: BugPuzzle[]; crossword: CrosswordPuzzle | null };
type Response = { correct: boolean; message: string } | null;
const GENERAL = "general";
const roundKey = (user: string, game: ArcadeKind, course: string) => `senns:play:${user}:${game}:${course}`;
const subscribeRound = (notify: () => void) => {
  window.addEventListener("arcade-round-change", notify);
  return () => window.removeEventListener("arcade-round-change", notify);
};
const readRound = (user: string, game: ArcadeKind, course: string) => {
  try { return Math.max(1, Number(localStorage.getItem(roundKey(user, game, course))) || 1); }
  catch { return 1; }
};
const emptyDeck: Deck = { codeOrder: [], sortIt: [], bugHunt: [], crossword: null };
const getGeneral = (): Deck => courseArcade([GENERAL_ARCADE_LESSON]);
const PER_ROUND = 5;
const seenKey = (user: string, game: ArcadeKind, course: string) => `senns:play:seen:${user}:${game}:${course}`;
const puzzleId = (puzzle: OrderedPuzzle | SortPuzzle | BugPuzzle) => "steps" in puzzle ? `${puzzle.title}|${puzzle.steps.join("|")}`
  : "buckets" in puzzle ? puzzle.buckets.flatMap(bucket => bucket.items).join("|") : `${puzzle.text}|${puzzle.wrong}`;
const Why = ({ text }: { text: string }) => <div className="arcade-why"><strong>Why</strong><MathText text={text} /></div>;
const titleFor = (game: ArcadeKind) => ({ "code-order": "Code order", "sort-it": "Sort it", "bug-hunt": "Bug hunt", "mini-crossword": "Mini crossword" })[game];

export function CourseArcadeGame({ game, userId, preview = false }: { game: ArcadeKind; userId: string; preview?: boolean }) {
  const courses = useWordHuntCourses(userId);
  const mounted = useSyncExternalStore(() => () => undefined, () => true, () => false);
  const [courseId, setCourseId] = useState(GENERAL);
  const [dealNonce, setDealNonce] = useState(0);
  const [puzzleIndex, setPuzzleIndex] = useState(0);
  const [response, setResponse] = useState<Response>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [order, setOrder] = useState<string[]>([]);
  const [dragging, setDragging] = useState<number | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [placed, setPlaced] = useState<Record<string, string[]>>({});
  const [selected, setSelected] = useState<string | null>(null);
  const [wrongItems, setWrongItems] = useState<string[]>([]);
  const [seconds, setSeconds] = useState(45);
  const [letters, setLetters] = useState<Record<string, string>>({});
  const [activeEntry, setActiveEntry] = useState(0);
  const [showAnswers, setShowAnswers] = useState(false);
  const [checkedCells, setCheckedCells] = useState<string[]>([]);
  const api = useSemmsApi();
  const round = useSyncExternalStore(subscribeRound, () => readRound(userId, game, courseId), () => 1);
  const dragStart = useRef<{ index: number; y: number } | null>(null);
  const chipStart = useRef<{ item: string; x: number; y: number } | null>(null);
  const activeRef = useRef(0);
  const inputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const general = useMemo(() => mounted ? getGeneral() : emptyDeck, [mounted]);
  const available = courses.data?.filter(course => course.lessons > 0) ?? [];
  const courseChecks = useQueries({ queries: available.map(course => ({
    queryKey: ["course-play", userId, course.id], staleTime: 300_000,
    queryFn: async () => { const result = await fetch(`/api/course-play?course=${course.id}`); if (!result.ok) throw new Error("Course puzzles unavailable"); return await result.json() as Deck; },
  })) });
  const ready = available.filter((_, index) => {
    const data = courseChecks[index]?.data;
    if (!data) return false;
    return game === "code-order" ? data.codeOrder.length > 0 : game === "sort-it" ? data.sortIt.length > 0 : game === "bug-hunt" ? data.bugHunt.length > 0 : Boolean(data.crossword);
  });
  const courseQuery = useQuery({
    queryKey: ["course-play", userId, courseId], enabled: courseId !== GENERAL, staleTime: 300_000,
    queryFn: async () => { const result = await fetch(`/api/course-play?course=${courseId}`); if (!result.ok) throw new Error("Course puzzles unavailable"); return await result.json() as Deck; },
  });
  const source = courseId === GENERAL ? general : courseQuery.data ?? emptyDeck;
  const deckKey = seenKey(userId, game, courseId);
  const activeDeck = useMemo(() => {
    if (!mounted || dealNonce < 0) return emptyDeck;
    const dealt = { ...source };
    if (game === "code-order") {
      dealt.codeOrder = freshFirst(source.codeOrder, deckKey, puzzleId, PER_ROUND);
    } else if (game === "sort-it") {
      dealt.sortIt = freshFirst(source.sortIt, deckKey, puzzleId, PER_ROUND);
    } else if (game === "bug-hunt") {
      dealt.bugHunt = freshFirst(source.bugHunt, deckKey, puzzleId, PER_ROUND);
    } else if (source.crossword) {
      const terms = courseId === GENERAL
        ? freshFirst(GENERAL_ARCADE_LESSON.flashcards ?? [], deckKey, card => card.front.toUpperCase(), 14).map(card => ({ term: card.front, meaning: card.back, lesson: "General" }))
        : source.crossword.entries.map(entry => ({ term: entry.answer, meaning: entry.clue, lesson: entry.lesson }));
      const candidates = Array.from({ length: 8 }, (_, attempt) => {
        const shuffled = courseId === GENERAL && attempt === 0 ? terms : [...terms].sort(() => Math.random() - 0.5);
        return courseArcade([{ title: "Crossword", blocks: [], flashcards: shuffled.map(term => ({ front: term.term, back: term.meaning })) }]).crossword;
      }).filter((puzzle): puzzle is CrosswordPuzzle => Boolean(puzzle));
      dealt.crossword = candidates[0] ?? source.crossword;
    }
    return dealt;
  }, [mounted, game, source, courseId, deckKey, dealNonce]);
  const selectedPuzzle = game === "code-order" ? activeDeck.codeOrder[puzzleIndex] : game === "sort-it" ? activeDeck.sortIt[puzzleIndex] : game === "bug-hunt" ? activeDeck.bugHunt[puzzleIndex] : activeDeck.crossword;
  const total = game === "code-order" ? activeDeck.codeOrder.length : game === "sort-it" ? activeDeck.sortIt.length : game === "bug-hunt" ? activeDeck.bugHunt.length : 1;
  const loading = !mounted || (courseId !== GENERAL && courseQuery.isPending && !courseQuery.data);

  useEffect(() => { loadGameSounds("switch", "found"); }, []);
  useEffect(() => {
    if (game !== "sort-it" || response || finished || loading || !selectedPuzzle) return;
    const tick = () => setSeconds(value => {
      if (value <= 1) { setResponse({ correct: false, message: "Time is up. Check the buckets, then tap Next." }); playGameSound("switch", { volume: .3 }); return 0; }
      return value - 1;
    });
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") tick(); }, 1000);
    return () => window.clearInterval(timer);
  }, [game, response, finished, loading, puzzleIndex, selectedPuzzle]);

  async function saveResult(resultScore = score) {
    if (preview || total < 1 || resultScore * 2 < total) return;
    try {
      await api.finishArcade({ id: crypto.randomUUID(), game, courseId: courseId === GENERAL ? undefined : courseId, round, score: resultScore, total });
      setSaveFailed(false);
    } catch { setSaveFailed(true); }
  }
  function complete(correct: boolean, message: string) {
    wakeGameSound();
    playGameSound(correct ? "found" : "switch", { volume: correct ? .42 : .3 });
    setResponse({ correct, message });
    if (correct) setScore(value => value + 1);
    if (selectedPuzzle && "lesson" in selectedPuzzle) markSeen(deckKey, puzzleId(selectedPuzzle));
    if (selectedPuzzle && "entries" in selectedPuzzle) selectedPuzzle.entries.forEach(entry => markSeen(deckKey, entry.answer));
  }
  function clearBoard() {
    setResponse(null); setOrder([]); setPlaced({}); setWrongItems([]); setSelected(null);
    setLetters({}); setShowAnswers(false); setCheckedCells([]); setSeconds(45);
  }
  function next() {
    if (puzzleIndex + 1 < total) { clearBoard(); setPuzzleIndex(index => index + 1); return; }
    setResponse(null);
    setFinished(true);
    void saveResult();
  }
  function checkOrder(puzzle: OrderedPuzzle) {
    const arranged = order.length ? order : puzzle.shuffled;
    const correct = arranged.length === puzzle.steps.length && arranged.every((step, index) => step === puzzle.steps[index]);
    complete(correct, correct ? "Correct order." : "Not quite. Here is the right order.");
  }
  function moveOrder(from: number, to: number) {
    const fallback = activeDeck.codeOrder[0]?.shuffled ?? [];
    if (to < 0 || to >= (order.length || fallback.length)) return;
    setOrder(current => { const copy = [...(current.length ? current : fallback)]; [copy[from], copy[to]] = [copy[to]!, copy[from]!]; return copy; });
  }
  function startRowDrag(index: number, y: number) {
    dragStart.current = { index, y };
    setDragging(index);
    setDragOffset(0);
    const move = (event: PointerEvent) => {
      const start = dragStart.current;
      if (!start) return;
      setDragOffset(event.clientY - start.y);
      const target = document.elementsFromPoint(event.clientX, event.clientY).map(node => node.closest<HTMLElement>("[data-order-index]")).find(row => row && Number(row.dataset.orderIndex) !== dragStart.current?.index);
      if (!target) return;
      const to = Number(target.dataset.orderIndex);
      moveOrder(start.index, to);
      dragStart.current = { index: to, y: event.clientY };
      setDragging(to);
      setDragOffset(0);
    };
    const end = () => {
      dragStart.current = null;
      setDragging(null);
      setDragOffset(0);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  }
  function placeItem(item: string, bucket: string | null) {
    setPlaced(current => {
      const nextMap: Record<string, string[]> = {};
      for (const [name, items] of Object.entries(current)) nextMap[name] = items.filter(value => value !== item);
      if (bucket) nextMap[bucket] = [...(nextMap[bucket] ?? []), item];
      return nextMap;
    });
    setSelected(null);
  }
  function checkSort(puzzle: SortPuzzle) {
    const wrong = puzzle.buckets.flatMap(bucket => (placed[bucket.name] ?? []).filter(item => !bucket.items.includes(item)))
      .concat(puzzle.buckets.flatMap(bucket => bucket.items.filter(item => !placed[bucket.name]?.includes(item))));
    setWrongItems(wrong);
    complete(wrong.length === 0, wrong.length ? "Some items are in the wrong bucket." : "Every item is in the right bucket!");
  }
  function chooseBug(puzzle: BugPuzzle, token: string) {
    const correct = token === puzzle.wrong;
    complete(correct, correct ? "You found it." : `The mistake is “${puzzle.wrong}”.`);
  }

  function cellKey(row: number, col: number) { return `${row},${col}`; }
  function entryCells(puzzle: CrosswordPuzzle, entryIndex: number) {
    const entry = puzzle.entries[entryIndex]!;
    return [...entry.answer].map((_, offset) => ({ row: entry.row + (entry.direction === "down" ? offset : 0), col: entry.col + (entry.direction === "across" ? offset : 0), offset }));
  }
  function focusEntry(index: number, offset = 0) {
    activeRef.current = index;
    setActiveEntry(index);
    const puzzle = activeDeck.crossword;
    if (!puzzle) return;
    const cell = entryCells(puzzle, index)[offset];
    if (cell) inputRefs.current[cellKey(cell.row, cell.col)]?.focus();
  }
  function setCrosswordLetter(entryIndex: number, offset: number, value: string) {
    const puzzle = activeDeck.crossword;
    if (!puzzle) return;
    const cell = entryCells(puzzle, entryIndex)[offset];
    if (!cell) return;
    setLetters(previous => ({ ...previous, [cellKey(cell.row, cell.col)]: value.toUpperCase().slice(-1) }));
    const nextCell = entryCells(puzzle, entryIndex)[offset + 1];
    if (nextCell) inputRefs.current[cellKey(nextCell.row, nextCell.col)]?.focus();
  }
  function crosswordCheck(puzzle: CrosswordPuzzle) {
    const bad = puzzle.entries.flatMap((entry, index) => entryCells(puzzle, index).filter(cell => letters[cellKey(cell.row, cell.col)] !== entry.answer[cell.offset]).map(cell => cellKey(cell.row, cell.col)));
    setCheckedCells(bad);
    complete(bad.length === 0, bad.length ? "Some letters are incorrect. They are marked in the grid." : "The crossword is correct!");
  }

  const title = titleFor(game);
  const crosswordNumbers = useMemo(() => {
    const puzzle = activeDeck.crossword;
    const starts = new Map<string, number>();
    const entry = new Map<number, number>();
    if (!puzzle) return { starts, entry };
    const coordinates = [...new Set(puzzle.entries.map(item => cellKey(item.row, item.col)))].sort((left, right) => {
      const [leftRow, leftCol] = left.split(",").map(Number);
      const [rightRow, rightCol] = right.split(",").map(Number);
      return leftRow! - rightRow! || leftCol! - rightCol!;
    });
    coordinates.forEach((key, index) => starts.set(key, index + 1));
    puzzle.entries.forEach((item, index) => entry.set(index, starts.get(cellKey(item.row, item.col))!));
    return { starts, entry };
  }, [activeDeck.crossword]);
  return <main className={`arcade-screen arcade-${game}`}>
    <ScreenBar title={title} back="/battles" />
    <div className="arcade-toolbar">
      <NativeSelect value={courseId} aria-label="Course" onChange={event => { setCourseId(event.target.value); setPuzzleIndex(0); setResponse(null); setFinished(false); setScore(0); setOrder([]); setPlaced({}); setLetters({}); setWrongItems([]); setSelected(null); setShowAnswers(false); setCheckedCells([]); setSeconds(45); setDealNonce(value => value + 1); }}>
        <option value={GENERAL}>General</option>
        {ready.map(course => <option key={course.id} value={course.id}>{course.code} {course.title}</option>)}
      </NativeSelect>
      <span>{total > 1 && !finished ? `${puzzleIndex + 1} of ${total}` : `Round ${round}`}</span>
    </div>
    {loading ? <p className="arcade-status">Preparing your puzzle…</p> : null}
    {!loading && courseId !== GENERAL && courseQuery.isError ? <p className="arcade-status" role="status">Could not load this course. <button className="text-action" onClick={() => void courseQuery.refetch()}>Try again</button></p> : null}
    {!loading && finished ? <section className="arcade-panel arcade-result">
      {score === total ? <div className="arcade-confetti" aria-hidden="true">{Array.from({ length: 20 }, (_, index) => <i key={index} style={{ "--i": index } as React.CSSProperties} />)}</div> : null}
      <h2>Round complete</h2><p className="arcade-score">{score} <span>of {total}</span></p>
      {saveFailed ? <p role="status">Not saved yet</p> : null}
      {saveFailed ? <Button variant="outline" onClick={() => void saveResult()}>Retry save</Button> : null}
      <Button onClick={() => {
        if (!preview) { try { localStorage.setItem(roundKey(userId, game, courseId), String(round >= 40 ? 1 : round + 1)); window.dispatchEvent(new Event("arcade-round-change")); } catch { /* Continue locally if storage is unavailable. */ } }
        setDealNonce(value => value + 1);
        clearBoard(); setPuzzleIndex(0); setFinished(false); setScore(0); setSaveFailed(false);
      }}>Play again</Button>
    </section> : null}
    {!loading && !finished && selectedPuzzle && game === "code-order" && "steps" in selectedPuzzle ? <section className="arcade-panel">
      <p className="arcade-kicker">Arrange the steps</p><h2 className="arcade-title"><MathText text={selectedPuzzle.title} /></h2>
      {response ? <ol className="arcade-solution">{selectedPuzzle.steps.map((step, index) => <li key={step} className={selectedPuzzle.code ? "is-code" : ""} style={{ "--i": index } as React.CSSProperties}>
        <span>{selectedPuzzle.code ? step : <MathText text={step} />}</span>{selectedPuzzle.reasons?.[index] ? <small><MathText text={selectedPuzzle.reasons[index]!} /></small> : null}
      </li>)}</ol> : <div key={puzzleIndex} className={`arcade-list ${dragging !== null ? "is-dragging" : ""}`}>
        {(order.length ? order : selectedPuzzle.shuffled).map((step, index) => <div className="arcade-order-row" key={step} data-order-index={index} data-dragging={dragging === index} style={{ transform: dragging === index ? `translateY(${dragOffset}px)` : undefined }}>
          <button
            className="arcade-drag-handle"
            aria-label={`Drag row ${index + 1}`}
            onPointerDown={event => startRowDrag(index, event.clientY)}
          >
            ⋮⋮
          </button>
          <span className={selectedPuzzle.code ? "is-code" : ""}>{selectedPuzzle.code ? step : <MathText text={step} />}</span>
          <button aria-label={`Move ${step} up`} onClick={() => moveOrder(index, index - 1)}>↑</button><button aria-label={`Move ${step} down`} onClick={() => moveOrder(index, index + 1)}>↓</button>
        </div>)}
      </div>}
      {response ? (
        <>
          <p className={`arcade-feedback ${response.correct ? "is-correct" : "is-wrong"}`} role="status">
            {response.message}
          </p>
          <Why text={selectedPuzzle.explanation} />
          <Button onClick={next}>Next</Button>
        </>
      ) : (
        <Button onClick={() => checkOrder(selectedPuzzle)}>Check order</Button>
      )}
    </section> : null}
    {!loading && !finished && selectedPuzzle && game === "sort-it" && "buckets" in selectedPuzzle ? <section className="arcade-panel">
      <p className="arcade-kicker">Place each item <strong className="arcade-clock">{seconds}s</strong></p>
      <div className="arcade-chips" key={puzzleIndex}>{selectedPuzzle.buckets.flatMap(bucket => bucket.items).filter(item => !Object.values(placed).some(items => items.includes(item))).map(item => {
        const bucket = Object.entries(placed).find(([, items]) => items.includes(item))?.[0];
        return <button key={item} className={`arcade-chip ${wrongItems.includes(item) ? "is-wrong" : ""}`} aria-pressed={selected === item} onClick={() => setSelected(current => current === item ? null : item)}
          onPointerDown={event => { chipStart.current = { item, x: event.clientX, y: event.clientY }; event.currentTarget.setPointerCapture(event.pointerId); }}
          onPointerMove={event => { if (chipStart.current?.item === item) event.currentTarget.style.transform = `translate(${event.clientX - chipStart.current.x}px, ${event.clientY - chipStart.current.y}px)`; }}
          onPointerUp={event => {
            const start = chipStart.current;
            chipStart.current = null;
            event.currentTarget.style.transform = "";
            if (!start) return;
            const target = document.elementsFromPoint(event.clientX, event.clientY).map(node => node.closest<HTMLElement>("[data-bucket]")).find(Boolean);
            if (target) placeItem(item, target.dataset.bucket ?? null);
          }}
        >
          <MathText text={item} />{bucket ? <small> · {bucket} · tap to return</small> : null}
        </button>;
      })}</div>
      <div className="arcade-buckets">{selectedPuzzle.buckets.map(bucket => <div key={bucket.name} className="arcade-bucket" data-bucket={bucket.name} onClick={() => selected && placeItem(selected, bucket.name)} onDragOver={event => event.preventDefault()}>
        <strong>{bucket.name}</strong><div>{(placed[bucket.name] ?? []).map(item => <button key={item} className={`arcade-chip ${wrongItems.includes(item) ? "is-wrong" : ""}`} onClick={() => placeItem(item, null)}><MathText text={item} /> ×</button>)}</div>
      </div>)}</div>
      {response ? <><p className={`arcade-feedback ${response.correct ? "is-correct" : "is-wrong"}`} role="status">{response.message}</p><Why text={selectedPuzzle.explanation} /><Button onClick={next}>Next</Button></> : <Button onClick={() => checkSort(selectedPuzzle)}>Check sort</Button>}
    </section> : null}
    {!loading && !finished && selectedPuzzle && game === "bug-hunt" && "wrong" in selectedPuzzle ? <section className="arcade-panel">
      <p className="arcade-kicker">Tap the {selectedPuzzle.kind === "code" ? "wrong line" : selectedPuzzle.kind === "answers" ? "wrong answer" : "wrong term"}</p>
      {selectedPuzzle.lines ? <div className={`arcade-bug-code is-${selectedPuzzle.kind}`} key={puzzleIndex}>{(selectedPuzzle.lines ?? []).map((line, index) => <button key={`${line}-${index}`} disabled={Boolean(response)} data-wrong={response && line === selectedPuzzle.wrong ? true : undefined} onClick={() => chooseBug(selectedPuzzle, line)}>{selectedPuzzle.kind === "answers" ? <MathText text={line} /> : line}</button>)}</div> : <div className="arcade-bug-text" key={puzzleIndex}>{(() => {
        const start = selectedPuzzle.text.indexOf(selectedPuzzle.wrong);
        const before = start < 0 ? selectedPuzzle.text : selectedPuzzle.text.slice(0, start);
        const after = start < 0 ? "" : selectedPuzzle.text.slice(start + selectedPuzzle.wrong.length);
        const tokens = [...before.split(/\s+/), ...(start < 0 ? [] : [selectedPuzzle.wrong]), ...after.split(/\s+/)].filter(Boolean);
        return tokens.map((token, index) => <button key={`${token}-${index}`} disabled={Boolean(response)} data-wrong={response && token === selectedPuzzle.wrong ? true : undefined} onClick={() => chooseBug(selectedPuzzle, token)}>{token}</button>);
      })()}</div>}
      {response ? <><p className={`arcade-feedback ${response.correct ? "is-correct" : "is-wrong"}`} role="status">{response.message}</p><Why text={selectedPuzzle.explanation} /><Button onClick={next}>Next</Button></> : <p className="arcade-hint">{selectedPuzzle.kind === "code" ? "One line has a mistake." : selectedPuzzle.kind === "answers" ? "One of these answers is wrong." : "Tap the part that makes the statement false."}</p>}
    </section> : null}
    {!loading && !finished && selectedPuzzle && game === "mini-crossword" && "entries" in selectedPuzzle ? <section className="arcade-panel">
      <p className="arcade-kicker">{courseId === GENERAL ? "Definitions" : "Course definitions"} · {selectedPuzzle.entries.length} words</p>
      <div className="arcade-crossword-wrap"><div className="arcade-crossword" style={{ "--cols": selectedPuzzle.width, "--rows": selectedPuzzle.height } as React.CSSProperties}>
        {Array.from({ length: selectedPuzzle.height * selectedPuzzle.width }, (_, cell) => {
          const row = Math.floor(cell / selectedPuzzle.width), col = cell % selectedPuzzle.width;
          const hits = selectedPuzzle.entries.flatMap((entry, entryIndex) =>
            [...entry.answer].map((letter, offset) => ({
              entry,
              entryIndex,
              letter,
              offset,
              row: entry.row + (entry.direction === "down" ? offset : 0),
              col: entry.col + (entry.direction === "across" ? offset : 0),
            })).filter(part => part.row === row && part.col === col),
          );
          if (!hits.length) return <i key={cell} />;
          const key = cellKey(row, col);
          const number = crosswordNumbers.starts.get(key);
          return <label className={checkedCells.includes(key) ? "is-wrong" : ""} key={cell}>
            {number !== undefined ? <small>{number}</small> : null}
            <input ref={node => { inputRefs.current[key] = node; }} aria-label={`Crossword row ${row + 1}, column ${col + 1}`} maxLength={1} value={showAnswers ? hits[0]!.letter : letters[key] ?? ""}
              onFocus={event => { event.target.select(); if (!hits.some(hit => hit.entryIndex === activeRef.current)) { activeRef.current = hits[0]!.entryIndex; setActiveEntry(hits[0]!.entryIndex); } }} onChange={event => { const hit = hits.find(part => part.entryIndex === activeRef.current) ?? hits[0]!; setCrosswordLetter(hit.entryIndex, hit.offset, event.target.value); }}
              onKeyDown={event => {
                const hit = hits.find(part => part.entryIndex === activeRef.current) ?? hits[0]!;
                if (/^[a-z]$/i.test(event.key) && !event.ctrlKey && !event.metaKey) { event.preventDefault(); setCrosswordLetter(hit.entryIndex, hit.offset, event.key); return; }
                if (event.key !== "Backspace") return;
                event.preventDefault();
                setLetters(previous => ({ ...previous, [key]: "" }));
                const cells = entryCells(selectedPuzzle, hit.entryIndex);
                const previous = cells[Math.max(0, hit.offset - 1)];
                if (previous) inputRefs.current[cellKey(previous.row, previous.col)]?.focus();
              }} />
          </label>;
        })}
      </div></div>
      <div className="arcade-clue-columns">
        {["across", "down"].map(direction => (
          <div key={direction}>
            <h3>{direction}</h3>
            <ol>
              {selectedPuzzle.entries
                .map((entry, index) => ({ entry, index }))
                .filter(({ entry }) => entry.direction === direction)
                .sort((left, right) => crosswordNumbers.entry.get(left.index)! - crosswordNumbers.entry.get(right.index)!)
                .map(({ entry, index }) => (
                  <li key={`${entry.answer}-${index}`}>
                    <button aria-pressed={activeEntry === index} onClick={() => focusEntry(index)}>
                      <strong>{crosswordNumbers.entry.get(index)}.</strong> {entry.clue} <small>({entry.answer.length})</small>
                    </button>
                  </li>
                ))}
            </ol>
          </div>
        ))}
      </div>
      {response || showAnswers ? <div className="arcade-why"><strong>Answers</strong>{selectedPuzzle.entries.map(entry => <p key={entry.answer}><b>{entry.answer}</b>: {entry.clue}</p>)}</div> : null}
      {response ? (
        <>
          <p className={`arcade-feedback ${response.correct ? "is-correct" : "is-wrong"}`} role="status">
            {response.message}
          </p>
          <Button onClick={next}>Next</Button>
        </>
      ) : (
        <div className="arcade-actions">
          <Button onClick={() => crosswordCheck(selectedPuzzle)}>Check</Button>
          {showAnswers ? (
            <span className="arcade-hint" role="status">Answers are shown.</span>
          ) : (
            <Button variant="outline" onClick={() => setShowAnswers(true)}>Show answers</Button>
          )}
        </div>
      )}
    </section> : null}
  </main>;
}
