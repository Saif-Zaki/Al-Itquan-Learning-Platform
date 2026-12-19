import { useEffect, useState } from "react";
import { api, get, post } from "../../api";
import { LOCAL_SURAHS, getLocalSurah } from "../../data/surahs";
import { useI18n } from "../../i18n";
import { Button, Icon, Panel, RowList, fmtDate, idOf, list, useLoad, type Ctx } from "../ui";

const TAJWEED_RATINGS = ["EXCELLENT", "GOOD", "FAIR", "NEEDS_IMPROVEMENT"];

export function StudentRecordsPanel({ c, tick }: { c: Ctx; tick: number }) {
  const { arabic, t } = useI18n();
  const [groupId, setGroupId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [tab, setTab] = useState<"progress" | "revisions" | "points">("progress");
  const [progressEditing, setProgressEditing] = useState<any>(null);
  const [revisionEditing, setRevisionEditing] = useState<any>(null);
  const [completing, setCompleting] = useState<any>(null);

  const [progressForm, setProgressForm] = useState({
    surahNumber: "1",
    fromAyah: "1",
    toAyah: "7",
    completedJuzCount: "0",
    tajweedRating: "GOOD",
    notes: "",
    targetMet: false,
  });
  const [revisionForm, setRevisionForm] = useState({
    surahNumber: "1",
    fromAyah: "1",
    toAyah: "7",
    revisionType: "SABQI",
    dueDate: "",
    notes: "",
  });
  const [completionForm, setCompletionForm] = useState({
    quality: "GOOD",
    mistakesCount: "0",
    tajweedRating: "",
    notes: "",
  });
  const [pointsForm, setPointsForm] = useState({ points: "", description: "" });

  const groupsState = useLoad(async () => {
    const courses = list(await get("/courses", { limit: 100 }));
    return courses.flatMap((course: any) =>
      (course.groups ?? [])
        .filter((g: any) => g.isActive !== false)
        .map((g: any) => ({ ...g, courseId: course._id, courseTitle: course.title })),
    );
  }, [tick]);

  const groups: any[] = groupsState.data ?? [];
  useEffect(() => {
    if (groups.length && !groups.some((g) => g._id === groupId)) setGroupId(groups[0]._id);
  }, [groups, groupId]);

  const rosterState = useLoad(() => (groupId ? get(`/courses/groups/${groupId}/students`) : Promise.resolve(null)), [groupId, tick]);
  const students: any[] = rosterState.data?.students ?? [];
  useEffect(() => {
    if (students.length && !students.some((s) => idOf(s) === studentId)) setStudentId(idOf(students[0]));
    if (!students.length && studentId) setStudentId("");
  }, [students, studentId]);

  const selectedGroup = groups.find((g) => g._id === groupId);
  const progressState = useLoad(() => (studentId ? get(`/academic/quran-progress/${studentId}`) : Promise.resolve(null)), [studentId, tick]);
  const revisionsState = useLoad(() => (studentId ? get("/academic/revisions", { studentId, limit: 100 }) : Promise.resolve(null)), [studentId, tick]);
  const pointsState = useLoad(
    () => (c.user.role === "ADMIN" && studentId ? get(`/academic/points/${studentId}`) : Promise.resolve(null)),
    [studentId, tick, c.user.role],
  );

  const history: any[] = list(progressState.data?.history);
  const revisions: any[] = list(revisionsState.data);
  const current = progressState.data?.current;
  const completedJuz = Number(current?.completedJuzCount ?? 0);
  const pendingRevisions = revisions.filter((r) => r.status !== "COMPLETED").length;

  const pSurah = getLocalSurah(Number(progressForm.surahNumber)) ?? LOCAL_SURAHS[0];
  const rSurah = getLocalSurah(Number(revisionForm.surahNumber)) ?? LOCAL_SURAHS[0];

  const onProgressSurahChange = (val: string) => {
    const s = getLocalSurah(Number(val)) ?? LOCAL_SURAHS[0];
    setProgressForm((prev) => ({
      ...prev,
      surahNumber: String(s.number),
      fromAyah: "1",
      toAyah: String(Math.min(10, s.ayahCount)),
    }));
  };

  const onRevisionSurahChange = (val: string) => {
    const s = getLocalSurah(Number(val)) ?? LOCAL_SURAHS[0];
    setRevisionForm((prev) => ({
      ...prev,
      surahNumber: String(s.number),
      fromAyah: "1",
      toAyah: String(Math.min(10, s.ayahCount)),
    }));
  };

  const resetProgressForm = () => {
    setProgressEditing(null);
    setProgressForm({ surahNumber: "1", fromAyah: "1", toAyah: "7", completedJuzCount: String(completedJuz), tajweedRating: "GOOD", notes: "", targetMet: false });
  };

  const startProgressEdit = (record: any) => {
    setTab("progress");
    setProgressEditing(record);
    setProgressForm({
      surahNumber: String(record.surahNumber),
      fromAyah: String(record.fromAyah),
      toAyah: String(record.toAyah),
      completedJuzCount: String(record.completedJuzCount ?? 0),
      tajweedRating: record.tajweedRating ?? "",
      notes: record.notes ?? "",
      targetMet: Boolean(record.targetMet),
    });
  };

  const saveProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) return;
    const fromAyah = Math.max(1, Math.min(pSurah.ayahCount, Number(progressForm.fromAyah)));
    const toAyah = Math.max(fromAyah, Math.min(pSurah.ayahCount, Number(progressForm.toAyah)));
    const body = {
      surahNumber: pSurah.number,
      fromAyah,
      toAyah,
      completedJuzCount: Number(progressForm.completedJuzCount),
      tajweedRating: progressForm.tajweedRating || undefined,
      notes: progressForm.notes.trim() || undefined,
      targetMet: progressForm.targetMet,
      ...(!progressEditing ? { studentId, courseId: selectedGroup?.courseId } : {}),
    };
    try {
      await api(
        progressEditing ? "PATCH" : "POST",
        progressEditing ? `/academic/quran-progress/${progressEditing._id}` : "/academic/quran-progress",
        body,
      );
      resetProgressForm();
      c.flash(progressEditing ? "Quran progress corrected" : "Quran progress recorded");
      c.reload();
    } catch (err) {
      c.flash(err instanceof Error ? err.message : "Could not save Quran progress");
    }
  };

  const planRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId || !selectedGroup) return;
    const fromAyah = Math.max(1, Math.min(rSurah.ayahCount, Number(revisionForm.fromAyah)));
    const toAyah = Math.max(fromAyah, Math.min(rSurah.ayahCount, Number(revisionForm.toAyah)));
    try {
      const body = {
        surahNumber: rSurah.number,
        fromAyah,
        toAyah,
        revisionType: revisionForm.revisionType,
        dueDate: new Date(`${revisionForm.dueDate}T12:00:00`).toISOString(),
        notes: revisionForm.notes.trim() || undefined,
        ...(!revisionEditing ? { studentId, courseId: selectedGroup.courseId } : {}),
      };
      await api(
        revisionEditing ? "PATCH" : "POST",
        revisionEditing ? `/academic/revisions/${revisionEditing._id}` : "/academic/revisions",
        body,
      );
      setRevisionEditing(null);
      setRevisionForm((cur) => ({ ...cur, notes: "", dueDate: "" }));
      c.flash(revisionEditing ? "Revision plan updated" : "Revision planned");
      c.reload();
    } catch (err) {
      c.flash(err instanceof Error ? err.message : "Could not plan revision");
    }
  };

  const completeRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!completing) return;
    try {
      await post(`/academic/revisions/${completing._id}/complete`, {
        quality: completionForm.quality,
        mistakesCount: Number(completionForm.mistakesCount),
        tajweedRating: completionForm.tajweedRating || undefined,
        notes: completionForm.notes.trim() || undefined,
      });
      setCompleting(null);
      setCompletionForm({ quality: "GOOD", mistakesCount: "0", tajweedRating: "", notes: "" });
      c.flash("Revision completion recorded");
      c.reload();
    } catch (err) {
      c.flash(err instanceof Error ? err.message : "Could not record revision completion");
    }
  };

  const adjustPoints = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentId) return;
    try {
      await post("/academic/points/adjust", {
        studentId,
        points: Number(pointsForm.points),
        description: pointsForm.description.trim(),
      });
      setPointsForm({ points: "", description: "" });
      c.flash("Student points adjusted");
      c.reload();
    } catch (err) {
      c.flash(err instanceof Error ? err.message : "Could not adjust Student points");
    }
  };

  const startRevisionEdit = (rev: any) => {
    const due = new Date(rev.dueDate);
    const dueDate = `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, "0")}-${String(due.getDate()).padStart(2, "0")}`;
    setTab("revisions");
    setRevisionEditing(rev);
    setRevisionForm({
      surahNumber: String(rev.surahNumber),
      fromAyah: String(rev.fromAyah),
      toAyah: String(rev.toAyah),
      revisionType: rev.revisionType,
      dueDate,
      notes: rev.notes ?? "",
    });
  };

  return (
    <>
      <Panel title={t("rec.selectTitle")}>
        {groupsState.loading ? (
          <p className="empty-note">{t("nav.loading")}</p>
        ) : groupsState.error ? (
          <p className="form-msg form-error">{groupsState.error}</p>
        ) : groups.length === 0 ? (
          <p className="empty-note">No class groups are available.</p>
        ) : (
          <div className="admin-toolbar">
            <label>
              {t("rec.classGroup")}
              <select value={groupId} onChange={(e) => { setGroupId(e.target.value); setStudentId(""); }}>
                <option value="">{t("rec.chooseGroup")}</option>
                {groups.map((g) => (
                  <option key={g._id} value={g._id}>{g.courseTitle} — {g.groupName}</option>
                ))}
              </select>
            </label>
            <label>
              {t("rec.student")}
              <select value={studentId} onChange={(e) => setStudentId(e.target.value)} disabled={rosterState.loading || !students.length}>
                <option value="">{t("rec.chooseStudent")}</option>
                {students.map((s) => (
                  <option key={idOf(s)} value={idOf(s)}>{s.fullName}</option>
                ))}
              </select>
            </label>
          </div>
        )}
      </Panel>

      {studentId && (
        <>
          <div className="metric-grid rec-metrics">
            <article>
              <span className="metric-icon"><Icon name="book" size={18} /></span>
              <div>
                <b>{completedJuz} / 30</b>
                <span>{t("rec.juzSummary")}</span>
                <div className="bar rec-bar"><i style={{ width: `${Math.min(100, (completedJuz / 30) * 100)}%` }} /></div>
              </div>
            </article>
            <article>
              <span className="metric-icon m1"><Icon name="chart" size={18} /></span>
              <div>
                <b>{current ? (current.currentSurah ?? `Surah ${current.surahNumber}`) : "—"}</b>
                <span>{t("rec.lastSurah")}</span>
                <small>{current ? `${t("rec.ayahRange")} ${current.fromAyah}–${current.toAyah}` : t("rec.noHistory")}</small>
              </div>
            </article>
            <article>
              <span className="metric-icon m2"><Icon name="check" size={18} /></span>
              <div>
                <b>{pendingRevisions}</b>
                <span>{t("rec.pendingRevs")}</span>
                <small>{history.length} {t("rec.totalEntries")}</small>
              </div>
            </article>
          </div>

          <div className="seg-tabs rec-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={tab === "progress"} className={tab === "progress" ? "active" : ""} onClick={() => setTab("progress")}>
              <Icon name="chart" size={14} /> {t("rec.tabProgress")}
            </button>
            <button type="button" role="tab" aria-selected={tab === "revisions"} className={tab === "revisions" ? "active" : ""} onClick={() => setTab("revisions")}>
              <Icon name="book" size={14} /> {t("rec.tabRevisions")} {pendingRevisions > 0 && <span className="tab-pill">{pendingRevisions}</span>}
            </button>
            {c.user.role === "ADMIN" && (
              <button type="button" role="tab" aria-selected={tab === "points"} className={tab === "points" ? "active" : ""} onClick={() => setTab("points")}>
                <Icon name="award" size={14} /> {t("rec.tabPoints")}
              </button>
            )}
          </div>

          {tab === "progress" && (
            <Panel title={progressEditing ? t("rec.saveCorrection") : t("rec.tabProgress")}>
              <form className="rec-form" onSubmit={saveProgress}>
                <div className="rec-surah-row">
                  <label className="rec-surah-select">
                    {t("rec.surah")}
                    <select value={progressForm.surahNumber} onChange={(e) => onProgressSurahChange(e.target.value)}>
                      {LOCAL_SURAHS.map((s) => (
                        <option key={s.number} value={s.number}>
                          {s.number}. {arabic ? s.arabicName : s.name} ({s.ayahCount} {t("quran.ayahs")})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t("rec.fromAyah")}
                    <input
                      required
                      type="number"
                      min={1}
                      max={pSurah.ayahCount}
                      value={progressForm.fromAyah}
                      onChange={(e) => setProgressForm({ ...progressForm, fromAyah: e.target.value })}
                    />
                  </label>
                  <label>
                    {t("rec.toAyah")}
                    <input
                      required
                      type="number"
                      min={Math.max(1, Number(progressForm.fromAyah) || 1)}
                      max={pSurah.ayahCount}
                      value={progressForm.toAyah}
                      onChange={(e) => setProgressForm({ ...progressForm, toAyah: e.target.value })}
                    />
                  </label>
                </div>

                <div className="rec-hint-bar">
                  <span>{pSurah.arabicName} • {pSurah.revelationType} • {t("quran.juz")} {pSurah.juzStart}</span>
                  <strong>{t("rec.maxAyahs").replace("{n}", String(pSurah.ayahCount))}</strong>
                </div>

                <div className="field-row">
                  <label>
                    {t("rec.completedJuz")}
                    <input
                      required
                      type="number"
                      min={0}
                      max={30}
                      step="0.01"
                      value={progressForm.completedJuzCount}
                      onChange={(e) => setProgressForm({ ...progressForm, completedJuzCount: e.target.value })}
                    />
                  </label>
                  <div>
                    <span className="rec-field-title">{t("rec.tajweed")}</span>
                    <div className="rating-pills">
                      {TAJWEED_RATINGS.map((rating) => (
                        <button
                          key={rating}
                          type="button"
                          className={progressForm.tajweedRating === rating ? `active r-${rating.toLowerCase()}` : ""}
                          onClick={() => setProgressForm({ ...progressForm, tajweedRating: progressForm.tajweedRating === rating ? "" : rating })}
                        >
                          {rating.replace(/_/g, " ")}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <label>
                  {t("rec.notes")}
                  <textarea rows={2} maxLength={1000} value={progressForm.notes} onChange={(e) => setProgressForm({ ...progressForm, notes: e.target.value })} />
                </label>

                <label className="rec-check">
                  <input type="checkbox" checked={progressForm.targetMet} onChange={(e) => setProgressForm({ ...progressForm, targetMet: e.target.checked })} />
                  <span>{t("rec.targetMet")}</span>
                </label>

                <div className="admin-form-actions">
                  <Button type="submit">{progressEditing ? t("rec.saveCorrection") : t("rec.recordBtn")}</Button>
                  {progressEditing && <Button variant="ghost" onClick={resetProgressForm}>{t("rec.cancel")}</Button>}
                </div>
              </form>

              <div className="rec-subhead">{t("rec.history")}</div>
              {progressState.loading ? (
                <p className="empty-note">{t("nav.loading")}</p>
              ) : progressState.error ? (
                <p className="form-msg form-error">{progressState.error}</p>
              ) : (
                <RowList
                  rows={history.map((record) => ({
                    key: record._id,
                    lead: `${record.fromAyah}–${record.toAyah}`,
                    title: record.currentSurah ?? `Surah ${record.surahNumber}`,
                    sub: `${record.completedJuzCount ?? 0} ${t("quran.juz")}${record.tajweedRating ? ` • Tajweed ${record.tajweedRating.replace(/_/g, " ")}` : ""}${record.notes ? ` • ${record.notes}` : ""}`,
                    badge: fmtDate(record.updatedAt ?? record.createdAt),
                    actions: [{ label: t("mat.edit"), run: () => startProgressEdit(record) }],
                  }))}
                  empty={t("rec.noHistory")}
                  flash={c.flash}
                  reload={c.reload}
                />
              )}
            </Panel>
          )}

          {tab === "revisions" && (
            <Panel title={t("rec.tabRevisions")}>
              <form className="rec-form" onSubmit={planRevision}>
                <div className="rec-surah-row">
                  <label className="rec-surah-select">
                    {t("rec.surah")}
                    <select value={revisionForm.surahNumber} onChange={(e) => onRevisionSurahChange(e.target.value)}>
                      {LOCAL_SURAHS.map((s) => (
                        <option key={s.number} value={s.number}>
                          {s.number}. {arabic ? s.arabicName : s.name} ({s.ayahCount} {t("quran.ayahs")})
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t("rec.fromAyah")}
                    <input
                      required
                      type="number"
                      min={1}
                      max={rSurah.ayahCount}
                      value={revisionForm.fromAyah}
                      onChange={(e) => setRevisionForm({ ...revisionForm, fromAyah: e.target.value })}
                    />
                  </label>
                  <label>
                    {t("rec.toAyah")}
                    <input
                      required
                      type="number"
                      min={Math.max(1, Number(revisionForm.fromAyah) || 1)}
                      max={rSurah.ayahCount}
                      value={revisionForm.toAyah}
                      onChange={(e) => setRevisionForm({ ...revisionForm, toAyah: e.target.value })}
                    />
                  </label>
                </div>

                <div className="field-row">
                  <label>
                    {t("rec.revType")}
                    <select value={revisionForm.revisionType} onChange={(e) => setRevisionForm({ ...revisionForm, revisionType: e.target.value })}>
                      <option value="SABQI">{t("rec.sabqi")}</option>
                      <option value="MANZIL">{t("rec.manzil")}</option>
                    </select>
                  </label>
                  <label>
                    {t("rec.dueDate")}
                    <input required type="date" value={revisionForm.dueDate} onChange={(e) => setRevisionForm({ ...revisionForm, dueDate: e.target.value })} />
                  </label>
                </div>

                <label>
                  {t("rec.notes")}
                  <textarea rows={2} maxLength={1000} value={revisionForm.notes} onChange={(e) => setRevisionForm({ ...revisionForm, notes: e.target.value })} />
                </label>

                <div className="admin-form-actions">
                  <Button type="submit">{revisionEditing ? t("rec.updatePlanBtn") : t("rec.planBtn")}</Button>
                  {revisionEditing && (
                    <Button
                      variant="ghost"
                      onClick={() => {
                        setRevisionEditing(null);
                        setRevisionForm({ surahNumber: "1", fromAyah: "1", toAyah: "7", revisionType: "SABQI", dueDate: "", notes: "" });
                      }}
                    >
                      {t("rec.cancel")}
                    </Button>
                  )}
                </div>
              </form>

              <div className="rec-subhead">{t("rec.tabRevisions")}</div>
              {revisionsState.loading ? (
                <p className="empty-note">{t("nav.loading")}</p>
              ) : revisionsState.error ? (
                <p className="form-msg form-error">{revisionsState.error}</p>
              ) : (
                <RowList
                  rows={revisions.map((rev) => ({
                    key: rev._id,
                    lead: `${rev.fromAyah}–${rev.toAyah}`,
                    title: rev.surahName ?? `Surah ${rev.surahNumber}`,
                    sub: `${rev.revisionType} • Due ${fmtDate(rev.dueDate)}${rev.status === "COMPLETED" ? ` • ${rev.quality} • ${rev.mistakesCount ?? 0} mistakes` : ""}`,
                    badge: rev.status,
                    actions:
                      rev.status !== "COMPLETED"
                        ? [
                            { label: t("mat.edit"), run: () => startRevisionEdit(rev) },
                            {
                              label: t("rec.completeBtn"),
                              run: () => {
                                setCompleting(rev);
                                setCompletionForm({ quality: "GOOD", mistakesCount: "0", tajweedRating: rev.tajweedRating ?? "", notes: "" });
                              },
                            },
                          ]
                        : [],
                  }))}
                  empty={t("rec.noRevisions")}
                  flash={c.flash}
                  reload={c.reload}
                />
              )}

              {completing && (
                <div className="modal-backdrop" onClick={() => setCompleting(null)}>
                  <div className="modal" onClick={(e) => e.stopPropagation()}>
                    <h3>{t("rec.completeBtn")}: {completing.surahName ?? `Surah ${completing.surahNumber}`}</h3>
                    <form className="inline-form admin-form" onSubmit={completeRevision}>
                      <div className="field-row">
                        <label>
                          {t("rec.quality")}
                          <select required value={completionForm.quality} onChange={(e) => setCompletionForm({ ...completionForm, quality: e.target.value })}>
                            {["EXCELLENT", "GOOD", "FAIR", "WEAK"].map((q) => <option key={q}>{q}</option>)}
                          </select>
                        </label>
                        <label>
                          {t("rec.mistakes")}
                          <input required type="number" min={0} step={1} value={completionForm.mistakesCount} onChange={(e) => setCompletionForm({ ...completionForm, mistakesCount: e.target.value })} />
                        </label>
                      </div>
                      <label>
                        {t("rec.tajweed")}
                        <select value={completionForm.tajweedRating} onChange={(e) => setCompletionForm({ ...completionForm, tajweedRating: e.target.value })}>
                          <option value="">{t("rec.notRated")}</option>
                          {TAJWEED_RATINGS.map((r) => <option key={r}>{r}</option>)}
                        </select>
                      </label>
                      <label>
                        {t("rec.notes")}
                        <textarea maxLength={1000} value={completionForm.notes} onChange={(e) => setCompletionForm({ ...completionForm, notes: e.target.value })} />
                      </label>
                      <div className="admin-form-actions">
                        <Button type="submit">{t("rec.saveCompletion")}</Button>
                        <Button variant="ghost" onClick={() => setCompleting(null)}>{t("rec.cancel")}</Button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </Panel>
          )}

          {tab === "points" && c.user.role === "ADMIN" && (
            <Panel title={t("rec.tabPoints")}>
              {pointsState.loading ? (
                <p className="empty-note">{t("nav.loading")}</p>
              ) : pointsState.error ? (
                <p className="form-msg form-error">{pointsState.error}</p>
              ) : (
                <p className="empty-note">{t("rec.pointsBalance")}: <b>{pointsState.data?.balance ?? 0}</b></p>
              )}
              <form className="inline-form admin-form admin-grid-form" onSubmit={adjustPoints}>
                <label>
                  {t("rec.pointsAdjust")}
                  <input required type="number" step={1} min={-100000} max={100000} value={pointsForm.points} onChange={(e) => setPointsForm({ ...pointsForm, points: e.target.value })} />
                </label>
                <label>
                  {t("rec.pointsReason")}
                  <input required minLength={2} maxLength={500} value={pointsForm.description} onChange={(e) => setPointsForm({ ...pointsForm, description: e.target.value })} />
                </label>
                <div className="admin-form-actions">
                  <Button type="submit" disabled={!pointsForm.points || Number(pointsForm.points) === 0}>{t("rec.pointsBtn")}</Button>
                </div>
              </form>
            </Panel>
          )}
        </>
      )}
    </>
  );
}
