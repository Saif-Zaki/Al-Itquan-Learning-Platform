import { useEffect, useState } from "react";
import { api, branchesApi, get, post, type Branch } from "../../api";
import { useI18n } from "../../i18n";
import { AdminPager, Button, Icon, Panel, RowList, fmtDate, hhmm, idOf, list, nm, useLoad, type Ctx } from "../ui";

export function AnnouncePanel({ flash }: { flash: (m: string) => void }) {
  const [n, setN] = useState(0);
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({ title: "", content: "", targetAudience: "ALL" });
  const s = useLoad(
    () =>
      get("/notifications/announcements", { page, limit: 20 }).then((d) => ({
        ...d,
        items: list(d).map((a: any) => ({
          key: a._id,
          lead: "📢",
          title: a.title,
          sub: `${a.content} — ${fmtDate(a.publishedAt ?? a.createdAt)}`,
          badge: a.targetAudience,
          actions: [{
            label: "Delete",
            run: async () => {
              if (!confirm("Delete this announcement and its related notifications?")) return;
              await api("DELETE", `/notifications/announcements/${a._id}`);
              setN((v) => v + 1);
              flash("Announcement deleted");
            },
          }],
        })),
      })),
    [n, page],
  );
  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const result = await post<{ recipients: number }>("/notifications/announcements", form);
      setForm({ title: "", content: "", targetAudience: "ALL" });
      flash(`Announcement sent to ${result.recipients} recipients`);
      setN((v) => v + 1);
    } catch (err) {
      flash(err instanceof Error ? err.message : "Failed to send announcement");
    }
  };
  return (
    <>
      <Panel title="New announcement">
        <form className="inline-form" onSubmit={send}>
          <input required minLength={2} placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <textarea required minLength={2} placeholder="Message" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          <select value={form.targetAudience} onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}>
            {["ALL", "STUDENTS", "SHEIKHS", "PARENTS"].map((a) => <option key={a}>{a}</option>)}
          </select>
          <Button type="submit">Send announcement</Button>
        </form>
      </Panel>
      <Panel title="Recent announcements">
        {s.loading ? <p className="empty-note">Loading…</p> : s.error ? <p className="form-msg form-error">{s.error}</p> : (
          <>
            <RowList rows={s.data?.items ?? []} empty="No announcements yet." flash={flash} reload={() => setN((v) => v + 1)} />
            {s.data?.pagination && <AdminPager page={s.data.pagination.page} pages={s.data.pagination.totalPages} onChange={setPage} />}
          </>
        )}
      </Panel>
    </>
  );
}

export function AdminEvaluationsPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [studentId, setStudentId] = useState("");
  const [courseId, setCourseId] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState({ title: "", evaluationType: "RECITATION", score: "", maxScore: "100", feedback: "", evaluationDate: "" });
  const studentsState = useLoad(() => get("/users", { role: "STUDENT", limit: 100 }), [tick]);
  const coursesState = useLoad(() => get("/courses", { limit: 100 }), [tick]);
  const students: any[] = studentsState.data?.items ?? [];
  const courses: any[] = coursesState.data?.items ?? list(coursesState.data);
  useEffect(() => {
    if (students.length && !students.some((s) => idOf(s) === studentId)) { setStudentId(idOf(students[0])); setPage(1); }
    if (!students.length && studentId) setStudentId("");
  }, [students, studentId]);
  const evaluationsState = useLoad(
    () => (studentId ? get("/academic/evaluations", { studentId, courseId: courseId || undefined, page, limit: 20 }) : Promise.resolve(null)),
    [studentId, courseId, page, tick],
  );
  const evaluations: any[] = evaluationsState.data?.items ?? list(evaluationsState.data);
  const beginEdit = (ev: any) => {
    setEditing(ev);
    setForm({
      title: ev.title ?? "",
      evaluationType: ev.evaluationType ?? "RECITATION",
      score: String(ev.score ?? ""),
      maxScore: String(ev.maxScore ?? 100),
      feedback: ev.feedback ?? "",
      evaluationDate: ev.evaluationDate ? new Date(ev.evaluationDate).toISOString().slice(0, 10) : "",
    });
  };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    try {
      await api("PATCH", `/academic/evaluations/${editing._id}`, {
        title: form.title.trim() || undefined,
        evaluationType: form.evaluationType,
        score: Number(form.score),
        maxScore: Number(form.maxScore),
        feedback: form.feedback.trim(),
        ...(form.evaluationDate ? { evaluationDate: new Date(`${form.evaluationDate}T12:00:00`).toISOString() } : {}),
      });
      setEditing(null); c.flash("Evaluation updated"); c.reload();
    } catch (err) { c.flash(err instanceof Error ? err.message : "Could not update evaluation"); }
  };
  return (
    <>
      <Panel title="Manage academic evaluations">
        <div className="admin-toolbar">
          <label>Student<select value={studentId} onChange={(e) => { setStudentId(e.target.value); setPage(1); }}><option value="">Choose a student</option>{students.map((s) => <option key={idOf(s)} value={idOf(s)}>{s.fullName} — {s.email}</option>)}</select></label>
          <label>Course<select value={courseId} onChange={(e) => { setCourseId(e.target.value); setPage(1); }}><option value="">All courses</option>{courses.map((co) => <option key={idOf(co)} value={idOf(co)}>{co.title}</option>)}</select></label>
        </div>
        {evaluationsState.loading ? <p className="empty-note">Loading evaluations…</p> : evaluationsState.error ? <p className="form-msg form-error">{evaluationsState.error}</p> : (
          <>
            <RowList
              rows={evaluations.map((ev) => ({
                key: idOf(ev),
                lead: `${ev.score}/${ev.maxScore ?? 100}`,
                title: ev.title || ev.evaluationType?.replace(/_/g, " "),
                sub: [ev.course?.title, nm(ev.sheikh), ev.feedback].filter(Boolean).join(" • "),
                badge: fmtDate(ev.evaluationDate),
                actions: [
                  { label: "Edit", run: () => beginEdit(ev) },
                  { label: "Delete", run: async () => { if (!confirm(`Delete "${ev.title || ev.evaluationType}"?`)) return; await api("DELETE", `/academic/evaluations/${idOf(ev)}`); c.flash("Evaluation deleted"); c.reload(); } },
                ],
              }))}
              empty="No evaluations found."
              flash={c.flash}
              reload={c.reload}
            />
            {evaluationsState.data?.pagination && evaluationsState.data.pagination.totalPages > 1 && <AdminPager page={evaluationsState.data.pagination.page} pages={evaluationsState.data.pagination.totalPages} onChange={setPage} />}
          </>
        )}
      </Panel>
      {editing && (
        <Panel title="Edit evaluation">
          <form className="inline-form admin-form admin-grid-form" onSubmit={save}>
            <label>Title<input maxLength={150} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label>Type<select value={form.evaluationType} onChange={(e) => setForm({ ...form, evaluationType: e.target.value })}>{["RECITATION", "MEMORIZATION", "TAJWEED", "QUIZ", "EXAM", "ASSIGNMENT"].map((type) => <option key={type}>{type}</option>)}</select></label>
            <label>Score<input required type="number" min={0} max={Number(form.maxScore)} step="any" value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} /></label>
            <label>Maximum score<input required type="number" min={1} step="any" value={form.maxScore} onChange={(e) => setForm({ ...form, maxScore: e.target.value })} /></label>
            <label>Evaluation date<input type="date" value={form.evaluationDate} onChange={(e) => setForm({ ...form, evaluationDate: e.target.value })} /></label>
            <label>Feedback<textarea maxLength={2000} value={form.feedback} onChange={(e) => setForm({ ...form, feedback: e.target.value })} /></label>
            <div className="admin-form-actions"><Button type="submit">Save evaluation</Button><Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button></div>
          </form>
        </Panel>
      )}
    </>
  );
}

