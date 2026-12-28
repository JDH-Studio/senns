import { Check, X } from "lucide-react";
import type { ReactNode } from "react";

const heights = [22, 38, 61, 84, 70, 46, 27];
const letters = ["FETAR", "KUOLE", "SONIV", "ABGLT", "CELLS", "PQDME", "ROWAN"];
const pits = [[0, 4], [1, 2], [2, 5], [3, 3]] as const;
const seedSpots = [[0, 0], [-4, 2.5], [4, 2], [-1, -4.5], [1, 5]] as const;

function WordHunt() {
  return <svg className="landing-board" viewBox="0 0 64 93" preserveAspectRatio="xMidYMid slice">
    <path d="M0 0h64v93H0z" fill="var(--game-sand)" />
    <path d="M9 57.5h46" stroke="var(--game-orange)" strokeWidth="11.5" strokeLinecap="round" />
    <path d="M8.5 10.5 32 34" stroke="var(--game-teal)" strokeWidth="11.5" strokeLinecap="round" />
    <g fontSize="8.4" fontWeight="700" textAnchor="middle">
      {letters.flatMap((row, y) => [...row].map((letter, x) => <text key={`${x}-${y}`} x={8.5 + x * 11.75} y={10.5 + y * 11.75} dy=".36em" fill={y === 4 || (x === y && x < 3) ? "var(--game-paper)" : "var(--game-char)"}>{letter}</text>))}
    </g>
  </svg>;
}

function Seeds({ x, y, count }: { x: number; y: number; count: number }) {
  return seedSpots.slice(0, count).map(([dx, dy], i) => <ellipse key={i} cx={x + dx} cy={y + dy} rx="2.7" ry="2.2" fill="var(--game-seed)" transform={`rotate(${i * 50} ${x + dx} ${y + dy})`} />);
}

function Ayo() {
  return <svg className="landing-board" viewBox="0 0 64 93" preserveAspectRatio="xMidYMid slice">
    <path d="M0 0h64v93H0z" fill="var(--game-wood)" />
    <path d="M30.7 0h2.6v93h-2.6z" fill="var(--game-wood-dark)" />
    {pits.flatMap(([row, count]) => [16, 48].map((x, side) => <g key={`${row}-${x}`}>
      <circle cx={x} cy={12 + row * 23} r="9.8" fill="var(--game-wood-dark)" />
      <Seeds x={x} y={12 + row * 23} count={side ? 6 - count : count} />
    </g>))}
  </svg>;
}

function Cell() {
  const outline = "M50 4c27 0 44 17 44 42S77 92 49 92 6 75 6 47 23 4 50 4z";
  return <svg className="landing-art" viewBox="0 0 100 96">
    <path d={outline} fill="var(--game-paper)" opacity=".28" />
    <g fill="none" stroke="var(--game-paper)" strokeWidth="3" strokeLinecap="round">
      <path d={outline} strokeWidth="3.5" />
      <rect x="66" y="56" width="19" height="11" rx="5.5" transform="rotate(-32 75 61)" />
      <rect x="26" y="70" width="19" height="11" rx="5.5" transform="rotate(14 35 75)" />
      <path d="M68 28q5-5 10 0t8 2M68 36q5-5 10 0t9 2" />
    </g>
    <circle cx="43" cy="45" r="18" fill="var(--game-paper)" />
    <circle cx="48" cy="41" r="6.5" fill="var(--game-green)" />
  </svg>;
}

/** Twelve cards, 30 degrees apart: small pictures of what is in Senns, with example content. */
const cards: { look: string; content: ReactNode }[] = [
  { look: "blue", content: <>
    <b>STA 111</b>
    <svg className="landing-art" viewBox="0 0 95 92">{heights.map((height, i) => <rect key={i} x={i * 14} y={90 - height} width="11" height={height} rx="2" fill="var(--game-paper)" opacity={i === 3 ? 1 : 0.45} />)}</svg>
    <strong>Mean, median and mode</strong>
  </> },
  { look: "paper", content: <>
    <b>Quiz</b>
    <strong className="landing-sum">0! = ?</strong>
    <ul className="landing-options"><li>0</li><li data-state="right">1<Check strokeWidth={3} /></li><li>Infinity</li></ul>
  </> },
  { look: "board", content: <WordHunt /> },
  { look: "green", content: <>
    <b>CGPA calculator</b>
    <div className="landing-figure"><strong>4.52</strong><span>of 5.00</span></div>
    <span className="landing-bar"><i /></span>
  </> },
  { look: "battle", content: <>
    <svg className="landing-board" viewBox="0 0 64 93" preserveAspectRatio="none"><path d="M0 0h64v93H0z" fill="var(--game-blue)" /><path d="M64 26v67H0V67z" fill="var(--game-orange)" /></svg>
    <div><strong>4</strong><span>You</span></div>
    <div><span>Classmate</span><strong>3</strong></div>
  </> },
  { look: "paper", content: <>
    <b>Past questions</b>
    <div className="landing-sheet">{[1, 2, 3].map((number) => <p key={number}><b>{number}</b><i /><i /></p>)}</div>
  </> },
  { look: "board", content: <Ayo /> },
  { look: "teal", content: <>
    <b>Monday</b>
    <ul className="landing-day"><li><span>8:00</span>MTH 101</li><li><span>10:00</span>BIO 101</li><li><span>1:00</span>GST 111</li></ul>
  </> },
  { look: "paper", content: <>
    <b>My mistakes</b>
    <strong>Which is continuous data?</strong>
    <ul className="landing-options"><li data-state="wrong">Goals<X strokeWidth={3} /></li><li data-state="right">Time<Check strokeWidth={3} /></li></ul>
  </> },
  { look: "leaf", content: <><b>BIO 101</b><Cell /><strong>Introduction to Biology</strong></> },
  { look: "amber", content: <>
    <b>Streak</b>
    <div className="landing-figure">
      <svg viewBox="0 0 24 24"><path d="M12 2c.6 3.4 5.8 6 5.8 11.5A5.9 5.9 0 0 1 12 20a5.9 5.9 0 0 1-5.8-6.2c0-2.3 1.1-3.9 2.3-5 .2 1.5.8 2.3 1.6 2.7C9.9 8 10.5 4.6 12 2z" fill="var(--game-orange)" /><path d="M12.2 11.5c.3 1.7 2.5 2.5 2.5 4.9A2.7 2.7 0 0 1 12 19.2a2.7 2.7 0 0 1-2.7-2.8c0-2 2.3-2.7 2.9-4.9z" fill="var(--game-lit)" /></svg>
      <strong>7</strong><span>days</span>
    </div>
  </> },
  { look: "sea", content: <>
    <b>Panic mode</b>
    <div className="landing-figure"><strong>48</strong><span>hours to the exam</span></div>
    <strong>GST 112</strong>
  </> },
];

export function LandingCards() {
  return cards.map(({ look, content }, index) => <div key={index} className="landing-slot" style={{ rotate: `${index * 30}deg` }}><div className="landing-card" data-look={look}>{content}</div></div>);
}
