import { useEffect, useState } from "react";
import { get, post, roleLabel, type User } from "../../api";
import { useI18n } from "../../i18n";
import { Button, Icon, Logo, Panel, RowList, idOf, list, nm, useLoad, type Ctx, type EvaluationTarget, type Route, type Row } from "../ui";
import { AdminBranchesPanel } from "./AdminBranchesPanel";
import { AdminCoursesPanel, AdminEnrollmentsPanel, AdminEvaluationsPanel, AdminLecturesPanel, AdminReportsPanel, AdminSchedulesPanel, AdminUsersPanel, AnnouncePanel } from "./AdminPanels";
import { AttendanceModal, LectureDetailsModal, SheikhCreateEvaluationModal, SheikhEvaluationModal } from "./DashboardModals";
import { lectureRows, sections } from "./helpers";
import { MaterialsManagementPanel } from "./MaterialsManagementPanel";
import { SheikhLecturesPanel } from "./SheikhLecturesPanel";
import { NotificationsPanel, ParentAttendancePanel, ParentProgressPanel, ProfileSettingsPanel, ProgressPanel, StudentAnnouncementsPanel, StudentAttendancePanel, StudentCoursesPanel, StudentLecturesPanel, StudentMaterialsPanel, StudentProgressPanel, StudentRevisionsPanel } from "./StudentPanels";
import { StudentRecordsPanel } from "./StudentRecordsPanel";

function Overview({ c, setNav }: { c: Ctx; setNav: (n: string) => void }) {
  const { t } = useI18n();
  const role = roleLabel(c.user.role);
  const studentId = idOf(c.user);
  const s = useLoad(async () => {
    const [courses, lects, unread, extra] = await Promise.allSettled([
      get("/courses", c.user.role === "PARENT" && c.child ? { studentId: idOf(c.child) } : undefined),
      get("/lectures", { upcoming: true, limit: 6, studentId: c.user.role === "PARENT" ? idOf(c.child) : undefined }),
      get("/notifications/unread-count"),
      c.user.role === "ADMIN" ? get("/users", { limit: 1 }) :
      c.user.role === "STUDENT" ? Promise.all([
        get(`/academic/quran-progress/${studentId}`),
        get("/academic/attendance", { studentId, limit: 1 }),
        get("/notifications/announcements", { limit: 3 }),
        get("/notifications/unread-count"),
      ]) :
      c.user.role === "PARENT" ? get("/auth/children") : Promise.resolve(null),
    ]);
    const v = (r: PromiseSettledResult<any>) => (r.status === "fulfilled" ? r.value : null);
    const errors = [courses, lects, unread, extra]
      .filter((r): r is PromiseRejectedResult => r.status === "rejected")
      .map((r) => (r.reason instanceof Error ? r.reason.message : "A dashboard section could not be loaded."));
    return { courses: v(courses), lectures: v(lects), unread: v(unread)?.count ?? 0, extra: v(extra), errors };
  }, [idOf(c.child), studentId]);
  const d = s.data;
  const nCourses = d ? d.courses?.pagination?.total ?? list(d.courses).length : "…";
  const lectures = d ? lectureRows(c, list(d.lectures)) : [];
  const cards: [string, string, string][] = !d
    ? [["…", t("nav.loading"), ""], ["…", "", ""], ["…", "", ""]]
    : ({
        Student: [
          [`${Math.round((Number(d.extra?.[0]?.current?.completedJuzCount ?? 0) / 30) * 100)}%`, t("nav.Quran progress"), `${d.extra?.[0]?.current?.completedJuzCount ?? 0} / 30 ${t("quran.juz")}`],
          [String(nCourses), t("nav.My courses"), c.user.currentSemester ?? ""],
          [String(d.extra?.[3]?.count ?? d.unread ?? 0), t("nav.notifications"), t("nav.Messages")],
        ],
        Parent: [
          [String(list(d.extra).filter((x: any) => x.status !== "PENDING").length), t("nav.My children"), c.child ? nm(c.child.student ?? c.child) : t("dash.linkFirst")],
          [String(lectures.length), t("dash.upcoming"), t("nav.selectedChild")],
          [String(d.unread), t("nav.notifications"), t("nav.Messages")],
        ],
        Sheikh: [
          [String(nCourses), t("nav.My classes"), ""],
          [String(lectures.length), t("dash.upcoming"), ""],
          [String(d.unread), t("nav.notifications"), ""],
        ],
        Admin: [
          [String(d.extra?.pagination?.total ?? "—"), t("nav.Users"), ""],
          [String(nCourses), t("nav.Courses & groups"), ""],
          [String(lectures.length), t("dash.upcoming"), ""],
        ],
      }[role] as [string, string, string][]);
  return (
    <>
      {d && d.errors?.length > 0 && <p className="form-msg form-error" role="alert">{d.errors.join(" • ")}</p>}
      <div className="metric-grid">
        {cards.map((x, i) => (
          <article key={i}>
            <div className={`metric-icon m${i}`}><Icon name={i === 0 ? "book" : i === 1 ? "check" : "award"} /></div>
            <div><b>{x[0]}</b><span>{x[1]}</span><small>{x[2]}</small></div>
          </article>
        ))}
      </div>
      <div className="dash-cols">
        <Panel
          title={t("dash.upcoming")}
          action={role === "Parent" ? undefined : role === "Sheikh" ? t("nav.Attendance") : t("nav.Lectures")}
          onAction={() => setNav(role === "Sheikh" ? "Attendance" : "Lectures")}
        >
          <RowList rows={lectures} empty={t("dash.noUpcoming")} flash={c.flash} reload={c.reload} />
        </Panel>
        {role === "Student" ? (
          <ProgressPanel studentId={studentId} />
        ) : role === "Parent" ? (
          <ParentProgressPanel c={c} studentId={idOf(c.child?.student ?? c.child)} />
        ) : (
          <Panel title={t("dash.quickLinks")}>
            <div className="updates">
              {sections[role].slice(1, 5).map((x) => (
                <p key={x.nav}>
                  <i className="green" />
                  <span><b style={{ cursor: "pointer" }} onClick={() => setNav(x.nav)}>{t(`nav.${x.nav}`, x.nav)}</b></span>
                </p>
              ))}
            </div>
          </Panel>
        )}
      </div>
    </>
  );
}