export function AdminReportsPanel({ tick }: { tick: number }) {
  const state = useLoad(async () => {
    const [students, parents, sheikhs, admins, courses, schedules, branches, ...lectureCounts] = await Promise.all([
      ...["STUDENT", "PARENT", "SHEIKH", "ADMIN"].map((role) => get<any>("/users", { role, limit: 1 })),
      get<any>("/courses", { limit: 1 }),
      get<any>("/schedules"),
      branchesApi.list({ limit: 1 }),
      ...["SCHEDULED", "ONGOING", "COMPLETED", "RESCHEDULED", "CANCELED"].map((status) => get<any>("/lectures", { status, limit: 1 })),
    ]);
    return {
      users: [students, parents, sheikhs, admins].map((result, idx) => ({
        title: ["Students", "Parents", "Sheikhs", "Admins"][idx],
        count: result.pagination?.total ?? 0,
      })),
      courseCount: courses.pagination?.total ?? 0,
      branchCount: branches.pagination?.total ?? 0,
      scheduleCount: list(schedules).length,
      lectures: ["Scheduled", "Ongoing", "Completed", "Rescheduled", "Canceled"].map((title, idx) => ({
        title,
        count: lectureCounts[idx]?.pagination?.total ?? 0,
      })),
    };
  }, [tick]);
  return (
    <Panel title="Platform reports">
      {state.loading ? <p className="empty-note">Loading report data…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> : (
        <>
          <div className="metric-grid">
            {state.data?.users.map((item) => <article key={item.title}><div className="metric-icon m0"><Icon name="users" /></div><div><b>{item.count}</b><span>{item.title}</span></div></article>)}
            <article><div className="metric-icon m1"><Icon name="book" /></div><div><b>{state.data?.courseCount}</b><span>Courses</span></div></article>
            <article><div className="metric-icon m2"><Icon name="building" /></div><div><b>{state.data?.branchCount}</b><span>Branches</span></div></article>
            <article><div className="metric-icon m2"><Icon name="calendar" /></div><div><b>{state.data?.scheduleCount}</b><span>Weekly schedule slots</span></div></article>
          </div>
          <Panel title="Online lectures by status">
            <RowList rows={(state.data?.lectures ?? []).map((item) => ({ key: item.title, title: item.title, lead: String(item.count) }))} empty="No lecture records." flash={() => {}} reload={() => {}} />
          </Panel>
        </>
      )}
    </Panel>
  );
}

