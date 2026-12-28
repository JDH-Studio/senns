"use client";

import { setTheme, useThemeChoice } from "@/lib/theme";

export function ThemeLink() {
  const dark = useThemeChoice() === "dark";
  return <button type="button" onClick={() => setTheme(dark ? "light" : "dark")}>{dark ? "Light mode" : "Dark mode"}</button>;
}
