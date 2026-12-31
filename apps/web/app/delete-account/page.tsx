import type { Metadata, Viewport } from "next";
import { PolicyLayout } from "@/components/legal/policy-layout";
export const metadata: Metadata = { title: "Delete your account", description: "How to ask for your Senns account and its data to be deleted.", alternates: { canonical: "https://senns.app/delete-account" }, robots: { index: true, follow: true } };
export const viewport: Viewport = { width: "device-width", initialScale: 1, maximumScale: 5, userScalable: true };
const sections = [
  { id: "how", title: "How to ask", paragraphs: [
    "Sign in to Senns, open your Profile, then Settings, then Password and security, and choose Delete account.",
    "If you cannot sign in, or you no longer have the app, email info@senns.app from the email address on your account and say you want your account deleted. You do not need to install the app again.",
    "Our support team checks that the account is yours, deletes it and confirms with you. It is not instant.",
  ] },
  { id: "removed", title: "What is deleted", paragraphs: [
    "Your sign-in details, profile and photo, academic details, XP, streaks, learning and battle history, and the files you uploaded.",
  ] },
  { id: "kept", title: "What may be kept", paragraphs: [
    "Shared course content and other people's records may stay, without your name on them.",
    "Some information may be kept where the law, security or a dispute requires it. Backup copies may remain until our providers' backup cycle ends.",
  ] },
  { id: "part", title: "Deleting only some data", paragraphs: [
    "You can also email info@senns.app to ask for some of your data to be deleted while keeping your account.",
  ] },
];
export default function DeleteAccountPage() { return <PolicyLayout help title="Delete your Senns account" intro="How to have your account and its data removed." sections={sections} />; }