export function AdminUsersPanel({ c, tick }: { c: Ctx; tick: number }) {
  const { t } = useI18n();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [active, setActive] = useState("");
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const branchesState = useLoad(() => branchesApi.list({ limit: 100 }), [tick]);
  const branches: Branch[] = branchesState.data?.items ?? [];

  const s = useLoad(
    () => get("/users", { page, limit: 20, search: search || undefined, role: role || undefined, branch: branchFilter || undefined, isActive: active || undefined }),
    [page, search, role, branchFilter, active, tick],
  );
  const set = (k: string, v: string) => setForm((cur) => ({ ...cur, [k]: v }));
  const begin = async (id?: string) => {
    try {
      const record = id ? await get<any>(`/users/${id}`) : null;
      setEditing(record ?? {});
      setForm(
        record
          ? {
              fullName: record.fullName ?? "",
              email: record.email ?? "",
              phone: record.phone ?? "",
              branch: idOf(record.branch) ?? (typeof record.branch === "string" ? record.branch : ""),
              role: record.role ?? "STUDENT",
              currentSemester: record.currentSemester ?? "",
              memorizationLevel: record.memorizationLevel ?? "BEGINNER",
              dateOfBirth: record.dateOfBirth ? new Date(record.dateOfBirth).toISOString().slice(0, 10) : "",
              qualification: record.qualification ?? "",
              specialization: record.specialization ?? "",
              ijazahDetails: record.ijazahDetails ?? "",
              relationType: record.relationType ?? "GUARDIAN",
              adminLevel: record.adminLevel ?? "STANDARD",
              password: "",
            }
          : { fullName: "", email: "", phone: "", branch: "", role: "STUDENT", password: "", currentSemester: "", memorizationLevel: "BEGINNER", qualification: "", specialization: "", ijazahDetails: "", relationType: "GUARDIAN", adminLevel: "STANDARD" },
      );
    } catch (err) { c.flash(err instanceof Error ? err.message : "Could not load user"); }
  };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const body: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(form)) {
      if (k === "branch") { if (v) body.branch = v; else if (idOf(editing)) body.branch = null; continue; }
      if (v !== "") body[k] = k === "dateOfBirth" ? new Date(v).toISOString() : v;
    }
    if (c.user.adminLevel !== "SUPER") delete body.adminLevel;
    if (idOf(editing) && !form.password) delete body.password;
    try {
      if (idOf(editing)) await api("PATCH", `/users/${idOf(editing)}`, body);
      else await post("/users", body);
      setEditing(null);
      c.flash(idOf(editing) ? "User updated" : "User created");
      c.reload();
    } catch (err) { c.flash(err instanceof Error ? err.message : "Could not save user"); } finally { setSaving(false); }
  };
  const roleOptions = ["STUDENT", "PARENT", "SHEIKH", ...(c.user.adminLevel === "SUPER" ? ["ADMIN"] : [])];
  const users: any[] = s.data?.items ?? [];
  return (
    <>
      <Panel title="User accounts">
        <div className="admin-toolbar">
          <input placeholder="Search name or email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <select value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}><option value="">All roles</option>{roleOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select>
          {branches.length > 0 && (
            <select value={branchFilter} onChange={(e) => { setBranchFilter(e.target.value); setPage(1); }}>
              <option value="">{t("branch.all")}</option>
              {branches.map((b) => <option key={idOf(b)} value={idOf(b)}>{b.name}</option>)}
            </select>
          )}
          <select value={active} onChange={(e) => { setActive(e.target.value); setPage(1); }}><option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option></select>
          <Button onClick={() => void begin()}>Add user</Button>
        </div>
        {s.loading ? <p className="empty-note">Loading users…</p> : s.error ? <p className="form-msg form-error">{s.error}</p> : (
          <RowList
            rows={users.map((u) => {
              const own = idOf(u) === idOf(c.user);
              const canManage = u.role !== "ADMIN" || own || c.user.adminLevel === "SUPER";
              return {
                key: idOf(u),
                lead: u.role?.[0] ?? "U",
                title: u.fullName,
                sub: `${u.email}${u.branch?.name ? ` • ${u.branch.name}` : ""}`,
                badge: `${u.role}${u.isActive ? "" : " • INACTIVE"}`,
                actions: [
                  ...(canManage ? [{ label: "Edit", run: () => begin(idOf(u)) }] : []),
                  ...(!own && canManage ? [{ label: u.isActive ? "Deactivate" : "Activate", run: async () => { await api("PATCH", `/users/${idOf(u)}/status`, { isActive: !u.isActive }); c.flash(`User ${u.isActive ? "deactivated" : "activated"}`); } }] : []),
                  ...(!own && canManage ? [{ label: "Delete", run: async () => { if (!confirm(`Permanently delete ${u.fullName}?`)) return; await api("DELETE", `/users/${idOf(u)}`); c.flash("User deleted"); } }] : []),
                ],
              };
            })}
            empty="No users match these filters."
            flash={c.flash}
            reload={c.reload}
          />
        )}
        {s.data?.pagination && <AdminPager page={s.data.pagination.page} pages={s.data.pagination.totalPages} onChange={setPage} />}
      </Panel>
      {editing !== null && (
        <Panel title={idOf(editing) ? "Edit user" : "Create user"}>
          <form className="inline-form admin-form admin-grid-form" onSubmit={submit}>
            <label>Full name<input required minLength={2} maxLength={120} value={form.fullName ?? ""} onChange={(e) => set("fullName", e.target.value)} /></label>
            <label>Email<input required type="email" value={form.email ?? ""} onChange={(e) => set("email", e.target.value)} /></label>
            <label>{idOf(editing) ? "Reset password (optional)" : "Temporary password"}<input required={!idOf(editing)} minLength={8} type="password" value={form.password ?? ""} onChange={(e) => set("password", e.target.value)} /></label>
            <label>Phone<input maxLength={30} value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)} /></label>
            {branches.length > 0 && (
              <label>{t("auth.branch")}<select value={form.branch ?? ""} onChange={(e) => set("branch", e.target.value)}><option value="">—</option>{branches.map((b) => <option key={idOf(b)} value={idOf(b)}>{b.name} ({b.code})</option>)}</select></label>
            )}
            {!idOf(editing) && <label>Role<select value={form.role} onChange={(e) => set("role", e.target.value)}>{roleOptions.map((item) => <option key={item}>{item}</option>)}</select></label>}
            {form.role === "STUDENT" && (
              <>
                <label>Current semester<input maxLength={50} value={form.currentSemester ?? ""} onChange={(e) => set("currentSemester", e.target.value)} /></label>
                <label>Memorization level<select value={form.memorizationLevel} onChange={(e) => set("memorizationLevel", e.target.value)}>{["BEGINNER", "INTERMEDIATE", "ADVANCED", "HAFIZ"].map((item) => <option key={item}>{item}</option>)}</select></label>
                <label>Date of birth<input type="date" value={form.dateOfBirth ?? ""} onChange={(e) => set("dateOfBirth", e.target.value)} /></label>
              </>
            )}
            {form.role === "SHEIKH" && (
              <>
                <label>Qualification<input required maxLength={200} value={form.qualification ?? ""} onChange={(e) => set("qualification", e.target.value)} /></label>
                <label>Specialization<input required maxLength={200} value={form.specialization ?? ""} onChange={(e) => set("specialization", e.target.value)} /></label>
                <label>Ijazah details<input maxLength={2000} value={form.ijazahDetails ?? ""} onChange={(e) => set("ijazahDetails", e.target.value)} /></label>
              </>
            )}
            {form.role === "PARENT" && <label>Relationship<select value={form.relationType} onChange={(e) => set("relationType", e.target.value)}>{["FATHER", "MOTHER", "GUARDIAN", "OTHER"].map((item) => <option key={item}>{item}</option>)}</select></label>}
            {form.role === "ADMIN" && c.user.adminLevel === "SUPER" && <label>Admin level<select value={form.adminLevel} onChange={(e) => set("adminLevel", e.target.value)}><option>STANDARD</option><option>SUPER</option></select></label>}
            <div className="admin-form-actions"><Button type="submit">{saving ? "Saving…" : "Save user"}</Button><Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button></div>
          </form>
        </Panel>
      )}
    </>
  );
}

