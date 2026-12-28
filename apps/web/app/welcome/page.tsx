import { LandingPage } from "@/components/landing/landing-page";
import { homeMetadata } from "@/lib/home-metadata";

export const metadata = homeMetadata;
// Shown at /home (see proxy.ts), so a browser must never keep it for someone who has just signed in.
export const dynamic = "force-dynamic";

/**
 * What signed-out visitors get at /home. It is a page of its own because /home has a loading screen, and a page
 * with a loading screen is blank to readers that do not run scripts, such as Google's sign-in review.
 */
export default function WelcomePage() {
  return <LandingPage />;
}
