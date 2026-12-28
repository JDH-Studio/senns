import type { Metadata } from "next";
import { socialMetadata } from "@/lib/social-preview";
import { publicPages, SITE_URL } from "@/lib/seo";

const page = publicPages[0];
export const homeMetadata: Metadata = {
  title: { absolute: page.title },
  description: page.description,
  alternates: { canonical: `${SITE_URL}${page.path}` },
  robots: { index: true, follow: true },
  ...socialMetadata(page.title, page.description, page.path),
};
