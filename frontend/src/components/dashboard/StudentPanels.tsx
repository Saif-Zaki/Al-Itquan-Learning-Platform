import { useEffect, useState } from "react";
import { api, get, post, type User } from "../../api";
import { AdminPager, Button, Icon, Panel, RowList, fmtDate, hhmm, idOf, joinLecture, joinWindowMessage, lectureDetails, list, nm, openMaterial, useLoad, type Ctx } from "../ui";
import { courseRows, notifRows } from "./helpers";

export function ProgressPanel({ studentId }: { studentId?: string }) {
  const s = useLoad(() => (studentId ? get(`/academic/quran-progress/${studentId}`) : Promise.resolve(null)), [studentId]);
  if (!studentId) return <Panel title="Quran progress"><p className="empty-note">No student selected.</p></Panel>;
  if (s.loading) return <Panel title="Quran progress"><p className="empty-note">Loading…</p></Panel>;
  if (s.error) return <Panel title="Quran progress"><p className="form-error">{s.error}</p></Panel>;
  const cur = s.data?.current;
  const juz = Number(cur?.completedJuzCount ?? 0);
  const pct = Math.round((juz / 30) * 100);
  const history = list(s.data?.history);
  return (
    <Panel title="Quran progress">
      <div className="large-progress">
        <div className="big-ring"><b>{pct}%</b><span>of 30 Juz</span></div>
        <h3>{cur ? cur.currentSurah ?? `Surah ${cur.surahNumber}` : "No progress recorded yet"}</h3>
        <p>{cur ? `Ayah ${cur.fromAyah}–${cur.toAyah} • ${juz} Juz complete` : "Your Sheikh will record your memorization here."}</p>
        <div className="bar"><i style={{ width: `${pct}%` }} /></div>
        <div className="progress-meta">
          <span><b>{cur?.tajweedRating ?? "—"}</b>Tajweed</span>
          <span><b>{(30 - juz).toFixed(1).replace(/\.0$/, "")}</b>Juz remaining</span>
        </div>
      </div>
      {history.length > 0 && (
        <div className="updates" style={{ marginTop: 18 }}>
          {history.slice(0, 6).map((h: any) => (
            <p key={h._id}>
              <i className="green" />
              <span>
                <b>{h.currentSurah ?? `Surah ${h.surahNumber}`} • Ayah {h.fromAyah}–{h.toAyah}</b>
                <small>{fmtDate(h.updatedAt ?? h.createdAt)}{h.targetMet ? " • target met ✓" : ""}</small>
              </span>
            </p>
          ))}
        </div>
      )}
    </Panel>
  );
}

export function StudentCoursesPanel({ c, tick }: { c: Ctx; tick: number }) {
  const state = useLoad(() => get("/courses", { limit: 100 }), [tick]);
  const semester = state.data?.currentSemester ?? c.user.currentSemester;
  const rows = courseRows(list(state.data));
  return (
    <Panel title="My courses">
      {semester && <p className="empty-note">Academic semester: <strong>{semester}</strong></p>}
      {state.loading ? <p className="empty-note">Loading courses…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> :
        <RowList rows={rows} empty="You are not enrolled in any courses yet." flash={c.flash} reload={c.reload} />}
    </Panel>
  );
}

