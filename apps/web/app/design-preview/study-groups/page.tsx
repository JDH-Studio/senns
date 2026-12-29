import { notFound } from "next/navigation";
import { StudyGroupsPreview } from "@/components/groups/preview";

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  return <StudyGroupsPreview view={(await searchParams).view ?? "list"} />;
}
