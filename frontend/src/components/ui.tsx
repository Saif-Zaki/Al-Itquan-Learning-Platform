import { useEffect, useState } from "react";
import { post, shortName, tokenStore } from "../api";
import { useI18n } from "../i18n";

export type Route = "home" | "login" | "register" | "forgot" | "reset" | "quran" | "dashboard";
export type Row = {
  key: string;
  title: string;
  sub?: string;
  badge?: string;
  lead?: string;
  actions?: { label: string; run: () => Promise<void> | void }[];
};
export type EvaluationTarget = {
  studentId: string;
  studentName: string;
  courseId: string;
  courseTitle: string;
};
export type Ctx = {
  user: any;
  child?: any;
  reload: () => void;
  flash: (m: string) => void;
  openAttendance: (lectureId: string) => void;
  openLectureDetails: (lectureId: string) => void;
  openRevisionProgress: () => void;
  openEvaluations: () => void;
  openEvaluationManager: (target: EvaluationTarget) => void;
  openEvaluationCreator: (target: EvaluationTarget) => void;
};

export const Icon = ({ name, size = 20 }: { name: string; size?: number }) => {
  const paths: Record<string, React.ReactNode> = {
    home: <><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10M9 20v-6h6v6" /></>,
    book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5z" /><path d="M4 6.5v13M8 8h8M8 12h6" /></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    chart: <><path d="M3 3v18h18" /><path d="m7 16 4-5 4 3 5-7" /></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></>,
    play: <><circle cx="12" cy="12" r="10" /><path d="m10 8 6 4-6 4z" /></>,
    pause: <><circle cx="12" cy="12" r="10" /><path d="M10 9v6M14 9v6" /></>,
    stop: <><circle cx="12" cy="12" r="10" /><rect x="9" y="9" width="6" height="6" /></>,
    check: <path d="m5 12 4 4L19 6" />,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6" /></>,
    search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></>,
    message: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z" /></>,
    award: <><circle cx="12" cy="8" r="6" /><path d="m8 13-2 9 6-3 6 3-2-9" /></>,
    settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1v.1h-4V21a1.7 1.7 0 0 0-1-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1-.4h-.1v-4H3a1.7 1.7 0 0 0 1.56-1 1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1v-.1h4V3a1.7 1.7 0 0 0 1 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.14.36.35.7.6 1 .28.28.64.42 1 .4h.1v4H21a1.7 1.7 0 0 0-1.6.6z" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    moon: <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z" />,
    bookmark: <path d="M6 3h12v18l-6-4-6 4z" />,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /></>,
    upload: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="17 8 12 3 7 8" /><line x1="12" y1="3" x2="12" y2="15" /></>,
    link: <><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></>,
    building: <><rect x="4" y="2" width="16" height="20" rx="2" /><path d="M9 22v-4h6v4M8 6h.01M16 6h.01M12 6h.01M8 10h.01M16 10h.01M12 10h.01M8 14h.01M16 14h.01M12 14h.01" /></>,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name] ?? paths.file}
    </svg>
  );
};

export function Logo({ light = false }: { light?: boolean }) {
  const { t } = useI18n();
  return (
    <button className={`logo ${light ? "logo-light" : ""}`} onClick={() => { location.hash = "home"; }} aria-label="Al-Itqan home">
      <span className="logo-mark"><span>اقْرَأْ</span></span>
      <span><b>{t("brand.name")}</b><small>{t("brand.sub")}</small></span>
    </button>
  );
}

export const Button = ({
  children,
  variant = "primary",
  onClick,
  type = "button",
  disabled = false,
}: {
  children: React.ReactNode;
  variant?: string;
  onClick?: () => void;
  type?: "button" | "submit";
  disabled?: boolean;
}) => (
  <button className={`btn btn-${variant}`} onClick={onClick} type={type} disabled={disabled}>
    {children}
  </button>
);

