import { parseRpcError } from "@semms/api";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import type { MyMaterial } from "@/lib/my-materials";

/** The database enforces every rule of study groups. The screens only explain them. */
export type GroupSummary = { id: string; name: string; members: number; streak: number };
export type GroupList = { items: GroupSummary[]; read_today: string | null; studied_today: boolean };
export type GroupMember = { id: string; name: string; avatar_path: string | null; me: boolean; owner: boolean; studied: boolean; note: string | null; reminded: boolean };
export type Group = {
  id: string; name: string; code: string; is_owner: boolean; streak: number; studied: number; needed: number; read_today: string | null;
  week: { date: string; earned: boolean; today: boolean }[]; members: GroupMember[];
};
export type GroupPost = { id: string; body: string; at: string; name: string; avatar_path: string | null; mine: boolean; has_material: boolean; material: string | null; questions: number | null; lesson: { id: string; title: string; course_code: string; can_open: boolean } | null };
export type ShareableCourse = { id: string; code: string; title: string; lessons: { id: string; title: string }[] };
export type SharedMaterial = MyMaterial & { group_id: string; by: string };
export type GroupReport = { id: string; body: string; at: string; name: string; group: string; material: string | null; reports: number };
export type GroupReminder = { group_id: string; group: string; from: string };

async function rpc<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
  const { data, error, status } = await getBrowserSupabase().rpc(name, args);
  if (error) throw parseRpcError(error, status);
  return data as T;
}

export const groupsApi = {
  list: () => rpc<GroupList>("list_my_study_groups_v1"),
  reminders: () => rpc<{ items: GroupReminder[] }>("get_my_group_reminders_v1"),
  create: (name: string) => rpc<{ id: string }>("create_study_group_v1", { p_name: name }),
  join: (code: string) => rpc<{ id: string | null }>("join_study_group_v1", { p_code: code }),
  get: (id: string) => rpc<Group>("get_study_group_v1", { p_group_id: id }),
  checkIn: (note: string) => rpc<{ note: string }>("check_in_reading_v1", { p_note: note }),
  remind: (group: string, user: string) => rpc("remind_study_group_member_v1", { p_group_id: group, p_user_id: user }),
  leave: (group: string) => rpc("leave_study_group_v1", { p_group_id: group }),
  removeMember: (group: string, user: string) => rpc("remove_study_group_member_v1", { p_group_id: group, p_user_id: user }),
  posts: (group: string) => rpc<{ items: GroupPost[] }>("list_study_group_posts_v1", { p_group_id: group }),
  post: (group: string, body: string, material: string | null, lesson: string | null, key: string) =>
    rpc<{ id: string }>("create_study_group_post_v1", { p_group_id: group, p_body: body, p_material_id: material, p_request_key: key, p_lesson_id: lesson }),
  lessons: () => rpc<{ courses: ShareableCourse[] }>("list_shareable_lessons_v1"),
  remove: (group: string) => rpc("delete_study_group_v1", { p_group_id: group }),
  shared: (post: string) => rpc<SharedMaterial>("get_study_group_material_v1", { p_post_id: post }),
  deletePost: (post: string) => rpc("delete_study_group_post_v1", { p_post_id: post }),
  report: (post: string) => rpc("report_study_group_post_v1", { p_post_id: post }),
  reports: () => rpc<{ items: GroupReport[] }>("admin_list_study_group_reports_v1"),
  decide: (post: string, keep: boolean) => rpc("admin_decide_study_group_post_v1", { p_post_id: post, p_keep: keep }),
};

export const groupKeys = { all: ["study-groups"] as const, list: ["study-groups", "list"] as const, one: (id: string) => ["study-groups", "one", id] as const, posts: (id: string) => ["study-groups", "posts", id] as const };
