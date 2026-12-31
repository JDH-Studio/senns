import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/sign-up-form";
import { param, type SearchParams } from "@/components/auth/params";
import { authContext } from "@/components/auth/auth-navigation";
import { AuthMethodOptions } from "@/components/auth/auth-method-options";
import { AuthNotices } from "@/components/auth/auth-notices";

export const metadata: Metadata = {
  title: "Create a Senns account",
  description: "Create a Senns student account to study, practise and compete.",
  alternates: { canonical: "https://senns.app/sign-up" },
  robots: { index: true, follow: true },
};
// Lecturers will sign up on their own address (lecturer.senns.app), never from the student app.
export default async function SignUpPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const context = authContext(sp);
  return <>
    <AuthNotices {...context} />
    {param(sp.method) === "email" ? <SignUpForm next={context.next} context={context} /> : <AuthMethodOptions mode="sign-up" context={context} />}
  </>;
}