export function AdminCoursesPanel({ c, tick }: { c: Ctx; tick: number }) {
  const { t } = useI18n();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [branchFilter, setBranchFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [groupCourse, setGroupCourse] = useState<any>(null);
  const [groupEditing, setGroupEditing] = useState<any>(null);
  const [assignCourse, setAssignCourse] = useState<any>(null);
  const [sheikhId, setSheikhId] = useState("");
  const [form, setForm] = useState({ title: "", description: "", category: "QURAN_MEMORIZATION", semester: "", branch: "", totalCapacity: "30", groupName: "Group A", groupCapacity: "30" });
  const branchesState = useLoad(() => branchesApi.list({ limit: 100 }), [tick]);
  const branches: Branch[] = branchesState.data?.items ?? [];
  const coursesState = useLoad(() => get("/courses", { page, limit: 20, search: search || undefined, branch: branchFilter || undefined }), [page, search, branchFilter, tick]);
  const sheikhsState = useLoad(() => get("/users", { role: "SHEIKH", isActive: true, limit: 100 }), [tick]);
  const courses: any[] = coursesState.data?.items ?? [];
  const reset = () => { setForm({ title: "", description: "", category: "QURAN_MEMORIZATION", semester: "", branch: "", totalCapacity: "30", groupName: "Group A", groupCapacity: "30" }); setEditing(null); setShowForm(false); };
  const edit = (course: any) => {
    setEditing(course);
    setForm({ title: course.title, description: course.description ?? "", category: course.category, semester: course.semester, branch: idOf(course.branch) ?? "", totalCapacity: String(course.totalCapacity), groupName: "", groupCapacity: "" });
    setShowForm(true);
  };
  const saveCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const body: any = { title: form.title, description: form.description, category: form.category, semester: form.semester, totalCapacity: Number(form.totalCapacity), branch: form.branch || null };
    if (!editing) body.groups = [{ groupName: form.groupName, maxStudents: Number(form.groupCapacity) }];
    try {
      if (editing) await api("PATCH", `/courses/${editing._id}`, body);
      else await post("/courses", body);
      reset(); c.flash(editing ? "Course updated" : "Course created"); c.reload();
    } catch (err) { c.flash(err instanceof Error ? err.message : "Could not save course"); }
  };
  const saveGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (groupEditing._id) await api("PATCH", `/courses/groups/${groupEditing._id}`, { groupName: groupEditing.groupName, maxStudents: Number(groupEditing.maxStudents), sheikhId: groupEditing.sheikhId || null });
      else await post(`/courses/${groupCourse._id}/groups`, { groupName: groupEditing.groupName, maxStudents: Number(groupEditing.maxStudents) });
      setGroupEditing(null); setGroupCourse(null); c.flash("Class group saved"); c.reload();
    } catch (err) { c.flash(err instanceof Error ? err.message : "Could not save class group"); }
  };
  return (
    <>
      <Panel title="Courses and class groups">
        <div className="admin-toolbar">
          <input placeholder="Search course title" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          {branches.length > 0 && (
            <select value={branchFilter} onChange={(e) => { setBranchFilter(e.target.value); setPage(1); }}>
              <option value="">{t("branch.all")}</option>
              {branches.map((b) => <option key={idOf(b)} value={idOf(b)}>{b.name}</option>)}
            </select>
          )}
          <Button onClick={() => { setEditing(null); setShowForm(true); }}>Add course</Button>
        </div>
        {coursesState.loading ? <p className="empty-note">Loading courses…</p> : coursesState.error ? <p className="form-msg form-error">{coursesState.error}</p> : courses.length === 0 ? <p className="empty-note">No courses found.</p> :
          courses.map((course) => (
            <div className="admin-record" key={course._id}>
              <div className="admin-record-head">
                <div>
                  <h4>{course.title}</h4>
                  <p>{course.semester} • {course.category?.replace(/_/g, " ")} • Capacity {course.totalCapacity}{course.branch?.name ? ` • ${course.branch.name}` : ""}{course.isActive ? "" : " • Inactive"}</p>
                </div>
                <Button variant="ghost" onClick={() => edit(course)}>Edit</Button>
                <Button variant="ghost" onClick={async () => { try { await api("PATCH", `/courses/${course._id}`, { isActive: !course.isActive }); c.flash("Status updated"); c.reload(); } catch (err) { c.flash(err instanceof Error ? err.message : "Failed"); } }}>{course.isActive ? "Deactivate" : "Activate"}</Button>
                <Button variant="ghost" onClick={() => { setGroupCourse(course); setGroupEditing({ groupName: "", maxStudents: "10", sheikhId: "" }); }}>Add group</Button>
                <Button variant="ghost" onClick={() => { setAssignCourse(course); setSheikhId(""); }}>Assign Sheikh</Button>
                <Button variant="ghost" onClick={async () => { if (!confirm(`Delete course "${course.title}"?`)) return; try { await api("DELETE", `/courses/${course._id}`); c.flash("Course deleted"); c.reload(); } catch (err) { c.flash(err instanceof Error ? err.message : "Failed"); } }}>Delete</Button>
              </div>
              {(course.groups ?? []).map((g: any) => (
                <div className="admin-subrecord" key={g._id}>
                  <span>{g.groupName} — {g.currentEnrolled}/{g.maxStudents} enrolled{g.sheikh?.fullName ? ` • Sheikh: ${g.sheikh.fullName}` : " • Unassigned"}</span>
                  <button onClick={() => { setGroupCourse(course); setGroupEditing({ ...g, maxStudents: String(g.maxStudents), sheikhId: idOf(g.sheikh) ?? "" }); }}>Edit</button>
                  <button onClick={async () => { if (!confirm(`Delete group "${g.groupName}"?`)) return; await api("DELETE", `/courses/groups/${g._id}`); c.flash("Group deleted"); c.reload(); }}>Delete</button>
                </div>
              ))}
            </div>
          ))}
        {coursesState.data?.pagination && <AdminPager page={coursesState.data.pagination.page} pages={coursesState.data.pagination.totalPages} onChange={setPage} />}
      </Panel>
      {showForm && (
        <Panel title={editing ? "Edit course" : "Create course"}>
          <form className="inline-form admin-form admin-grid-form" onSubmit={saveCourse}>
            <label>Course title<input required minLength={2} maxLength={150} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
            <label>Semester<input required maxLength={50} value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} /></label>
            <label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{["QURAN_MEMORIZATION", "TAJWEED", "TAFSIR", "ISLAMIC_STUDIES", "ARABIC", "OTHER"].map((x) => <option key={x}>{x}</option>)}</select></label>
            <label>Total capacity<input required type="number" min={1} max={10000} value={form.totalCapacity} onChange={(e) => setForm({ ...form, totalCapacity: e.target.value })} /></label>
            {branches.length > 0 && (
              <label>{t("auth.branch")}<select value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })}><option value="">—</option>{branches.map((b) => <option key={idOf(b)} value={idOf(b)}>{b.name} ({b.code})</option>)}</select></label>
            )}
            <label>Description<textarea maxLength={2000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></label>
            {!editing && (
              <>
                <label>Initial group name<input required maxLength={80} value={form.groupName} onChange={(e) => setForm({ ...form, groupName: e.target.value })} /></label>
                <label>Initial group capacity<input required type="number" min={1} max={10000} value={form.groupCapacity} onChange={(e) => setForm({ ...form, groupCapacity: e.target.value })} /></label>
              </>
            )}
            <div className="admin-form-actions"><Button type="submit">Save course</Button><Button variant="ghost" onClick={reset}>Cancel</Button></div>
          </form>
        </Panel>
      )}
      {groupEditing && (
        <Panel title={groupEditing._id ? "Edit class group" : `Add group to ${groupCourse?.title}`}>
          <form className="inline-form admin-form admin-grid-form" onSubmit={saveGroup}>
            <label>Group name<input required maxLength={80} value={groupEditing.groupName} onChange={(e) => setGroupEditing({ ...groupEditing, groupName: e.target.value })} /></label>
            <label>Maximum students<input required type="number" min={1} max={10000} value={groupEditing.maxStudents} onChange={(e) => setGroupEditing({ ...groupEditing, maxStudents: e.target.value })} /></label>
            {groupEditing._id && (
              <label>Assigned Sheikh<select value={groupEditing.sheikhId} onChange={(e) => setGroupEditing({ ...groupEditing, sheikhId: e.target.value })}><option value="">Unassigned</option>{(sheikhsState.data?.items ?? []).map((teacher: any) => <option key={idOf(teacher)} value={idOf(teacher)}>{teacher.fullName}</option>)}</select></label>
            )}
            <div className="admin-form-actions"><Button type="submit">Save group</Button><Button variant="ghost" onClick={() => { setGroupEditing(null); setGroupCourse(null); }}>Cancel</Button></div>
          </form>
        </Panel>
      )}
      {assignCourse && (
        <Panel title={`Assign Sheikh to ${assignCourse.title}`}>
          <form className="inline-form admin-form" onSubmit={async (e) => {
            e.preventDefault();
            try { await post(`/courses/${assignCourse._id}/sheikhs`, { sheikhId }); setAssignCourse(null); c.flash("Sheikh assigned"); c.reload(); }
            catch (err) { c.flash(err instanceof Error ? err.message : "Could not assign Sheikh"); }
          }}>
            <label>Active Sheikh<select required value={sheikhId} onChange={(e) => setSheikhId(e.target.value)}><option value="">Choose a Sheikh</option>{(sheikhsState.data?.items ?? []).map((teacher: any) => <option key={idOf(teacher)} value={idOf(teacher)}>{teacher.fullName} — {teacher.specialization ?? "No specialization"}</option>)}</select></label>
            <div className="admin-form-actions"><Button type="submit" disabled={!sheikhId}>Assign</Button><Button variant="ghost" onClick={() => setAssignCourse(null)}>Cancel</Button></div>
          </form>
        </Panel>
      )}
    </>
  );
}

