"use client";

import Link from "next/link";
import { useOnboardingOptions, useSetAcademicProfile } from "@semms/api/react";
import type { Profile } from "@semms/api";
import { COPY, NIGERIAN_UNIVERSITIES, SEMESTER_LABELS, type RegistrationAcademicInput } from "@semms/core";
import { ChangeLimitNotice } from "@/components/onboarding/change-limit-notice";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { NativeSelect } from "@/components/ui/input";
import { FooterBar, Group, Row, RowValue } from "@/components/ui/list";

/** Moving between semesters is free, so it is picked here and saved at once. */
function SemesterSelect({ academic }: { academic: NonNullable<Profile["academic"]> }) {
  const options = useOnboardingOptions(academic.university.id, academic.faculty.id, academic.academic_period.id);
  const save = useSetAcademicProfile();
  const semesters = options.data?.semesters ?? [];
  return <>
    <NativeSelect aria-label="Semester" value={save.isPending ? save.variables.semesterId : academic.semester.id} disabled={save.isPending || semesters.length === 0} onChange={event => save.mutate({
      universityId: academic.university.id, facultyId: academic.faculty.id, departmentId: academic.department.id,
      levelId: academic.level.id, academicPeriodId: academic.academic_period.id, semesterId: event.target.value,
    })}>
      {semesters.length === 0 ? <option value={academic.semester.id}>{academic.semester.label}</option> : semesters.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
    </NativeSelect>
    {save.isError ? <p role="alert" className="text-sm text-danger">Your semester was not saved. Please try again.</p> : null}
  </>;
}

function RequestChangeDialog() {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline">Change course or level</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Change your academic details</DialogTitle>
        <DialogDescription>{COPY.academicChange}</DialogDescription>
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline">Cancel</Button>
          </DialogClose>
          <Button asChild>
            <Link href="/onboarding?change=1">Continue</Link>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function AcademicDetailsCard({ academic, registration = null }: { academic: Profile["academic"]; registration?: RegistrationAcademicInput | null }) {
  const details: [string, string | undefined][] = academic ? [
    ["University", academic.university.name],
    ["Faculty", academic.faculty.name],
    ["Department", academic.department.name],
    ["Level", academic.level.label],
    ["Academic period", academic.academic_period.label],
  ] : registration ? [
    ["University", NIGERIAN_UNIVERSITIES.find((item) => item.value === registration.universitySlug)?.label],
    ["Faculty", registration.faculty],
    ["Department", registration.department],
    ["Current semester", SEMESTER_LABELS[registration.currentSemester]],
  ] : [];

  return <>
    <Group title={details.length ? undefined : "Academic details"} note={details.length ? undefined : "You haven't added your academic details yet."}>
      {details.map(([label, value]) => <Row key={label} className="detail-row" title={label} trail={<RowValue>{value}</RowValue>} />)}
      {academic ? <Row className="detail-row" title="Semester" trail={<SemesterSelect academic={academic} />} /> : null}
    </Group>
    {!academic
      ? <FooterBar><Button asChild><Link href="/onboarding">{registration ? "Find courses" : "Add academic details"}</Link></Button></FooterBar>
      : academic.self_change_used_this_period
        ? <Group padded><ChangeLimitNotice className="w-full" /></Group>
        : <FooterBar><RequestChangeDialog /></FooterBar>}
  </>;
}
