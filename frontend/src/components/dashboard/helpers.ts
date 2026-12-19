import { api, get, type Role } from "../../api";
import { fmtDate, hhmm, idOf, joinLecture, joinWindowMessage, lectureDetails, list, nm, type Ctx, type Row } from "../ui";

export type Section = {
  nav: string;
  icon: string;
  load?: (c: Ctx) => Promise<Row[]>;
  custom?:
    | "overview"
    | "progress"
    | "studentCourses"
    | "studentRecords"
    | "parentAttendance"
    | "revisions"
    | "announce"
    | "users"
    | "courses"
    | "branches"
    | "materials"
    | "schedules"
    | "lectures"
    | "enrollments"
    | "settings"
    | "attendance"
    | "announcements"
    | "notifications"
    | "evaluations"
    | "reports";
};

export const sid = (c: Ctx) => (c.user.role === "PARENT" ? idOf(c.child) : idOf(c.user));

export const lectureRows = (c: Ctx, items: any[]): Row[] =>
  items.map((l) => ({
    key: l._id,
    lead: hhmm(l.startsAt),
    title: l.topic,
    sub: [lectureDetails(l), joinWindowMessage(l)].filter(Boolean).join(" • "),
    badge: l.status,
    actions: [
      ...(l.joinAvailable && (c.user.role === "STUDENT" || c.user.role === "SHEIKH")
        ? [{ label: "Join", run: () => joinLecture(l._id) }]
        : []),
      ...(c.user.role === "SHEIKH" && !["CANCELED", "SCHEDULED"].includes(l.status)
        ? [{ label: "Attendance", run: () => c.openAttendance(l._id) }]
        : []),
      { label: "Details", run: () => c.openLectureDetails(l._id) },
    ],
  }));

export const scheduleRows = (items: any[]): Row[] =>
  items.map((s) => ({
    key: s._id,
    lead: s.startTime,
    title: `${s.course?.title ?? s.classGroup?.groupName ?? "Class"}${s.classGroup?.groupName && s.course?.title ? ` — ${s.classGroup.groupName}` : ""}`,
    sub: `${s.dayOfWeek} • ${s.startTime}–${s.endTime}${s.sheikh?.fullName ? ` • ${nm(s.sheikh)}` : ""}${s.semester ? ` • ${s.semester}` : ""}`,
  }));

export const courseRows = (items: any[]): Row[] =>
  items.map((c) => {
    const groups = (c.groups ?? []).map((g: any) => `${g.groupName} (${g.currentEnrolled ?? 0}/${g.maxStudents})`).join(", ");
    const branchLabel = c.branch?.name ? ` • ${c.branch.name}` : "";
    return {
      key: c._id,
      lead: c.category?.[0] ?? "C",
      title: c.title,
      sub: `${c.semester ?? ""}${branchLabel}${groups ? ` • ${groups}` : ""}`,
      badge: c.isActive === false ? "INACTIVE" : c.category?.replace(/_/g, " "),
    };
  });

export const notifRows = (
  items: any[],
  openLectureDetails?: (lectureId: string) => void,
  openRevisionProgress?: () => void,
  openEvaluations?: () => void,
): Row[] =>
  items.map((n) => {
    const actions: { label: string; run: () => Promise<void> | void }[] = [];
    if (n.relatedEntity?.entityType === "OnlineLecture" && n.relatedEntity.entityId && openLectureDetails) {
      actions.push({ label: "View lecture", run: () => openLectureDetails(n.relatedEntity.entityId) });
    } else if (n.relatedEntity?.entityType === "RevisionRecord" && openRevisionProgress) {
      actions.push({ label: "View revision", run: openRevisionProgress });
    } else if (n.relatedEntity?.entityType === "Evaluation" && openEvaluations) {
      actions.push({ label: "View evaluation", run: openEvaluations });
    }
    if (!n.isRead) {
      actions.push({
        label: "Mark read",
        run: async () => {
          await api("PATCH", `/notifications/${n._id}/read`);
        },
      });
    }
    return {
      key: n._id,
      lead: n.isRead ? "○" : "●",
      title: n.title,
      sub: `${n.message} • ${fmtDate(n.createdAt)}`,
      badge: n.type?.replace(/_/g, " "),
      actions,
    };
  });

