export const SITE_URL = "https://senns.app";
// What the letters of Senns stand for. It tells search engines which Senns this is.
export const SITE_FULL_NAME = "Smart Education Network for Nigerian Students";
export const SITE_DESCRIPTION = `Senns, the ${SITE_FULL_NAME}: lessons, past questions, quizzes and study tools for your university courses.`;

export const publicPages = [
  { path: "/home", title: `Senns: ${SITE_FULL_NAME}`, description: SITE_DESCRIPTION },
] as const;
