import { useEffect, useState } from "react";
import { api, get } from "../../api";
import { useI18n } from "../../i18n";
import { AdminPager, Button, Icon, Panel, fmtFileSize, idOf, list, openMaterial, useLoad, type Ctx } from "../ui";

const ACCEPTED_EXT = ".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.jpg,.jpeg,.png,.webp,.mp3,.m4a,.wav,.ogg,.mp4,.webm";

function fileBadge(fileType?: string, fileName?: string) {
  const src = `${fileType ?? ""} ${fileName ?? ""}`.toLowerCase();
  if (src.includes("pdf")) return { label: "PDF", cls: "pdf" };
  if (src.includes("audio") || /\.(mp3|m4a|wav|ogg)$/.test(src)) return { label: "AUDIO", cls: "audio" };
  if (src.includes("video") || /\.(mp4|webm)$/.test(src)) return { label: "VIDEO", cls: "video" };
  if (src.includes("image") || /\.(jpg|jpeg|png|webp)$/.test(src)) return { label: "IMG", cls: "img" };
  if (src.includes("link") || src.includes("url")) return { label: "LINK", cls: "link" };
  return { label: "FILE", cls: "doc" };
}

export function MaterialsManagementPanel({ c, tick }: { c: Ctx; tick: number }) {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [courseFilter, setCourseFilter] = useState("ALL");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<any>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");

  const [courseId, setCourseId] = useState("");
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadDescription, setUploadDescription] = useState("");
  const [mode, setMode] = useState<"file" | "link">("file");
  const [linkUrl, setLinkUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);

  const state = useLoad(async () => {
    const courseData = await get("/courses", { limit: 100 });
    const courses: any[] = list(courseData);
    const materialLists = await Promise.all(
      courses.map(async (course) => ({
        courseId: course._id,
        courseTitle: course.title,
        materials: list(await get(`/materials/course/${course._id}`)),
      })),
    );
    return {
      courses,
      materials: materialLists.flatMap(({ courseId: cid, courseTitle, materials }) =>
        materials.map((m: any) => ({ ...m, courseId: cid, courseTitle })),
      ),
    };
  }, [tick]);

  const courses: any[] = state.data?.courses ?? [];
  const all: any[] = state.data?.materials ?? [];

  useEffect(() => {
    if (courses.length && !courses.some((course) => course._id === courseId)) setCourseId(courses[0]._id);
  }, [courses, courseId]);

  const isAdmin = c.user.role === "ADMIN";
  const matching = all.filter((m) => {
    if (courseFilter !== "ALL" && m.courseId !== courseFilter) return false;
    return `${m.title ?? ""} ${m.description ?? ""} ${m.courseTitle ?? ""} ${m.fileType ?? ""}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());
  });
  const shown = matching.slice((page - 1) * 12, page * 12);

  const beginEdit = (m: any) => {
    setEditing(m);
    setEditTitle(m.title ?? "");
    setEditDescription(m.description ?? "");
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api("PATCH", `/materials/${editing._id}`, { title: editTitle.trim(), description: editDescription.trim() });
      setEditing(null);
      c.flash("Material updated");
      c.reload();
    } catch (err) {
      c.flash(err instanceof Error ? err.message : "Could not update material");
    }
  };

  const upload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseId) return c.flash("Choose a course first");
    if (mode === "file" && !file) return c.flash("Choose a file to upload");
    if (mode === "link" && !linkUrl.trim()) return c.flash("Enter a material link");
    setUploading(true);
    try {
      const body = new FormData();
      body.append("title", uploadTitle.trim());
      if (uploadDescription.trim()) body.append("description", uploadDescription.trim());
      if (mode === "file" && file) body.append("file", file);
      else body.append("linkUrl", linkUrl.trim());
      await api("POST", `/materials/course/${courseId}`, body);
      setUploadTitle("");
      setUploadDescription("");
      setLinkUrl("");
      setFile(null);
      setFileInputKey((k) => k + 1);
      c.flash("Course material published");
      c.reload();
    } catch (err) {
      c.flash(err instanceof Error ? err.message : "Could not upload material");
    } finally {
      setUploading(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLLabelElement>) => {
    e.preventDefault();
    setDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) {
      setMode("file");
      setFile(dropped);
      setLinkUrl("");
    }
  };

  return (
    <>
      <section className="panel mat-composer">
        <div className="mat-composer-head">
          <div className="mat-composer-icon"><Icon name="upload" size={20} /></div>
          <div>
            <h3>{t("mat.uploadTitle")}</h3>
            <p>{t("mat.uploadSub")}</p>
          </div>
        </div>

        <form className="mat-form" onSubmit={upload}>
          <div className="field-row">
            <label>
              {t("mat.course")}
              <select required value={courseId} onChange={(e) => setCourseId(e.target.value)}>
                <option value="">{t("mat.chooseCourse")}</option>
                {courses.map((course) => (
                  <option key={course._id} value={course._id}>{course.title}</option>
                ))}
              </select>
            </label>
            <label>
              {t("mat.resourceTitle")}
              <input
                required
                minLength={2}
                maxLength={200}
                value={uploadTitle}
                onChange={(e) => setUploadTitle(e.target.value)}
                placeholder={t("mat.resourceTitlePh")}
              />
            </label>
          </div>

          <label>
            {t("mat.description")} <small className="opt-muted">{t("auth.optional")}</small>
            <textarea
              rows={2}
              maxLength={2000}
              value={uploadDescription}
              onChange={(e) => setUploadDescription(e.target.value)}
              placeholder={t("mat.descriptionPh")}
            />
          </label>

          <div className="seg-tabs" role="tablist">
            <button type="button" role="tab" aria-selected={mode === "file"} className={mode === "file" ? "active" : ""} onClick={() => setMode("file")}>
              <Icon name="upload" size={14} /> {t("mat.modeFile")}
            </button>
            <button type="button" role="tab" aria-selected={mode === "link"} className={mode === "link" ? "active" : ""} onClick={() => setMode("link")}>
              <Icon name="link" size={14} /> {t("mat.modeLink")}
            </button>
          </div>

          {mode === "file" ? (
            <label
              className={`dropzone ${dragging ? "dragging" : ""} ${file ? "has-file" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
            >
              <input
                key={fileInputKey}
                type="file"
                accept={ACCEPTED_EXT}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              {file ? (
                <div className="dropzone-selected">
                  <span className={`mat-badge ${fileBadge(file.type, file.name).cls}`}>{fileBadge(file.type, file.name).label}</span>
                  <div>
                    <b>{file.name}</b>
                    <small>{fmtFileSize(file.size)}</small>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost row-btn"
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); setFile(null); setFileInputKey((k) => k + 1); }}
                  >
                    {t("mat.removeFile")}
                  </button>
                </div>
              ) : (
                <>
                  <span className="dropzone-icon"><Icon name="upload" size={22} /></span>
                  <b>{t("mat.dropTitle")}</b>
                  <small>{t("mat.dropHint")}</small>
                </>
              )}
            </label>
          ) : (
            <label>
              {t("mat.linkLabel")}
              <input type="url" required maxLength={2000} value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} placeholder={t("mat.linkPh")} />
            </label>
          )}

          <div className="mat-submit-row">
            <Button type="submit" disabled={uploading || !courses.length}>
              <Icon name="upload" size={15} /> {uploading ? t("mat.uploading") : t("mat.uploadBtn")}
            </Button>
          </div>
        </form>
      </section>

      <Panel title={`${t("mat.title")} (${matching.length})`}>
        <div className="admin-toolbar">
          <input
            aria-label={t("mat.searchPh")}
            placeholder={t("mat.searchPh")}
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          {courses.length > 1 && (
            <select value={courseFilter} onChange={(e) => { setCourseFilter(e.target.value); setPage(1); }}>
              <option value="ALL">{t("mat.allCourses")}</option>
              {courses.map((course) => (
                <option key={course._id} value={course._id}>{course.title}</option>
              ))}
            </select>
          )}
        </div>

        {state.loading ? (
          <p className="empty-note">{t("nav.loading")}</p>
        ) : state.error ? (
          <p className="form-msg form-error">{state.error}</p>
        ) : shown.length === 0 ? (
          <p className="empty-note">{t("mat.empty")}</p>
        ) : (
          <>
            <div className="mat-grid">
              {shown.map((m) => {
                const canManage = isAdmin || idOf(m.uploadedBy) === idOf(c.user);
                const badge = fileBadge(m.fileType, m.fileName ?? m.fileUrl);
                return (
                  <article className="mat-card" key={m._id}>
                    <div className="mat-card-top">
                      <span className={`mat-badge ${badge.cls}`}>{badge.label}</span>
                      <span className="mat-course-tag">{m.courseTitle}</span>
                    </div>
                    <h4>{m.title}</h4>
                    {m.description && <p className="mat-desc">{m.description}</p>}
                    <small className="mat-meta">
                      {m.fileName ?? m.fileUrl ?? ""}
                      {m.fileSize ? ` • ${fmtFileSize(m.fileSize)}` : ""}
                    </small>
                    <div className="mat-actions">
                      <button className="btn btn-primary row-btn" onClick={() => openMaterial(m._id).catch((err) => c.flash(err.message))}>
                        {t("mat.open")}
                      </button>
                      {canManage && (
                        <button className="btn btn-ghost row-btn" onClick={() => beginEdit(m)}>{t("mat.edit")}</button>
                      )}
                      {canManage && (
                        <button
                          className="btn btn-ghost row-btn danger-text"
                          onClick={async () => {
                            if (!confirm(`Delete material "${m.title}"?`)) return;
                            try {
                              await api("DELETE", `/materials/${m._id}`);
                              c.flash("Material deleted");
                              c.reload();
                            } catch (err) {
                              c.flash(err instanceof Error ? err.message : "Delete failed");
                            }
                          }}
                        >
                          {t("mat.delete")}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
            {matching.length > 12 && (
              <AdminPager page={page} pages={Math.max(1, Math.ceil(matching.length / 12))} onChange={setPage} />
            )}
          </>
        )}
      </Panel>

      {editing && (
        <div className="modal-backdrop" onClick={() => setEditing(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{t("mat.editTitle")}</h3>
            <form className="inline-form admin-form" onSubmit={saveEdit}>
              <label>{t("mat.resourceTitle")}<input required minLength={2} maxLength={200} value={editTitle} onChange={(e) => setEditTitle(e.target.value)} /></label>
              <label>{t("mat.description")}<textarea maxLength={2000} value={editDescription} onChange={(e) => setEditDescription(e.target.value)} /></label>
              <div className="admin-form-actions">
                <Button type="submit">{t("mat.save")}</Button>
                <Button variant="ghost" onClick={() => setEditing(null)}>{t("mat.cancel")}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