export function StudentMaterialsPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [courseId, setCourseId] = useState("");
  const [search, setSearch] = useState("");
  const coursesState = useLoad(() => get("/courses", { limit: 100 }), [tick]);
  const courses: any[] = list(coursesState.data);
  useEffect(() => {
    if (courses.length && !courses.some((course) => course._id === courseId)) setCourseId(courses[0]._id);
  }, [courses, courseId]);
  const materials = useLoad(() => (courseId ? get(`/materials/course/${courseId}`, { limit: 100 }) : Promise.resolve([])), [courseId, tick]);
  const items: any[] = list(materials.data).filter((m: any) =>
    `${m.title ?? ""} ${m.description ?? ""} ${m.fileName ?? ""}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <>
      <Panel title="Course materials">
        {coursesState.loading ? <p className="empty-note">Loading enrolled courses…</p> : coursesState.error ? <p className="form-msg form-error">{coursesState.error}</p> :
          courses.length === 0 ? <p className="empty-note">You are not enrolled in any courses.</p> : (
            <div className="admin-toolbar">
              <label>Course<select value={courseId} onChange={(e) => setCourseId(e.target.value)}>{courses.map((course: any) => <option key={course._id} value={course._id}>{course.title}</option>)}</select></label>
              <input aria-label="Search course materials" placeholder="Search materials" value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
          )}
      </Panel>
      <Panel title="Available materials">
        {materials.loading ? <p className="empty-note">Loading materials…</p> : materials.error ? <p className="form-msg form-error">{materials.error}</p> :
          <RowList
            rows={items.map((m: any) => ({
              key: m._id,
              lead: m.fileType?.[0] ?? "F",
              title: m.title,
              sub: `${m.description ? `${m.description} • ` : ""}${m.fileType ?? ""}${m.uploadedBy?.fullName ? ` • Uploaded by ${m.uploadedBy.fullName}` : ""}${m.uploadedAt ? ` • ${fmtDate(m.uploadedAt)}` : ""}`,
              badge: m.fileType,
              actions: [{ label: m.isLink ? "Open" : "Download", run: () => openMaterial(m._id) }],
            }))}
            empty="No course materials match this view."
            flash={c.flash}
            reload={c.reload}
          />}
      </Panel>
    </>
  );
}

export function StudentAttendancePanel({ c }: { c: Ctx }) {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const studentId = idOf(c.user);
  const state = useLoad(() => get("/academic/attendance", { studentId, status: status || undefined, page, limit: 20 }), [studentId, status, page]);
  const rows: any[] = state.data?.items ?? [];
  const summary = state.data?.summary ?? {};
  return (
    <>
      <Panel title="Attendance summary">
        {state.loading ? <p className="empty-note">Loading attendance…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> : (
          <div className="metric-grid">
            {["PRESENT", "ABSENT", "LATE", "EXCUSED"].map((value, index) => (
              <article key={value}><div className={`metric-icon m${index % 3}`}><Icon name="check" /></div><div><b>{summary[value] ?? 0}</b><span>{value}</span></div></article>
            ))}
          </div>
        )}
      </Panel>
      <Panel title="Attendance history">
        <div className="admin-toolbar"><label>Status<select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{["PRESENT", "ABSENT", "LATE", "EXCUSED"].map((v) => <option key={v}>{v}</option>)}</select></label></div>
        {state.loading ? <p className="empty-note">Loading records…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> : (
          <>
            <RowList
              rows={rows.map((r: any) => ({
                key: r._id,
                lead: r.status?.[0] ?? "•",
                title: r.lecture?.topic ?? "Lecture",
                sub: `${fmtDate(r.lectureStartsAt ?? r.lecture?.startsAt)}${r.remarks ? ` • ${r.remarks}` : ""}`,
                badge: r.status,
              }))}
              empty="No attendance records match this view."
              flash={c.flash}
              reload={c.reload}
            />
            {state.data?.pagination && <AdminPager page={state.data.pagination.page} pages={state.data.pagination.totalPages} onChange={setPage} />}
          </>
        )}
      </Panel>
    </>
  );
}

export function StudentProgressPanel({ c }: { c: Ctx }) {
  const studentId = idOf(c.user);
  const progress = useLoad(() => get(`/academic/quran-progress/${studentId}`), [studentId]);
  const evaluations = useLoad(() => get("/academic/evaluations", { studentId, limit: 20 }), [studentId]);
  const cur = progress.data?.current;
  const juz = Number(cur?.completedJuzCount ?? 0);
  const pct = Math.round((juz / 30) * 100);
  const history = list(progress.data?.history);
  const grades: any[] = list(evaluations.data);
  return (
    <>
      <Panel title="Quran memorization progress">
        {progress.loading ? <p className="empty-note">Loading Quran progress…</p> : progress.error ? <p className="form-msg form-error">{progress.error}</p> : (
          <div className="large-progress">
            <div className="big-ring"><b>{pct}%</b><span>of 30 Juz</span></div>
            <h3>{cur ? cur.currentSurah ?? `Surah ${cur.surahNumber}` : "No progress recorded yet"}</h3>
            <p>{cur ? `Ayah ${cur.fromAyah}–${cur.toAyah} • ${juz} Juz complete` : "Your Sheikh has not recorded progress yet."}</p>
            <div className="bar"><i style={{ width: `${pct}%` }} /></div>
            <div className="progress-meta">
              <span><b>{cur?.tajweedRating ?? "—"}</b>Tajweed</span>
              <span><b>{cur?.remainingJuzCount ?? (30 - juz).toFixed(1).replace(/\.0$/, "")}</b>Juz remaining</span>
            </div>
          </div>
        )}
        {history.length > 0 && (
          <div className="updates">
            {history.slice(0, 8).map((item: any) => (
              <p key={item._id}><i className="green" /><span><b>{item.currentSurah ?? `Surah ${item.surahNumber}`} • Ayah {item.fromAyah}–{item.toAyah}</b><small>{fmtDate(item.updatedAt ?? item.createdAt)}{item.targetMet ? " • target met" : ""}</small></span></p>
            ))}
          </div>
        )}
      </Panel>
      <Panel title="Academic evaluations">
        {evaluations.loading ? <p className="empty-note">Loading evaluations…</p> : evaluations.error ? <p className="form-msg form-error">{evaluations.error}</p> :
          <RowList
            rows={grades.map((ev: any) => ({
              key: ev._id,
              lead: `${ev.score}/${ev.maxScore ?? 100}`,
              title: ev.title || ev.evaluationType?.replace(/_/g, " "),
              sub: [ev.course?.title ?? "Course", nm(ev.sheikh), ev.feedback].filter(Boolean).join(" • "),
              badge: fmtDate(ev.evaluationDate),
            }))}
            empty="No academic evaluations have been recorded."
            flash={c.flash}
            reload={c.reload}
          />}
      </Panel>
    </>
  );
}

export function ParentProgressPanel({ c, studentId }: { c: Ctx; studentId?: string }) {
  const evaluations = useLoad(() => (studentId ? get("/academic/evaluations", { studentId, limit: 20 }) : Promise.resolve([])), [studentId]);
  const records: any[] = list(evaluations.data);
  return (
    <>
      {studentId && <p className="empty-note">Showing progress for {nm(c.child) || "the selected child"}.</p>}
      <ProgressPanel studentId={studentId} />
      <Panel title="Academic evaluations">
        {evaluations.loading ? <p className="empty-note">Loading evaluations…</p> : evaluations.error ? <p className="form-msg form-error">{evaluations.error}</p> :
          <RowList
            rows={records.map((ev) => ({
              key: ev._id,
              lead: `${ev.score}/${ev.maxScore ?? 100}`,
              title: ev.title || ev.evaluationType?.replace(/_/g, " "),
              sub: [ev.course?.title, nm(ev.sheikh), ev.feedback].filter(Boolean).join(" • "),
              badge: fmtDate(ev.evaluationDate),
            }))}
            empty="No academic evaluations have been recorded for this Student."
            flash={c.flash}
            reload={c.reload}
          />}
      </Panel>
    </>
  );
}

export function ParentAttendancePanel({ c, tick }: { c: Ctx; tick: number }) {
  const state = useLoad(async () => {
    const linked = list(await get("/auth/children")).filter((link: any) => link.status !== "PENDING");
    return Promise.all(
      linked.map(async (link: any) => {
        const student = link.student ?? link;
        const attendance = await get("/academic/attendance", { studentId: idOf(student), limit: 20 });
        return { student, attendance };
      }),
    );
  }, [tick]);
  const children: any[] = state.data ?? [];
  return (
    <>
      {state.loading ? <Panel title="Children's attendance"><p className="empty-note">Loading linked children…</p></Panel> :
        state.error ? <Panel title="Children's attendance"><p className="form-msg form-error">{state.error}</p></Panel> :
        children.length === 0 ? <Panel title="Children's attendance"><p className="empty-note">No linked children were found.</p></Panel> : (
          <>
            <p className="empty-note">Attendance is shown separately for each linked child.</p>
            {children.map(({ student, attendance }) => {
              const summary = attendance.summary ?? {};
              const rows = list(attendance).map((record: any) => ({
                key: record._id,
                lead: record.status?.[0] ?? "•",
                title: record.lecture?.topic ?? "Lecture",
                sub: fmtDate(record.lectureStartsAt ?? record.lecture?.startsAt),
                badge: record.status,
              }));
              return (
                <Panel key={idOf(student)} title={`${nm(student)} — Attendance`}>
                  <div className="metric-grid">
                    {["PRESENT", "ABSENT", "LATE", "EXCUSED"].map((st, idx) => (
                      <article key={st}><div className={`metric-icon m${idx % 3}`}><Icon name="check" /></div><div><b>{summary[st] ?? 0}</b><span>{st}</span></div></article>
                    ))}
                  </div>
                  <RowList rows={rows} empty="No attendance records for this child." flash={c.flash} reload={c.reload} />
                </Panel>
              );
            })}
          </>
        )}
    </>
  );
}

export function StudentRevisionsPanel({ c, tick }: { c: Ctx; tick: number }) {
  const studentId = idOf(c.user);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const state = useLoad(() => get("/academic/revisions", { studentId, status: status || undefined, page, limit: 20 }), [studentId, status, page, tick]);
  const revisions: any[] = list(state.data);
  return (
    <>
      <Panel title="Revision progress">
        <div className="admin-toolbar">
          <label>Status<select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option><option value="PLANNED">Planned</option><option value="COMPLETED">Completed</option><option value="MISSED">Missed</option></select></label>
        </div>
        {state.loading ? <p className="empty-note">Loading revision progress…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> :
          <RowList
            rows={revisions.map((rev: any) => {
              const overdue = rev.status === "PLANNED" && new Date(rev.dueDate).getTime() < Date.now();
              const details = [
                rev.revisionType === "SABQI" ? "Recent revision (Sabqi)" : "Long-term revision (Manzil)",
                rev.course?.title,
                nm(rev.sheikh) ? `Teacher ${nm(rev.sheikh)}` : "",
                rev.status === "COMPLETED" ? `Completed ${fmtDate(rev.completedAt)}` : `Due ${fmtDate(rev.dueDate)}`,
                rev.status === "COMPLETED" ? `Quality ${rev.quality ?? "—"}` : "",
                rev.status === "COMPLETED" ? `Mistakes ${rev.mistakesCount ?? 0}` : "",
                rev.tajweedRating ? `Tajweed ${rev.tajweedRating}` : "",
                rev.notes,
              ].filter(Boolean).join(" • ");
              return {
                key: rev._id,
                lead: `Ayah ${rev.fromAyah}–${rev.toAyah}`,
                title: rev.surahName ?? `Surah ${rev.surahNumber}`,
                sub: details,
                badge: overdue ? "OVERDUE" : rev.status,
              };
            })}
            empty={status ? "No revisions match this status." : "Your Sheikh has not assigned any revisions yet."}
            flash={c.flash}
            reload={c.reload}
          />}
      </Panel>
      {state.data?.pagination && state.data.pagination.totalPages > 1 &&
        <AdminPager page={state.data.pagination.page} pages={state.data.pagination.totalPages} onChange={setPage} />}
    </>
  );
}

export function StudentLecturesPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [page, setPage] = useState(1);
  const [lectureView, setLectureView] = useState<"ALL" | "UPCOMING">("ALL");
  const state = useLoad(() => get("/lectures", { ...(lectureView === "UPCOMING" ? { upcoming: true } : {}), limit: 20, page }), [tick, page, lectureView]);
  const lectures: any[] = list(state.data);
  return (
    <>
      <Panel title="Online lectures">
        <div className="admin-toolbar">
          <label>Show<select value={lectureView} onChange={(e) => { setLectureView(e.target.value === "UPCOMING" ? "UPCOMING" : "ALL"); setPage(1); }}><option value="ALL">All lectures</option><option value="UPCOMING">Upcoming and live</option></select></label>
        </div>
        {state.loading ? <p className="empty-note">Loading lectures…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> :
          <RowList
            rows={lectures.map((lecture: any) => ({
              key: lecture._id,
              lead: hhmm(lecture.startsAt),
              title: lecture.topic,
              sub: [lectureDetails(lecture), joinWindowMessage(lecture)].filter(Boolean).join(" • "),
              badge: lecture.status,
              actions: [
                { label: "Details", run: () => c.openLectureDetails(lecture._id) },
                ...(lecture.joinAvailable ? [{ label: "Join lecture", run: () => joinLecture(lecture._id) }] : []),
              ],
            }))}
            empty={lectureView === "UPCOMING" ? "No upcoming or live lectures." : "No lectures available."}
            flash={c.flash}
            reload={c.reload}
          />}
      </Panel>
      {state.data?.pagination && state.data.pagination.totalPages > 1 &&
        <AdminPager page={state.data.pagination.page} pages={state.data.pagination.totalPages} onChange={setPage} />}
    </>
  );
}

export function StudentAnnouncementsPanel({ c }: { c: Ctx }) {
  const [page, setPage] = useState(1);
  const state = useLoad(() => get("/notifications/announcements", { page, limit: 20 }), [page]);
  const items: any[] = state.data?.items ?? list(state.data);
  return (
    <Panel title="Announcements">
      {state.loading ? <p className="empty-note">Loading announcements…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> : (
        <>
          <RowList
            rows={items.map((a: any) => ({ key: a._id, lead: "📢", title: a.title, sub: `${a.content} • ${fmtDate(a.publishedAt ?? a.createdAt)}`, badge: a.targetAudience }))}
            empty="No announcements are available."
            flash={c.flash}
            reload={c.reload}
          />
          {state.data?.pagination && <AdminPager page={state.data.pagination.page} pages={state.data.pagination.totalPages} onChange={setPage} />}
        </>
      )}
    </Panel>
  );
}

export function NotificationsPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [page, setPage] = useState(1);
  const state = useLoad(async () => {
    const [notifications, unread] = await Promise.all([
      get("/notifications", { page, limit: 20 }),
      get<{ count: number }>("/notifications/unread-count"),
    ]);
    return { notifications, unread: unread.count };
  }, [page, tick]);
  const items = state.data?.notifications;
  const rows = notifRows(
    list(items),
    c.openLectureDetails,
    c.user.role === "STUDENT" ? c.openRevisionProgress : undefined,
    ["STUDENT", "PARENT", "ADMIN"].includes(c.user.role) ? c.openEvaluations : undefined,
  );
  const markAllRead = async () => {
    try {
      await post("/notifications/read-all");
      c.flash("All notifications marked as read");
      c.reload();
    } catch (error) {
      c.flash(error instanceof Error ? error.message : "Could not mark notifications as read");
    }
  };
  return (
    <Panel title="Messages and notifications">
      {state.data?.unread ? <div className="admin-toolbar"><span>{state.data.unread} unread</span><Button variant="ghost" onClick={markAllRead}>Mark all read</Button></div> : null}
      {state.loading ? <p className="empty-note">Loading notifications…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> : (
        <>
          <RowList rows={rows} empty="You have no notifications." flash={c.flash} reload={c.reload} />
          {items?.pagination && items.pagination.totalPages > 1 && <AdminPager page={items.pagination.page} pages={items.pagination.totalPages} onChange={setPage} />}
        </>
      )}
    </Panel>
  );
}

export function ProfileSettingsPanel({ user, flash, onUserUpdated }: { user: User; flash: (m: string) => void; onUserUpdated: (user: User) => void }) {
  const profile = useLoad(() => get<User>("/auth/me"), [idOf(user)]);
  const [name, setName] = useState(user.fullName);
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  useEffect(() => {
    if (profile.data) {
      setName(profile.data.fullName ?? "");
      setPhone(profile.data.phone ?? "");
    }
  }, [profile.data]);
  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await api<User>("PATCH", "/auth/me", { fullName: name.trim(), phone: phone.trim() });
      setName(updated.fullName);
      onUserUpdated(updated);
      flash("Profile updated");
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not update profile");
    } finally {
      setSavingProfile(false);
    }
  };
  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) { flash("New passwords do not match"); return; }
    setSavingPassword(true);
    try {
      await post("/auth/change-password", { currentPassword, newPassword });
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
      flash("Password changed");
    } catch (err) {
      flash(err instanceof Error ? err.message : "Could not change password");
    } finally {
      setSavingPassword(false);
    }
  };
  return (
    <>
      <Panel title="Account profile">
        {profile.loading ? <p className="empty-note">Loading profile…</p> : profile.error ? <p className="form-msg form-error">{profile.error}</p> : (
          <form className="inline-form admin-form" onSubmit={saveProfile}>
            <label>Full name<input required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></label>
            <label>Email address<input disabled value={profile.data?.email ?? user.email} /></label>
            <label>Phone<input maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)} /></label>
            <Button type="submit">{savingProfile ? "Saving…" : "Save profile"}</Button>
          </form>
        )}
      </Panel>
      <Panel title="Change password">
        <form className="inline-form admin-form" onSubmit={savePassword}>
          <label>Current password<input required type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} /></label>
          <label>New password<input required minLength={8} type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></label>
          <label>Confirm password<input required minLength={8} type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} /></label>
          <Button type="submit">{savingPassword ? "Saving…" : "Change password"}</Button>
        </form>
      </Panel>
    </>
  );
}
