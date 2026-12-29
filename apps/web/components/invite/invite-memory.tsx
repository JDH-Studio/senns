"use client";

import { useEffect } from "react";
import { readInviteCookie, saveInviteCookie } from "@/lib/invite";
import { getBrowserSupabase } from "@/lib/supabase/browser";

/** Keeps the code through sign-up, including the trip to Google and back. */
export function RememberInvite({ code }: { code: string }) {
  useEffect(() => saveInviteCookie(code), [code]);
  return null;
}

/** Counts the invite the first time the new student is inside Senns. */
export function ClaimInvite() {
  useEffect(() => {
    const code = readInviteCookie();
    if (!code) return;
    void getBrowserSupabase().rpc("claim_invite_v1", { p_code: code }).then(({ error }) => {
      if (!error) saveInviteCookie(code, 0);
    });
  }, []);
  return null;
}
