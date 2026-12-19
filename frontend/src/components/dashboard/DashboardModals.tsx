import { useEffect, useState } from "react";
import { api, get, post } from "../../api";
import { Button, idOf, joinLecture, joinWindowMessage, lectureDetails, list, fmtDate, useLoad, type Ctx, type EvaluationTarget } from "../ui";

export function SheikhCreateEvaluationModal({ target, onClose, c }: { target: EvaluationTarget; onClose: () => void; c: Ctx }) {
  const [form, setForm] = useState({ title: "Class evaluation", evaluationType: "RECITATION", score: "", maxScore: "100", feedback: "" });
  const [saving, setSaving] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await post("/academic/evaluations", {
        studentId: target.studentId,
        courseId: target.courseId,
        title: form.title.trim() || undefined,
        evaluationType: form.evaluationType,
        score: Number(form.score),
        maxScore: Number(form.maxScore),
        feedback: form.feedback.trim() || undefined,
      });
      c.flash("Evaluation saved; parents were notified");
      c.reload();
      onClose();
    } catch (err) {
      c.flash(err instanceof Error ? err.message : "Could not save evaluation");
    } finally {
      setSaving(false);
    }
  };
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="panel-title"><h3>New evaluation — {target.studentName}</h3><button onClick={onClose}>Close</button></div>
        <p className="empty-note">{target.courseTitle}</p>
        <form className="inline-form admin-form" onSubmit={save}>
          <label>Title<input maxLength={150} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
          <label>Type<select value={form.evaluationType} onChange={(e) => setForm({ ...form, evaluationType: e.target.value })}>{["RECITATION", "MEMORIZATION", "TAJWEED", "QUIZ", "EXAM", "ASSIGNMENT"].map((type) => <option key={type}>{type}</option>)}</select></label>
          <div className="field-row">
            <label>Score<input required type="number" min={0} max={Number(form.maxScore)} step="any" value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} /></label>
            <label>Maximum score<input required type="number" min={1} step="any" value={form.maxScore} onChange={(e) => setForm({ ...form, maxScore: e.target.value })} /></label>
          </div>
          <label>Feedback<textarea maxLength={2000} value={form.feedback} onChange={(e) => setForm({ ...form, feedback: e.target.value })} /></label>
          <div className="admin-form-actions"><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save evaluation"}</Button><Button variant="ghost" onClick={onClose}>Cancel</Button></div>
        </form>
      </div>
    </div>
  );
}

export function SheikhEvaluationModal({ target, onClose, c }: { target: EvaluationTarget; onClose: () => void; c: Ctx }) {
  const state = useLoad(() => get("/academic/evaluations", { studentId: target.studentId, courseId: target.courseId, limit: 100 }), [target.studentId, target.courseId]);
  const evaluations: any[] = list(state.data).filter((ev: any) => idOf(ev.sheikh) === idOf(c.user));
  const [selectedId, setSelectedId] = useState("");
  const [form, setForm] = useState({ title: "", evaluationType: "RECITATION", score: "", maxScore: "100", feedback: "" });
  useEffect(() => {
    if (evaluations.length && !evaluations.some((ev) => ev._id === selectedId)) setSelectedId(evaluations[0]._id);
    if (!evaluations.length && selectedId) setSelectedId("");
  }, [evaluations, selectedId]);
  const selected = evaluations.find((ev) => ev._id === selectedId);
  useEffect(() => {
    if (!selected) return;
    setForm({
      title: selected.title ?? "",
      evaluationType: selected.evaluationType ?? "RECITATION",
      score: String(selected.score ?? ""),
      maxScore: String(selected.maxScore ?? 100),
      feedback: selected.feedback ?? "",
    });
  }, [selectedId, state.data]);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedId) return;
    try {
      await api("PATCH", `/academic/evaluations/${selectedId}`, {
        title: form.title.trim() || undefined,
        evaluationType: form.evaluationType,
        score: Number(form.score),
        maxScore: Number(form.maxScore),
        feedback: form.feedback.trim(),
      });
      c.flash("Evaluation updated");
      c.reload();
      onClose();
    } catch (err) {
      c.flash(err instanceof Error ? err.message : "Could not update evaluation");
    }
  };
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="panel-title"><h3>Edit evaluation — {target.studentName}</h3><button onClick={onClose}>Close</button></div>
        <p className="empty-note">{target.courseTitle}</p>
        {state.loading ? <p className="empty-note">Loading evaluations…</p> : state.error ? <p className="form-error">{state.error}</p> :
          evaluations.length === 0 ? <p className="empty-note">No evaluations recorded by you are available to edit.</p> : (
            <form className="inline-form admin-form" onSubmit={save}>
              <label>Evaluation<select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>{evaluations.map((ev) => <option key={ev._id} value={ev._id}>{ev.title || ev.evaluationType} — {ev.score}/{ev.maxScore ?? 100} • {fmtDate(ev.evaluationDate)}</option>)}</select></label>
              <label>Title<input maxLength={150} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></label>
              <label>Type<select value={form.evaluationType} onChange={(e) => setForm({ ...form, evaluationType: e.target.value })}>{["RECITATION", "MEMORIZATION", "TAJWEED", "QUIZ", "EXAM", "ASSIGNMENT"].map((type) => <option key={type}>{type}</option>)}</select></label>
              <div className="field-row">
                <label>Score<input required type="number" min={0} step="any" value={form.score} onChange={(e) => setForm({ ...form, score: e.target.value })} /></label>
                <label>Maximum score<input required type="number" min={1} step="any" value={form.maxScore} onChange={(e) => setForm({ ...form, maxScore: e.target.value })} /></label>
              </div>
              <label>Feedback<textarea maxLength={2000} value={form.feedback} onChange={(e) => setForm({ ...form, feedback: e.target.value })} /></label>
              <div className="admin-form-actions"><Button type="submit">Save evaluation</Button><Button variant="ghost" onClick={onClose}>Cancel</Button></div>
            </form>
          )}
      </div>
    </div>
  );
}

