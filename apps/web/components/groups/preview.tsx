"use client";

import { ShellFrame } from "@/components/shell/shell-frame";
import { ScreenBar } from "@/components/shell/screen-bar";
import type { Group } from "@/lib/groups";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { GroupMembers, GroupShared, GroupStreak, GroupsHome, LessonPicker } from "./views";

const member = (id: string, name: string, studied: boolean, extra: Partial<Group["members"][number]> = {}) => ({ id, name, avatar_path: `presets/person-${id}`, me: false, owner: false, studied, note: null, reminded: false, ...extra });
const group: Group = {
  id: "g", name: "BCH night readers", code: "K7M4PQ", is_owner: true, streak: 12, studied: 2, needed: 3, read_today: null,
  week: [28, 29, 30, 31, 1, 2, 3].map((d, i) => ({ date: `${d > 20 ? "2026-12" : "2027-01"}-${String(d).padStart(2, "0")}`, earned: i < 4, today: i === 4 })),
  members: [member("1", "Amaka", true, { owner: false }), member("3", "Ibrahim", true, { note: "chapter 3 of my handout" }), member("0", "Tolu", false, { me: true, owner: true }), member("4", "Bola", false), member("2", "Chidera", false, { reminded: true })],
};
const none = () => undefined;

/** Sample screens for pictures. Development only. */
export function StudyGroupsPreview({ view }: { view: string }) {
  return <ShellFrame pathname={view === "list" ? "/study/groups" : "/study/groups/g"} displayName="Tolu Adeyemi">
    {view === "list" ? <GroupsHome list={{ read_today: null, studied_today: false, items: [{ id: "g", name: "BCH night readers", members: 5, streak: 12 }, { id: "h", name: "GST squad", members: 8, streak: 3 }] }}
      code="" onCode={none} onJoin={none} joining={false} name="" onName={none} onCreate={none} creating={false} />
      : <><ScreenBar title={group.name} back="/study/groups" />
        {view === "streak" ? <GroupStreak group={group} onTab={none} onRemind={none} onRead={none} reading={false} />
          : view === "members" ? <GroupMembers group={group} onTab={none} onCopy={none} copied={false} onRemove={none} onLeave={none} onDelete={none} />
            : <GroupShared posts={[
              { id: "a", body: "I turned my enzyme notes into a lesson. Try the quiz before Friday.", at: "2026-12-28T18:12:00Z", name: "Amaka", avatar_path: "presets/person-1", mine: false, has_material: true, material: "Enzymes and how they work", questions: 10, lesson: null },
              { id: "b", body: "Tip: draw the Krebs cycle from memory once a day. It stuck for me after three days.", at: "2026-12-27T15:00:00Z", name: "Ibrahim", avatar_path: "presets/person-3", mine: false, has_material: false, material: null, questions: null, lesson: { id: "l", title: "Cell membrane and transport", course_code: "BIO 101", can_open: true } }]}
              onTab={none} text="" onText={none} onSend={none} sending={false} onAttach={none} attached={null} onDetach={none} onReport={none} onDelete={none} />}</>}
    {view === "picker" ? <Dialog open><DialogContent><DialogTitle>Share a lesson</DialogTitle><DialogDescription>Pick one for your group. From your own materials, your notes themselves stay with you.</DialogDescription>
      <LessonPicker mine={[]} onPick={none} courses={[{ id: "1", code: "BIO 101", title: "General Biology I", lessons: [] }, { id: "2", code: "CHM 101", title: "General Chemistry I", lessons: [] }, { id: "3", code: "GST 112", title: "Nigerian Peoples and Culture", lessons: [] }]} /></DialogContent></Dialog> : null}
  </ShellFrame>;
}
