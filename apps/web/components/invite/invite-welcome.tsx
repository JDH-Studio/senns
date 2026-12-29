import Link from "next/link";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

/** What a classmate sees when they open someone's link. */
export function InviteWelcome({ name, signedIn }: { name: string | null; signedIn: boolean }) {
  return <div className="standalone-screen">
    <main id="main" className="mx-auto flex min-h-dvh w-full max-w-sm flex-col items-center justify-center gap-6 px-6 text-center">
      <Logo className="h-14" />
      <div>
        <h1 className="text-2xl font-bold">{name ?? "A classmate"} invited you to Senns</h1>
        <p className="mt-2 text-ink-muted">Lessons, exam questions and study games for your courses.</p>
      </div>
      <div className="grid w-full gap-3">
        {signedIn
          ? <Button asChild block><Link href="/home">Open Senns</Link></Button>
          : <>
            <Button asChild block><Link href="/sign-up?role=student">Create account</Link></Button>
            <Button asChild block variant="outline"><Link href="/sign-in">I already have an account</Link></Button>
          </>}
      </div>
    </main>
  </div>;
}
