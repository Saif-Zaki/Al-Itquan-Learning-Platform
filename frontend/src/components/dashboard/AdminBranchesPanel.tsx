import { useState } from "react";
import { branchesApi, type Branch } from "../../api";
import { useI18n } from "../../i18n";
import { Button, Icon, Panel, idOf, useLoad, type Ctx } from "../ui";

const EMPTY_FORM = { name: "", code: "", address: "", phone: "", timezone: "Africa/Cairo", isActive: true };

export function AdminBranchesPanel({ c, tick }: { c: Ctx; tick: number }) {
  const { t } = useI18n();
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Branch | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const state = useLoad(() => branchesApi.list({ search: search.trim() || undefined, limit: 100 }), [search, tick]);
  const items: Branch[] = state.data?.items ?? [];

  const startCreate = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setShowForm(true);
  };

  const startEdit = (b: Branch) => {
    setEditing(b);
    setForm({
      name: b.name,
      code: b.code,
      address: b.address ?? "",
      phone: b.phone ?? "",
      timezone: b.timezone ?? "Africa/Cairo",
      isActive: b.isActive !== false,
    });
    setShowForm(true);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        name: form.name.trim(),
        code: form.code.trim().toUpperCase(),
        address: form.address.trim() || undefined,
        phone: form.phone.trim() || undefined,
        timezone: form.timezone.trim() || "Africa/Cairo",
        isActive: form.isActive,
      };
      if (editing) {
        await branchesApi.update(idOf(editing), payload);
        c.flash("Branch updated");
      } else {
        await branchesApi.create(payload);
        c.flash("Branch created");
      }
      setShowForm(false);
      setEditing(null);
      setForm(EMPTY_FORM);
      c.reload();
    } catch (err) {
      c.flash(err instanceof Error ? err.message : "Could not save branch");
    }
  };

  const toggleStatus = async (b: Branch) => {
    try {
      await branchesApi.update(idOf(b), { isActive: !b.isActive });
      c.flash(b.isActive ? "Branch deactivated" : "Branch activated");
      c.reload();
    } catch (err) {
      c.flash(err instanceof Error ? err.message : "Could not update status");
    }
  };

  const remove = async (b: Branch) => {
    if (!confirm(`Delete branch "${b.name}" (${b.code})?`)) return;
    try {
      await branchesApi.remove(idOf(b));
      c.flash("Branch deleted");
      c.reload();
    } catch (err) {
      c.flash(err instanceof Error ? err.message : "Could not delete branch");
    }
  };

  return (
    <>
      <Panel title={t("branch.title")} action={t("branch.add")} onAction={startCreate}>
        <p className="empty-note" style={{ marginTop: -8 }}>{t("branch.sub")}</p>
        <div className="admin-toolbar">
          <input placeholder={`${t("branch.name")} / ${t("branch.code")}…`} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        {state.loading ? (
          <p className="empty-note">{t("nav.loading")}</p>
        ) : state.error ? (
          <p className="form-msg form-error">{state.error}</p>
        ) : items.length === 0 ? (
          <p className="empty-note">{t("branch.none")}</p>
        ) : (
          <div className="mat-grid">
            {items.map((b) => (
              <article className="mat-card" key={idOf(b)}>
                <div className="mat-card-top">
                  <span className="branch-code"><Icon name="building" size={13} /> {b.code}</span>
                  <span className={`status ${b.isActive === false ? "inactive-pill" : ""}`}>
                    {b.isActive === false ? t("branch.inactive") : t("branch.active")}
                  </span>
                </div>
                <h4>{b.name}</h4>
                <p className="mat-desc">{[b.address, b.phone, b.timezone].filter(Boolean).join(" • ") || "—"}</p>
                <small className="mat-meta">
                  {b.usersCount ?? 0} {t("branch.users")} • {b.coursesCount ?? 0} {t("branch.courses")}
                </small>
                <div className="mat-actions">
                  <button className="btn btn-primary row-btn" onClick={() => startEdit(b)}>{t("mat.edit")}</button>
                  <button className="btn btn-ghost row-btn" onClick={() => toggleStatus(b)}>{t("branch.toggle")}</button>
                  <button className="btn btn-ghost row-btn danger-text" onClick={() => remove(b)}>{t("branch.delete")}</button>
                </div>
              </article>
            ))}
          </div>
        )}
      </Panel>

      {showForm && (
        <div className="modal-backdrop" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3>{editing ? t("branch.edit") : t("branch.add")}</h3>
            <form className="inline-form admin-form" onSubmit={submit}>
              <div className="field-row">
                <label>{t("branch.name")}<input required minLength={2} maxLength={120} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Main Campus — Cairo" /></label>
                <label>{t("branch.code")}<input required minLength={2} maxLength={20} pattern="[A-Za-z0-9-]+" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="CAI-01" /></label>
              </div>
              <label>{t("branch.address")}<input maxLength={300} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></label>
              <div className="field-row">
                <label>{t("branch.phone")}<input maxLength={30} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></label>
                <label>{t("branch.timezone")}<input maxLength={60} value={form.timezone} onChange={(e) => setForm({ ...form, timezone: e.target.value })} /></label>
              </div>
              <label className="rec-check">
                <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} />
                <span>{t("branch.active")}</span>
              </label>
              <div className="admin-form-actions">
                <Button type="submit">{editing ? t("branch.save") : t("branch.create")}</Button>
                <Button variant="ghost" onClick={() => setShowForm(false)}>{t("mat.cancel")}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
