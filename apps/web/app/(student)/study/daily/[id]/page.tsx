"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { isApiError, type DailyQuestion } from "@semms/api";
import { useAnswerDailyQuestion, useDailyQuestions } from "@semms/api/react";
import { AnswerFeedback } from "@/components/attempt/answer-feedback";
import { QuestionOptions } from "@/components/attempt/question-options";
import { MathText } from "@/components/math/math-text";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FooterBar, Screen } from "@/components/ui/list";
import { EmptyState, ErrorState, InlineError, LoadingState } from "@/components/ui/states";

export default function DailyQuestionPage() {
  const id = String(useParams().id);
  const daily = useDailyQuestions(id);
  if (daily.isPending) return <LoadingState label="Loading your question" />;
  if (daily.isError && !isApiError(daily.error, "NOT_FOUND")) return <ErrorState error={daily.error} onRetry={() => void daily.refetch()} />;
  const item = daily.data?.items[0];
  if (!item || item.locked) return <Screen narrow><EmptyState
    title={item ? "Finish your quiz first" : "This question isn't here"}
    description={item ? "This question is in a quiz or battle you are still playing. It will open when you finish." : "Your other daily questions are still here."}
    action={<Button asChild><Link href="/study/daily">Daily questions</Link></Button>}
  /></Screen>;
  return <Question key={item.question_version_id} id={id} item={item} />;
}

function Question({ id, item }: { id: string; item: DailyQuestion }) {
  const send = useAnswerDailyQuestion();
  const [choice, setChoice] = useState("");
  const result = item.answer;
  const written = item.answer_format === "fill_in_gap";
  const value = result ? (written ? result.text_answer : result.option_id) ?? "" : choice;
  // The id in the address is the one to refresh, the question's own id is the one to answer.
  const submit = () => send.mutate({ questionVersionId: item.question_version_id, ...(written ? { textAnswer: choice.trim() } : { optionId: choice }) });
  const legend = <>
    <h2 className="question-count">Daily question, {item.course_code}</h2>
    <span className="question-prompt"><MathText text={item.prompt} /></span>
  </>;

  return <Screen narrow>
    <div className="group-box stage">
      <div className="stage-middle">
        {written ? <div className="answers">
          {legend}
          <label htmlFor="daily-answer" className="mt-4 font-semibold">Fill in the blank</label>
          <Input id="daily-answer" maxLength={240} autoComplete="off" value={value} disabled={Boolean(result) || send.isPending} onChange={(event) => setChoice(event.target.value)} />
          {result && !result.is_correct && result.correct_text_answer ? <p>Correct answer: <MathText text={result.correct_text_answer} /></p> : null}
        </div> : <QuestionOptions
          name={`daily-${id}`}
          legend={legend}
          options={item.options}
          value={value || null}
          onChange={setChoice}
          disabled={Boolean(result) || send.isPending}
          reveal={result?.correct_option_id ? { correctOptionId: result.correct_option_id } : null}
        />}
        <InlineError error={send.error} />
      </div>
    </div>
    <div aria-live="polite">
      {result ? <AnswerFeedback correct={result.is_correct} explanation={result.explanation} correction={result} options={item.options} correctOptionId={result.correct_option_id} selectedOptionId={written ? null : result.option_id} report={{ targetType: "question", targetId: item.question_version_id }} animate={send.isSuccess} /> : null}
    </div>
    <FooterBar>
      {result
        ? <Button asChild><Link href="/study/daily">All daily questions</Link></Button>
        : <Button onClick={submit} disabled={!choice.trim()} loading={send.isPending}>Check answer</Button>}
    </FooterBar>
  </Screen>;
}
