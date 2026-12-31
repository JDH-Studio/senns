"use client";

import { MascotBot } from "@/components/mascot/mascot-bot";
import { Bell, Shield } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Streak } from "@semms/api";
import { Logo } from "@/components/logo";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { isActive, studentNav } from "./nav-items";
import { NavbarPeopleSearch } from "./people-search";
import { BackButton, ScreenActionsSlot, ScreenBarProvider, useScreenBarState } from "./screen-bar";
import { StreakBadge } from "./streak-badge";

export function ShellFrame({ children, pathname = "/home", displayName = "", unread = 0, isAdmin = false, avatarPath = null, streak }: {
  children: ReactNode; pathname?: string; displayName?: string; unread?: number; isAdmin?: boolean; avatarPath?: string | null; streak?: Streak;
}) {
  const bar = useScreenBarState(pathname);
  const isHome = pathname === "/home";
  const findsPeople = /^\/(battles|social|profile)$/.test(pathname);
  const firstName = displayName.trim().split(/\s+/)[0];
  if (pathname === "/play/arrows") return <main id="main" tabIndex={-1} className="arrow-focus-main">{children}</main>;

  const nav = studentNav.map(({ href, label, icon }) => ({ href, label, icon, active: isActive(pathname, href) }));
  return <div className="student-shell">
    <aside className="desktop-sidebar">
      <Link href="/home" aria-label="Senns home" className="sidebar-logo"><Logo /></Link>
      <nav aria-label="Main" className="sidebar-nav">
        {nav.map(({ href, label, icon: Icon, active }) => <Link key={href} href={href} aria-current={active ? "page" : undefined} className={cn("sidebar-link", active && "is-active")}><Icon size={20} /><span>{label}</span></Link>)}
        {isAdmin ? <Link href="/admin" className="sidebar-link"><Shield size={20} strokeWidth={1.8} aria-hidden /><span>Admin</span></Link> : null}
      </nav>
      <div className="sidebar-footer"><Avatar name={displayName} path={avatarPath} size={40} /><div><strong>{displayName || "Your account"}</strong><Link href="/profile">View profile</Link></div></div>
    </aside>
    <div className="shell-body">
      <header className={cn("app-header", isHome && "home-header")}>
        {bar.back ? <BackButton href={bar.back} /> : null}
        {isHome ? <Link href="/profile" aria-label="Your profile" className="header-greeting-mark"><Avatar name={displayName} path={avatarPath} size={40} /></Link> : null}
        <h1 className="screen-title">{isHome ? firstName ? `Hey, ${firstName}` : "Hey" : bar.title}</h1>
        <div className="header-account">
          <ScreenActionsSlot />
          {findsPeople ? <NavbarPeopleSearch /> : null}
          {isHome && streak ? <span data-tour="streak"><StreakBadge streak={streak} /></span> : null}
          {isHome ? <Link href="/notification-settings" className="notification-button" aria-label={unread ? `Notifications, ${unread} unread` : "Notifications"}>
            <Bell size={23} strokeWidth={1.9} aria-hidden />
            {unread > 0 ? <span aria-hidden className="notification-badge">{unread > 9 ? "9+" : unread}</span> : null}
          </Link> : null}
          {isHome && isAdmin ? <Link href="/admin" className="notification-button md:hidden" aria-label="Admin"><Shield size={22} strokeWidth={1.9} aria-hidden /></Link> : null}
        </div>
      </header>
      <main id="main" tabIndex={-1} className="app-main">
        <ScreenBarProvider onChange={bar.setCustom}>{children}</ScreenBarProvider>
      </main>
    </div>
    <MascotBot />
    <nav aria-label="Main" className="mobile-navigation"><ul>{nav.map(({ href, label, icon: Icon, active }) => <li key={href}><Link href={href} aria-current={active ? "page" : undefined}><Icon /><span>{label}</span></Link></li>)}</ul></nav>
  </div>;
}
