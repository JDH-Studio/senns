export const INVITE_COOKIE = "senns-invite";
export const INVITE_CODE = /^[A-HJ-NP-Z2-9]{8}$/i;

export type MyInvites = { code: string; joined: number; people: { name: string; joined_at: string }[] };

export function readInviteCookie(): string | null {
  const value = document.cookie.split("; ").find((item) => item.startsWith(`${INVITE_COOKIE}=`))?.split("=")[1];
  return value && INVITE_CODE.test(value) ? value : null;
}

export function saveInviteCookie(code: string, days = 30) {
  document.cookie = `${INVITE_COOKIE}=${code}; path=/; max-age=${days * 86400}; samesite=lax`;
}

export function inviteUrl(origin: string, code: string) {
  return `${origin}/i/${code}`;
}