export function AdminEnrollmentsPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [courseId, setCourseId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [moving, setMoving] = useState<any>(null);
  const [moveGroupId, setMoveGroupId] = useState("");
  const [rosterSearch, setRosterSearch] = useState("");
  const [rosterPage, setRosterPage] = useState(1);
  const coursesState = useLoad(() => get("/courses", { limit: 100 }), [tick]);
  const studentsState = useLoad(() => get("/users", { role: "STUDENT", isActive: true, limit: 100 }), [tick]);
  const courses: any[] = (coursesState.data?.items ?? []).filter((co: any) => co.isActive !== false);
  const selectedCourse = courses.find((co) => co._id === courseId);
  const groups: any[] = (selectedCourse?.groups ?? []).filter((g: any) => g.isActive !== false);
  useEffect(() => {
    if (courses.length && !courses.some((co) => co._id === courseId)) setCourseId(courses[0]._id);
    else if (!courses.length && courseId) setCourseId("");
  }, [courseId, courses]);
  useEffect(() => {
    if (groups.length && !groups.some((g) => g._id === groupId)) setGroupId(groups[0]._id);
    if (!groups.length) setGroupId("");
  }, [courseId, groups, groupId]);
  const roster = useLoad(() => (groupId ? get(`/courses/groups/${groupId}/students`) : Promise.resolve(null)), [groupId, tick]);
  const enrolled: any[] = roster.data?.students ?? [];
  const matching = enrolled.filter((e) => `${e.fullName ?? ""} ${e.email ?? ""}`.toLowerCase().includes(rosterSearch.trim().toLowerCase()));
  const visible = matching.slice((rosterPage - 1) * 20, rosterPage * 20);
  return (
    <>
      <Panel title="Enrollments">
        <div className="admin-toolbar">
          <label>Course<select value={courseId} onChange={(e) => setCourseId(e.target.value)}><option value="">Choose course</option>{courses.map((co) => <option key={co._id} value={co._id}>{co.title}</option>)}</select></label>
          <label>Group<select value={groupId} onChange={(e) => setGroupId(e.target.value)}><option value="">Choose group</option>{groups.map((g) => <option key={g._id} value={g._id}>{g.groupName}</option>)}</select></label>
        </div>
        {groupId && (
          <form className="inline-form admin-form admin-grid-form" onSubmit={async (e) => {
            e.preventDefault();
            try { await post("/courses/enrollments", { studentId, classGroupId: groupId }); c.flash("Student enrolled"); c.reload(); }
            catch (err) { c.flash(err instanceof Error ? err.message : "Could not enroll student"); }
          }}>
            <label>Active student<select required value={studentId} onChange={(e) => setStudentId(e.target.value)}><option value="">Choose a student</option>{(studentsState.data?.items ?? []).map((st: any) => <option key={idOf(st)} value={idOf(st)}>{st.fullName} — {st.email}</option>)}</select></label>
            <Button type="submit" disabled={!studentId}>Enroll student</Button>
          </form>
        )}
      </Panel>
      <Panel title={selectedCourse && groupId ? `${selectedCourse.title} • ${groups.find((g) => g._id === groupId)?.groupName ?? "Group"} roster` : "Class roster"}>
        {groupId && <div className="admin-toolbar"><input placeholder="Search roster by name or email" value={rosterSearch} onChange={(e) => { setRosterSearch(e.target.value); setRosterPage(1); }} /></div>}
        {roster.loading ? <p className="empty-note">Loading roster…</p> : roster.error ? <p className="form-msg form-error">{roster.error}</p> : (
          <>
            <RowList
              rows={visible.map((entry) => ({
                key: entry.enrollmentId,
                lead: entry.fullName?.[0] ?? "S",
                title: entry.fullName,
                sub: `${entry.email}${entry.enrolledAt ? ` • enrolled ${fmtDate(entry.enrolledAt)}` : ""}`,
                actions: [
                  { label: "Move", run: () => { setMoving(entry); setMoveGroupId(""); } },
                  { label: "Unenroll", run: async () => { if (!confirm(`Unenroll ${entry.fullName}?`)) return; await api("DELETE", `/courses/enrollments/${entry.enrollmentId}`); c.flash("Student unenrolled"); } },
                ],
              }))}
              empty="No students found."
              flash={c.flash}
              reload={c.reload}
            />
            {matching.length > 0 && <AdminPager page={rosterPage} pages={Math.max(1, Math.ceil(matching.length / 20))} onChange={setRosterPage} />}
          </>
        )}
      </Panel>
      {moving && (
        <Panel title={`Move ${moving.fullName}`}>
          <form className="inline-form admin-form" onSubmit={async (e) => {
            e.preventDefault();
            try { await api("PATCH", `/courses/enrollments/${moving.enrollmentId}`, { classGroupId: moveGroupId }); c.flash("Student moved"); setMoving(null); c.reload(); }
            catch (err) { c.flash(err instanceof Error ? err.message : "Could not move student"); }
          }}>
            <label>Target group<select required value={moveGroupId} onChange={(e) => setMoveGroupId(e.target.value)}><option value="">Choose a group</option>{groups.filter((g: any) => g._id !== groupId).map((g: any) => <option key={g._id} value={g._id}>{g.groupName}</option>)}</select></label>
            <div className="admin-form-actions"><Button type="submit" disabled={!moveGroupId}>Move student</Button><Button variant="ghost" onClick={() => setMoving(null)}>Cancel</Button></div>
          </form>
        </Panel>
      )}
    </>
  );
}

