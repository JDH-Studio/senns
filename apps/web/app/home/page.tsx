import { HomeView } from "@/components/home/home-view";
import { LandingPage } from "@/components/landing/landing-page";
import { ServiceUnavailable } from "@/components/service-unavailable";
import { AppShell } from "@/components/shell/app-shell";
import { getSessionApi, getSessionClaims, requireOnboardedSession } from "@/lib/session";
import { homeMetadata } from "@/lib/home-metadata";

export const metadata = homeMetadata;

/** Home for students, and the public front page for everyone who is signed out. */
export default async function HomePage() {
  if (!(await getSessionClaims())?.sub) return <LandingPage />;
  const summaryRequest = getSessionApi().then(api => api.getHomeSummary()).catch(() => undefined);
  const session = await requireOnboardedSession("/home");
  if (session.kind === "unavailable") return <ServiceUnavailable reference={session.reference} message={session.message} />;
  const summary = await summaryRequest;
  return <AppShell key={session.userId} userId={session.userId} initialProfile={session.profile} initialHome={summary} isAdmin={session.profile.roles.includes("admin")}><HomeView owner={session.userId} initialHome={summary} /></AppShell>;
}
