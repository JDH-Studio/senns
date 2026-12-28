"use client";

import { useQuery } from "@tanstack/react-query";
import { MaterialLibrary } from "@/components/my-materials/library";
import "@/components/my-materials/my-materials.css";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { myMaterials } from "@/lib/my-materials-api";

export default function MyMaterialsPage() {
  const list = useQuery({ queryKey: ["my-materials"], queryFn: myMaterials.list });
  if (list.isPending) return <LoadingState label="Loading your notes" />;
  if (list.isError) return <ErrorState error={list.error} onRetry={() => void list.refetch()} />;
  return <MaterialLibrary list={list.data} />;
}