export function AdminSchedulesPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [groupId, setGroupId] = useState("");
  const [dayOfWeek, setDay] = useState("MONDAY");
  const [startTime, setStart] = useState("16:00");
  const [endTime, setEnd] = useState("17:00");
  const [semester, setSemester] = useState("");
  const [filterDay, setFilterDay] = useState("");
  const [search, setSearch] = useState("");
  const [filterStudentId, setFilterStudentId] = useState("");
  const [filterSheikhId, setFilterSheikhId] = useState("");
  const [page, setPage] = useState(1);
  const state = useLoad(async () => {
    const [scheduleData, courseData, studentData, sheikhData] = await Promise.all([
      get<any>("/schedules", filterStudentId ? { studentId: filterStudentId } : undefined),
      get<any>("/courses", { limit: 100 }),
      get<any>("/users", { role: "STUDENT", isActive: true, limit: 100 }),
      get<any>("/users", { role: "SHEIKH", isActive: true, limit: 100 }),
    ]);
    return {
      schedules: list(scheduleData),
      groups: list(courseData).flatMap((co: any) => (co.groups ?? []).map((g: any) => ({ ...g, courseTitle: co.title, semester: co.semester }))),
      students: list(studentData),
      sheikhs: list(sheikhData),
    };
  }, [tick, filterStudentId]);
  const reset = () => { setEditing(null); setFormOpen(false); setGroupId(""); setDay("MONDAY"); setStart("16:00"); setEnd("17:00"); setSemester(""); };
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const body: any = { dayOfWeek, startTime, endTime, semester: semester || undefined };
    try {
      if (editing) await api("PATCH", `/schedules/${editing._id}`, body);
      else await post("/schedules", { ...body, classGroupId: groupId });
      reset(); c.flash(editing ? "Schedule updated" : "Schedule created"); c.reload();
    } catch (err) { c.flash(err instanceof Error ? err.message : "Could not save schedule"); }
  };
  const groups = state.data?.groups ?? [];
  const matching = (state.data?.schedules ?? []).filter((item: any) => {
    const text = `${item.course?.title ?? ""} ${item.classGroup?.groupName ?? ""} ${item.semester ?? ""}`.toLowerCase();
    const matchesSheikh = !filterSheikhId || idOf(item.sheikh) === filterSheikhId;
    return (!filterDay || item.dayOfWeek === filterDay) && matchesSheikh && text.includes(search.trim().toLowerCase());
  });
  const shown = matching.slice((page - 1) * 20, page * 20);
  return (
    <>
      <Panel title="Weekly class schedules">
        <div className="admin-toolbar">
          <input placeholder="Search course, group, or semester" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <select value={filterStudentId} onChange={(e) => { setFilterStudentId(e.target.value); setFilterSheikhId(""); setPage(1); }}><option value="">All students</option>{(state.data?.students ?? []).map((st: any) => <option key={idOf(st)} value={idOf(st)}>{st.fullName}</option>)}</select>
          <select value={filterSheikhId} onChange={(e) => { setFilterSheikhId(e.target.value); setFilterStudentId(""); setPage(1); }}><option value="">All Sheikhs</option>{(state.data?.sheikhs ?? []).map((sh: any) => <option key={idOf(sh)} value={idOf(sh)}>{sh.fullName}</option>)}</select>
          <select value={filterDay} onChange={(e) => { setFilterDay(e.target.value); setPage(1); }}><option value="">All days</option>{["SATURDAY", "SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"].map((day) => <option key={day}>{day}</option>)}</select>
          <Button onClick={() => { reset(); setFormOpen(true); }}>Add schedule</Button>
        </div>
        {state.loading ? <p className="empty-note">Loading schedules…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> : (
          <>
            <RowList
              rows={shown.map((item: any) => ({
                key: item._id,
                lead: item.startTime,
                title: `${item.course?.title ?? "Class"} — ${item.classGroup?.groupName ?? "Group"}`,
                sub: `${item.dayOfWeek} ${item.startTime}–${item.endTime} • ${item.semester}`,
                actions: [
                  { label: "Edit", run: () => { setFormOpen(true); setEditing(item); setGroupId(item.classGroup?._id); setDay(item.dayOfWeek); setStart(item.startTime); setEnd(item.endTime); setSemester(item.semester ?? ""); } },
                  { label: "Delete", run: async () => { if (!confirm("Delete this schedule?")) return; await api("DELETE", `/schedules/${item._id}`); c.flash("Schedule deleted"); } },
                ],
              }))}
              empty="No schedules found."
              flash={c.flash}
              reload={c.reload}
            />
            {matching.length > 0 && <AdminPager page={page} pages={Math.max(1, Math.ceil(matching.length / 20))} onChange={setPage} />}
          </>
        )}
      </Panel>
      {formOpen && (
        <Panel title={editing ? "Edit schedule" : "Create schedule"}>
          <form className="inline-form admin-form admin-grid-form" onSubmit={save}>
            {!editing && <label>Class group<select required value={groupId} onChange={(e) => { setGroupId(e.target.value); const g = groups.find((x: any) => x._id === e.target.value); if (g) setSemester(g.semester ?? ""); }}><option value="">Choose a group</option>{groups.map((g: any) => <option key={g._id} value={g._id}>{g.courseTitle} — {g.groupName}</option>)}</select></label>}
            <label>Day of week<select value={dayOfWeek} onChange={(e) => setDay(e.target.value)}>{["SATURDAY", "SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"].map((day) => <option key={day}>{day}</option>)}</select></label>
            <label>Start time<input required type="time" value={startTime} onChange={(e) => setStart(e.target.value)} /></label>
            <label>End time<input required type="time" value={endTime} onChange={(e) => setEnd(e.target.value)} /></label>
            <label>Semester<input maxLength={50} value={semester} onChange={(e) => setSemester(e.target.value)} /></label>
            <div className="admin-form-actions"><Button type="submit">Save schedule</Button><Button variant="ghost" onClick={reset}>Cancel</Button></div>
          </form>
        </Panel>
      )}
    </>
  );
}

