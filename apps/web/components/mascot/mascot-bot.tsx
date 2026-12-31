"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Mascot } from "./mascot";

const links = [
  { href: "/study", label: "My courses" },
  { href: "/study/mistakes", label: "My mistakes" },
  { href: "/study/my-materials", label: "My materials" },
  { href: "/battles", label: "Games and battles" },
  { href: "/home?tour=1", label: "Show me around" },
];

/** The small robot in the corner of Home, Play and course pages. Never on exams or long reading. */
export function MascotBot() {
  return <Suspense fallback={null}><Bot /></Suspense>;
}

function Bot() {
  const pathname = usePathname();
  const tab = useSearchParams().get("tab");
  const [openAt, setOpenAt] = useState<string | null>(null);
  const [greeted, setGreeted] = useState(false);
  const open = openAt === pathname;
  const shown = (pathname === "/home" && !tab) || pathname === "/battles" || /^\/study\/courses\/[^/]+$/.test(pathname);
  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => { if (event.key === "Escape") setOpenAt(null); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [open]);
  useEffect(() => {
    if (!shown || greeted) return;
    const timer = window.setTimeout(() => setGreeted(true), 2000);
    return () => window.clearTimeout(timer);
  }, [shown, greeted]);
  if (!shown) return null;
  return <div className="mascot-bot">
    {open ? <nav className="mascot-menu" aria-label="Sennie's quick help">
      <p>Hi, I’m Sennie</p>
      {links.map((link) => <Link key={link.href} href={link.href} onClick={() => setOpenAt(null)}>{link.label}</Link>)}
    </nav> : null}
    <button type="button" aria-expanded={open} aria-label="Ask Sennie for help" onClick={() => setOpenAt(open ? null : pathname)}>
      <Mascot name={greeted ? "mini-resting-and-blinking" : "mini-waving"} size={84} />
    </button>
  </div>;
}
