import { notFound } from "next/navigation";
import { MyMaterialsPreview } from "@/components/my-materials/preview";

export default async function Page({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  return <MyMaterialsPreview view={(await searchParams).view ?? "list"} />;
}