export function AdminLecturesPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [classGroupId, setClassGroupId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const groupsState = useLoad(() => get("/courses", { limit: 100 }), [tick]);
  const state = useLoad(() => get("/lectures", { page, limit: 20, search: search || undefined, status: status || undefined, classGroupId: classGroupId || undefined, from: from || undefined, to: to || undefined }), [page, search, status, classGroupId, from, to, tick]);
  const groups = (groupsState.data?.items ?? []).flatMap((co: any) => (co.groups ?? []).map((g: any) => ({ ...g, courseTitle: co.title })));
  return (
    <Panel title="Online lecture monitoring (read-only)">
      <div className="admin-toolbar">
        <input placeholder="Search lecture topic" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{["SCHEDULED", "ONGOING", "COMPLETED", "RESCHEDULED", "CANCELED"].map((v) => <option key={v}>{v}</option>)}</select>
        <select value={classGroupId} onChange={(e) => { setClassGroupId(e.target.value); setPage(1); }}><option value="">All groups</option>{groups.map((g: any) => <option key={g._id} value={g._id}>{g.courseTitle} — {g.groupName}</option>)}</select>
        <input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
        <input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
      </div>
      {state.loading ? <p className="empty-note">Loading lectures…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> : (
        <>
          <RowList rows={(state.data?.items ?? []).map((item: any) => ({ key: item._id, lead: hhmm(item.startsAt), title: item.topic, sub: `${fmtDate(item.startsAt)} • ${item.classGroup?.course?.title ?? item.classGroup?.groupName ?? ""}`, badge: item.status }))} empty="No lectures match these filters." flash={c.flash} reload={c.reload} />
          {state.data?.pagination && <AdminPager page={state.data.pagination.page} pages={state.data.pagination.totalPages} onChange={setPage} />}
        </>
      )}
    </Panel>
  );
}
