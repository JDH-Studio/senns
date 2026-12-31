"use client";

import Link from "next/link";
import { isApiError, type DailyQuestion } from "@semms/api";
import { useDailyQuestions } from "@semms/api/react";
import { formatRelative } from "@semms/core";
import { Button } from "@/components/ui/button";
import { CourseTile, Group, Row, RowValue, Screen } from "@/components/ui/list";
import { MathText } from "@/components/math/math-text";
import { EmptyState, ErrorState, LoadingState } from "@/components/ui/states";

const status = (item: DailyQuestion) => item.answer ? (item.answer.is_correct ? "Correct" : "Not quite") : "Answer";

export default function DailyQuestionsPage() {
  const daily = useDailyQuestions();
  if (daily.isPending) return <LoadingState label="Loading your questions" />;
  if (daily.isError && !isApiError(daily.error, "NOT_FOUND")) return <ErrorState error={daily.error} onRetry={() => void daily.refetch()} />;
  const items = daily.data?.items ?? [];

  return <Screen narrow>
    {items.length ? <Group title="Daily questions" note="The questions sent to you. Open one to answer it or look at it again.">
      <ul>{items.map((item) => <li key={item.question_version_id}>
        <Row
          href={`/study/daily/${item.question_version_id}`}
          lead={<CourseTile code={item.course_code} />}
          title={<MathText text={item.prompt} />}
          sub={`${item.course_code}, ${formatRelative(item.sent_at)}`}
          trail={<RowValue>{status(item)}</RowValue>}
        />
      </li>)}</ul>
    </Group> : <EmptyState title="No daily questions yet" description="Each question sent to you is kept here." action={<Button asChild><Link href="/study">Back to Study</Link></Button>} />}
  </Screen>;
}
