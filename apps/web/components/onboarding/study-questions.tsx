"use client";

import { useQuery } from "@tanstack/react-query";
import { filterAcademicOptions, NIGERIAN_UNIVERSITIES, SEMESTER_LABELS, type SignUpInput, type RegistrationAcademicInput } from "@semms/core";
import { Check, ChevronLeft } from "lucide-react";
import { useState, type ReactNode } from "react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { z } from "zod";
import { Mascot, type MascotName } from "@/components/mascot/mascot";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import styles from "./study-questions.module.css";

const named = z.object({ id: z.string().uuid(), name: z.string() });
const labelled = z.object({ id: z.string().uuid(), label: z.string() });
const catalogueSchema = z.object({
  university_id: z.string().uuid(), faculties: z.array(named),
  departments: z.array(named.extend({ faculty_id: z.string().uuid() })), levels: z.array(labelled),
  academic_periods: z.array(labelled), semesters: z.array(labelled.extend({ academic_period_id: z.string().uuid() })),
});

const universities = NIGERIAN_UNIVERSITIES.map(item => ({ value: item.value, label: item.label }))
  .sort((a, b) => a.label.localeCompare(b.label, "en-NG", { sensitivity: "base" }));
const short: Record<string, string> = {
  UNILAG: "University of Lagos", UI: "University of Ibadan", UNN: "University of Nigeria", UNILORIN: "University of Ilorin",
  UNIBEN: "University of Benin", UNIPORT: "University of Port", ABU: "Ahmadu Bello University", OAU: "Obafemi Awolowo University",
  FUTA: "Federal University of Technology, Akure", FUTMINNA: "Federal University of Technology, Minna", FUTO: "Federal University of Technology, Owerri",
  LASU: "Lagos State University", BUK: "Bayero University", UNIZIK: "Nnamdi Azikiwe University", NOUN: "National Open University",
};
const searchable = universities.map(item => ({ ...item, searchTerms: Object.entries(short).filter(([, name]) => item.label.startsWith(name)).map(([alias]) => alias).join(" ") }));
type Step = "hello" | "school" | "course" | "level";

function Ask({ robot, title, note }: { robot: MascotName; title: string; note: string }) {
  return <div className={styles.ask}><Mascot name={robot} size={96} /><div className={styles.bubble}><h2>{title}</h2><p>{note}</p></div></div>;
}

