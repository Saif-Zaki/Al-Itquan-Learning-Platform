import { useEffect, useState } from "react";
import { get, post } from "../../api";
import { Button, Panel, RowList, fmtDate, hhmm, idOf, joinLecture, list, useLoad, type Ctx } from "../ui";

export function SheikhLecturesPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [groupId, setGroupId] = useState("");
  const [scheduleId, setScheduleId] = useState("");
  const [topic, setTopic] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStart] = useState("16:00");
  const [endTime, setEnd] = useState("17:00");
  const [saving, setSaving] = useState(false);
  const [editingLecture, setEditingLecture] = useState<any>(null);
  const coursesState = useLoad(() => get("/courses", { limit: 100 }), [tick]);
  const lecturesState = useLoad(() => get("/lectures", { limit: 100 }), [tick]);
  const scheduleState = useLoad(
    () => (groupId && date ? get("/schedules", { classGroupId: groupId }) : Promise.resolve([])),
    [groupId, date, tick],
  );
  const lectureScheduleState = useLoad(
    () => (editingLecture?.classGroup?._id ? get("/schedules", { classGroupId: editingLecture.classGroup._id }) : Promise.resolve([])),
    [editingLecture?._id, tick],
  );
  const groups = list(coursesState.data).flatMap((course: any) =>
    (course.groups ?? [])
      .filter((g: any) => g.isActive !== false && (idOf(g.sheikh) === idOf(c.user) || g.sheikh === idOf(c.user)))
      .map((g: any) => ({ ...g, courseTitle: course.title, courseSemester: course.semester })),
  );
  const selectedGroup = groups.find((g: any) => g._id === groupId);
  const weekdayNames = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  const selectedDay = date ? weekdayNames[new Date(`${date}T00:00:00Z`).getUTCDay()] : "";
  const applicableSchedules = list(scheduleState.data).filter(
    (s: any) => s.dayOfWeek === selectedDay && s.semester === selectedGroup?.courseSemester,
  );
  const applicableSchedule = applicableSchedules.find((s: any) => s._id === scheduleId);
  useEffect(() => {
    if (!applicableSchedules.some((s: any) => s._id === scheduleId)) {
      setScheduleId(applicableSchedules.length === 1 ? applicableSchedules[0]._id : "");
    }
  }, [applicableSchedules, scheduleId]);

  const originalLectureDate = editingLecture?.rescheduleHistory?.[0]?.fromDate ?? editingLecture?.scheduledDate;
  const originalLectureDay = originalLectureDate ? weekdayNames[new Date(originalLectureDate).getUTCDay()] : "";
  const originalSchedule =
    list(lectureScheduleState.data).find((s: any) => s._id === editingLecture?.schedule) ??
    list(lectureScheduleState.data).find((s: any) => s.dayOfWeek === originalLectureDay);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await post("/lectures", { classGroupId: groupId, scheduleId, topic, date });
      setTopic(""); setDate(""); setGroupId("");
      c.flash("Lecture created and meeting link generated");
      c.reload();
    } catch (err) {
      c.flash(err instanceof Error ? err.message : "Could not create lecture");
    } finally {
      setSaving(false);
    }
  };
  const reschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLecture) return;
    setSaving(true);
    try {
      await post(`/lectures/${editingLecture._id}/reschedule`, { date, startTime, endTime });
      setEditingLecture(null);
      setDate(""); setStart("16:00"); setEnd("17:00");
      c.flash("Lecture rescheduled and participants notified");
      c.reload();
    } catch (err) {
      c.flash(err instanceof Error ? err.message : "Could not reschedule lecture");
    } finally {
      setSaving(false);
    }
  };
  return (
    <>
      <Panel title="Create online lecture">
        {coursesState.loading ? <p className="empty-note">Loading assigned groups…</p> : coursesState.error ? <p className="form-msg form-error">{coursesState.error}</p> :
          groups.length === 0 ? <p className="empty-note">No class groups are assigned to you.</p> : (
            <form className="inline-form admin-form admin-grid-form" onSubmit={create}>
              <label>Assigned group<select required value={groupId} onChange={(e) => setGroupId(e.target.value)}><option value="">Choose a group</option>{groups.map((g: any) => <option key={g._id} value={g._id}>{g.courseTitle} — {g.groupName}</option>)}</select></label>
              <label>Lecture topic<input required minLength={2} maxLength={200} value={topic} onChange={(e) => setTopic(e.target.value)} /></label>
              <label>Date<input required type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
              {groupId && date && (scheduleState.loading ? <p className="empty-note">Checking official schedule…</p> : scheduleState.error ? <p className="form-msg form-error">{scheduleState.error}</p> :
                applicableSchedules.length > 1 ? (
                  <label>Official schedule slot<select required value={scheduleId} onChange={(e) => setScheduleId(e.target.value)}><option value="">Choose slot</option>{applicableSchedules.map((s: any) => <option key={s._id} value={s._id}>{s.startTime}–{s.endTime}</option>)}</select></label>
                ) : applicableSchedule ? (
                  <p className="empty-note">Official schedule: {applicableSchedule.dayOfWeek}, {applicableSchedule.startTime}–{applicableSchedule.endTime} • {applicableSchedule.semester}</p>
                ) : (
                  <p className="form-msg form-error" role="alert">No official schedule applies to this date and semester.</p>
                ))}
              <div className="admin-form-actions"><Button type="submit" disabled={!groupId || !topic.trim() || !date || !applicableSchedule || scheduleState.loading || saving}>{saving ? "Creating…" : "Create lecture"}</Button></div>
            </form>
          )}
      </Panel>
      <Panel title="My lectures">
        {lecturesState.loading ? <p className="empty-note">Loading lectures…</p> : lecturesState.error ? <p className="form-msg form-error">{lecturesState.error}</p> :
          <RowList
            rows={(lecturesState.data?.items ?? []).map((item: any) => ({
              key: item._id,
              lead: hhmm(item.startsAt),
              title: item.topic,
              sub: `${fmtDate(item.startsAt)} • ${item.classGroup?.course?.title ?? item.classGroup?.groupName ?? ""}`,
              badge: item.status,
              actions: [
                { label: "Details", run: () => c.openLectureDetails(item._id) },
                ...(item.joinAvailable ? [{ label: "Join", run: () => joinLecture(item._id) }] : []),
                ...(!["CANCELED", "COMPLETED"].includes(item.status) ? [{
                  label: "Reschedule",
                  run: () => {
                    setEditingLecture(item);
                    setDate(item.scheduledDate ? new Date(item.scheduledDate).toISOString().slice(0, 10) : "");
                    setStart(item.startTime ?? "16:00");
                    setEnd(item.endTime ?? "17:00");
                  },
                }] : []),
                ...(!["CANCELED", "COMPLETED"].includes(item.status) ? [{
                  label: "Cancel",
                  run: async () => {
                    if (!confirm(`Cancel "${item.topic}"?`)) return;
                    await post(`/lectures/${item._id}/cancel`, {});
                    c.flash("Lecture canceled");
                    c.reload();
                  },
                }] : []),
              ],
            }))}
            empty="No lectures have been created."
            flash={c.flash}
            reload={c.reload}
          />}
      </Panel>
      {editingLecture && (
        <Panel title={`Exceptional reschedule: ${editingLecture.topic}`}>
          <p className="empty-note">Original schedule: {originalSchedule ? `${originalSchedule.dayOfWeek}, ${originalSchedule.startTime}–${originalSchedule.endTime}` : "None"}</p>
          <form className="inline-form admin-form admin-grid-form" onSubmit={reschedule}>
            <label>Date<input required type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
            <label>Start time<input required type="time" value={startTime} onChange={(e) => setStart(e.target.value)} /></label>
            <label>End time<input required type="time" value={endTime} onChange={(e) => setEnd(e.target.value)} /></label>
            <div className="admin-form-actions"><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save reschedule"}</Button><Button variant="ghost" onClick={() => setEditingLecture(null)}>Cancel</Button></div>
          </form>
        </Panel>
      )}
    </>
  );
}