export function Panel({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: React.ReactNode }) {
  return (
    <section className="panel">
      <div className="panel-title">
        <h3>{title}</h3>
        {action && onAction && <button onClick={onAction}>{action} <Icon name="arrow" size={14} /></button>}
      </div>
      {children}
    </section>
  );
}

export function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true, error: undefined }));
    fn()
      .then((data) => live && setState({ data, loading: false }))
      .catch((e) => live && setState({ error: e instanceof Error ? e.message : "Failed to load", loading: false }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

export function RowList({ rows, empty, flash, reload }: { rows: Row[]; empty: string; flash: (m: string) => void; reload: () => void }) {
  const [busy, setBusy] = useState("");
  if (!rows.length) return <p className="empty-note">{empty}</p>;
  return (
    <div className="schedule-list">
      {rows.map((r, i) => (
        <div className="schedule-item" key={r.key}>
          <span className={`timeline-dot t${i % 3}`} />
          <b>{r.lead ?? "•"}</b>
          <div><h4>{r.title}</h4>{r.sub && <p>{r.sub}</p>}</div>
          {r.badge && <span className="status">{r.badge}</span>}
          {r.actions?.map((a) => (
            <button
              key={a.label}
              className="btn btn-primary row-btn"
              disabled={busy === r.key + a.label}
              onClick={async () => {
                setBusy(r.key + a.label);
                try { await a.run(); reload(); } catch (e) { flash(e instanceof Error ? e.message : "Action failed"); } finally { setBusy(""); }
              }}
            >
              {a.label}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

export function AdminPager({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  return (
    <div className="admin-pager">
      <button disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button>
      <span>Page {page} of {pages}</span>
      <button disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button>
    </div>
  );
}

export const list = (d: any): any[] => (Array.isArray(d) ? d : d?.items ?? d?.students ?? d?.history?.items ?? []);
export const fmtDate = (d?: string) => (d ? new Date(d).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");
export const hhmm = (d?: string) => (d ? new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "•");
export const nm = (u: any) => (u?.fullName ? shortName(u.fullName) : "");
export const idOf = (x: any) => x?._id ?? x?.id;
export const fmtFileSize = (bytes?: number) => {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const lectureDetails = (lecture: any) => {
  const timing = `${fmtDate(lecture.startsAt)}${lecture.endsAt ? `–${hhmm(lecture.endsAt)}` : ""}`;
  const group = [lecture.classGroup?.course?.title, lecture.classGroup?.groupName, nm(lecture.classGroup?.sheikh) || "Sheikh not assigned"].filter(Boolean).join(" • ");
  return [timing, group].filter(Boolean).join(" • ");
};

export const joinWindowMessage = (lecture: any) => {
  if (lecture.joinAvailable || !["SCHEDULED", "RESCHEDULED"].includes(lecture.status)) return "";
  if (!lecture.joinAvailableAt) return "Meeting link will be available before the lecture starts.";
  const opensAt = new Date(lecture.joinAvailableAt);
  return opensAt.getTime() > Date.now()
    ? `Meeting link opens ${fmtDate(lecture.joinAvailableAt)}.`
    : "Meeting link is not available at this time.";
};

export const joinLecture = async (id: string) => {
  const r = await post<{ meetLink: string }>(`/lectures/${id}/join`);
  window.open(r.meetLink, "_blank", "noopener");
};

export const openMaterial = async (id: string) => {
  const token = tokenStore.get();
  const res = await fetch(`${(import.meta.env.VITE_API_URL as string | undefined) ?? "/api/v1"}/materials/${id}/download`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.message ?? "Download failed");
  if ((res.headers.get("content-type") ?? "").includes("application/json")) {
    window.open((await res.json()).data.url, "_blank", "noopener");
    return;
  }
  const objectUrl = URL.createObjectURL(await res.blob());
  window.open(objectUrl, "_blank", "noopener");
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60_000);
};
