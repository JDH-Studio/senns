"use client";

import { Ban, Flag } from "lucide-react";
import { useState } from "react";
import { useReportContent } from "@semms/api/react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { NativeSelect, Textarea } from "@/components/ui/input";
import { InlineError } from "@/components/ui/states";

const REASONS = ["Rude or offensive name or photo", "Pretending to be someone else", "Bullying or harassment", "Spam or adverts", "Something else"];

/** Report or block another student. The report reaches admins through the usual reports list. */
export function ReportPerson({ person, onBlock, blocking, blockError }: {
  person: { id: string; name: string; username: string | null };
  onBlock?: () => void;
  blocking?: boolean;
  blockError?: Error | null;
}) {
  const [open, setOpen] = useState<"report" | "block" | null>(null);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const report = useReportContent();
  const close = () => { setOpen(null); setReason(""); setDetails(""); report.reset(); };
  const send = () => report.mutate({
    targetType: "technical", targetId: null,
    category: reason === REASONS[0] || reason === REASONS[2] ? "offensive" : "other",
    note: [`Report about a student: ${reason}`, `Name: ${person.name}${person.username ? ` (@${person.username})` : ""}`, `Profile: /people/${person.id}`, details.trim()].filter(Boolean).join("\n").slice(0, 2000),
  });

  return (
    <>
      <div className="flex flex-wrap justify-center gap-1">
        <Button type="button" variant="ghost" size="sm" onClick={() => setOpen("report")}><Flag className="size-4" aria-hidden />Report</Button>
        {onBlock ? <Button type="button" variant="ghost" size="sm" onClick={() => setOpen("block")}><Ban className="size-4" aria-hidden />Block</Button> : null}
      </div>
      <Dialog open={open === "report"} onOpenChange={(next) => { if (!next) close(); }}>
        <DialogContent>
          <DialogTitle>Report {person.name}</DialogTitle>
          {report.isSuccess ? (
            <>
              <Alert tone="success" title="Thanks: your report was sent" role="status">We will look into it. They are not told who reported them.</Alert>
              <DialogFooter><Button onClick={close}>Done</Button></DialogFooter>
            </>
          ) : (
            <>
              <DialogDescription>They are not told who reported them.</DialogDescription>
              <Field id="person-reason" label="What's wrong?">
                <NativeSelect value={reason} onChange={(event) => setReason(event.target.value)}>
                  <option value="" disabled>Choose a reason</option>
                  {REASONS.map((value) => <option key={value} value={value}>{value}</option>)}
                </NativeSelect>
              </Field>
              <Field id="person-details" label="Details" optional>
                <Textarea maxLength={1500} value={details} onChange={(event) => setDetails(event.target.value)} />
              </Field>
              <InlineError error={report.error} />
              <DialogFooter><Button disabled={!reason} loading={report.isPending} onClick={send}>Send report</Button></DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog open={open === "block"} onOpenChange={(next) => { if (!next) close(); }}>
        <DialogContent>
          <DialogTitle>Block {person.name}?</DialogTitle>
          <DialogDescription>They can&apos;t send you a friend request, and you won&apos;t see each other&apos;s posts in the feed. You can unblock them from Friends.</DialogDescription>
          <InlineError error={blockError} />
          <DialogFooter>
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button variant="danger" loading={blocking} onClick={onBlock}>Block</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
