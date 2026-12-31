import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { SITE_DESCRIPTION, SITE_FULL_NAME, SITE_URL } from "@/lib/seo";
import { LandingCards } from "./landing-cards";
import { ThemeLink } from "./theme-link";
import { Wheel } from "./wheel";
import "@/components/play/game-icon.css";
import "./landing.css";

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: "Senns", alternateName: SITE_FULL_NAME, url: `${SITE_URL}/`, publisher: { "@id": `${SITE_URL}/#organization` } },
    { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "Senns", alternateName: SITE_FULL_NAME, url: `${SITE_URL}/`, logo: `${SITE_URL}/icons/app-white-on-blue-v1-512.png`, description: SITE_DESCRIPTION, email: "info@senns.app" },
  ],
};

/** What people see before they sign in. The words are plain HTML, because Google reads this page without running scripts. */
export function LandingPage() {
  return <div className="landing">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA).replace(/</g, "\\u003c") }} />
    <header>
      <Link href="/home" aria-label="Senns home"><Logo /></Link>
      <Button asChild size="sm" variant="outline"><Link href="/sign-in">Sign in</Link></Button>
    </header>
    <Wheel><LandingCards /></Wheel>
    <main id="main" tabIndex={-1}>
      <p className="landing-name"><b>Senns</b>: {SITE_FULL_NAME}</p>
      <h1>Know it<br />before the exam.</h1>
      <p>Senns gives you lessons, past questions and quizzes for your university courses, and shows you what to revise next.</p>
      <Button asChild size="lg"><Link href="/sign-up">Create account</Link></Button>
    </main>
    <footer>
      <Link href="/about">About</Link>
      <Link href="/privacy">Privacy</Link>
      <Link href="/terms">Terms</Link>
      <ThemeLink />
    </footer>
  </div>;
}