export const annRows = (items: any[]): Row[] =>
  items.map((a) => ({
    key: a._id,
    lead: "📢",
    title: a.title,
    sub: `${a.content} • ${fmtDate(a.publishedAt ?? a.createdAt)}`,
    badge: a.targetAudience,
  }));

export const sections: Record<Role, Section[]> = {
  Student: [
    { nav: "Overview", icon: "home", custom: "overview" },
    { nav: "My courses", icon: "book", custom: "studentCourses" },
    { nav: "Schedule", icon: "calendar", load: () => get("/schedules").then((d) => scheduleRows(list(d))) },
    { nav: "Course materials", icon: "file", custom: "materials" },
    { nav: "Lectures", icon: "play", custom: "lectures" },
    { nav: "Attendance", icon: "check", custom: "attendance" },
    { nav: "Quran progress", icon: "chart", custom: "progress" },
    { nav: "Revision progress", icon: "book", custom: "revisions" },
    {
      nav: "Achievements",
      icon: "award",
      load: (c) =>
        get(`/academic/points/${sid(c)}`).then((d: any) => [
          { key: "bal", lead: "★", title: `${d.balance ?? 0} points`, sub: "Total balance" },
          ...list(d.recent).map((p: any) => ({
            key: p._id,
            lead: p.points > 0 ? `+${p.points}` : `${p.points}`,
            title: p.description ?? p.reason,
            sub: fmtDate(p.createdAt),
            badge: p.reason?.replace(/_/g, " "),
          })),
        ]),
    },
    { nav: "Messages", icon: "message", custom: "notifications" },
    { nav: "Announcements", icon: "bell", custom: "announcements" },
    {
      nav: "Linked parents",
      icon: "users",
      load: (c) =>
        get("/auth/parents").then((d) =>
          list(d).map((link: any) => {
            const parent = link.parent ?? link;
            const isPending = link.status === "PENDING";
            return {
              key: link.linkId ?? idOf(parent),
              lead: nm(parent)[0] ?? "P",
              title: parent.fullName,
              sub: `${parent.email ?? ""}${parent.phone ? ` • ${parent.phone}` : ""}`,
              badge: isPending ? "PENDING" : parent.relationType ?? "APPROVED",
              actions: isPending
                ? [
                    { label: "Approve", run: async () => { await api("PATCH", `/auth/parents/${link.linkId}`, { status: "APPROVED" }); c.flash("Parent link approved"); } },
                    { label: "Reject", run: async () => { await api("PATCH", `/auth/parents/${link.linkId}`, { status: "REJECTED" }); c.flash("Parent link rejected"); } },
                  ]
                : [
                    {
                      label: "Unlink",
                      run: async () => {
                        if (!confirm(`Unlink ${parent.fullName} from your account?`)) return;
                        await api("DELETE", `/auth/parents/${link.linkId}`);
                        c.flash("Parent unlinked");
                      },
                    },
                  ],
            };
          }),
        ),
    },
    { nav: "Profile & security", icon: "settings", custom: "settings" },
  ],
  Parent: [
    { nav: "Overview", icon: "home", custom: "overview" },
    {
      nav: "My children",
      icon: "users",
      load: (c) =>
        get("/auth/children").then((d) =>
          list(d).map((x: any) => {
            const s = x.student ?? x;
            const isPending = x.status === "PENDING";
            return {
              key: x.linkId ?? idOf(s),
              lead: nm(s)[0] ?? "?",
              title: s.fullName,
              sub: `${s.email ?? ""}${s.currentSemester ? " • " + s.currentSemester : ""}${isPending ? " • Waiting for student approval" : ""}`,
              badge: isPending ? "PENDING" : s.memorizationLevel,
              actions: [
                {
                  label: isPending ? "Cancel request" : "Unlink",
                  run: async () => {
                    if (!confirm(`${isPending ? "Cancel link request for" : "Unlink"} ${s.fullName}?`)) return;
                    await api("DELETE", `/auth/children/${idOf(s)}`);
                    c.flash(isPending ? "Link request canceled" : "Child unlinked");
                    c.reload();
                  },
                },
              ],
            };
          }),
        ),
    },
    { nav: "Progress", icon: "chart", custom: "progress" },
    { nav: "Schedules", icon: "calendar", load: (c) => get("/schedules", { studentId: idOf(c.child) }).then((d) => scheduleRows(list(d))) },
    { nav: "Attendance", icon: "check", custom: "parentAttendance" },
    { nav: "Messages", icon: "message", custom: "notifications" },
    { nav: "Announcements", icon: "bell", load: () => get("/notifications/announcements").then((d) => annRows(list(d))) },
    { nav: "Profile & security", icon: "settings", custom: "settings" },
  ],
  Sheikh: [
    { nav: "Overview", icon: "home", custom: "overview" },
    { nav: "My classes", icon: "book", load: () => get("/courses").then((d) => courseRows(list(d))) },
    {
      nav: "Students",
      icon: "users",
      load: async (c) => {
        const courses = list(await get("/courses"));
        const out: Row[] = [];
        for (const course of courses) {
          for (const g of course.groups ?? []) {
            for (const s of list(await get(`/courses/groups/${g._id}/students`))) {
              const st = s.student ?? s;
              out.push({
                key: `${g._id}-${idOf(st)}`,
                lead: nm(st)[0] ?? "?",
                title: st.fullName,
                sub: `${course.title} • ${g.groupName}`,
                actions: [
                  { label: "Evaluate", run: () => c.openEvaluationCreator({ studentId: idOf(st), studentName: nm(st), courseId: course._id, courseTitle: course.title }) },
                  { label: "Edit evaluation", run: () => c.openEvaluationManager({ studentId: idOf(st), studentName: nm(st), courseId: course._id, courseTitle: course.title }) },
                ],
              });
            }
          }
        }
        return out;
      },
    },
    { nav: "Student progress", icon: "chart", custom: "studentRecords" },
    { nav: "Schedule", icon: "calendar", load: () => get("/schedules").then((d) => scheduleRows(list(d))) },
    { nav: "Materials", icon: "file", custom: "materials" },
    { nav: "Lectures", icon: "play", custom: "lectures" },
    { nav: "Attendance", icon: "check", load: (c) => get("/lectures", { limit: 15 }).then((d) => lectureRows(c, list(d))) },
    { nav: "Evaluations", icon: "chart", load: async () => [{ key: "tip", lead: "ℹ", title: "Manage evaluations from the Students tab", sub: "Create an evaluation or use Edit evaluation to update an existing result. Linked Parents are notified." }] },
    { nav: "Messages", icon: "message", custom: "notifications" },
    { nav: "Announcements", icon: "bell", custom: "announcements" },
    { nav: "Profile & security", icon: "settings", custom: "settings" },
  ],
  Admin: [
    { nav: "Overview", icon: "home", custom: "overview" },
    { nav: "Users", icon: "users", custom: "users" },
    { nav: "Branches", icon: "building", custom: "branches" },
    { nav: "Student progress", icon: "chart", custom: "studentRecords" },
    { nav: "Evaluations", icon: "chart", custom: "evaluations" },
    { nav: "Courses & groups", icon: "book", custom: "courses" },
    { nav: "Materials", icon: "file", custom: "materials" },
    { nav: "Enrollments", icon: "users", custom: "enrollments" },
    { nav: "Schedules", icon: "calendar", custom: "schedules" },
    { nav: "Lectures", icon: "play", custom: "lectures" },
    { nav: "Announcements", icon: "bell", custom: "announce" },
    { nav: "Messages", icon: "message", custom: "notifications" },
    { nav: "Reports", icon: "chart", custom: "reports" },
    { nav: "Settings", icon: "settings", custom: "settings" },
  ],
};