function Option({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" className={styles.option} aria-pressed={selected} onClick={onClick}><span>{children}</span>{selected ? <Check aria-hidden size={18} /> : null}</button>;
}

/** Sennie asks for the study details, one question at a time. The form that owns the values saves them. */
export function StudyQuestions({ form: suppliedForm, hello = false, onFinish, finishLabel = "Continue", error, note }: {
  form: UseFormReturn<SignUpInput> | UseFormReturn<RegistrationAcademicInput>;
  hello?: boolean; onFinish: () => void; finishLabel?: string; error?: string | null; note?: ReactNode;
}) {
  // Both forms expose these identical academic fields; account fields are never accessed here.
  const form = suppliedForm as UseFormReturn<RegistrationAcademicInput>;
  const [universitySlug, faculty, department, semester, selected] = useWatch({ control: form.control, name: ["universitySlug", "faculty", "department", "currentSemester", "catalogProfile"] });
  const [step, setStep] = useState<Step>(hello ? "hello" : "school");
  const [search, setSearch] = useState("");
  const options = useQuery({
    queryKey: ["registration-catalogue", universitySlug], enabled: Boolean(universitySlug), staleTime: 300_000,
    queryFn: async () => {
      const { data, error } = await getBrowserSupabase().rpc("get_registration_options_v1", { p_university_slug: universitySlug });
      if (error) throw error;
      return data ? catalogueSchema.parse(data) : null;
    }, retry: false,
  });
  const data = options.data;
  const school = universities.find(item => item.value === universitySlug);
  const semesters = data?.semesters.filter(item => item.academic_period_id === selected?.academicPeriodId) ?? [];
  const { errors, isSubmitting } = form.formState;
  const problem = error ?? errors.universitySlug?.message ?? errors.faculty?.message ?? errors.department?.message ?? errors.currentSemester?.message
    ?? errors.catalogProfile?.levelId?.message ?? errors.catalogProfile?.academicPeriodId?.message ?? errors.catalogProfile?.semesterId?.message;
  const go = (next: Step) => { setSearch(""); setStep(next); };
  const clearSemester = () => form.setValue("currentSemester", "" as RegistrationAcademicInput["currentSemester"]);
  const chooseSchool = (value: string) => {
    if (value === universitySlug) return;
    form.setValue("universitySlug", value);
    form.setValue("faculty", ""); form.setValue("department", ""); form.setValue("catalogProfile", undefined);
    clearSemester();
  };

  if (isSubmitting) {
    const level = data?.levels.find(item => item.id === selected?.levelId)?.label;
    return <div className={styles.center} role="status">
      <Mascot name="thumbs-up" size={200} />
      <h2>Setting up your Senns</h2>
      <div className={styles.chips}>{[school?.label, department, level].filter(Boolean).map(item => <span key={item}>{item}</span>)}</div>
    </div>;
  }

  if (step === "hello") return <div className={styles.flow}>
    <div className={styles.center}><Mascot name="waving" size={220} /><h2>Hi, I’m Sennie,<br />your study buddy.</h2><p>Three quick questions and your courses are ready.</p></div>
    <div className={styles.foot}><Button type="button" onClick={() => go("school")}>Let’s go</Button></div>
  </div>;

  const order: Step[] = ["school", "course", "level"];
  const at = order.indexOf(step);
  const top = <div className={styles.top}>
    {at > 0 ? <button type="button" className={styles.back} aria-label="Previous question" onClick={() => go(order[at - 1]!)}><ChevronLeft aria-hidden /></button> : null}
    <div className={styles.bar} role="progressbar" aria-label="Study questions" aria-valuemin={0} aria-valuemax={order.length} aria-valuenow={at + 1}><i style={{ width: `${((at + 1) / order.length) * 100}%` }} /></div>
  </div>;
  const alert = problem ? <Alert tone="error" role="alert">{problem}</Alert> : null;

  if (step === "school") {
    const found = search.trim() ? filterAcademicOptions(searchable, search) : searchable;
    // The chosen school stays on screen, above the others.
    const shown = school && !search.trim() ? [school, ...found.filter(item => item.value !== school.value)] : found;
    return <div className={styles.flow}>{top}
      <Ask robot="resting" title="Where do you study?" note="So I show you the right courses." />
      {alert}
      <Input aria-label="Search for your university" placeholder="Search for your university" autoComplete="off" value={search} onChange={event => setSearch(event.target.value)} />
      <div className={styles.list} role="group" aria-label="Universities">
        {shown.map(item => <Option key={item.value} selected={item.value === universitySlug} onClick={() => chooseSchool(item.value)}>{item.label}</Option>)}
        {shown.length ? null : <p className="text-ink-muted">No universities match. Try another name.</p>}
      </div>
      <div className={styles.foot}><Button type="button" disabled={!school} onClick={() => go("course")}>Continue</Button></div>
    </div>;
  }

  if (step === "course") {
    let body: ReactNode;
    if (options.isError) body = <Alert tone="error" role="alert">Your study options could not be loaded. <Button type="button" variant="link" onClick={() => void options.refetch()}>Try again</Button></Alert>;
    else if (options.isPending) body = <p className="text-ink-muted" role="status">Loading departments…</p>;
    else if (data) {
      const all = data.departments.map(item => ({ label: item.name, item, facultyName: data.faculties.find(f => f.id === item.faculty_id)?.name ?? "" }));
      const found = filterAcademicOptions(all, search);
      body = <>
        <Input aria-label="Search for your department" placeholder="Search for your department" autoComplete="off" value={search} onChange={event => setSearch(event.target.value)} />
        <div className={styles.list} role="group" aria-label="Departments">
          {found.map(({ item, facultyName }) => <Option key={item.id} selected={selected?.departmentId === item.id} onClick={() => {
            if (selected?.departmentId === item.id) return;
            form.setValue("faculty", facultyName); form.setValue("department", item.name);
            form.setValue("catalogProfile", { universityId: data.university_id, facultyId: item.faculty_id, departmentId: item.id, levelId: "", academicPeriodId: data.academic_periods.length === 1 ? data.academic_periods[0]!.id : "", semesterId: "" });
            clearSemester();
          }}>{item.name}<small>{facultyName}</small></Option>)}
          {found.length ? null : <p className="text-ink-muted">No departments match. Try another name.</p>}
        </div>
      </>;
    } else body = <>
      <Field id="sign-up-faculty" label="Faculty"><Input autoComplete="off" placeholder="For example, Science" maxLength={200} {...form.register("faculty")} /></Field>
      <Field id="sign-up-department" label="Department"><Input autoComplete="off" placeholder="For example, Computer Science" maxLength={200} {...form.register("department")} /></Field>
    </>;
    const ready = !options.isPending && !options.isError && Boolean(data ? selected?.departmentId : faculty?.trim() && department?.trim());
    return <div className={styles.flow}>{top}
      <Ask robot="resting" title="What are you studying?" note="Pick your department." />
      {alert}{body}
      <div className={styles.foot}><Button type="button" disabled={!ready} onClick={() => go("level")}>Continue</Button></div>
    </div>;
  }

  const complete = Boolean(semester && (!data || (selected?.levelId && selected.academicPeriodId && selected.semesterId)));
  return <div className={styles.flow}>{top}
    <Ask robot="resting" title={data ? "What level are you?" : "Which semester are you in?"} note={data ? "And which semester?" : "Almost there."} />
    {alert}
    {data ? <>
      <div className={styles.levels} role="radiogroup" aria-label="Level">
        {data.levels.map(item => <label key={item.id} className={styles.option}><input type="radio" value={item.id} {...form.register("catalogProfile.levelId")} />{item.label}</label>)}
      </div>
      {data.academic_periods.length > 1 ? <><span className={styles.label}>Academic period</span><div className={styles.pair}>
        {data.academic_periods.map(item => <Option key={item.id} selected={selected?.academicPeriodId === item.id} onClick={() => { form.setValue("catalogProfile.academicPeriodId", item.id); form.setValue("catalogProfile.semesterId", ""); clearSemester(); }}>{item.label}</Option>)}
      </div></> : null}
      <div className={styles.pair} role="group" aria-label="Current semester">
        {semesters.map(item => <Option key={item.id} selected={selected?.semesterId === item.id} onClick={() => {
          form.setValue("catalogProfile.semesterId", item.id);
          const value = Object.entries(SEMESTER_LABELS).find(([, label]) => label.toLowerCase() === item.label.toLowerCase())?.[0];
          form.setValue("currentSemester", (value ?? "") as RegistrationAcademicInput["currentSemester"]);
        }}>{item.label}</Option>)}
      </div>
    </> : <div className={styles.list} role="group" aria-label="Current semester">
      {Object.entries(SEMESTER_LABELS).map(([value, label]) => <Option key={value} selected={semester === value} onClick={() => form.setValue("currentSemester", value as RegistrationAcademicInput["currentSemester"])}>{label}</Option>)}
    </div>}
    {note}
    <div className={styles.foot}><Button type="button" disabled={!complete} onClick={onFinish}>{finishLabel}</Button></div>
  </div>;
}
