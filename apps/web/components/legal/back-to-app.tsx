"use client";

import Link from "next/link";

/** Returns to the screen the reader came from inside Senns, or Home for someone who arrived from outside. */
export function BackToApp() {
  return <Link href="/home" onClick={event => {
    const navigation = (window as { navigation?: { canGoBack?: boolean } }).navigation;
    if (navigation?.canGoBack) { event.preventDefault(); window.history.back(); }
  }}>Back to Senns</Link>;
}
