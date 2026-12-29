"use client";

import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import { useState } from "react";
import { MaterialLesson, MaterialQuiz, type MaterialTab } from "@/components/my-materials/material-view";
import "@/components/my-materials/my-materials.css";
import { ScreenBar } from "@/components/shell/screen-bar";
import { ErrorState, LoadingState } from "@/components/ui/states";
import { groupsApi } from "@/lib/groups";

export default function SharedLessonPage() {
  const { postId } = useParams<{ postId: string }>();
  const query = useQuery({ queryKey: ["study-groups", "shared", postId], queryFn: () => groupsApi.shared(postId) });
  const [tab, setTab] = useState<MaterialTab>("lesson");
  if (query.isPending) return <LoadingState label="Loading the lesson" variant="lesson" />;
  if (query.isError) return <ErrorState error={query.error} onRetry={() => void query.refetch()} />;
  const material = query.data;
  const show = (next: MaterialTab) => { setTab(next); window.scrollTo(0, 0); };
  return <>
    <ScreenBar title={material.title} back={`/study/groups/${material.group_id}`} />
    {tab === "quiz" ? <MaterialQuiz material={material} sharedBy={material.by} onTab={show} onFinish={() => undefined} />
      : <MaterialLesson material={material} sharedBy={material.by} onTab={show} />}
  </>;
}