export function Dashboard({
  user,
  setRoute,
  onLogout,
  onUserUpdated,
}: {
  user: User;
  setRoute: (r: Route) => void;
  onLogout: () => void;
  onUserUpdated: (u: User) => void;
}) {
  const { arabic, setArabic, t } = useI18n();
  const role = roleLabel(user.role);
  const navItems = sections[role];
  const [nav, setNav] = useState("Overview");
  const [sideOpen, setSideOpen] = useState(false);
  const [tick, setTick] = useState(0);
  const [toast, setToast] = useState("");
  const [children, setChildren] = useState<any[]>([]);
  const [childId, setChildId] = useState("");
  const [attLecture, setAttLecture] = useState("");
  const [lectureDetailsId, setLectureDetailsId] = useState("");
  const [evaluationTarget, setEvaluationTarget] = useState<EvaluationTarget | null>(null);
  const [createEvaluationTarget, setCreateEvaluationTarget] = useState<EvaluationTarget | null>(null);
  const [unread, setUnread] = useState(0);
  const [childrenLoadError, setChildrenLoadError] = useState("");
  const [notificationLoadError, setNotificationLoadError] = useState("");

  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 4500); };
  const reload = () => setTick((x) => x + 1);

  useEffect(() => {
    if (user.role !== "PARENT") return;
    get("/auth/children")
      .then((d) => {
        const linked = list(d).filter((item: any) => item.status !== "PENDING");
        setChildren(linked);
        setChildId((cur) => (linked.some((item) => idOf(item.student ?? item) === cur) ? cur : idOf(linked[0]?.student ?? linked[0]) ?? ""));
        setChildrenLoadError("");
      })
      .catch((err) => setChildrenLoadError(err instanceof Error ? err.message : "Could not load linked children"));
  }, [idOf(user), tick]);

  useEffect(() => {
    get("/notifications/unread-count")
      .then((d: any) => { setUnread(d?.count ?? 0); setNotificationLoadError(""); })
      .catch((err) => setNotificationLoadError(err instanceof Error ? err.message : "Could not load unread notifications"));
  }, [tick, nav]);

  const child = children.map((x) => x.student ?? x).find((s) => idOf(s) === childId);
  const ctx: Ctx = {
    user,
    child,
    reload,
    flash,
    openAttendance: setAttLecture,
    openLectureDetails: setLectureDetailsId,
    openRevisionProgress: () => setNav("Revision progress"),
    openEvaluations: () => setNav(role === "Parent" ? "Progress" : role === "Student" ? "Quran progress" : "Evaluations"),
    openEvaluationManager: setEvaluationTarget,
    openEvaluationCreator: setCreateEvaluationTarget,
  };

  const section = navItems.find((x) => x.nav === nav) ?? navItems[0];
  const data = useLoad(() => (section.load ? section.load(ctx) : Promise.resolve([] as Row[])), [nav, tick, childId, idOf(user)]);
  const today = new Date().toLocaleDateString(arabic ? "ar-EG" : undefined, { weekday: "long", day: "numeric", month: "long" });
  const [linkEmail, setLinkEmail] = useState("");
  const link = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await post("/auth/children", { studentEmail: linkEmail });
      setLinkEmail("");
      flash("Link request sent. Waiting for student approval.");
      reload();
    } catch (err) {
      flash(err instanceof Error ? err.message : "Failed");
    }
  };
  const needsChild = role === "Parent" && ["Progress", "Schedules"].includes(nav) && !childId;

  return (
    <div className="dashboard">
      <aside className={sideOpen ? "open" : ""}>
        <Logo />
        <button className="side-close" onClick={() => setSideOpen(false)} aria-label="Close menu"><Icon name="close" /></button>
        <div className="side-label">{t("dash.workspace")}</div>
        {navItems.map((x) => (
          <button key={x.nav} className={nav === x.nav ? "active" : ""} onClick={() => { setNav(x.nav); setSideOpen(false); }}>
            <Icon name={x.icon} />
            {t(`nav.${x.nav}`, x.nav)}
          </button>
        ))}
        <div className="side-bottom">
          <button onClick={() => setRoute("quran")}><Icon name="book" />{t("nav.quran")}</button>
          <button onClick={onLogout}><Icon name="arrow" />{t("nav.signOut")}</button>
        </div>
      </aside>

      <div className="dashboard-main">
        <header>
          <button className="dash-menu" onClick={() => setSideOpen(true)} aria-label="Open menu"><Icon name="menu" /></button>
          <div className="crumb"><span>{t("nav.workspace")}</span><b>{t(`nav.${nav}`, nav)}</b></div>
          <div className="header-actions">
            {role === "Parent" && children.length > 0 && nav !== "Attendance" && (
              <div className="role-demo">
                <small>{t("nav.selectedChild")}</small>
                <select value={childId} onChange={(e) => setChildId(e.target.value)}>
                  {children.map((x) => { const s = x.student ?? x; return <option key={idOf(s)} value={idOf(s)}>{nm(s)}</option>; })}
                </select>
              </div>
            )}
            <button className="lang" onClick={() => setArabic(!arabic)} aria-label="Toggle language">{arabic ? "EN" : "العربية"}</button>
            <button
              className={`circle-btn ${unread ? "notify" : ""}`}
              aria-label={t("nav.notifications")}
              onClick={() => setNav(["Messages", "Announcements"].find((n) => navItems.some((x) => x.nav === n)) ?? "Overview")}
            >
              <Icon name="bell" />
            </button>
            <span className="avatar" title={user.email}>
              {nm(user).split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}
            </span>
          </div>
        </header>

        <main>
          <div className="welcome">
            <div>
              <span className="eyebrow">{role.toUpperCase()} {t("dash.workspace")}</span>
              <h1>{t("dash.greeting")} {nm(user)}</h1>
              <p>{user.email}</p>
            </div>
            <div className="date-chip"><Icon name="calendar" /><div><small>{t("nav.today")}</small><b>{today}</b></div></div>
          </div>

          {toast && <p className="form-msg form-ok toast" role="status">{toast}</p>}
          {(childrenLoadError || notificationLoadError) && (
            <p className="form-msg form-error" role="alert">{[childrenLoadError, notificationLoadError].filter(Boolean).join(" • ")}</p>
          )}

          {section.custom === "overview" ? <Overview c={ctx} setNav={setNav} /> :
            role === "Student" && section.custom === "progress" ? <StudentProgressPanel c={ctx} /> :
            role === "Student" && section.custom === "revisions" ? <StudentRevisionsPanel c={ctx} tick={tick} /> :
            role === "Parent" && section.custom === "progress" ? <ParentProgressPanel c={ctx} studentId={childId} /> :
            role === "Parent" && section.custom === "parentAttendance" ? <ParentAttendancePanel c={ctx} tick={tick} /> :
            section.custom === "progress" ? <ProgressPanel studentId={role === "Parent" ? childId : idOf(user)} /> :
            section.custom === "announce" && role === "Admin" ? <AnnouncePanel flash={flash} /> :
            section.custom === "notifications" ? <NotificationsPanel c={ctx} tick={tick} /> :
            section.custom === "evaluations" && role === "Admin" ? <AdminEvaluationsPanel c={ctx} tick={tick} /> :
            section.custom === "reports" && role === "Admin" ? <AdminReportsPanel tick={tick} /> :
            role === "Admin" && section.custom === "branches" ? <AdminBranchesPanel c={ctx} tick={tick} /> :
            (role === "Admin" || role === "Sheikh") && section.custom === "studentRecords" ? <StudentRecordsPanel c={ctx} tick={tick} /> :
            role === "Student" && section.custom === "studentCourses" ? <StudentCoursesPanel c={ctx} tick={tick} /> :
            role === "Student" && section.custom === "materials" ? <StudentMaterialsPanel c={ctx} tick={tick} /> :
            role === "Student" && section.custom === "attendance" ? <StudentAttendancePanel c={ctx} /> :
            role === "Student" && section.custom === "lectures" ? <StudentLecturesPanel c={ctx} tick={tick} /> :
            (role === "Student" || role === "Sheikh") && section.custom === "announcements" ? <StudentAnnouncementsPanel c={ctx} /> :
            section.custom === "settings" ? <ProfileSettingsPanel user={user} flash={flash} onUserUpdated={onUserUpdated} /> :
            role === "Admin" && section.custom === "users" ? <AdminUsersPanel c={ctx} tick={tick} /> :
            role === "Admin" && section.custom === "courses" ? <AdminCoursesPanel c={ctx} tick={tick} /> :
            (role === "Admin" || role === "Sheikh") && section.custom === "materials" ? <MaterialsManagementPanel c={ctx} tick={tick} /> :
            role === "Admin" && section.custom === "enrollments" ? <AdminEnrollmentsPanel c={ctx} tick={tick} /> :
            role === "Admin" && section.custom === "schedules" ? <AdminSchedulesPanel c={ctx} tick={tick} /> :
            role === "Admin" && section.custom === "lectures" ? <AdminLecturesPanel c={ctx} tick={tick} /> :
            role === "Sheikh" && section.custom === "lectures" ? <SheikhLecturesPanel c={ctx} tick={tick} /> : (
              <Panel title={t(`nav.${nav}`, nav)}>
                {needsChild ? <p className="empty-note">{t("dash.linkFirst")}</p> :
                  data.loading ? <p className="empty-note">{t("nav.loading")}</p> :
                  data.error ? <p className="form-error">{data.error}</p> :
                  <RowList rows={data.data ?? []} empty="Nothing to show yet." flash={flash} reload={reload} />}
                {role === "Parent" && nav === "My children" && (
                  <form className="inline-form" onSubmit={link}>
                    <input required type="email" placeholder="Student's email to link" value={linkEmail} onChange={(e) => setLinkEmail(e.target.value)} />
                    <Button type="submit">Link child</Button>
                  </form>
                )}
              </Panel>
            )}
        </main>
      </div>

      {attLecture && <AttendanceModal lectureId={attLecture} onClose={() => { setAttLecture(""); reload(); }} flash={flash} />}
      {lectureDetailsId && <LectureDetailsModal lectureId={lectureDetailsId} onClose={() => setLectureDetailsId("")} flash={flash} />}
      {evaluationTarget && <SheikhEvaluationModal target={evaluationTarget} onClose={() => setEvaluationTarget(null)} c={ctx} />}
      {createEvaluationTarget && <SheikhCreateEvaluationModal target={createEvaluationTarget} onClose={() => setCreateEvaluationTarget(null)} c={ctx} />}
    </div>
  );
}
