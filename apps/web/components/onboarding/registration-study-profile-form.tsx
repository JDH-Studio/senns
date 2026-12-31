"use client";

import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQueryClient } from "@tanstack/react-query";
import { useSemmsApi } from "@semms/api/react";
import { newRequestKey } from "@semms/api";
import { registrationAcademicMetadata, registrationAcademicSchema, type RegistrationAcademicInput } from "@semms/core";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { StudyQuestions } from "./study-questions";

/** Google accounts collect the same study details as email signup, not just catalogue universities. */
export function RegistrationStudyProfileForm({ initialValues, onCompleted }: {
  initialValues: RegistrationAcademicInput | null;
  onCompleted: (hasCatalogueProfile: boolean) => void;
}) {
  const api = useSemmsApi();
  const queryClient = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const intent = useRef<{ selection: string; requestKey: string } | null>(null);
  const form = useForm<RegistrationAcademicInput>({
    resolver: zodResolver(registrationAcademicSchema),
    defaultValues: { universitySlug: "", faculty: "", department: "", ...initialValues, catalogProfile: undefined },
  });
  const save = async (values: RegistrationAcademicInput) => {
    setError(null);
    try {
      // Self-reported details do not grant enrollment or roles. Catalogue IDs still
      // pass through the existing server-side relationship/permission validation.
      if (values.catalogProfile) {
        const selection = JSON.stringify(values.catalogProfile);
        if (intent.current?.selection !== selection) intent.current = { selection, requestKey: newRequestKey() };
        await api.setAcademicProfile({ ...values.catalogProfile, requestKey: intent.current.requestKey });
      }
      const client = getBrowserSupabase();
      const result = await client.auth.updateUser({ data: registrationAcademicMetadata(values) });
      if (result.error) throw result.error;
      // Server route guards read JWT metadata, not just the returned user object.
      const refreshed = await client.auth.refreshSession();
      if (refreshed.error) throw refreshed.error;
      await queryClient.invalidateQueries({ queryKey: ["semms", "profile"] });
      onCompleted(Boolean(values.catalogProfile));
    } catch {
      setError("Your study details could not be saved. Check your connection and try again.");
    }
  };
  return <form noValidate onSubmit={event => event.preventDefault()} className="flex flex-col">
    <StudyQuestions form={form} hello={!initialValues} error={error} onFinish={() => void form.handleSubmit(save)()} />
  </form>;
}
