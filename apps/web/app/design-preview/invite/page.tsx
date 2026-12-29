import { notFound } from "next/navigation";
import { InviteView } from "@/components/invite/invite-screen";
import { InviteWelcome } from "@/components/invite/invite-welcome";

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  if ((await searchParams).view === "welcome") return <InviteWelcome name="Ada" signedIn={false} />;
  return <InviteView invites={{ code: "K7MP2QXA", joined: 3, people: [
    { name: "Tobi Adeyemi", joined_at: "2027-01-12T10:00:00Z" },
    { name: "Grace Okafor", joined_at: "2027-01-11T10:00:00Z" },
    { name: "Musa Bello", joined_at: "2027-01-09T10:00:00Z" },
  ] }} />;
}
