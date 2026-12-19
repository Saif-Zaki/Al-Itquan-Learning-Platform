import { useEffect, useState } from "react";
import { auth, branchesApi, tokenStore, type Branch, type User } from "../api";
import mascot from "../assets/al-itqan-mascot.png";
import { Button, Icon, Logo, idOf, type Route } from "../components/ui";
import { useI18n } from "../i18n";

function passwordScore(pw: string) {
  let s = 0;
  if (pw.length >= 8) s += 1;
  if (/[A-Za-z]/.test(pw) && /\d/.test(pw)) s += 1;
  if (pw.length >= 12 || /[^A-Za-z0-9]/.test(pw)) s += 1;
  return s; // 0..3
}

export function AuthPage({
  mode,
  setRoute,
  onAuthed,
  resetToken,
  setResetToken,
}: {
  mode: "login" | "register" | "forgot" | "reset";
  setRoute: (r: Route) => void;
  onAuthed: (u: User) => void;
  resetToken: string;
  setResetToken: (t: string) => void;
}) {
  const { arabic, setArabic, t } = useI18n();
  const [role, setRole] = useState<"Student" | "Sheikh" | "Parent">("Student");
  const [showPassword, setShowPassword] = useState(false);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [f, setF] = useState({
    fullName: "",
    email: "",
    password: "",
    confirm: "",
    phone: "",
    branch: "",
    level: "Beginner",
    qualification: "",
    specialization: "",
    ijazahDetails: "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [otpRequested, setOtpRequested] = useState(false);
  const [resetOtp, setResetOtp] = useState("");

  useEffect(() => {
    if (mode !== "register") return;
    branchesApi.listPublic().then((data) => setBranches(Array.isArray(data) ? data : [])).catch(() => setBranches([]));
  }, [mode]);

  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.value });

  const pwScore = passwordScore(f.password);
  const pwLabel = pwScore <= 1 ? t("auth.pwWeak") : pwScore === 2 ? t("auth.pwFair") : t("auth.pwStrong");

  const content = {
    login: [t("auth.loginTitle"), t("auth.loginSub"), t("auth.loginBtn")],
    register: [t("auth.registerTitle"), t("auth.registerSub"), t("auth.registerBtn")],
    forgot: [t("auth.forgotTitle"), t("auth.forgotSub"), t("auth.forgotBtn")],
    reset: [t("auth.resetTitle"), t("auth.resetSub"), t("auth.resetBtn")],
  }[mode];

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setBusy(true);
    try {
      if (mode === "login") {
        const r = await auth.login(f.email, f.password);
        tokenStore.set(r.token);
        onAuthed(r.user);
      } else if (mode === "register") {
        const payload: Record<string, unknown> = {
          role: role.toUpperCase(),
          fullName: f.fullName.trim(),
          email: f.email.trim(),
          password: f.password,
        };
        if (f.phone.trim()) payload.phone = f.phone.trim();
        if (f.branch) payload.branch = f.branch;
        if (role === "Student") payload.memorizationLevel = f.level.toUpperCase();
        if (role === "Sheikh") {
          payload.qualification = f.qualification.trim();
          payload.specialization = f.specialization.trim();
          if (f.ijazahDetails.trim()) payload.ijazahDetails = f.ijazahDetails.trim();
        }
        const r = await auth.register(payload);
        tokenStore.set(r.token);
        onAuthed(r.user);
      } else if (mode === "forgot" && !otpRequested) {
        const r = await auth.forgot(f.email.trim());
        setOtpRequested(true);
        if (r?.devResetCode) {
          setResetOtp(r.devResetCode);
          setInfo(`Development-only OTP (no email sent): ${r.devResetCode}`);
        } else {
          setInfo("If that email is registered, a one-time code has been sent. Enter it below to reset your password.");
        }
      } else if (mode === "forgot") {
        if (!/^\d{6}$/.test(resetOtp)) throw new Error("Enter the six-digit code from your email.");
        if (f.password !== f.confirm) throw new Error(t("auth.pwMismatch"));
        await auth.resetWithOtp(f.email.trim(), resetOtp, f.password);
        setResetOtp("");
        setOtpRequested(false);
        setInfo("Password updated. Redirecting to log in…");
        setTimeout(() => setRoute("login"), 1200);
      } else {
        if (!resetToken) throw new Error("Open the reset link from your email, or request a new one.");
        if (f.password !== f.confirm) throw new Error(t("auth.pwMismatch"));
        await auth.reset(resetToken, f.password);
        setResetToken("");
        setInfo("Password updated. Redirecting to log in…");
        setTimeout(() => setRoute("login"), 1200);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const roles: Array<{ id: "Student" | "Sheikh" | "Parent"; icon: string; title: string; desc: string }> = [
    { id: "Student", icon: "book", title: t("auth.student"), desc: t("auth.studentDesc") },
    { id: "Sheikh", icon: "award", title: t("auth.sheikh"), desc: t("auth.sheikhDesc") },
    { id: "Parent", icon: "users", title: t("auth.parent"), desc: t("auth.parentDesc") },
  ];

  return (
    <div className="auth-page">
      <div className="auth-aside">
        <Logo light />
        <div className="auth-quote">
          <span lang="ar" dir="rtl">طَلَبُ الْعِلْمِ نُورٌ</span>
          <h2>{t("auth.quoteTitle1")}<br />{t("auth.quoteTitle2")}</h2>
          <p>{t("auth.quoteBody")}</p>
        </div>
        <img src={mascot} alt="Al-Itqan guide" />
        <small>{t("auth.quoteFoot")}</small>
      </div>

      <div className="auth-main">
        <div className="auth-top-bar">
          <button className="back-inline" type="button" onClick={() => setRoute("home")}>{t("nav.backHome")}</button>
          <button className="lang" type="button" onClick={() => setArabic(!arabic)}>{arabic ? "EN" : "العربية"}</button>
        </div>

        <form className="auth-card" onSubmit={submit}>
          <span className="eyebrow">{mode === "register" ? t("auth.eyebrowRegister") : t("auth.eyebrowDefault")}</span>
          <h1>{content[0]}</h1>
          <p>{mode === "forgot" && otpRequested ? t("auth.otpSub") : content[1]}</p>

          {error && <p className="form-msg form-error" role="alert">{error}</p>}
          {info && <p className="form-msg form-ok" role="status">{info}</p>}

          {mode === "register" && (
            <>
              <div className="auth-section-label">{t("auth.role")}</div>
              <div className="role-cards" role="radiogroup" aria-label={t("auth.role")}>
                {roles.map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    role="radio"
                    aria-checked={role === r.id}
                    className={`role-card ${role === r.id ? "active" : ""}`}
                    onClick={() => setRole(r.id)}
                  >
                    <span className="role-card-icon"><Icon name={r.icon} size={18} /></span>
                    <b>{r.title}</b>
                    <small>{r.desc}</small>
                  </button>
                ))}
              </div>

              <div className="field-row">
                <label>
                  {t("auth.fullName")}
                  <input required minLength={2} maxLength={120} value={f.fullName} onChange={set("fullName")} placeholder={t("auth.fullNamePlaceholder")} />
                </label>
                <label>
                  {t("auth.phone")} <small>{t("auth.optional")}</small>
                  <input value={f.phone} onChange={set("phone")} placeholder="+20 100 000 0000" />
                </label>
              </div>
            </>
          )}

          {mode !== "reset" && (
            <label>
              {t("auth.email")}
              <input
                required
                type="email"
                value={f.email}
                onChange={set("email")}
                readOnly={mode === "forgot" && otpRequested}
                placeholder="you@example.com"
              />
            </label>
          )}

          {mode === "forgot" && otpRequested && (
            <label>
              {t("auth.otpLabel")}
              <input
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={resetOtp}
                onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="000000"
              />
            </label>
          )}

          {mode === "register" && (role === "Student" || branches.length > 0) && (
            <div className="field-row">
              {role === "Student" ? (
                <label>
                  {t("auth.level")}
                  <select value={f.level} onChange={set("level")}>
                    <option value="Beginner">{t("auth.levelBeginner")}</option>
                    <option value="Intermediate">{t("auth.levelIntermediate")}</option>
                    <option value="Advanced">{t("auth.levelAdvanced")}</option>
                  </select>
                </label>
              ) : (
                <div className="field-spacer" />
              )}
              {branches.length > 0 && (
                <label>
                  {t("auth.branch")}
                  <select value={f.branch} onChange={set("branch")}>
                    <option value="">{t("auth.branchAny")}</option>
                    {branches.map((b) => (
                      <option key={idOf(b)} value={idOf(b)}>{b.name} ({b.code})</option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          )}

          {mode === "register" && role === "Sheikh" && (
            <div className="auth-subcard">
              <div className="auth-subcard-head">
                <Icon name="award" size={16} />
                <div>
                  <b>{t("auth.sheikhDetails")}</b>
                  <small>{t("auth.sheikhHint")}</small>
                </div>
              </div>
              <div className="field-row">
                <label>
                  {t("auth.qualification")}
                  <input required maxLength={200} value={f.qualification} onChange={set("qualification")} placeholder={t("auth.qualificationPlaceholder")} />
                </label>
                <label>
                  {t("auth.specialization")}
                  <input required maxLength={200} value={f.specialization} onChange={set("specialization")} placeholder={t("auth.specializationPlaceholder")} />
                </label>
              </div>
              <label>
                {t("auth.ijazah")} <small>{t("auth.optional")}</small>
                <textarea rows={2} maxLength={2000} value={f.ijazahDetails} onChange={set("ijazahDetails")} placeholder={t("auth.ijazahPlaceholder")} />
              </label>
            </div>
          )}

          {(mode === "login" || mode === "register" || mode === "reset" || (mode === "forgot" && otpRequested)) && (
            <label>
              {mode === "reset" || (mode === "forgot" && otpRequested) ? t("auth.newPassword") : t("auth.password")}
              <div className="password">
                <input
                  required
                  minLength={mode === "login" ? 1 : 8}
                  type={showPassword ? "text" : "password"}
                  value={f.password}
                  onChange={set("password")}
                  placeholder={t("auth.passwordPlaceholder")}
                />
                <button type="button" onClick={() => setShowPassword(!showPassword)}>
                  {showPassword ? t("auth.hide") : t("auth.show")}
                </button>
              </div>
              {mode !== "login" && f.password.length > 0 && (
                <div className="pw-meter">
                  <div className="pw-meter-track">
                    <i className={`s${pwScore}`} style={{ width: `${(pwScore / 3) * 100}%` }} />
                  </div>
                  <small>{pwLabel}</small>
                </div>
              )}
            </label>
          )}

          {(mode === "reset" || (mode === "forgot" && otpRequested)) && (
            <label>
              {t("auth.confirmPassword")}
              <input required type="password" value={f.confirm} onChange={set("confirm")} placeholder={t("auth.confirmPassword")} />
            </label>
          )}

          {mode === "login" && (
            <div className="form-options">
              <span />
              <button type="button" onClick={() => setRoute("forgot")}>{t("auth.forgotLink")}</button>
            </div>
          )}

          <Button type="submit" disabled={busy}>
            {busy ? t("auth.pleaseWait") : mode === "forgot" && otpRequested ? t("auth.verifyOtpBtn") : content[2]}
            <Icon name="arrow" size={16} />
          </Button>

          {mode === "login" && (
            <p className="auth-switch">
              {t("auth.newHere")} <button type="button" onClick={() => setRoute("register")}>{t("auth.createAccount")}</button>
            </p>
          )}
          {mode === "register" && (
            <>
              <p className="account-note">{t("auth.adminNote")}</p>
              <p className="auth-switch">
                {t("auth.haveAccount")} <button type="button" onClick={() => setRoute("login")}>{t("nav.login")}</button>
              </p>
            </>
          )}
          {(mode === "forgot" || mode === "reset") && (
            <p className="auth-switch">
              <button type="button" onClick={() => setRoute("login")}>{t("auth.returnLogin")}</button>
            </p>
          )}
          {mode === "forgot" && otpRequested && (
            <p className="auth-switch">
              <button type="button" onClick={() => { setOtpRequested(false); setResetOtp(""); setInfo(""); }}>
                {t("auth.changeEmail")}
              </button>
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