export function AttendanceModal({ lectureId, onClose, flash }: { lectureId: string; onClose: () => void; flash: (m: string) => void }) {
  const s = useLoad(() => get(`/lectures/${lectureId}/attendance`), [lectureId]);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [remarks, setRemarks] = useState<Record<string, string>>({});
  const students: any[] = s.data?.students ?? [];
  const save = async () => {
    const entries = students.map((x) => {
      const id = idOf(x.student);
      const entry: Record<string, string> = { studentId: id, status: marks[id] ?? x.attendance?.status ?? "PRESENT" };
      if (remarks[id] !== undefined) entry.remarks = remarks[id].trim();
      return entry;
    });
    try {
      await api("PUT", `/lectures/${lectureId}/attendance`, { entries });
      flash("Attendance saved; parents of absent students were notified");
      onClose();
    } catch (e) {
      flash(e instanceof Error ? e.message : "Failed");
    }
  };
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="panel-title"><h3>Record attendance{s.data?.lecture ? ` — ${s.data.lecture.topic}` : ""}</h3><button onClick={onClose}>Close</button></div>
        {s.loading ? <p className="empty-note">Loading…</p> : s.error ? <p className="form-error">{s.error}</p> : students.length === 0 ? <p className="empty-note">No students enrolled.</p> :
          students.map((x) => {
            const id = idOf(x.student);
            return (
              <div className="schedule-item" key={id}>
                <div>
                  <h4>{x.student.fullName}</h4>
                  <input aria-label={`Remarks for ${x.student.fullName}`} placeholder="Remarks (optional)" maxLength={500} value={remarks[id] ?? x.attendance?.remarks ?? ""} onChange={(e) => setRemarks({ ...remarks, [id]: e.target.value })} />
                </div>
                <select value={marks[id] ?? x.attendance?.status ?? "PRESENT"} onChange={(e) => setMarks({ ...marks, [id]: e.target.value })}>
                  {["PRESENT", "ABSENT", "LATE", "EXCUSED"].map((o) => <option key={o}>{o}</option>)}
                </select>
              </div>
            );
          })}
        <Button onClick={save}>Save attendance</Button>
      </div>
    </div>
  );
}

export function LectureDetailsModal({ lectureId, onClose, flash }: { lectureId: string; onClose: () => void; flash: (m: string) => void }) {
  const state = useLoad(() => get(`/lectures/${lectureId}`), [lectureId]);
  const lecture = state.data;
  const canJoin = lecture?.joinAvailable === true;
  const showJoinWindow = lecture && !canJoin && ["SCHEDULED", "RESCHEDULED"].includes(lecture.status);
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="panel-title"><h3>{lecture?.topic ?? "Lecture details"}</h3><button onClick={onClose}>Close</button></div>
        {state.loading ? <p className="empty-note">Loading lecture details…</p> : state.error ? <p className="form-error">{state.error}</p> : lecture && (
          <>
            <p className="empty-note">{lectureDetails(lecture)}</p>
            <p style={{ marginTop: 8 }}>Status: <span className="status">{lecture.status}</span></p>
            {showJoinWindow && <p className="empty-note">{joinWindowMessage(lecture)}</p>}
            {canJoin && (
              <Button onClick={async () => { try { await joinLecture(lectureId); } catch (err) { flash(err instanceof Error ? err.message : "Could not join lecture"); } }}>
                Join lecture
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
