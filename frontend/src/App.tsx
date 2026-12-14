import { useEffect, useState } from "react";
import mascot from "./assets/al-itqan-mascot.png";
import { type Role, api, auth, get, post, tokenStore, roleLabel, shortName, type User } from "./api";

type Route = "home" | "login" | "register" | "forgot" | "reset" | "quran" | "dashboard";

const Icon = ({ name, size = 20 }: { name: string; size?: number }) => {
  const paths: Record<string, React.ReactNode> = {
    home: <><path d="m3 11 9-8 9 8"/><path d="M5 10v10h14V10M9 20v-6h6v6"/></>,
    book: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V4H6.5A2.5 2.5 0 0 0 4 6.5z"/><path d="M4 6.5v13M8 8h8M8 12h6"/></>,
    calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
    users: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>,
    chart: <><path d="M3 3v18h18"/><path d="m7 16 4-5 4 3 5-7"/></>,
    bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></>,
    play: <><circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z"/></>,
    check: <path d="m5 12 4 4L19 6"/>,
    arrow: <><path d="M5 12h14M13 6l6 6-6 6"/></>,
    search: <><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></>,
    message: <><path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/></>,
    award: <><circle cx="12" cy="8" r="6"/><path d="m8 13-2 9 6-3 6 3-2-9"/></>,
    settings: <><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1v.1h-4V21a1.7 1.7 0 0 0-1-1.56 1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.6 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1-.4h-.1v-4H3a1.7 1.7 0 0 0 1.56-1 1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 9 4.6a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1v-.1h4V3a1.7 1.7 0 0 0 1 1.56 1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.4 9c.14.36.35.7.6 1 .28.28.64.42 1 .4h.1v4H21a1.7 1.7 0 0 0-1.6.6z"/></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16"/></>,
    close: <><path d="m6 6 12 12M18 6 6 18"/></>,
    moon: <path d="M21 12.8A9 9 0 1 1 11.2 3 7 7 0 0 0 21 12.8z"/>,
    bookmark: <path d="M6 3h12v18l-6-4-6 4z"/>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/></>,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
};

function Logo({ light = false }: { light?: boolean }) {
  return <button className={`logo ${light ? "logo-light" : ""}`} onClick={() => location.hash = "home"} aria-label="Al-Itqan home">
    <span className="logo-mark"><span>اقْرَأْ</span></span>
    <span><b>Al-Itqan</b><small>Quran Academy</small></span>
  </button>;
}

const Button = ({ children, variant = "primary", onClick, type = "button", disabled = false }: { children: React.ReactNode; variant?: string; onClick?: () => void; type?: "button" | "submit"; disabled?: boolean }) =>
  <button className={`btn btn-${variant}`} onClick={onClick} type={type} disabled={disabled}>{children}</button>;

function Navbar({ setRoute, arabic, setArabic }: { setRoute: (r: Route) => void; arabic: boolean; setArabic: (v: boolean) => void }) {
  const [open, setOpen] = useState(false);
  return <nav className="navbar">
    <Logo />
    <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Toggle menu"><Icon name={open ? "close" : "menu"} /></button>
    <div className={`nav-center ${open ? "open" : ""}`}>
      <button onClick={() => setRoute("home")}>Home</button>
      <a href="#features">Programs</a><a href="#how">How it works</a>
      <button onClick={() => setRoute("quran")}>Quran</button><a href="#faq">About</a>
    </div>
    <div className="nav-actions">
      <button className="lang" onClick={() => setArabic(!arabic)}>{arabic ? "EN" : "العربية"}</button>
      <button className="login-link" onClick={() => setRoute("login")}>Log in</button>
      <Button onClick={() => setRoute("register")}>Get started <Icon name="arrow" size={16}/></Button>
    </div>
  </nav>;
}

function MiniDashboard({ setRoute }: { setRoute: (r: Route) => void }) {
  return <div className="dash-preview">
    <aside>
      <Logo />
      {["home","book","calendar","chart"].map((x,i)=><span className={i===0?"active":""} key={x}><Icon name={x}/></span>)}
    </aside>
    <div className="mini-main">
      <div className="mini-top"><div><small>Assalamu alaikum,</small><strong>Omar Hassan</strong></div><div className="avatar">OH</div></div>
      <div className="mini-grid">
        <div className="progress-card">
          <span className="eyebrow">QURAN JOURNEY</span>
          <div className="progress-row"><div><h3>Surah Al-Baqarah</h3><p>Ayah 142–156</p></div><div className="ring"><b>72%</b></div></div>
          <div className="bar"><i style={{width:"72%"}} /></div>
          <button onClick={()=>setRoute("dashboard")}>Continue learning <Icon name="arrow" size={14}/></button>
        </div>
        <div className="streak"><span>✦</span><b>12</b><small>day streak</small></div>
      </div>
      <div className="session-card"><div className="date-badge"><b>24</b><small>MAY</small></div><div><span className="live-dot"/> TODAY • 6:30 PM<h4>Tajweed & Recitation</h4><p>with Sheikh Abdul Rahman</p></div><button><Icon name="play" size={17}/> Join</button></div>
    </div>
  </div>;
}

function Home({ setRoute, arabic, setArabic }: { setRoute: (r: Route) => void; arabic: boolean; setArabic: (v:boolean)=>void }) {
  const features = [
    ["book","Guided Quran Learning","Structured memorization with precise Surah and Ayah tracking."],
    ["play","Live with qualified Sheikhs","Secure online lectures, reminders, and thoughtful guidance."],
    ["chart","Progress that feels tangible","Attendance, Tajweed evaluations, milestones, and parent insights."],
  ];
  return <div className="site-page">
    <Navbar setRoute={setRoute} arabic={arabic} setArabic={setArabic}/>
    <main>
      <section className="hero">
        <div className="hero-copy">
          <div className="pill"><span>✦</span> Learn • Recite • Flourish</div>
          <h1>Grow with the Quran.<br/><em>One ayah at a time.</em></h1>
          <p>Personalized Quran learning, trusted teachers, and meaningful progress — all brought together for your family.</p>
          <div className="hero-buttons"><Button onClick={()=>setRoute("register")}>Begin your journey <Icon name="arrow" size={17}/></Button><Button variant="ghost" onClick={()=>setRoute("quran")}><Icon name="play" size={17}/> Explore the Quran</Button></div>
          <div className="trust"><div className="avatar-stack"><i>AM</i><i>YS</i><i>MK</i></div><span><b>4.9</b> <span className="stars">★★★★★</span><small>Trusted by 2,400+ learners</small></span></div>
        </div>
        <div className="hero-art">
          <div className="arch-frame"><img src={mascot} alt="Friendly Al-Itqan Quran learning guide"/></div>
          <div className="floating-note note-one"><span className="note-icon"><Icon name="award"/></span><div><b>Milestone unlocked!</b><small>Juz 2 completed</small></div></div>
          <div className="floating-note note-two"><span className="note-icon"><Icon name="check"/></span><div><b>Excellent recitation</b><small>Tajweed score • 92%</small></div></div>
        </div>
      </section>
      <div className="brand-strip"><span>Learn with clarity</span><i/> <span>Grow with consistency</span><i/> <span>Connect with the Quran</span></div>

      <section className="preview-section">
        <div className="section-head"><span className="eyebrow">A CALMER WAY TO LEARN</span><h2>Everything you need,<br/>beautifully connected.</h2><p>From the first lesson to every meaningful milestone, Al-Itqan keeps your learning journey clear and encouraging.</p></div>
        <MiniDashboard setRoute={setRoute}/>
      </section>

      <section className="features" id="features">
        {features.map(([icon,title,desc],i)=><article key={title} className="feature-card"><span className={`feature-num n${i}`}>0{i+1}</span><div className="feature-icon"><Icon name={icon}/></div><h3>{title}</h3><p>{desc}</p><a>Discover more <Icon name="arrow" size={15}/></a></article>)}
      </section>

      <section className="how" id="how">
        <div className="how-art"><div className="pattern-window"><img src={mascot} alt="Al-Itqan guide reading the Quran"/></div><div className="verse-card"><span>وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا</span><small>“And recite the Quran with measured recitation.”</small><b>— Al-Muzzammil 73:4</b></div></div>
        <div className="how-copy"><span className="eyebrow">HOW IT WORKS</span><h2>Your path, made simple.</h2>
          {[
            ["Create your profile","Tell us your role and current Quran study level."],
            ["Learn with guidance","Join your assigned class, access materials, and meet your Sheikh."],
            ["See yourself grow","Track attendance, memorization, Tajweed, revision, and milestones."],
          ].map((x,i)=><div className="step" key={x[0]}><b>0{i+1}</b><div><h3>{x[0]}</h3><p>{x[1]}</p></div></div>)}
          <Button onClick={()=>setRoute("register")}>Start learning today <Icon name="arrow" size={16}/></Button>
        </div>
      </section>

      <section className="quran-tease">
        <div><span className="eyebrow">QURAN & TAFSIR</span><h2>Pause. Reflect.<br/>Return to the words.</h2><p>Browse every Surah, search verses, save bookmarks, and explore clear Tafsir in a focused reading experience.</p><Button variant="cream" onClick={()=>setRoute("quran")}>Open the Quran <Icon name="arrow" size={16}/></Button></div>
        <div className="quran-page"><div className="surah-title"><span>٢</span><div><b>Al-Baqarah</b><small>The Cow • Madinah</small></div><Icon name="bookmark"/></div><p className="arabic">ذَٰلِكَ الْكِتَابُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًى لِّلْمُتَّقِينَ</p><p>This is the Book about which there is no doubt, a guidance for those conscious of Allah.</p><div className="audio-line"><button><Icon name="play" size={16}/></button><i/><small>00:18 / 00:42</small></div></div>
      </section>

      <section className="stats"><div><b>114</b><span>Surahs to explore</span></div><div><b>6,236</b><span>Ayahs to cherish</span></div><div><b>4</b><span>Connected roles</span></div><div><b>1</b><span>Purposeful journey</span></div></section>

      <section className="faq" id="faq"><div><span className="eyebrow">QUESTIONS, ANSWERED</span><h2>Begin with confidence.</h2><p>Everything you need to know before beginning your journey with Al-Itqan.</p></div><div className="faq-list">{["Who can create an Al-Itqan account?","How are students assigned to classes?","Can parents follow more than one child?","How do online lectures work?"].map((q,i)=><details open={i===0} key={q}><summary>{q}<span>+</span></summary><p>{i===0?"Students and parents can register directly. Admin and Sheikh accounts are created securely by an administrator.":"Our platform keeps every step clear, secure, and aligned with your assigned course and class group."}</p></details>)}</div></section>

      <section className="final-cta"><div className="cta-star">✦</div><span className="eyebrow">YOUR JOURNEY AWAITS</span><h2>Let the Quran become<br/>part of your every day.</h2><p>Begin with intention. Grow with guidance. Keep every milestone close.</p><Button variant="cream" onClick={()=>setRoute("register")}>Create your account <Icon name="arrow" size={16}/></Button></section>
    </main>
    <Footer setRoute={setRoute}/>
  </div>;
}

function Footer({ setRoute }: { setRoute:(r:Route)=>void }) {
  return <footer><div><Logo light/><p>Quran learning with clarity,<br/>care, and consistency.</p></div><div><b>Platform</b><button onClick={()=>setRoute("quran")}>Quran & Tafsir</button><button onClick={()=>setRoute("login")}>Log in</button><button onClick={()=>setRoute("register")}>Create account</button></div><div><b>Learning</b><a>Courses</a><a>Live lectures</a><a>Progress tracking</a></div><div><b>Contact</b><a>support@alitqan.academy</a><a>+20 100 234 5678</a></div><div className="footer-bottom"><span>© 2025 Al-Itqan Academy</span><span>Built with purpose • إتقان</span></div></footer>;
}

function AuthPage({ mode, setRoute, onAuthed, resetToken, setResetToken }: { mode: "login"|"register"|"forgot"|"reset"; setRoute:(r:Route)=>void; onAuthed:(u:User)=>void; resetToken:string; setResetToken:(t:string)=>void }) {
  const [role, setRole] = useState<"Student"|"Parent">("Student");
  const [showPassword, setShowPassword] = useState(false);
  const [f, setF] = useState({ fullName: "", email: "", password: "", confirm: "", phone: "", level: "Beginner" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement|HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });
  const content = {
    login:["Welcome back","Continue your journey with the Quran.","Log in"],
    register:["Begin your journey","Create a space for purposeful learning.","Create my account"],
    forgot:["Reset your password","We’ll send a secure reset link to your email.","Send reset link"],
    reset:["Create new password","Choose a strong password you haven’t used before.","Update password"],
  }[mode];
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError(""); setInfo(""); setBusy(true);
    try {
      if (mode === "login") {
        const r = await auth.login(f.email, f.password); tokenStore.set(r.token); onAuthed(r.user);
      } else if (mode === "register") {
        const payload: Record<string, unknown> = { role: role.toUpperCase(), fullName: f.fullName, email: f.email, password: f.password };
        if (f.phone.trim()) payload.phone = f.phone.trim();
        if (role === "Student") payload.memorizationLevel = f.level.toUpperCase();
        const r = await auth.register(payload); tokenStore.set(r.token); onAuthed(r.user);
      } else if (mode === "forgot") {
        const r = await auth.forgot(f.email);
        if (r?.devResetToken) { setResetToken(r.devResetToken); setInfo("Development mode: no mail server is configured, continuing to the reset form…"); setTimeout(() => setRoute("reset"), 900); }
        else setInfo("If that email is registered, a reset link has been sent.");
      } else {
        if (!resetToken) throw new Error("Open the reset link from your email, or request a new one.");
        if (f.password !== f.confirm) throw new Error("Passwords do not match.");
        await auth.reset(resetToken, f.password); setResetToken(""); setInfo("Password updated. Redirecting to log in…"); setTimeout(() => setRoute("login"), 1200);
      }
    } catch (err) { setError(err instanceof Error ? err.message : "Something went wrong"); } finally { setBusy(false); }
  };
  return <div className="auth-page">
    <div className="auth-aside"><Logo light/><div className="auth-quote"><span>طَلَبُ الْعِلْمِ نُورٌ</span><h2>A space to learn,<br/>reflect, and grow.</h2><p>Guided Quran learning for students and families, connected with care.</p></div><img src={mascot} alt="Your friendly Al-Itqan guide"/><small>Trusted learning • Meaningful progress</small></div>
    <div className="auth-main"><button className="back" onClick={()=>setRoute("home")}>← Back to home</button><form onSubmit={submit}><span className="eyebrow">{mode==="register"?"CREATE YOUR ACCOUNT":"AL-ITQAN ACADEMY"}</span><h1>{content[0]}</h1><p>{content[1]}</p>
      {error && <p className="form-msg form-error" role="alert">{error}</p>}{info && <p className="form-msg form-ok" role="status">{info}</p>}
      {mode==="register" && <><label>Full name<input required minLength={2} value={f.fullName} onChange={set("fullName")} placeholder="e.g. Omar Hassan"/></label><label>Account role<div className="role-select"><button type="button" className={role==="Student"?"active":""} onClick={()=>setRole("Student")}><Icon name="book"/> Student</button><button type="button" className={role==="Parent"?"active":""} onClick={()=>setRole("Parent")}><Icon name="users"/> Parent</button></div></label></>}
      {mode!=="reset" && <label>Email address<input required type="email" value={f.email} onChange={set("email")} placeholder="you@example.com"/></label>}
      {mode==="register" && <div className="field-row">{role==="Student" ? <label>Quran study level<select value={f.level} onChange={set("level")}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label> : <span/>}<label>Phone <small>(optional)</small><input value={f.phone} onChange={set("phone")} placeholder="+20 100 000 0000"/></label></div>}
      {(mode==="login" || mode==="register" || mode==="reset") && <label>{mode==="reset"?"New password":"Password"}<div className="password"><input required minLength={mode==="login"?1:8} type={showPassword?"text":"password"} value={f.password} onChange={set("password")} placeholder="At least 8 characters, with a letter and a number"/><button type="button" onClick={()=>setShowPassword(!showPassword)}>{showPassword?"Hide":"Show"}</button></div></label>}
      {mode==="reset" && <label>Confirm password<input required type="password" value={f.confirm} onChange={set("confirm")} placeholder="Repeat your password"/></label>}
      {mode==="login" && <div className="form-options"><span/><button type="button" onClick={()=>setRoute("forgot")}>Forgot password?</button></div>}
      <Button type="submit">{busy ? "Please wait…" : content[2]} <Icon name="arrow" size={16}/></Button>
      {mode==="login" && <p className="auth-switch">New to Al-Itqan? <button type="button" onClick={()=>setRoute("register")}>Create an account</button></p>}
      {mode==="register" && <><p className="account-note">Admin and Sheikh accounts are created by an administrator.</p><p className="auth-switch">Already have an account? <button type="button" onClick={()=>setRoute("login")}>Log in</button></p></>}
      {(mode==="forgot"||mode==="reset") && <p className="auth-switch"><button type="button" onClick={()=>setRoute("login")}>← Return to login</button></p>}
    </form></div>
  </div>;
}

/* ───────────────────────── Dashboard (live data) ───────────────────────── */
type Row = { key: string; title: string; sub?: string; badge?: string; lead?: string; actions?: { label: string; run: () => Promise<void> | void }[] };
type Section = { nav: string; icon: string; load?: (c: Ctx) => Promise<Row[]>; custom?: "overview" | "progress" | "studentRecords" | "revisions" | "announce" | "users" | "courses" | "materials" | "schedules" | "lectures" | "enrollments" | "settings" | "attendance" | "announcements" };
type Ctx = { user: User; child?: any; reload: () => void; flash: (m: string) => void; openAttendance: (lectureId: string) => void; openLectureDetails: (lectureId: string) => void; openRevisionProgress: () => void };

const list = (d: any): any[] => (Array.isArray(d) ? d : d?.items ?? d?.students ?? d?.history?.items ?? []);
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");
const hhmm = (d?: string) => (d ? new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "•");
const nm = (u: any) => (u?.fullName ? shortName(u.fullName) : "");
const idOf = (x: any) => x?._id ?? x?.id;
const lectureDetails = (lecture: any) => {
  const timing = `${fmtDate(lecture.startsAt)}${lecture.endsAt ? `–${hhmm(lecture.endsAt)}` : ""}`;
  const group = [lecture.classGroup?.course?.title, lecture.classGroup?.groupName, nm(lecture.classGroup?.sheikh) || "Sheikh not assigned"].filter(Boolean).join(" • ");
  return [timing, group].filter(Boolean).join(" • ");
};
const joinWindowMessage = (lecture: any) => {
  if (lecture.joinAvailable || !["SCHEDULED", "RESCHEDULED"].includes(lecture.status)) return "";
  if (!lecture.joinAvailableAt) return "Meeting link will be available before the lecture starts.";
  const opensAt = new Date(lecture.joinAvailableAt);
  return opensAt.getTime() > Date.now()
    ? `Meeting link opens ${fmtDate(lecture.joinAvailableAt)}.`
    : "Meeting link is not available at this time.";
};

const joinLecture = async (id: string) => {
  const r = await post<{ meetLink: string }>(`/lectures/${id}/join`);
  window.open(r.meetLink, "_blank", "noopener");
};
const openMaterial = async (id: string) => {
  const token = tokenStore.get();
  const res = await fetch(`${(import.meta.env.VITE_API_URL as string | undefined) ?? "/api/v1"}/materials/${id}/download`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) throw new Error((await res.json().catch(() => null))?.message ?? "Download failed");
  if ((res.headers.get("content-type") ?? "").includes("application/json")) { window.open((await res.json()).data.url, "_blank", "noopener"); return; }
  window.open(URL.createObjectURL(await res.blob()), "_blank");
};

const lectureRows = (c: Ctx, items: any[]): Row[] => items.map((l) => ({
  key: l._id, lead: hhmm(l.startsAt), title: l.topic,
  sub: [lectureDetails(l), c.user.role === "STUDENT" ? joinWindowMessage(l) : ""].filter(Boolean).join(" • "),
  badge: l.status,
  actions: [
    ...(c.user.role === "STUDENT" ? [{ label: "Details", run: () => c.openLectureDetails(l._id) }] : []),
    ...(l.joinAvailable ? [{ label: "Join", run: () => joinLecture(l._id) }] : []),
    ...(c.user.role === "SHEIKH" ? [{ label: "Attendance", run: () => c.openAttendance(l._id) }] : []),
  ],
}));
const scheduleRows = (items: any[]): Row[] => items.map((s) => ({ key: s._id, lead: s.startTime, title: s.course?.title ?? "Class", sub: `${s.dayOfWeek} ${s.startTime}–${s.endTime} • ${s.classGroup?.groupName ?? ""} • ${nm(s.sheikh) || "Sheikh not assigned"}`, badge: s.semester }));
const courseRows = (items: any[]): Row[] => items.map((c) => {
  const sheikh = c.myGroup
    ? nm(c.myGroup.sheikh) || "Sheikh not assigned"
    : c.assignedSheikhs?.map(nm).filter(Boolean).join(", ");
  return {
    key: c._id, lead: "✦", title: c.title,
    sub: [c.semester, c.myGroup?.groupName, c.groups?.map((g: any) => `${g.groupName} ${g.currentEnrolled}/${g.maxStudents}`).join(", "), sheikh].filter(Boolean).join(" • "),
    badge: c.category?.replace(/_/g, " "),
  };
});
const notifRows = (items: any[], openLectureDetails?: (lectureId: string) => void, openRevisionProgress?: () => void): Row[] => items.map((n) => {
  const message = n.relatedModel === "OnlineLecture"
    ? n.message.replace(/https?:\/\/\S+/gi, "Open lecture details to join when the link is available.")
    : n.message;
  return {
    key: n._id,
    lead: n.isRead ? "•" : "●",
    title: n.title,
    sub: `${message} — ${fmtDate(n.sentAt ?? n.createdAt)}`,
    badge: n.type,
    actions: [
      ...(n.relatedModel === "OnlineLecture" && n.relatedId && openLectureDetails
        ? [{ label: "View lecture", run: () => openLectureDetails(n.relatedId) }]
        : []),
      ...(n.relatedModel === "RevisionRecord" && openRevisionProgress
        ? [{ label: "View revision progress", run: openRevisionProgress }]
        : []),
      ...(!n.isRead ? [{ label: "Mark read", run: async () => { await api("PATCH", `/notifications/${n._id}/read`, {}); } }] : []),
    ],
  };
});
const annRows = (items: any[]): Row[] => items.map((a) => ({ key: a._id, lead: "📢", title: a.title, sub: `${a.content} — ${fmtDate(a.publishedAt ?? a.createdAt)}`, badge: a.targetAudience }));
const upcoming = (c: Ctx) => get("/lectures", { upcoming: true, limit: 8 }).then((d) => lectureRows(c, list(d)));
const sid = (c: Ctx) => (c.user.role === "PARENT" ? idOf(c.child) : idOf(c.user));

const sections: Record<Role, Section[]> = {
  Student: [
    { nav: "Overview", icon: "home", custom: "overview" },
    { nav: "My courses", icon: "book", load: () => get("/courses").then((d) => courseRows(list(d))) },
    { nav: "Schedule", icon: "calendar", load: () => get("/schedules").then((d) => scheduleRows(list(d))) },
    { nav: "Course materials", icon: "file", custom: "materials" },
    { nav: "Lectures", icon: "play", custom: "lectures" },
    { nav: "Attendance", icon: "check", custom: "attendance" },
    { nav: "Quran progress", icon: "chart", custom: "progress" },
    { nav: "Revision progress", icon: "book", custom: "revisions" },
    { nav: "Achievements", icon: "award", load: (c) => get(`/academic/points/${sid(c)}`).then((d: any) => [{ key: "bal", lead: "★", title: `${d.balance ?? 0} points`, sub: "Total balance" }, ...list(d.recent).map((p: any) => ({ key: p._id, lead: p.points > 0 ? `+${p.points}` : `${p.points}`, title: p.description ?? p.reason, sub: fmtDate(p.createdAt), badge: p.reason?.replace(/_/g, " ") }))]) },
    { nav: "Messages", icon: "message", load: (c) => get("/notifications").then((d) => notifRows(list(d), c.openLectureDetails, c.openRevisionProgress)) },
    { nav: "Announcements", icon: "bell", custom: "announcements" },
    { nav: "Linked parents", icon: "users", load: () => get("/auth/parents").then((d) => list(d).map((link: any) => { const parent = link.parent ?? link; return { key: idOf(parent), lead: nm(parent)[0] ?? "P", title: parent.fullName, sub: `${parent.email ?? ""}${parent.phone ? ` • ${parent.phone}` : ""}`, badge: link.relationType }; })) },
    { nav: "Profile & security", icon: "settings", custom: "settings" },
  ],
  Parent: [
    { nav: "Overview", icon: "home", custom: "overview" },
    { nav: "My children", icon: "users", load: () => get("/auth/children").then((d) => list(d).map((x: any) => { const s = x.student ?? x; return { key: idOf(s), lead: nm(s)[0] ?? "?", title: s.fullName, sub: `${s.email ?? ""}${s.currentSemester ? " • " + s.currentSemester : ""}`, badge: s.memorizationLevel }; })) },
    { nav: "Progress", icon: "chart", custom: "progress" },
    { nav: "Schedules", icon: "calendar", load: (c) => get("/schedules", { studentId: idOf(c.child) }).then((d) => scheduleRows(list(d))) },
    { nav: "Attendance", icon: "check", load: (c) => get("/academic/attendance", { studentId: idOf(c.child), limit: 20 }).then((d) => list(d).map((a: any) => ({ key: a._id, lead: a.status?.[0], title: a.lecture?.topic ?? "Lecture", sub: fmtDate(a.lectureStartsAt ?? a.lecture?.startsAt), badge: a.status }))) },
    { nav: "Announcements", icon: "bell", load: () => get("/notifications/announcements").then((d) => annRows(list(d))) },
  ],
  Sheikh: [
    { nav: "Overview", icon: "home", custom: "overview" },
    { nav: "My classes", icon: "book", load: () => get("/courses").then((d) => courseRows(list(d))) },
    { nav: "Students", icon: "users", load: async (c) => {
      const courses = list(await get("/courses"));
      const out: Row[] = [];
      for (const course of courses) for (const g of course.groups ?? []) {
        for (const s of list(await get(`/courses/groups/${g._id}/students`).catch(() => []))) {
          const st = s.student ?? s;
          out.push({ key: `${g._id}-${idOf(st)}`, lead: nm(st)[0] ?? "?", title: st.fullName, sub: `${course.title} • ${g.groupName}`, actions: [{ label: "Evaluate", run: async () => {
            const score = Number(prompt(`Score for ${nm(st)} (0-100)`));
            if (!Number.isFinite(score) || score < 0 || score > 100) return;
            await post("/academic/evaluations", { studentId: idOf(st), courseId: course._id, title: "Class evaluation", evaluationType: "RECITATION", score, maxScore: 100 });
            c.flash("Evaluation saved; parents were notified");
          } }] });
        }
      }
      return out;
    } },
    { nav: "Student progress", icon: "chart", custom: "studentRecords" },
    { nav: "Schedule", icon: "calendar", load: () => get("/schedules").then((d) => scheduleRows(list(d))) },
    { nav: "Materials", icon: "file", custom: "materials" },
    { nav: "Lectures", icon: "play", custom: "lectures" },
    { nav: "Attendance", icon: "check", load: (c) => get("/lectures", { limit: 15 }).then((d) => lectureRows(c, list(d))) },
    { nav: "Evaluations", icon: "chart", load: async () => [{ key: "tip", lead: "ℹ", title: "Evaluate from the Students tab", sub: "Choose a student and press Evaluate. Parents are notified automatically." }] },
    { nav: "Messages", icon: "message", load: () => get("/notifications").then((d) => notifRows(list(d))) },
  ],
  Admin: [
    { nav: "Overview", icon: "home", custom: "overview" },
    { nav: "Users", icon: "users", custom: "users" },
    { nav: "Student progress", icon: "chart", custom: "studentRecords" },
    { nav: "Courses & groups", icon: "book", custom: "courses" },
    { nav: "Materials", icon: "file", custom: "materials" },
    { nav: "Enrollments", icon: "users", custom: "enrollments" },
    { nav: "Schedules", icon: "calendar", custom: "schedules" },
    { nav: "Lectures", icon: "play", custom: "lectures" },
    { nav: "Announcements", icon: "bell", custom: "announce" },
    { nav: "Reports", icon: "chart", custom: "overview" },
    { nav: "Settings", icon: "settings", custom: "settings" },
  ],
};

function Panel({title,action,onAction,children}:{title:string;action?:string;onAction?:()=>void;children:React.ReactNode}) {return <section className="panel"><div className="panel-title"><h3>{title}</h3>{action&&onAction&&<button onClick={onAction}>{action} <Icon name="arrow" size={14}/></button>}</div>{children}</section>}

function useLoad<T>(fn: () => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<{ data?: T; error?: string; loading: boolean }>({ loading: true });
  useEffect(() => {
    let live = true;
    setState((s) => ({ ...s, loading: true, error: undefined }));
    fn().then((data) => live && setState({ data, loading: false })).catch((e) => live && setState({ error: e instanceof Error ? e.message : "Failed to load", loading: false }));
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return state;
}

function RowList({ rows, empty, flash, reload }: { rows: Row[]; empty: string; flash: (m: string) => void; reload: () => void }) {
  const [busy, setBusy] = useState("");
  if (!rows.length) return <p className="empty-note">{empty}</p>;
  return <div className="schedule-list">{rows.map((r, i) => <div className="schedule-item" key={r.key}>
    <span className={`timeline-dot t${i % 3}`}/><b>{r.lead ?? "•"}</b>
    <div><h4>{r.title}</h4>{r.sub && <p>{r.sub}</p>}</div>
    {r.badge && <span className="status">{r.badge}</span>}
    {r.actions?.map((a) => <button key={a.label} className="btn btn-primary row-btn" disabled={busy === r.key + a.label} onClick={async () => {
      setBusy(r.key + a.label);
      try { await a.run(); reload(); } catch (e) { flash(e instanceof Error ? e.message : "Action failed"); } finally { setBusy(""); }
    }}>{a.label}</button>)}
  </div>)}</div>;
}

function ProgressPanel({ studentId }: { studentId?: string }) {
  const s = useLoad(() => (studentId ? get(`/academic/quran-progress/${studentId}`) : Promise.resolve(null)), [studentId]);
  if (!studentId) return <Panel title="Quran progress"><p className="empty-note">No student selected.</p></Panel>;
  if (s.loading) return <Panel title="Quran progress"><p className="empty-note">Loading…</p></Panel>;
  if (s.error) return <Panel title="Quran progress"><p className="form-error">{s.error}</p></Panel>;
  const cur = s.data?.current; const juz = Number(cur?.completedJuzCount ?? 0); const pct = Math.round((juz / 30) * 100);
  const history = list(s.data?.history);
  return <Panel title="Quran progress"><div className="large-progress"><div className="big-ring"><b>{pct}%</b><span>of 30 Juz</span></div>
    <h3>{cur ? (cur.currentSurah ?? `Surah ${cur.surahNumber}`) : "No progress recorded yet"}</h3>
    <p>{cur ? `Ayah ${cur.fromAyah}–${cur.toAyah} • ${juz} Juz complete` : "Your Sheikh will record your memorization here."}</p>
    <div className="bar"><i style={{ width: `${pct}%` }}/></div>
    <div className="progress-meta"><span><b>{cur?.tajweedRating ?? "—"}</b>Tajweed</span><span><b>{(30 - juz).toFixed(1).replace(/\.0$/, "")}</b>Juz remaining</span></div></div>
    {history.length > 0 && <div className="updates" style={{ marginTop: 18 }}>{history.slice(0, 6).map((h: any) => <p key={h._id}><i className="green"/><span><b>{h.currentSurah ?? `Surah ${h.surahNumber}`} • Ayah {h.fromAyah}–{h.toAyah}</b><small>{fmtDate(h.updatedAt ?? h.createdAt)}{h.targetMet ? " • target met ✓" : ""}</small></span></p>)}</div>}
  </Panel>;
}

function StudentMaterialsPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [courseId, setCourseId] = useState("");
  const [search, setSearch] = useState("");
  const coursesState = useLoad(() => get("/courses", { limit: 100 }), [tick]);
  const courses: any[] = list(coursesState.data);
  useEffect(() => {
    if (courses.length && !courses.some((course) => course._id === courseId)) setCourseId(courses[0]._id);
  }, [courses, courseId]);
  const materials = useLoad(() => courseId ? get(`/materials/course/${courseId}`, { limit: 100 }) : Promise.resolve([]), [courseId, tick]);
  const items: any[] = list(materials.data).filter((material: any) =>
    `${material.title ?? ""} ${material.description ?? ""} ${material.fileName ?? ""}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return <>
    <Panel title="Course materials">
      {coursesState.loading ? <p className="empty-note">Loading enrolled courses…</p> : coursesState.error ? <p className="form-msg form-error">{coursesState.error}</p> :
        courses.length === 0 ? <p className="empty-note">You are not enrolled in any courses.</p> :
        <div className="admin-toolbar">
          <label>Course<select value={courseId} onChange={(e) => setCourseId(e.target.value)}>{courses.map((course: any) => <option key={course._id} value={course._id}>{course.title}</option>)}</select></label>
          <input aria-label="Search course materials" placeholder="Search materials" value={search} onChange={(e) => setSearch(e.target.value)}/>
        </div>}
    </Panel>
    <Panel title="Available materials">
      {materials.loading ? <p className="empty-note">Loading materials…</p> : materials.error ? <p className="form-msg form-error">{materials.error}</p> :
        <RowList rows={items.map((material: any) => ({
          key: material._id,
          lead: material.fileType?.[0] ?? "F",
          title: material.title,
          sub: `${material.description ? `${material.description} • ` : ""}${material.fileType ?? ""}${material.uploadedBy?.fullName ? ` • Uploaded by ${material.uploadedBy.fullName}` : " • Uploader unavailable"}${material.uploadedAt ? ` • ${fmtDate(material.uploadedAt)}` : ""}`,
          badge: material.fileType,
          actions: [{ label: material.isLink ? "Open" : "Download", run: () => openMaterial(material._id) }],
        }))} empty="No course materials match this view." flash={c.flash} reload={c.reload}/>}
    </Panel>
  </>;
}

function StudentAttendancePanel({ c }: { c: Ctx }) {
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const studentId = idOf(c.user);
  const state = useLoad(() => get("/academic/attendance", { studentId, status: status || undefined, page, limit: 20 }), [studentId, status, page]);
  const rows: any[] = state.data?.items ?? [];
  const summary = state.data?.summary ?? {};
  return <>
    <Panel title="Attendance summary">
      {state.loading ? <p className="empty-note">Loading attendance…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> :
        <div className="metric-grid">
          {["PRESENT", "ABSENT", "LATE", "EXCUSED"].map((value, index) => <article key={value}><div className={`metric-icon m${index % 3}`}><Icon name="check"/></div><div><b>{summary[value] ?? 0}</b><span>{value}</span></div></article>)}
        </div>}
    </Panel>
    <Panel title="Attendance history">
      <div className="admin-toolbar"><label>Status<select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{["PRESENT", "ABSENT", "LATE", "EXCUSED"].map((value) => <option key={value}>{value}</option>)}</select></label></div>
      {state.loading ? <p className="empty-note">Loading records…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> :
        <><RowList rows={rows.map((record: any) => ({
          key: record._id,
          lead: record.status?.[0] ?? "•",
          title: record.lecture?.topic ?? "Lecture",
          sub: `${fmtDate(record.lectureStartsAt ?? record.lecture?.startsAt)}${record.remarks ? ` • ${record.remarks}` : ""}`,
          badge: record.status,
        }))} empty="No attendance records match this view." flash={c.flash} reload={c.reload}/>{state.data?.pagination && <AdminPager page={state.data.pagination.page} pages={state.data.pagination.totalPages} onChange={setPage}/>}</>}
    </Panel>
  </>;
}

function StudentProgressPanel({ c }: { c: Ctx }) {
  const studentId = idOf(c.user);
  const [progress, evaluations] = [
    useLoad(() => get(`/academic/quran-progress/${studentId}`), [studentId]),
    useLoad(() => get("/academic/evaluations", { studentId, limit: 20 }), [studentId]),
  ];
  const cur = progress.data?.current;
  const juz = Number(cur?.completedJuzCount ?? 0);
  const pct = Math.round((juz / 30) * 100);
  const history = list(progress.data?.history);
  const grades: any[] = list(evaluations.data);
  return <>
    <Panel title="Quran memorization progress">
      {progress.loading ? <p className="empty-note">Loading Quran progress…</p> : progress.error ? <p className="form-msg form-error">{progress.error}</p> :
        <div className="large-progress"><div className="big-ring"><b>{pct}%</b><span>of 30 Juz</span></div>
          <h3>{cur ? (cur.currentSurah ?? `Surah ${cur.surahNumber}`) : "No progress recorded yet"}</h3>
          <p>{cur ? `Ayah ${cur.fromAyah}–${cur.toAyah} • ${juz} Juz complete` : "Your Sheikh has not recorded progress yet."}</p>
          <div className="bar"><i style={{ width: `${pct}%` }}/></div>
          <div className="progress-meta"><span><b>{cur?.tajweedRating ?? "—"}</b>Tajweed</span><span><b>{30 - juz}</b>Juz remaining</span></div>
        </div>}
      {history.length > 0 && <div className="updates">{history.slice(0, 8).map((item: any) => <p key={item._id}><i className="green"/><span><b>{item.currentSurah ?? `Surah ${item.surahNumber}`} • Ayah {item.fromAyah}–{item.toAyah}</b><small>{fmtDate(item.updatedAt ?? item.createdAt)}{item.targetMet ? " • target met" : ""}</small></span></p>)}</div>}
    </Panel>
    <Panel title="Academic evaluations">
      {evaluations.loading ? <p className="empty-note">Loading evaluations…</p> : evaluations.error ? <p className="form-msg form-error">{evaluations.error}</p> :
        <RowList rows={grades.map((evaluation: any) => ({
          key: evaluation._id,
          lead: `${evaluation.score}/${evaluation.maxScore ?? 100}`,
          title: evaluation.title || evaluation.evaluationType?.replace(/_/g, " "),
          sub: [evaluation.course?.title ?? "Course", nm(evaluation.sheikh), evaluation.feedback].filter(Boolean).join(" • "),
          badge: fmtDate(evaluation.evaluationDate),
        }))} empty="No academic evaluations have been recorded." flash={c.flash} reload={c.reload}/>}
    </Panel>
  </>;
}

function StudentRevisionsPanel({ c, tick }: { c: Ctx; tick: number }) {
  const studentId = idOf(c.user);
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const state = useLoad(() => get("/academic/revisions", {
    studentId,
    status: status || undefined,
    page,
    limit: 20,
  }), [studentId, status, page, tick]);
  const revisions: any[] = list(state.data);

  return <>
    <Panel title="Revision progress">
      <div className="admin-toolbar">
        <label>Status<select aria-label="Filter revisions by status" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>
          <option value="">All statuses</option>
          <option value="PLANNED">Planned</option>
          <option value="COMPLETED">Completed</option>
          <option value="MISSED">Missed</option>
        </select></label>
      </div>
      {state.loading ? <p className="empty-note">Loading revision progress…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> :
        <RowList rows={revisions.map((revision: any) => {
          const overdue = revision.status === "PLANNED" && new Date(revision.dueDate).getTime() < Date.now();
          const details = [
            revision.revisionType === "SABQI" ? "Recent revision (Sabqi)" : "Long-term revision (Manzil)",
            revision.course?.title,
            nm(revision.sheikh) ? `Responsible teacher ${nm(revision.sheikh)}` : "",
            revision.status === "COMPLETED" ? `Completed ${fmtDate(revision.completedAt)}` : `Due ${fmtDate(revision.dueDate)}`,
            revision.status === "COMPLETED" ? `Quality ${revision.quality ?? "—"}` : "",
            revision.status === "COMPLETED" ? `Mistakes ${revision.mistakesCount ?? 0}` : "",
            revision.tajweedRating ? `Tajweed ${revision.tajweedRating}` : "",
            revision.status === "COMPLETED" && revision.nextRevisionDue ? `Next revision ${fmtDate(revision.nextRevisionDue)}` : "",
            revision.notes,
          ].filter(Boolean).join(" • ");
          return {
            key: revision._id,
            lead: `Ayah ${revision.fromAyah}–${revision.toAyah}`,
            title: revision.surahName ?? `Surah ${revision.surahNumber}`,
            sub: details,
            badge: overdue ? "OVERDUE" : revision.status,
          };
        })} empty={status ? "No revisions match this status." : "Your Sheikh has not assigned any revisions yet."} flash={c.flash} reload={c.reload}/>}
    </Panel>
    {state.data?.pagination && state.data.pagination.totalPages > 1 &&
      <AdminPager page={state.data.pagination.page} pages={state.data.pagination.totalPages} onChange={setPage}/>}
  </>;
}

function StudentRecordsPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [groupId, setGroupId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [progressEditing, setProgressEditing] = useState<any>(null);
  const [revisionEditing, setRevisionEditing] = useState<any>(null);
  const [completing, setCompleting] = useState<any>(null);
  const [progressForm, setProgressForm] = useState({
    surahNumber: "1",
    fromAyah: "1",
    toAyah: "1",
    completedJuzCount: "0",
    tajweedRating: "",
    notes: "",
    targetMet: false,
  });
  const [revisionForm, setRevisionForm] = useState({
    surahNumber: "1",
    fromAyah: "1",
    toAyah: "1",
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
  const groupsState = useLoad(async () => {
    const courses = list(await get("/courses", { limit: 100 }));
    return courses.flatMap((course: any) => (course.groups ?? [])
      .filter((group: any) => group.isActive !== false)
      .map((group: any) => ({
        ...group,
        courseId: course._id,
        courseTitle: course.title,
      })));
  }, [tick]);
  const groups: any[] = groupsState.data ?? [];
  useEffect(() => {
    if (groups.length && !groups.some((group) => group._id === groupId)) setGroupId(groups[0]._id);
  }, [groups, groupId]);
  const rosterState = useLoad(() => groupId ? get(`/courses/groups/${groupId}/students`) : Promise.resolve(null), [groupId, tick]);
  const students: any[] = rosterState.data?.students ?? [];
  useEffect(() => {
    if (students.length && !students.some((student) => idOf(student) === studentId)) setStudentId(idOf(students[0]));
    if (!students.length && studentId) setStudentId("");
  }, [students, studentId]);
  const selectedGroup = groups.find((group) => group._id === groupId);
  const progressState = useLoad(() => studentId ? get(`/academic/quran-progress/${studentId}`) : Promise.resolve(null), [studentId, tick]);
  const revisionsState = useLoad(() => studentId ? get("/academic/revisions", { studentId, limit: 100 }) : Promise.resolve(null), [studentId, tick]);
  const history: any[] = list(progressState.data?.history);
  const revisions: any[] = list(revisionsState.data);

  const startProgressEdit = (record: any) => {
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
  const saveProgress = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!studentId) return;
    const body = {
      surahNumber: Number(progressForm.surahNumber),
      fromAyah: Number(progressForm.fromAyah),
      toAyah: Number(progressForm.toAyah),
      completedJuzCount: Number(progressForm.completedJuzCount),
      tajweedRating: progressForm.tajweedRating || undefined,
      notes: progressForm.notes.trim() || undefined,
      targetMet: progressForm.targetMet,
      ...(!progressEditing ? { studentId, courseId: selectedGroup?.courseId } : {}),
    };
    try {
      await api(progressEditing ? "PATCH" : "POST", progressEditing ? `/academic/quran-progress/${progressEditing._id}` : "/academic/quran-progress", body);
      setProgressEditing(null);
      setProgressForm({ surahNumber: "1", fromAyah: "1", toAyah: "1", completedJuzCount: "0", tajweedRating: "", notes: "", targetMet: false });
      c.flash(progressEditing ? "Quran progress corrected" : "Quran progress recorded");
      c.reload();
    } catch (error) {
      c.flash(error instanceof Error ? error.message : "Could not save Quran progress");
    }
  };
  const planRevision = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!studentId || !selectedGroup) return;
    try {
      const body = {
        surahNumber: Number(revisionForm.surahNumber),
        fromAyah: Number(revisionForm.fromAyah),
        toAyah: Number(revisionForm.toAyah),
        revisionType: revisionForm.revisionType,
        dueDate: new Date(`${revisionForm.dueDate}T12:00:00`).toISOString(),
        notes: revisionForm.notes.trim() || undefined,
        ...(!revisionEditing ? { studentId, courseId: selectedGroup.courseId } : {}),
      };
      await api(revisionEditing ? "PATCH" : "POST", revisionEditing ? `/academic/revisions/${revisionEditing._id}` : "/academic/revisions", body);
      setRevisionEditing(null);
      setRevisionForm((current) => ({ ...current, notes: "", dueDate: "" }));
      c.flash(revisionEditing ? "Revision plan updated" : "Revision planned");
      c.reload();
    } catch (error) {
      c.flash(error instanceof Error ? error.message : "Could not plan revision");
    }
  };
  const completeRevision = async (event: React.FormEvent) => {
    event.preventDefault();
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
    } catch (error) {
      c.flash(error instanceof Error ? error.message : "Could not record revision completion");
    }
  };
  const startRevisionEdit = (revision: any) => {
    const due = new Date(revision.dueDate);
    const dueDate = `${due.getFullYear()}-${String(due.getMonth() + 1).padStart(2, "0")}-${String(due.getDate()).padStart(2, "0")}`;
    setRevisionEditing(revision);
    setRevisionForm({
      surahNumber: String(revision.surahNumber),
      fromAyah: String(revision.fromAyah),
      toAyah: String(revision.toAyah),
      revisionType: revision.revisionType,
      dueDate,
      notes: revision.notes ?? "",
    });
  };

  return <>
    <Panel title="Select Student">
      {groupsState.loading ? <p className="empty-note">Loading assigned class groups…</p> : groupsState.error ? <p className="form-msg form-error">{groupsState.error}</p> :
        groups.length === 0 ? <p className="empty-note">No class groups are available.</p> :
        <div className="admin-toolbar">
          <label>Class group<select value={groupId} onChange={(event) => { setGroupId(event.target.value); setStudentId(""); }}><option value="">Choose a group</option>{groups.map((group) => <option key={group._id} value={group._id}>{group.courseTitle} — {group.groupName}</option>)}</select></label>
          <label>Student<select value={studentId} onChange={(event) => setStudentId(event.target.value)} disabled={rosterState.loading || !students.length}><option value="">Choose a Student</option>{students.map((student) => <option key={idOf(student)} value={idOf(student)}>{student.fullName}</option>)}</select></label>
          {rosterState.loading && <span className="empty-note">Loading enrolled Students…</span>}
          {rosterState.error && <p className="form-msg form-error">{rosterState.error}</p>}
        </div>}
    </Panel>
    {studentId && <>
      <Panel title="Quran memorization progress">
        {progressState.loading ? <p className="empty-note">Loading progress…</p> : progressState.error ? <p className="form-msg form-error">{progressState.error}</p> :
          <p className="empty-note">{progressState.data?.current ? `${progressState.data.current.currentSurah ?? `Surah ${progressState.data.current.surahNumber}`} • Ayah ${progressState.data.current.fromAyah}–${progressState.data.current.toAyah} • ${progressState.data.current.completedJuzCount ?? 0} Juz complete` : "No progress has been recorded yet."}</p>}
        <form className="inline-form admin-form admin-grid-form" onSubmit={saveProgress}>
          <label>Surah number<input required type="number" min={1} max={114} value={progressForm.surahNumber} onChange={(event) => setProgressForm({ ...progressForm, surahNumber: event.target.value })}/></label>
          <label>From ayah<input required type="number" min={1} max={286} value={progressForm.fromAyah} onChange={(event) => setProgressForm({ ...progressForm, fromAyah: event.target.value })}/></label>
          <label>To ayah<input required type="number" min={1} max={286} value={progressForm.toAyah} onChange={(event) => setProgressForm({ ...progressForm, toAyah: event.target.value })}/></label>
          <label>Completed Juz<input required type="number" min={0} max={30} step="0.01" value={progressForm.completedJuzCount} onChange={(event) => setProgressForm({ ...progressForm, completedJuzCount: event.target.value })}/></label>
          <label>Tajweed rating<select value={progressForm.tajweedRating} onChange={(event) => setProgressForm({ ...progressForm, tajweedRating: event.target.value })}><option value="">Not rated</option>{["EXCELLENT", "GOOD", "FAIR", "NEEDS_IMPROVEMENT"].map((rating) => <option key={rating}>{rating}</option>)}</select></label>
          <label>Notes<textarea maxLength={1000} value={progressForm.notes} onChange={(event) => setProgressForm({ ...progressForm, notes: event.target.value })}/></label>
          <label><input type="checkbox" checked={progressForm.targetMet} onChange={(event) => setProgressForm({ ...progressForm, targetMet: event.target.checked })}/> Memorization target met</label>
          <div className="admin-form-actions"><Button type="submit">{progressEditing ? "Save correction" : "Record progress"}</Button>{progressEditing && <Button variant="ghost" onClick={() => { setProgressEditing(null); setProgressForm({ surahNumber: "1", fromAyah: "1", toAyah: "1", completedJuzCount: "0", tajweedRating: "", notes: "", targetMet: false }); }}>Cancel</Button>}</div>
        </form>
        {progressState.loading ? null : progressState.error ? null :
          <RowList rows={history.map((record) => ({
            key: record._id,
            lead: `Ayah ${record.fromAyah}–${record.toAyah}`,
            title: record.currentSurah ?? `Surah ${record.surahNumber}`,
            sub: `${record.completedJuzCount ?? 0} Juz${record.tajweedRating ? ` • Tajweed ${record.tajweedRating}` : ""}${record.notes ? ` • ${record.notes}` : ""}`,
            badge: fmtDate(record.updatedAt ?? record.createdAt),
            actions: [{ label: "Edit", run: () => startProgressEdit(record) }],
          }))} empty="No Quran progress history." flash={c.flash} reload={c.reload}/>}
      </Panel>
      <Panel title="Revision plans and history">
        <form className="inline-form admin-form admin-grid-form" onSubmit={planRevision}>
          <label>Surah number<input required type="number" min={1} max={114} value={revisionForm.surahNumber} onChange={(event) => setRevisionForm({ ...revisionForm, surahNumber: event.target.value })}/></label>
          <label>From ayah<input required type="number" min={1} max={286} value={revisionForm.fromAyah} onChange={(event) => setRevisionForm({ ...revisionForm, fromAyah: event.target.value })}/></label>
          <label>To ayah<input required type="number" min={1} max={286} value={revisionForm.toAyah} onChange={(event) => setRevisionForm({ ...revisionForm, toAyah: event.target.value })}/></label>
          <label>Revision type<select value={revisionForm.revisionType} onChange={(event) => setRevisionForm({ ...revisionForm, revisionType: event.target.value })}><option value="SABQI">Recent (Sabqi)</option><option value="MANZIL">Long-term (Manzil)</option></select></label>
          <label>Due date<input required type="date" value={revisionForm.dueDate} onChange={(event) => setRevisionForm({ ...revisionForm, dueDate: event.target.value })}/></label>
          <label>Notes<textarea maxLength={1000} value={revisionForm.notes} onChange={(event) => setRevisionForm({ ...revisionForm, notes: event.target.value })}/></label>
          <div className="admin-form-actions"><Button type="submit">{revisionEditing ? "Update plan" : "Plan revision"}</Button>{revisionEditing && <Button variant="ghost" onClick={() => { setRevisionEditing(null); setRevisionForm({ surahNumber: "1", fromAyah: "1", toAyah: "1", revisionType: "SABQI", dueDate: "", notes: "" }); }}>Cancel</Button>}</div>
        </form>
        {revisionsState.loading ? <p className="empty-note">Loading revisions…</p> : revisionsState.error ? <p className="form-msg form-error">{revisionsState.error}</p> :
          <RowList rows={revisions.map((revision) => ({
            key: revision._id,
            lead: `Ayah ${revision.fromAyah}–${revision.toAyah}`,
            title: revision.surahName ?? `Surah ${revision.surahNumber}`,
            sub: `${revision.revisionType} • Due ${fmtDate(revision.dueDate)}${revision.status === "COMPLETED" ? ` • ${revision.quality} • ${revision.mistakesCount ?? 0} mistakes` : ""}`,
            badge: revision.status,
            actions: revision.status !== "COMPLETED" ? [
              { label: "Edit plan", run: () => startRevisionEdit(revision) },
              { label: "Record completion", run: () => { setCompleting(revision); setCompletionForm({ quality: "GOOD", mistakesCount: "0", tajweedRating: revision.tajweedRating ?? "", notes: "" }); } },
            ] : [],
          }))} empty="No revision records for this Student." flash={c.flash} reload={c.reload}/>}
        {completing && <form className="inline-form admin-form admin-grid-form" onSubmit={completeRevision}>
          <h4>Complete {completing.surahName ?? `Surah ${completing.surahNumber}`} revision</h4>
          <label>Quality<select required value={completionForm.quality} onChange={(event) => setCompletionForm({ ...completionForm, quality: event.target.value })}>{["EXCELLENT", "GOOD", "FAIR", "WEAK"].map((quality) => <option key={quality}>{quality}</option>)}</select></label>
          <label>Mistakes<input required type="number" min={0} step={1} value={completionForm.mistakesCount} onChange={(event) => setCompletionForm({ ...completionForm, mistakesCount: event.target.value })}/></label>
          <label>Tajweed rating<select value={completionForm.tajweedRating} onChange={(event) => setCompletionForm({ ...completionForm, tajweedRating: event.target.value })}><option value="">Not rated</option>{["EXCELLENT", "GOOD", "FAIR", "NEEDS_IMPROVEMENT"].map((rating) => <option key={rating}>{rating}</option>)}</select></label>
          <label>Notes<textarea maxLength={1000} value={completionForm.notes} onChange={(event) => setCompletionForm({ ...completionForm, notes: event.target.value })}/></label>
          <div className="admin-form-actions"><Button type="submit">Save completion</Button><Button variant="ghost" onClick={() => setCompleting(null)}>Cancel</Button></div>
        </form>}
      </Panel>
    </>}
  </>;
}

function StudentLecturesPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [page, setPage] = useState(1);
  const [lectureView, setLectureView] = useState<"ALL" | "UPCOMING">("ALL");
  const state = useLoad(() => get("/lectures", {
    ...(lectureView === "UPCOMING" ? { upcoming: true } : {}),
    limit: 20,
    page,
  }), [tick, page, lectureView]);
  const lectures: any[] = list(state.data);
  return <>
    <Panel title="Online lectures">
      <div className="admin-toolbar">
        <label>Show<select aria-label="Filter student lectures" value={lectureView} onChange={(event) => { setLectureView(event.target.value === "UPCOMING" ? "UPCOMING" : "ALL"); setPage(1); }}>
          <option value="ALL">All lectures</option>
          <option value="UPCOMING">Upcoming and live</option>
        </select></label>
      </div>
      {state.loading ? <p className="empty-note">Loading lectures…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> :
        <RowList rows={lectures.map((lecture: any) => ({
          key: lecture._id,
          lead: hhmm(lecture.startsAt),
          title: lecture.topic,
          sub: [lectureDetails(lecture), joinWindowMessage(lecture)].filter(Boolean).join(" • "),
          badge: lecture.status,
          actions: [{ label: "Details", run: () => c.openLectureDetails(lecture._id) },
            ...(lecture.joinAvailable ? [{ label: "Join lecture", run: () => joinLecture(lecture._id) }] : [])],
        }))} empty={lectureView === "UPCOMING" ? "No upcoming or live lectures are available for your enrolled groups." : "No lectures are available for your enrolled groups."} flash={c.flash} reload={c.reload}/>}
    </Panel>
    {state.data?.pagination && state.data.pagination.totalPages > 1 &&
      <AdminPager page={state.data.pagination.page} pages={state.data.pagination.totalPages} onChange={setPage}/>}
  </>;
}

function StudentAnnouncementsPanel({ c }: { c: Ctx }) {
  const [page, setPage] = useState(1);
  const state = useLoad(() => get("/notifications/announcements", { page, limit: 20 }), [page]);
  const items: any[] = state.data?.items ?? list(state.data);
  return <Panel title="Announcements">
    {state.loading ? <p className="empty-note">Loading announcements…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> :
      <><RowList rows={items.map((announcement: any) => ({
        key: announcement._id,
        lead: "📢",
        title: announcement.title,
        sub: `${announcement.content} • ${fmtDate(announcement.publishedAt ?? announcement.createdAt)}`,
        badge: announcement.targetAudience,
      }))} empty="No announcements are available." flash={c.flash} reload={c.reload}/>{state.data?.pagination && <AdminPager page={state.data.pagination.page} pages={state.data.pagination.totalPages} onChange={setPage}/>}</>}
  </Panel>;
}

function StudentSettingsPanel({ user, flash }: { user: User; flash: (message: string) => void }) {
  const profile = useLoad(() => get<User>("/auth/me"), [idOf(user)]);
  const [name, setName] = useState(user.fullName);
  const [phone, setPhone] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  useEffect(() => {
    if (profile.data) {
      setName(profile.data.fullName ?? "");
      setPhone(profile.data.phone ?? "");
    }
  }, [profile.data]);
  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      const updated = await api<User>("PATCH", "/auth/me", { fullName: name.trim(), phone: phone.trim() });
      setName(updated.fullName);
      flash("Profile updated");
    } catch (error) {
      flash(error instanceof Error ? error.message : "Could not update profile");
    }
  };
  return <>
    <Panel title="Account profile">
      {profile.loading ? <p className="empty-note">Loading profile…</p> : profile.error ? <p className="form-msg form-error">{profile.error}</p> :
        <form className="inline-form admin-form" onSubmit={saveProfile}>
          <label>Full name<input required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)}/></label>
          <label>Email address<input disabled value={profile.data?.email ?? user.email}/></label>
          <label>Phone<input maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)}/></label>
          <Button type="submit">Save profile</Button>
        </form>}
    </Panel>
    <Panel title="Change password">
      <form className="inline-form admin-form" onSubmit={async (event) => {
        event.preventDefault();
        if (newPassword !== confirmPassword) { flash("New passwords do not match"); return; }
        try {
          await post("/auth/change-password", { currentPassword, newPassword });
          setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
          flash("Password changed");
        } catch (error) { flash(error instanceof Error ? error.message : "Could not change password"); }
      }}>
        <label>Current password<input required type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)}/></label>
        <label>New password<input required minLength={8} type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)}/></label>
        <label>Confirm password<input required minLength={8} type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}/></label>
        <Button type="submit">Change password</Button>
      </form>
    </Panel>
  </>;
}

function AnnouncePanel({ flash }: { flash: (m: string) => void }) {
  const [n, setN] = useState(0);
  const [page, setPage] = useState(1);
  const [form, setForm] = useState({ title: "", content: "", targetAudience: "ALL" });
  const s = useLoad(() => get("/notifications/announcements", { page, limit: 20 }).then((d) => ({
    ...d,
    items: list(d).map((a: any) => ({
    key: a._id,
    lead: "📢",
    title: a.title,
    sub: `${a.content} — ${fmtDate(a.publishedAt ?? a.createdAt)}`,
    badge: a.targetAudience,
    actions: [{ label: "Delete", run: async () => {
      if (!confirm("Delete this announcement and its related notifications?")) return;
      await api("DELETE", `/notifications/announcements/${a._id}`);
      setN((value) => value + 1);
      flash("Announcement deleted");
    } }],
  })),
  })), [n, page]);
  const send = async (e: React.FormEvent) => { e.preventDefault(); try { const result = await post<{ recipients: number }>("/notifications/announcements", form); setForm({ title: "", content: "", targetAudience: "ALL" }); flash(`Announcement sent to ${result.recipients} recipients`); setN((value) => value + 1); } catch (err) { flash(err instanceof Error ? err.message : "Failed to send announcement"); } };
  return <><Panel title="New announcement"><form className="inline-form" onSubmit={send}>
    <input required minLength={2} placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}/>
    <textarea required minLength={2} placeholder="Message" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })}/>
    <select value={form.targetAudience} onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}>{["ALL", "STUDENTS", "SHEIKHS", "PARENTS"].map((a) => <option key={a}>{a}</option>)}</select>
    <Button type="submit">Send announcement</Button></form></Panel>
    <Panel title="Recent announcements">{s.loading ? <p className="empty-note">Loading…</p> : s.error ? <p className="form-msg form-error">{s.error}</p> : <><RowList rows={s.data?.items ?? []} empty="No announcements yet." flash={flash} reload={() => setN((value) => value + 1)}/>{s.data?.pagination && <AdminPager page={s.data.pagination.page} pages={s.data.pagination.totalPages} onChange={setPage}/>}</>}</Panel></>;
}

function AdminPager({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) {
  return <div className="admin-pager"><button disabled={page <= 1} onClick={() => onChange(page - 1)}>Previous</button><span>Page {page} of {pages}</span><button disabled={page >= pages} onClick={() => onChange(page + 1)}>Next</button></div>;
}

function AdminSettingsPanel({ user, flash }: { user: User; flash: (m: string) => void }) {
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

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingProfile(true);
    try {
      const updated = await api<User>("PATCH", "/auth/me", { fullName: name.trim(), phone: phone.trim() });
      setName(updated.fullName);
      flash("Profile updated");
    } catch (error) {
      flash(error instanceof Error ? error.message : "Could not update profile");
    } finally {
      setSavingProfile(false);
    }
  };
  const savePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      flash("New passwords do not match");
      return;
    }
    setSavingPassword(true);
    try {
      await post("/auth/change-password", { currentPassword, newPassword });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      flash("Password changed");
    } catch (error) {
      flash(error instanceof Error ? error.message : "Could not change password");
    } finally {
      setSavingPassword(false);
    }
  };

  return <>
    <Panel title="Account profile">
      {profile.loading ? <p className="empty-note">Loading account settings…</p> : profile.error ? <p className="form-msg form-error" role="alert">{profile.error}</p> : !profile.data ? <p className="empty-note">No account profile information was returned.</p> :
        <form className="inline-form admin-form" onSubmit={saveProfile}>
          <label>Full name<input required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)}/></label>
          <label>Email address<input disabled value={profile.data?.email ?? user.email}/></label>
          <label>Phone<input maxLength={30} value={phone} onChange={(e) => setPhone(e.target.value)}/></label>
          <Button type="submit">{savingProfile ? "Saving…" : "Save profile"}</Button>
        </form>}
    </Panel>
    <Panel title="Change password">
      <form className="inline-form admin-form" onSubmit={savePassword}>
        <label>Current password<input required type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)}/></label>
        <label>New password<input required minLength={8} type="password" autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)}/></label>
        <label>Confirm new password<input required minLength={8} type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}/></label>
        <Button type="submit">{savingPassword ? "Saving…" : "Change password"}</Button>
      </form>
    </Panel>
  </>;
}

function AdminUsersPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [active, setActive] = useState("");
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const s = useLoad(() => get("/users", { page, limit: 20, search: search || undefined, role: role || undefined, isActive: active || undefined }), [page, search, role, active, tick]);
  const set = (key: string, value: string) => setForm((current) => ({ ...current, [key]: value }));
  const begin = async (id?: string) => {
    try {
      const record = id ? await get<any>(`/users/${id}`) : null;
      setEditing(record ?? {});
      setForm(record ? {
        fullName: record.fullName ?? "", email: record.email ?? "", phone: record.phone ?? "", role: record.role ?? "STUDENT",
        currentSemester: record.currentSemester ?? "", memorizationLevel: record.memorizationLevel ?? "BEGINNER",
        dateOfBirth: record.dateOfBirth ? new Date(record.dateOfBirth).toISOString().slice(0, 10) : "",
        qualification: record.qualification ?? "", specialization: record.specialization ?? "", ijazahDetails: record.ijazahDetails ?? "",
        relationType: record.relationType ?? "GUARDIAN", adminLevel: record.adminLevel ?? "STANDARD", password: "",
      } : { fullName: "", email: "", phone: "", role: "STUDENT", password: "", currentSemester: "", memorizationLevel: "BEGINNER", qualification: "", specialization: "", ijazahDetails: "", relationType: "GUARDIAN", adminLevel: "STANDARD" });
    } catch (error) {
      c.flash(error instanceof Error ? error.message : "Could not load user");
    }
  };
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const body: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(form)) {
      if (value !== "") body[key] = key === "dateOfBirth" ? new Date(value).toISOString() : value;
    }
    if (idOf(editing) && !form.password) delete body.password;
    try {
    if (idOf(editing)) await api("PATCH", `/users/${idOf(editing)}`, body);
      else await post("/users", body);
      setEditing(null);
    c.flash(idOf(editing) ? "User updated" : "User created");
      c.reload();
    } catch (error) {
      c.flash(error instanceof Error ? error.message : "Could not save user");
    } finally {
      setSaving(false);
    }
  };
  const roleOptions = ["STUDENT", "PARENT", "SHEIKH", ...(c.user.adminLevel === "SUPER" ? ["ADMIN"] : [])];
  const users: any[] = s.data?.items ?? [];
  return <>
    <Panel title="User accounts">
      <div className="admin-toolbar">
        <input aria-label="Search users" placeholder="Search name or email" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}/>
        <select aria-label="Filter users by role" value={role} onChange={(e) => { setRole(e.target.value); setPage(1); }}><option value="">All roles</option>{roleOptions.map((item) => <option key={item} value={item}>{item}</option>)}</select>
        <select aria-label="Filter users by status" value={active} onChange={(e) => { setActive(e.target.value); setPage(1); }}><option value="">All statuses</option><option value="true">Active</option><option value="false">Inactive</option></select>
        <Button onClick={() => void begin()}>Add user</Button>
      </div>
      {s.loading ? <p className="empty-note">Loading users…</p> : s.error ? <p className="form-msg form-error">{s.error}</p> :
        <RowList rows={users.map((u) => {
          const ownAccount = idOf(u) === idOf(c.user);
          const canManage = u.role !== "ADMIN" || ownAccount || c.user.adminLevel === "SUPER";
          return { key: idOf(u), lead: u.role?.[0] ?? "U", title: u.fullName, sub: u.email, badge: `${u.role}${u.isActive ? "" : " • INACTIVE"}`, actions: [
            ...(canManage ? [{ label: "Edit", run: () => begin(idOf(u)) }] : []),
            ...(!ownAccount && canManage ? [{ label: u.isActive ? "Deactivate" : "Activate", run: async () => { await api("PATCH", `/users/${idOf(u)}/status`, { isActive: !u.isActive }); c.flash(`User ${u.isActive ? "deactivated" : "activated"}`); } }] : []),
            ...(!ownAccount && canManage ? [{ label: "Delete", run: async () => { if (!confirm(`Permanently delete ${u.fullName}?`)) return; await api("DELETE", `/users/${idOf(u)}`); c.flash("User deleted"); } }] : []),
          ] };
        })} empty="No users match these filters." flash={c.flash} reload={c.reload}/>}
      {s.data?.pagination && <AdminPager page={s.data.pagination.page} pages={s.data.pagination.totalPages} onChange={setPage}/>}
    </Panel>
    {editing !== null && <Panel title={idOf(editing) ? "Edit user" : "Create user"}>
      <form className="inline-form admin-form admin-grid-form" onSubmit={submit}>
        <label>Full name<input required minLength={2} maxLength={120} value={form.fullName ?? ""} onChange={(e) => set("fullName", e.target.value)}/></label>
        <label>Email<input required type="email" value={form.email ?? ""} onChange={(e) => set("email", e.target.value)}/></label>
        <label>{idOf(editing) ? "Reset password (optional)" : "Temporary password"}<input required={!idOf(editing)} minLength={8} type="password" value={form.password ?? ""} onChange={(e) => set("password", e.target.value)}/></label>
        <label>Phone<input maxLength={30} value={form.phone ?? ""} onChange={(e) => set("phone", e.target.value)}/></label>
        {!idOf(editing) && <label>Role<select value={form.role} onChange={(e) => set("role", e.target.value)}>{roleOptions.map((item) => <option key={item}>{item}</option>)}</select></label>}
        {form.role === "STUDENT" && <><label>Current semester<input maxLength={50} value={form.currentSemester ?? ""} onChange={(e) => set("currentSemester", e.target.value)}/></label><label>Memorization level<select value={form.memorizationLevel} onChange={(e) => set("memorizationLevel", e.target.value)}>{["BEGINNER", "INTERMEDIATE", "ADVANCED", "HAFIZ"].map((item) => <option key={item}>{item}</option>)}</select></label><label>Date of birth<input type="date" value={form.dateOfBirth ?? ""} onChange={(e) => set("dateOfBirth", e.target.value)}/></label></>}
        {form.role === "SHEIKH" && <><label>Qualification<input required maxLength={200} value={form.qualification ?? ""} onChange={(e) => set("qualification", e.target.value)}/></label><label>Specialization<input required maxLength={200} value={form.specialization ?? ""} onChange={(e) => set("specialization", e.target.value)}/></label><label>Ijazah details<input maxLength={2000} value={form.ijazahDetails ?? ""} onChange={(e) => set("ijazahDetails", e.target.value)}/></label></>}
        {form.role === "PARENT" && <label>Relationship<select value={form.relationType} onChange={(e) => set("relationType", e.target.value)}>{["FATHER", "MOTHER", "GUARDIAN", "OTHER"].map((item) => <option key={item}>{item}</option>)}</select></label>}
        {form.role === "ADMIN" && <label>Admin level<select value={form.adminLevel} onChange={(e) => set("adminLevel", e.target.value)}><option>STANDARD</option><option>SUPER</option></select></label>}
        <div className="admin-form-actions"><Button type="submit">{saving ? "Saving…" : "Save user"}</Button><Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button></div>
      </form>
    </Panel>}
  </>;
}

function AdminCoursesPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [groupCourse, setGroupCourse] = useState<any>(null);
  const [groupEditing, setGroupEditing] = useState<any>(null);
  const [assignCourse, setAssignCourse] = useState<any>(null);
  const [sheikhId, setSheikhId] = useState("");
  const [form, setForm] = useState({ title: "", description: "", category: "QURAN_MEMORIZATION", semester: "", totalCapacity: "30", groupName: "Group A", groupCapacity: "30" });
  const coursesState = useLoad(() => get("/courses", { page, limit: 20, search: search || undefined }), [page, search, tick]);
  const sheikhsState = useLoad(() => get("/users", { role: "SHEIKH", isActive: true, limit: 100 }), [tick]);
  const courses: any[] = coursesState.data?.items ?? [];
  const reset = () => { setForm({ title: "", description: "", category: "QURAN_MEMORIZATION", semester: "", totalCapacity: "30", groupName: "Group A", groupCapacity: "30" }); setEditing(null); setShowForm(false); };
  const edit = (course: any) => {
    setEditing(course);
    setForm({ title: course.title, description: course.description ?? "", category: course.category, semester: course.semester, totalCapacity: String(course.totalCapacity), groupName: "", groupCapacity: "" });
    setShowForm(true);
  };
  const saveCourse = async (event: React.FormEvent) => {
    event.preventDefault();
    const body: any = { title: form.title, description: form.description, category: form.category, semester: form.semester, totalCapacity: Number(form.totalCapacity) };
    if (!editing) body.groups = [{ groupName: form.groupName, maxStudents: Number(form.groupCapacity) }];
    try {
      if (editing) await api("PATCH", `/courses/${editing._id}`, body);
      else await post("/courses", body);
      reset();
      c.flash(editing ? "Course updated" : "Course and initial group created");
      c.reload();
    } catch (error) { c.flash(error instanceof Error ? error.message : "Could not save course"); }
  };
  const saveGroup = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      if (groupEditing._id) await api("PATCH", `/courses/groups/${groupEditing._id}`, { groupName: groupEditing.groupName, maxStudents: Number(groupEditing.maxStudents) });
      else await post(`/courses/${groupCourse._id}/groups`, { groupName: groupEditing.groupName, maxStudents: Number(groupEditing.maxStudents) });
      setGroupEditing(null); setGroupCourse(null); c.flash("Class group saved"); c.reload();
    } catch (error) { c.flash(error instanceof Error ? error.message : "Could not save class group"); }
  };
  const addGroup = (course: any) => { setGroupCourse(course); setGroupEditing({ groupName: "", maxStudents: "10" }); };
  return <>
    <Panel title="Courses and class groups">
      <div className="admin-toolbar"><input aria-label="Search courses" placeholder="Search course title" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}/><Button onClick={() => { setEditing(null); setShowForm(true); }}>Add course</Button></div>
      {coursesState.loading ? <p className="empty-note">Loading courses…</p> : coursesState.error ? <p className="form-msg form-error">{coursesState.error}</p> : courses.length === 0 ? <p className="empty-note">No courses found.</p> :
        courses.map((course) => <div className="admin-record" key={course._id}>
          <div className="admin-record-head"><div><h4>{course.title}</h4><p>{course.semester} • {course.category?.replace(/_/g, " ")} • Capacity {course.totalCapacity}{course.isActive ? "" : " • Inactive"}</p></div>
            <Button variant="ghost" onClick={() => edit(course)}>Edit</Button>
            <Button variant="ghost" onClick={async () => { try { await api("PATCH", `/courses/${course._id}`, { isActive: !course.isActive }); c.flash(`Course ${course.isActive ? "deactivated" : "activated"}`); c.reload(); } catch (error) { c.flash(error instanceof Error ? error.message : "Could not update course status"); } }}>{course.isActive ? "Deactivate" : "Activate"}</Button>
            <Button variant="ghost" onClick={async () => { if (!confirm(`Delete course "${course.title}"?`)) return; try { await api("DELETE", `/courses/${course._id}`); c.flash("Course deleted"); c.reload(); } catch (error) { c.flash(error instanceof Error ? error.message : "Could not delete course"); } }}>Delete</Button>
            <Button variant="ghost" onClick={() => addGroup(course)}>Add group</Button><Button variant="ghost" onClick={() => { setAssignCourse(course); setSheikhId(""); }}>Assign Sheikh</Button>
          </div>
          {(course.groups ?? []).map((group: any) => <div className="admin-subrecord" key={group._id}><span>{group.groupName} — {group.currentEnrolled}/{group.maxStudents} enrolled{group.sheikh ? ` • Sheikh assigned` : ""}{group.isActive === false ? " • Inactive" : ""}</span>
            <button onClick={() => { setGroupCourse(course); setGroupEditing({ ...group, maxStudents: String(group.maxStudents) }); }}>Edit group</button>
            <button onClick={async () => { try { await api("PATCH", `/courses/groups/${group._id}`, { isActive: group.isActive === false }); c.flash(`Group ${group.isActive === false ? "activated" : "deactivated"}`); c.reload(); } catch (error) { c.flash(error instanceof Error ? error.message : "Could not update group status"); } }}>{group.isActive === false ? "Activate" : "Deactivate"}</button>
            <button onClick={async () => { if (!confirm(`Delete group "${group.groupName}"?`)) return; try { await api("DELETE", `/courses/groups/${group._id}`); c.flash("Group deleted"); c.reload(); } catch (error) { c.flash(error instanceof Error ? error.message : "Could not delete group"); } }}>Delete</button>
          </div>)}
          {(course.assignedSheikhs ?? []).map((teacher: any) => <div className="admin-subrecord" key={teacher._id}><span>Sheikh: {teacher.fullName} — {teacher.qualification ?? "Qualification unavailable"} — {teacher.specialization ?? "Specialization unavailable"}{teacher.ijazahDetails ? ` — Ijazah: ${teacher.ijazahDetails}` : ""}</span><button onClick={async () => { if (!confirm(`Unassign ${teacher.fullName} from ${course.title}?`)) return; try { await api("DELETE", `/courses/${course._id}/sheikhs/${teacher._id}`); c.flash("Sheikh unassigned"); c.reload(); } catch (error) { c.flash(error instanceof Error ? error.message : "Could not unassign Sheikh"); } }}>Unassign</button></div>)}
        </div>)}
      {coursesState.data?.pagination && <AdminPager page={coursesState.data.pagination.page} pages={coursesState.data.pagination.totalPages} onChange={setPage}/>}
    </Panel>
    {showForm && <Panel title={editing ? "Edit course" : "Create course"}>
      <form className="inline-form admin-form admin-grid-form" onSubmit={saveCourse}>
        <label>Course title<input required minLength={2} maxLength={150} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}/></label>
        <label>Semester<input required maxLength={50} value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })}/></label>
        <label>Category<select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{["QURAN_MEMORIZATION", "TAJWEED", "TAFSIR", "ISLAMIC_STUDIES", "ARABIC", "OTHER"].map((x) => <option key={x}>{x}</option>)}</select></label>
        <label>Total capacity<input required type="number" min={1} max={10000} value={form.totalCapacity} onChange={(e) => setForm({ ...form, totalCapacity: e.target.value })}/></label>
        <label>Description<textarea maxLength={2000} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })}/></label>
        {!editing && <><label>Initial group name<input required maxLength={80} value={form.groupName} onChange={(e) => setForm({ ...form, groupName: e.target.value })}/></label><label>Initial group capacity<input required type="number" min={1} max={10000} value={form.groupCapacity} onChange={(e) => setForm({ ...form, groupCapacity: e.target.value })}/></label></>}
        <div className="admin-form-actions"><Button type="submit">Save course</Button><Button variant="ghost" onClick={reset}>Cancel</Button></div>
      </form>
    </Panel>}
    {groupEditing && <Panel title={groupEditing._id ? "Edit class group" : `Add group to ${groupCourse?.title}`}><form className="inline-form admin-form admin-grid-form" onSubmit={saveGroup}>
      <label>Group name<input required maxLength={80} value={groupEditing.groupName} onChange={(e) => setGroupEditing({ ...groupEditing, groupName: e.target.value })}/></label>
      <label>Maximum students<input required type="number" min={1} max={10000} value={groupEditing.maxStudents} onChange={(e) => setGroupEditing({ ...groupEditing, maxStudents: e.target.value })}/></label>
      <div className="admin-form-actions"><Button type="submit">Save group</Button><Button variant="ghost" onClick={() => { setGroupEditing(null); setGroupCourse(null); }}>Cancel</Button></div>
    </form></Panel>}
    {assignCourse && <Panel title={`Assign Sheikh to ${assignCourse.title}`}><form className="inline-form admin-form" onSubmit={async (event) => {
      event.preventDefault();
      try { await post(`/courses/${assignCourse._id}/sheikhs`, { sheikhId }); setAssignCourse(null); c.flash("Sheikh assigned to available groups"); c.reload(); }
      catch (error) { c.flash(error instanceof Error ? error.message : "Could not assign Sheikh"); }
    }}>
      {sheikhsState.loading ? <p className="empty-note">Loading Sheikhs…</p> : sheikhsState.error ? <p className="form-msg form-error">{sheikhsState.error}</p> :
        <label>Active Sheikh<select required value={sheikhId} onChange={(e) => setSheikhId(e.target.value)}><option value="">Choose a Sheikh</option>{(sheikhsState.data?.items ?? []).map((teacher: any) => <option key={idOf(teacher)} value={idOf(teacher)}>{teacher.fullName} — {teacher.specialization ?? "No specialization"}</option>)}</select></label>}
      {sheikhId && (() => { const teacher = (sheikhsState.data?.items ?? []).find((item: any) => idOf(item) === sheikhId); return teacher ? <p className="empty-note">Qualification: {teacher.qualification ?? "Not recorded"} • Specialization: {teacher.specialization ?? "Not recorded"}{teacher.ijazahDetails ? ` • Ijazah: ${teacher.ijazahDetails}` : ""}</p> : null; })()}
      <p className="empty-note">The backend validates qualifications and assigns the Sheikh to this course’s groups that do not yet have a teacher.</p>
      <div className="admin-form-actions"><Button type="submit" disabled={!sheikhId}>Assign</Button><Button variant="ghost" onClick={() => setAssignCourse(null)}>Cancel</Button></div>
    </form></Panel>}
  </>;
}

function MaterialsManagementPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<any>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [courseId, setCourseId] = useState("");
  const [uploadTitle, setUploadTitle] = useState("");
  const [uploadDescription, setUploadDescription] = useState("");
  const [linkUrl, setLinkUrl] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [fileInputKey, setFileInputKey] = useState(0);
  const state = useLoad(async () => {
    const courseData = await get("/courses", { limit: 100 });
    const courses: any[] = list(courseData);
    const materialLists = await Promise.all(courses.map(async (course) => ({
      courseId: course._id,
      courseTitle: course.title,
      materials: list(await get(`/materials/course/${course._id}`)),
    })));
    return {
      courses,
      materials: materialLists.flatMap(({ courseId: materialCourseId, courseTitle, materials }) =>
        materials.map((material: any) => ({ ...material, courseId: materialCourseId, courseTitle })),
      ),
    };
  }, [tick]);
  const courses: any[] = state.data?.courses ?? [];
  const all: any[] = state.data?.materials ?? [];
  useEffect(() => {
    if (courses.length && !courses.some((course) => course._id === courseId)) setCourseId(courses[0]._id);
  }, [courses, courseId]);
  const isAdmin = c.user.role === "ADMIN";
  const matching = all.filter((material) => `${material.title ?? ""} ${material.description ?? ""} ${material.courseTitle ?? ""} ${material.fileType ?? ""}`.toLowerCase().includes(search.trim().toLowerCase()));
  const shown = matching.slice((page - 1) * 20, page * 20);
  const beginEdit = (material: any) => {
    setEditing(material);
    setTitle(material.title ?? "");
    setDescription(material.description ?? "");
  };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    try {
      await api("PATCH", `/materials/${editing._id}`, { title: title.trim(), description: description.trim() });
      setEditing(null);
      c.flash("Material updated");
      c.reload();
    } catch (error) { c.flash(error instanceof Error ? error.message : "Could not update material"); }
  };
  const upload = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!courseId) return c.flash("Choose a course first");
    if (!file && !linkUrl.trim()) return c.flash("Choose a file or enter a material link");
    setUploading(true);
    try {
      const body = new FormData();
      body.append("title", uploadTitle.trim());
      if (uploadDescription.trim()) body.append("description", uploadDescription.trim());
      if (file) body.append("file", file);
      else body.append("linkUrl", linkUrl.trim());
      await api("POST", `/materials/course/${courseId}`, body);
      setUploadTitle("");
      setUploadDescription("");
      setLinkUrl("");
      setFile(null);
      setFileInputKey((key) => key + 1);
      c.flash("Course material uploaded");
      c.reload();
    } catch (error) {
      c.flash(error instanceof Error ? error.message : "Could not upload material");
    } finally {
      setUploading(false);
    }
  };
  return <>
    <Panel title="Course materials">
      <form className="inline-form admin-form admin-grid-form" onSubmit={upload}>
        <label>Course<select required value={courseId} onChange={(e) => setCourseId(e.target.value)}><option value="">Choose a course</option>{courses.map((course) => <option key={course._id} value={course._id}>{course.title}</option>)}</select></label>
        <label>Title<input required minLength={2} maxLength={200} value={uploadTitle} onChange={(e) => setUploadTitle(e.target.value)}/></label>
        <label>Description<textarea maxLength={2000} value={uploadDescription} onChange={(e) => setUploadDescription(e.target.value)}/></label>
        <label>File<input key={fileInputKey} type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.jpg,.jpeg,.png,.webp,.mp3,.m4a,.wav,.ogg,.mp4,.webm" onChange={(e) => { setFile(e.target.files?.[0] ?? null); if (e.target.files?.[0]) setLinkUrl(""); }}/></label>
        <label>Or material link<input type="url" maxLength={2000} value={linkUrl} onChange={(e) => { setLinkUrl(e.target.value); if (e.target.value) { setFile(null); setFileInputKey((key) => key + 1); } }}/></label>
        <div className="admin-form-actions"><Button type="submit" disabled={uploading || !courses.length}>{uploading ? "Uploading…" : "Upload material"}</Button></div>
      </form>
      {!courses.length && !state.loading && <p className="empty-note">No courses are available for material uploads.</p>}
      <div className="admin-toolbar"><input aria-label="Search materials" placeholder="Search title, course, or type" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}/></div>
      {state.loading ? <p className="empty-note">Loading course materials…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> :
        <><RowList rows={shown.map((material) => {
          const canManage = isAdmin || idOf(material.uploadedBy) === idOf(c.user);
          return { key: material._id, lead: "FILE", title: material.title, sub: `${material.courseTitle} • ${material.fileName ?? material.fileUrl ?? ""}${material.uploadedBy?.fullName ? ` • Uploaded by ${material.uploadedBy.fullName}` : ""}`, badge: material.fileType, actions: [
            { label: "Open", run: () => openMaterial(material._id) },
            ...(canManage ? [{ label: "Edit", run: () => beginEdit(material) }] : []),
            ...(canManage ? [{ label: "Delete", run: async () => { if (!confirm(`Delete material "${material.title}"?`)) return; await api("DELETE", `/materials/${material._id}`); c.flash("Material deleted"); } }] : []),
          ] };
        })} empty="No course materials match this search." flash={c.flash} reload={c.reload}/>{matching.length > 0 && <AdminPager page={page} pages={Math.max(1, Math.ceil(matching.length / 20))} onChange={setPage}/>}</>}
    </Panel>
    {editing && <Panel title="Edit course material"><form className="inline-form admin-form" onSubmit={save}>
      <label>Title<input required minLength={2} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)}/></label>
      <label>Description<textarea maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)}/></label>
      <div className="admin-form-actions"><Button type="submit">Save material</Button><Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button></div>
    </form></Panel>}
  </>;
}

function AdminMaterialsPanel({ c, tick }: { c: Ctx; tick: number }) {
  return <MaterialsManagementPanel c={c} tick={tick}/>;
}

function AdminEnrollmentsPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [courseId, setCourseId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [moving, setMoving] = useState<any>(null);
  const [moveGroupId, setMoveGroupId] = useState("");
  const [rosterSearch, setRosterSearch] = useState("");
  const [rosterPage, setRosterPage] = useState(1);
  const coursesState = useLoad(() => get("/courses", { limit: 100 }), [tick]);
  const studentsState = useLoad(() => get("/users", { role: "STUDENT", isActive: true, limit: 100 }), [tick]);
  const courses: any[] = (coursesState.data?.items ?? []).filter((course: any) => course.isActive !== false);
  const selectedCourse = courses.find((course) => course._id === courseId);
  const groups: any[] = (selectedCourse?.groups ?? []).filter((group: any) => group.isActive !== false);
  useEffect(() => {
    if (courses.length && !courses.some((course) => course._id === courseId)) setCourseId(courses[0]._id);
    else if (!courses.length && courseId) setCourseId("");
  }, [courseId, courses]);
  useEffect(() => {
    if (groups.length && !groups.some((group) => group._id === groupId)) setGroupId(groups[0]._id);
    if (!groups.length) setGroupId("");
  }, [courseId, groups, groupId]);
  const roster = useLoad(() => groupId ? get(`/courses/groups/${groupId}/students`) : Promise.resolve(null), [groupId, tick]);
  const enrolled: any[] = roster.data?.students ?? [];
  const matchingEnrollments = enrolled.filter((entry) => `${entry.fullName ?? ""} ${entry.email ?? ""}`.toLowerCase().includes(rosterSearch.trim().toLowerCase()));
  const visibleEnrollments = matchingEnrollments.slice((rosterPage - 1) * 20, rosterPage * 20);
  const enroll = async (event: React.FormEvent) => {
    event.preventDefault();
    try { await post("/courses/enrollments", { studentId, classGroupId: groupId }); c.flash("Student enrolled"); c.reload(); }
    catch (error) { c.flash(error instanceof Error ? error.message : "Could not enroll student"); }
  };
  return <>
    <Panel title="Enrollments">
      {coursesState.loading ? <p className="empty-note">Loading classes…</p> : coursesState.error ? <p className="form-msg form-error">{coursesState.error}</p> :
        <div className="admin-toolbar"><label>Course<select value={courseId} onChange={(e) => setCourseId(e.target.value)}><option value="">Choose course</option>{courses.map((course) => <option key={course._id} value={course._id}>{course.title}</option>)}</select></label>
          <label>Group<select value={groupId} onChange={(e) => setGroupId(e.target.value)}><option value="">Choose group</option>{groups.map((group) => <option key={group._id} value={group._id}>{group.groupName}</option>)}</select></label></div>}
      {groupId && <form className="inline-form admin-form admin-grid-form" onSubmit={enroll}>
        {studentsState.loading ? <p className="empty-note">Loading students…</p> : studentsState.error ? <p className="form-msg form-error">{studentsState.error}</p> :
          <label>Active student<select required value={studentId} onChange={(e) => setStudentId(e.target.value)}><option value="">Choose a student</option>{(studentsState.data?.items ?? []).map((student: any) => <option key={idOf(student)} value={idOf(student)}>{student.fullName} — {student.email}</option>)}</select></label>}
        <Button type="submit" disabled={!studentId}>Enroll student</Button>
      </form>}
    </Panel>
    <Panel title={selectedCourse && groupId ? `${selectedCourse.title} • ${groups.find((group) => group._id === groupId)?.groupName ?? "Group"} roster` : "Class roster"}>
      {groupId && <div className="admin-toolbar"><input aria-label="Search enrolled students" placeholder="Search roster by name or email" value={rosterSearch} onChange={(e) => { setRosterSearch(e.target.value); setRosterPage(1); }}/></div>}
      {roster.loading ? <p className="empty-note">Loading enrollment records…</p> : roster.error ? <p className="form-msg form-error">{roster.error}</p> :
        <><RowList rows={visibleEnrollments.map((entry) => ({ key: entry.enrollmentId, lead: entry.fullName?.[0] ?? "S", title: entry.fullName, sub: `${entry.email}${entry.enrolledAt ? ` • enrolled ${fmtDate(entry.enrolledAt)}` : ""}`, actions: [
          { label: "Move", run: () => { setMoving(entry); setMoveGroupId(""); } },
          { label: "Unenroll", run: async () => { if (!confirm(`Unenroll ${entry.fullName}?`)) return; await api("DELETE", `/courses/enrollments/${entry.enrollmentId}`); c.flash("Student unenrolled"); } },
        ] }))} empty={groupId ? "No students match this search." : "Select a course and class group to view its roster."} flash={c.flash} reload={c.reload}/>{matchingEnrollments.length > 0 && <AdminPager page={rosterPage} pages={Math.max(1, Math.ceil(matchingEnrollments.length / 20))} onChange={setRosterPage}/>}</>}
    </Panel>
    {moving && <Panel title={`Move ${moving.fullName}`}>
      <form className="inline-form admin-form" onSubmit={async (event) => {
        event.preventDefault();
        if (!moveGroupId) return;
        try {
          await api("PATCH", `/courses/enrollments/${moving.enrollmentId}`, { classGroupId: moveGroupId });
          c.flash("Student moved to the selected group");
          setMoving(null);
          setMoveGroupId("");
          c.reload();
        } catch (error) {
          c.flash(error instanceof Error ? error.message : "Could not move student");
        }
      }}>
        <label>Target group<select required value={moveGroupId} onChange={(e) => setMoveGroupId(e.target.value)}><option value="">Choose a group</option>{groups.filter((group: any) => group._id !== groupId).map((group: any) => <option key={group._id} value={group._id}>{group.groupName}</option>)}</select></label>
        <div className="admin-form-actions"><Button type="submit" disabled={!moveGroupId}>Move student</Button><Button variant="ghost" onClick={() => setMoving(null)}>Cancel</Button></div>
      </form>
    </Panel>}
  </>;
}

function AdminSchedulesPanel({ c, tick }: { c: Ctx; tick: number }) {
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
      groups: list(courseData).flatMap((course: any) => (course.groups ?? []).map((group: any) => ({ ...group, courseTitle: course.title, semester: course.semester }))),
      students: list(studentData),
      sheikhs: list(sheikhData),
    };
  }, [tick, filterStudentId]);
  const reset = () => { setEditing(null); setFormOpen(false); setGroupId(""); setDay("MONDAY"); setStart("16:00"); setEnd("17:00"); setSemester(""); };
  const save = async (event: React.FormEvent) => {
    event.preventDefault();
    const body: any = { dayOfWeek, startTime, endTime, semester: semester || undefined };
    try {
      if (editing) await api("PATCH", `/schedules/${editing._id}`, body);
      else await post("/schedules", { ...body, classGroupId: groupId });
      reset(); c.flash(editing ? "Schedule updated" : "Schedule created"); c.reload();
    } catch (error) { c.flash(error instanceof Error ? error.message : "Could not save schedule"); }
  };
  const groups = state.data?.groups ?? [];
  const matching = (state.data?.schedules ?? []).filter((item: any) => {
    const text = `${item.course?.title ?? ""} ${item.classGroup?.groupName ?? ""} ${item.semester ?? ""}`.toLowerCase();
    const matchesSheikh = !filterSheikhId || idOf(item.sheikh) === filterSheikhId;
    return (!filterDay || item.dayOfWeek === filterDay) && matchesSheikh && text.includes(search.trim().toLowerCase());
  });
  const shown = matching.slice((page - 1) * 20, page * 20);
  return <>
    <Panel title="Weekly class schedules">
      <div className="admin-toolbar">
        <input aria-label="Search schedules" placeholder="Search course, group, or semester" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}/>
        <label>Student timetable<select value={filterStudentId} onChange={(e) => { setFilterStudentId(e.target.value); setFilterSheikhId(""); setPage(1); }}><option value="">All schedules</option>{(state.data?.students ?? []).map((student: any) => <option key={idOf(student)} value={idOf(student)}>{student.fullName}</option>)}</select></label>
        <label>Sheikh timetable<select value={filterSheikhId} onChange={(e) => { setFilterSheikhId(e.target.value); setFilterStudentId(""); setPage(1); }}><option value="">All Sheikhs</option>{(state.data?.sheikhs ?? []).map((sheikh: any) => <option key={idOf(sheikh)} value={idOf(sheikh)}>{sheikh.fullName}</option>)}</select></label>
        <label>Filter by day<select value={filterDay} onChange={(e) => { setFilterDay(e.target.value); setPage(1); }}><option value="">All days</option>{["SATURDAY", "SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"].map((day) => <option key={day}>{day}</option>)}</select></label>
        <Button onClick={() => { reset(); setFormOpen(true); }}>Add schedule</Button>
      </div>
      {state.loading ? <p className="empty-note">Loading schedules…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> :
        <><RowList rows={shown.map((item: any) => ({ key: item._id, lead: item.startTime, title: `${item.course?.title ?? "Class"} — ${item.classGroup?.groupName ?? "Group"}`, sub: `${item.dayOfWeek} ${item.startTime}–${item.endTime} • ${item.semester}`, actions: [
          { label: "Edit", run: () => { setFormOpen(true); setEditing(item); setGroupId(item.classGroup?._id); setDay(item.dayOfWeek); setStart(item.startTime); setEnd(item.endTime); setSemester(item.semester ?? ""); } },
          { label: "Delete", run: async () => { if (!confirm("Delete this weekly schedule and notify the class?")) return; await api("DELETE", `/schedules/${item._id}`); c.flash("Schedule deleted"); } },
        ] }))} empty="No schedules found." flash={c.flash} reload={c.reload}/>{matching.length > 0 && <AdminPager page={page} pages={Math.max(1, Math.ceil(matching.length / 20))} onChange={setPage}/>}</>}
    </Panel>
    {formOpen && <Panel title={editing ? "Edit schedule" : "Create schedule"}>
      {!editing && groups.length === 0 && <p className="empty-note">Create a course and class group before adding a schedule.</p>}
      <form className="inline-form admin-form admin-grid-form" onSubmit={save}>
        {!editing && <label>Class group<select required value={groupId} onChange={(e) => { setGroupId(e.target.value); const group = groups.find((item: any) => item._id === e.target.value); if (group) setSemester(group.semester ?? ""); }}><option value="">Choose a group</option>{groups.map((group: any) => <option key={group._id} value={group._id}>{group.courseTitle} — {group.groupName}</option>)}</select></label>}
        <label>Day of week<select value={dayOfWeek} onChange={(e) => setDay(e.target.value)}>{["SATURDAY", "SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY"].map((day) => <option key={day}>{day}</option>)}</select></label>
        <label>Start time<input required type="time" value={startTime} onChange={(e) => setStart(e.target.value)}/></label>
        <label>End time<input required type="time" value={endTime} onChange={(e) => setEnd(e.target.value)}/></label>
        <label>Semester<input maxLength={50} value={semester} onChange={(e) => setSemester(e.target.value)}/></label>
        <div className="admin-form-actions"><Button type="submit">Save schedule</Button><Button variant="ghost" onClick={reset}>Cancel</Button></div>
      </form>
    </Panel>}
  </>;
}

function SheikhLecturesPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [groupId, setGroupId] = useState("");
  const [topic, setTopic] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStart] = useState("16:00");
  const [endTime, setEnd] = useState("17:00");
  const [saving, setSaving] = useState(false);
  const [editingLecture, setEditingLecture] = useState<any>(null);
  const coursesState = useLoad(() => get("/courses", { limit: 100 }), [tick]);
  const lecturesState = useLoad(() => get("/lectures", { limit: 100 }), [tick]);
  const scheduleState = useLoad(
    () => groupId && date ? get("/schedules", { classGroupId: groupId }) : Promise.resolve([]),
    [groupId, date, tick],
  );
  const lectureScheduleState = useLoad(
    () => editingLecture?.classGroup?._id
      ? get("/schedules", { classGroupId: editingLecture.classGroup._id })
      : Promise.resolve([]),
    [editingLecture?._id, tick],
  );
  const groups = list(coursesState.data).flatMap((course: any) =>
    (course.groups ?? [])
      .filter((group: any) => group.isActive !== false && (idOf(group.sheikh) === idOf(c.user) || group.sheikh === idOf(c.user)))
      .map((group: any) => ({ ...group, courseTitle: course.title, courseSemester: course.semester })),
  );
  const selectedGroup = groups.find((group: any) => group._id === groupId);
  const weekdayNames = ["SUNDAY", "MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY"];
  const selectedDay = date ? weekdayNames[new Date(`${date}T00:00:00Z`).getUTCDay()] : "";
  const applicableSchedule = list(scheduleState.data).find((schedule: any) =>
    schedule.dayOfWeek === selectedDay && schedule.semester === selectedGroup?.courseSemester,
  );
  const originalLectureDate = editingLecture?.rescheduleHistory?.[0]?.fromDate ?? editingLecture?.scheduledDate;
  const originalLectureDay = originalLectureDate
    ? weekdayNames[new Date(originalLectureDate).getUTCDay()]
    : "";
  const originalSchedule = list(lectureScheduleState.data).find((schedule: any) => schedule.dayOfWeek === originalLectureDay);
  const create = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      await post("/lectures", { classGroupId: groupId, topic, date });
      setTopic(""); setDate(""); setGroupId("");
      c.flash("Lecture created and meeting link generated");
      c.reload();
    } catch (error) {
      c.flash(error instanceof Error ? error.message : "Could not create lecture");
    } finally {
      setSaving(false);
    }
  };
  const reschedule = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!editingLecture) return;
    setSaving(true);
    try {
      await post(`/lectures/${editingLecture._id}/reschedule`, { date, startTime, endTime });
      setEditingLecture(null);
      setDate(""); setStart("16:00"); setEnd("17:00");
      c.flash("Lecture rescheduled and participants notified");
      c.reload();
    } catch (error) {
      c.flash(error instanceof Error ? error.message : "Could not reschedule lecture");
    } finally {
      setSaving(false);
    }
  };
  return <>
    <Panel title="Create online lecture">
      {coursesState.loading ? <p className="empty-note">Loading assigned groups…</p> : coursesState.error ? <p className="form-msg form-error">{coursesState.error}</p> :
        groups.length === 0 ? <p className="empty-note">No class groups are assigned to you.</p> :
        <form className="inline-form admin-form admin-grid-form" onSubmit={create}>
          <label>Assigned group<select required value={groupId} onChange={(e) => setGroupId(e.target.value)}><option value="">Choose a group</option>{groups.map((group: any) => <option key={group._id} value={group._id}>{group.courseTitle} — {group.groupName}</option>)}</select></label>
          <label>Lecture topic<input required minLength={2} maxLength={200} value={topic} onChange={(e) => setTopic(e.target.value)}/></label>
          <label>Date<input required type="date" value={date} onChange={(e) => setDate(e.target.value)}/></label>
          {groupId && date && (scheduleState.loading
            ? <p className="empty-note">Checking the official group schedule…</p>
            : scheduleState.error
              ? <p className="form-msg form-error" role="alert">{scheduleState.error}</p>
              : applicableSchedule
                ? <p className="empty-note">Official schedule: {applicableSchedule.dayOfWeek}, {applicableSchedule.startTime}–{applicableSchedule.endTime} • {applicableSchedule.semester}. These times will be used for the lecture.</p>
                : <p className="form-msg form-error" role="alert">No official schedule applies to this date and semester. Please contact the Admin to establish or correct the group schedule.</p>)}
          <div className="admin-form-actions"><Button type="submit" disabled={!groupId || !topic.trim() || !date || !applicableSchedule || scheduleState.loading || saving}>{saving ? "Creating…" : "Create lecture"}</Button></div>
        </form>}
    </Panel>
    <Panel title="My lectures">
      {lecturesState.loading ? <p className="empty-note">Loading lectures…</p> : lecturesState.error ? <p className="form-msg form-error">{lecturesState.error}</p> :
        <RowList rows={(lecturesState.data?.items ?? []).map((item: any) => ({
          key: item._id,
          lead: hhmm(item.startsAt),
          title: item.topic,
          sub: `${fmtDate(item.startsAt)} • ${item.classGroup?.course?.title ?? item.classGroup?.groupName ?? ""}`,
          badge: item.status,
          actions: [
            ...(!["CANCELED", "COMPLETED"].includes(item.status) ? [{ label: "Reschedule", run: () => {
              setEditingLecture(item);
              setDate(item.scheduledDate ? new Date(item.scheduledDate).toISOString().slice(0, 10) : "");
              setStart(item.startTime ?? "16:00");
              setEnd(item.endTime ?? "17:00");
            } }] : []),
            ...(!["CANCELED", "COMPLETED"].includes(item.status) ? [{ label: "Cancel", run: async () => { if (!confirm(`Cancel "${item.topic}"?`)) return; await post(`/lectures/${item._id}/cancel`, {}); c.flash("Lecture canceled"); c.reload(); } }] : []),
          ],
        }))} empty="No lectures have been created." flash={c.flash} reload={c.reload}/>}
    </Panel>
    {editingLecture && <Panel title={`Exceptional reschedule: ${editingLecture.topic}`}>
      <p className="empty-note">This changes only this lecture. The recurring Schedule managed by the Admin will not change.</p>
      {lectureScheduleState.loading
        ? <p className="empty-note">Loading the original recurring Schedule…</p>
        : lectureScheduleState.error
          ? <p className="form-msg form-error">{lectureScheduleState.error}</p>
          : <p className="empty-note">Original recurring Schedule: {originalSchedule ? `${originalSchedule.dayOfWeek}, ${originalSchedule.startTime}–${originalSchedule.endTime} • ${originalSchedule.semester}` : "No matching Schedule entry found."}</p>}
      {editingLecture.rescheduleHistory?.length > 0 && <div className="updates">
        {editingLecture.rescheduleHistory.map((entry: any, index: number) => <p key={`${entry.changedAt ?? index}-${index}`}><i className="gold"/><span><b>Previous timing: {entry.fromDate ? new Date(entry.fromDate).toLocaleDateString() : ""} • {entry.fromStartTime}–{entry.fromEndTime}</b><small>{entry.reason ?? "Rescheduled"}{entry.changedAt ? ` • ${fmtDate(entry.changedAt)}` : ""}</small></span></p>)}
      </div>}
      <p className="empty-note">Current lecture timing: {editingLecture.startTime}–{editingLecture.endTime}. Enter the exceptional date and time for this lecture only.</p>
      <form className="inline-form admin-form admin-grid-form" onSubmit={reschedule}>
        <label>Date<input required type="date" value={date} onChange={(e) => setDate(e.target.value)}/></label>
        <label>Start time<input required type="time" value={startTime} onChange={(e) => setStart(e.target.value)}/></label>
        <label>End time<input required type="time" value={endTime} onChange={(e) => setEnd(e.target.value)}/></label>
        <div className="admin-form-actions"><Button type="submit" disabled={saving}>{saving ? "Saving…" : "Save reschedule"}</Button><Button variant="ghost" onClick={() => setEditingLecture(null)}>Cancel</Button></div>
      </form>
    </Panel>}
  </>;
}

function AdminLecturesPanel({ c, tick }: { c: Ctx; tick: number }) {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [classGroupId, setClassGroupId] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const groupsState = useLoad(() => get("/courses", { limit: 100 }), [tick]);
  const state = useLoad(() => get("/lectures", { page, limit: 20, search: search || undefined, status: status || undefined, classGroupId: classGroupId || undefined, from: from || undefined, to: to || undefined }), [page, search, status, classGroupId, from, to, tick]);
  const groups = (groupsState.data?.items ?? []).flatMap((course: any) => (course.groups ?? []).map((group: any) => ({ ...group, courseTitle: course.title })));
  return <>
    <Panel title="Online lecture monitoring (read-only)">
      <div className="admin-toolbar">
        <input aria-label="Search lectures" placeholder="Search lecture topic" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }}/>
        <label>Status<select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}><option value="">All statuses</option>{["SCHEDULED", "ONGOING", "COMPLETED", "RESCHEDULED", "CANCELED"].map((value) => <option key={value}>{value}</option>)}</select></label>
        <label>Class group<select value={classGroupId} onChange={(e) => { setClassGroupId(e.target.value); setPage(1); }}><option value="">All groups</option>{groups.map((group: any) => <option key={group._id} value={group._id}>{group.courseTitle} — {group.groupName}</option>)}</select></label>
        <label>From<input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }}/></label>
        <label>To<input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }}/></label>
      </div>
      {state.loading ? <p className="empty-note">Loading lectures…</p> : state.error ? <p className="form-msg form-error">{state.error}</p> :
        <RowList rows={(state.data?.items ?? []).map((item: any) => ({ key: item._id, lead: hhmm(item.startsAt), title: item.topic, sub: `${fmtDate(item.startsAt)} • ${item.classGroup?.course?.title ?? item.classGroup?.groupName ?? ""}`, badge: item.status }))} empty="No lectures match these filters." flash={c.flash} reload={c.reload}/>}
      {state.data?.pagination && <AdminPager page={state.data.pagination.page} pages={state.data.pagination.totalPages} onChange={setPage}/>}
    </Panel>
  </>;
}

function Overview({ c, setNav }: { c: Ctx; setNav: (n: string) => void }) {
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
      .map((r) => r.reason instanceof Error ? r.reason.message : "A dashboard section could not be loaded.");
    return { courses: v(courses), lectures: v(lects), unread: v(unread)?.count ?? 0, extra: v(extra), errors };
  }, [idOf(c.child), studentId]);
  const d = s.data;
  const nCourses = d ? (d.courses?.pagination?.total ?? list(d.courses).length) : "…";
  const lectures = d ? lectureRows(c, list(d.lectures)) : [];
  const cards: [string, string, string][] = !d ? [["…", "Loading", ""], ["…", "", ""], ["…", "", ""]] : {
    Student: [[`${Math.round((Number(d.extra?.[0]?.current?.completedJuzCount ?? 0) / 30) * 100)}%`, "Quran memorization", `${d.extra?.[0]?.current?.completedJuzCount ?? 0} of 30 Juz`], [String(nCourses), "Enrolled courses", c.user.currentSemester ?? ""], [String(d.extra?.[3]?.count ?? d.unread ?? 0), "Unread notifications", "Messages"]],
    Parent: [[String(list(d.extra).length), "Linked children", c.child ? nm(c.child.student ?? c.child) : "Link a child below"], [String(lectures.length), "Upcoming lectures", "For selected child"], [String(d.unread), "Unread notifications", "Messages tab"]],
    Sheikh: [[String(nCourses), "Assigned courses", ""], [String(lectures.length), "Upcoming lectures", "Next sessions"], [String(d.unread), "Unread notifications", ""]],
    Admin: [[String(d.extra?.pagination?.total ?? "—"), "Users", "All roles"], [String(nCourses), "Courses", ""], [String(lectures.length), "Upcoming lectures", ""]],
  }[role] as [string, string, string][];
  return <>
    {d && d.errors?.length > 0 && <p className="form-msg form-error" role="alert">{d.errors.join(" • ")}</p>}
    <div className="metric-grid">{cards.map((x, i) => <article key={i}><div className={`metric-icon m${i}`}><Icon name={i === 0 ? "book" : i === 1 ? "check" : "award"}/></div><div><b>{x[0]}</b><span>{x[1]}</span><small>{x[2]}</small></div></article>)}</div>
    <div className="dash-cols">
      <Panel title="Upcoming lectures" action={role === "Parent" ? undefined : role === "Sheikh" ? "Attendance" : "All lectures"} onAction={() => setNav(role === "Sheikh" ? "Attendance" : "Lectures")}><RowList rows={lectures} empty="No upcoming lectures." flash={c.flash} reload={c.reload}/></Panel>
      {role === "Student" ? <ProgressPanel studentId={studentId}/> : role === "Parent" ? <ProgressPanel studentId={idOf(c.child?.student ?? c.child)}/> : <Panel title="Quick links"><div className="updates">{(sections[role].slice(1, 5)).map((x) => <p key={x.nav}><i className="green"/><span><b style={{ cursor: "pointer" }} onClick={() => setNav(x.nav)}>{x.nav}</b><small>Open {x.nav.toLowerCase()}</small></span></p>)}</div></Panel>}
    </div>
  </>;
}

function AttendanceModal({ lectureId, onClose, flash }: { lectureId: string; onClose: () => void; flash: (m: string) => void }) {
  const s = useLoad(() => get(`/lectures/${lectureId}/attendance`), [lectureId]);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const students: any[] = s.data?.students ?? [];
  const save = async () => {
    const entries = students.map((x) => ({ studentId: idOf(x.student), status: marks[idOf(x.student)] ?? x.attendance?.status ?? "PRESENT" }));
    try { await api("PUT", `/lectures/${lectureId}/attendance`, { entries }); flash("Attendance saved; parents of absent students were notified"); onClose(); } catch (e) { flash(e instanceof Error ? e.message : "Failed"); }
  };
  return <div className="modal-backdrop" onClick={onClose}><div className="modal" onClick={(e) => e.stopPropagation()}>
    <div className="panel-title"><h3>Record attendance{s.data?.lecture ? ` — ${s.data.lecture.topic}` : ""}</h3><button onClick={onClose}>Close</button></div>
    {s.loading ? <p className="empty-note">Loading…</p> : s.error ? <p className="form-error">{s.error}</p> : students.length === 0 ? <p className="empty-note">No students enrolled.</p> :
      students.map((x) => { const id = idOf(x.student); return <div className="schedule-item" key={id}><div><h4>{x.student.fullName}</h4></div>
        <select value={marks[id] ?? x.attendance?.status ?? "PRESENT"} onChange={(e) => setMarks({ ...marks, [id]: e.target.value })}>{["PRESENT", "ABSENT", "LATE", "EXCUSED"].map((o) => <option key={o}>{o}</option>)}</select></div>; })}
    <Button onClick={save}>Save attendance</Button></div></div>;
}

function LectureDetailsModal({ lectureId, onClose, flash }: { lectureId: string; onClose: () => void; flash: (message: string) => void }) {
    const state = useLoad(() => get(`/lectures/${lectureId}`), [lectureId]);
    const lecture = state.data;
    const canJoin = lecture?.joinAvailable === true;
    const showJoinWindow = lecture && !canJoin && ["SCHEDULED", "RESCHEDULED"].includes(lecture.status);
    return <div className="modal-backdrop" onClick={onClose}><div className="modal" onClick={(event) => event.stopPropagation()}>
      <div className="panel-title"><h3>{lecture?.topic ?? "Lecture details"}</h3><button onClick={onClose}>Close</button></div>
      {state.loading ? <p className="empty-note">Loading lecture details…</p> : state.error ? <p className="form-error">{state.error}</p> : lecture &&
        <>
          <p>{lectureDetails(lecture)}</p>
          <p>Status: <span className="status">{lecture.status}</span></p>
          {showJoinWindow && <p className="empty-note">{joinWindowMessage(lecture)}</p>}
          {canJoin && <Button onClick={async () => {
            try { await joinLecture(lectureId); } catch (error) { flash(error instanceof Error ? error.message : "Could not join lecture"); }
          }}>Join lecture</Button>}
        </>}
    </div></div>;
}

function Dashboard({ user, setRoute, onLogout }: { user: User; setRoute:(r:Route)=>void; onLogout: () => void }) {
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
  const [unread, setUnread] = useState(0);
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 4500); };
  const reload = () => setTick((t) => t + 1);
  useEffect(() => { if (user.role === "PARENT") get("/auth/children").then((d) => { const l = list(d); setChildren(l); setChildId((id) => id || idOf(l[0]?.student ?? l[0]) || ""); }).catch(() => {}); }, [idOf(user), tick]);
  useEffect(() => { get("/notifications/unread-count").then((d: any) => setUnread(d?.count ?? 0)).catch(() => {}); }, [tick, nav]);
  const child = children.map((x) => x.student ?? x).find((s) => idOf(s) === childId);
  const ctx: Ctx = {
    user,
    child,
    reload,
    flash,
    openAttendance: setAttLecture,
    openLectureDetails: setLectureDetailsId,
    openRevisionProgress: () => setNav("Revision progress"),
  };
  const section = navItems.find((x) => x.nav === nav) ?? navItems[0];
  const data = useLoad(() => (section.load ? section.load(ctx) : Promise.resolve([] as Row[])), [nav, tick, childId, idOf(user)]);
  const today = new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
  const [linkEmail, setLinkEmail] = useState("");
  const link = async (e: React.FormEvent) => { e.preventDefault(); try { await post("/auth/children", { studentEmail: linkEmail }); setLinkEmail(""); flash("Child account linked"); reload(); } catch (err) { flash(err instanceof Error ? err.message : "Failed"); } };
  const needsChild = role === "Parent" && ["Progress", "Schedules", "Attendance"].includes(nav) && !childId;
  return <div className="dashboard">
    <aside className={sideOpen?"open":""}><Logo/><button className="side-close" onClick={()=>setSideOpen(false)}><Icon name="close"/></button><div className="side-label">WORKSPACE</div>{navItems.map(x=><button key={x.nav} className={nav===x.nav?"active":""} onClick={()=>{setNav(x.nav);setSideOpen(false)}}><Icon name={x.icon}/>{x.nav}</button>)}<div className="side-bottom"><button onClick={onLogout}><Icon name="arrow"/>Sign out</button></div></aside>
    <div className="dashboard-main">
      <header><button className="dash-menu" onClick={()=>setSideOpen(true)}><Icon name="menu"/></button><div className="crumb"><span>Workspace</span><b>{nav}</b></div>
        <div className="header-actions">
          {role === "Parent" && children.length > 0 && <div className="role-demo"><small>Child</small><select value={childId} onChange={(e) => setChildId(e.target.value)}>{children.map((x) => { const s = x.student ?? x; return <option key={idOf(s)} value={idOf(s)}>{nm(s)}</option>; })}</select></div>}
          <button className={`circle-btn ${unread ? "notify" : ""}`} aria-label="Notifications" onClick={() => setNav(["Messages", "Announcements"].find((n) => navItems.some((x) => x.nav === n)) ?? "Overview")}><Icon name="bell"/></button>
          <span className="avatar" title={user.email}>{nm(user).split(" ").map((p) => p[0]).slice(0, 2).join("").toUpperCase()}</span></div></header>
      <main>
        <div className="welcome"><div><span className="eyebrow">{role.toUpperCase()} WORKSPACE</span><h1>Assalamu alaikum, {nm(user)}</h1><p>{user.email}</p></div><div className="date-chip"><Icon name="calendar"/><div><small>TODAY</small><b>{today}</b></div></div></div>
        {toast && <p className="form-msg form-ok toast" role="status">{toast}</p>}
        {section.custom === "overview" ? <Overview c={ctx} setNav={setNav}/> :
         role === "Student" && section.custom === "progress" ? <StudentProgressPanel c={ctx}/> :
         role === "Student" && section.custom === "revisions" ? <StudentRevisionsPanel c={ctx} tick={tick}/> :
         section.custom === "progress" ? <ProgressPanel studentId={role === "Parent" ? childId : idOf(user)}/> :
         section.custom === "announce" && role === "Admin" ? <AnnouncePanel flash={flash}/> :
         (role === "Admin" || role === "Sheikh") && section.custom === "studentRecords" ? <StudentRecordsPanel c={ctx} tick={tick}/> :
         role === "Student" && section.custom === "materials" ? <StudentMaterialsPanel c={ctx} tick={tick}/> :
         role === "Student" && section.custom === "attendance" ? <StudentAttendancePanel c={ctx}/> :
         role === "Student" && section.custom === "lectures" ? <StudentLecturesPanel c={ctx} tick={tick}/> :
         role === "Student" && section.custom === "announcements" ? <StudentAnnouncementsPanel c={ctx}/> :
         role === "Admin" && section.custom === "settings" ? <AdminSettingsPanel user={user} flash={flash}/> :
         role === "Student" && section.custom === "settings" ? <StudentSettingsPanel user={user} flash={flash}/> :
         role === "Admin" && section.custom === "users" ? <AdminUsersPanel c={ctx} tick={tick}/> :
         role === "Admin" && section.custom === "courses" ? <AdminCoursesPanel c={ctx} tick={tick}/> :
         role === "Admin" && section.custom === "materials" ? <AdminMaterialsPanel c={ctx} tick={tick}/> :
         role === "Admin" && section.custom === "enrollments" ? <AdminEnrollmentsPanel c={ctx} tick={tick}/> :
         role === "Admin" && section.custom === "schedules" ? <AdminSchedulesPanel c={ctx} tick={tick}/> :
         role === "Admin" && section.custom === "lectures" ? <AdminLecturesPanel c={ctx} tick={tick}/> :
         role === "Sheikh" && section.custom === "materials" ? <MaterialsManagementPanel c={ctx} tick={tick}/> :
         role === "Sheikh" && section.custom === "lectures" ? <SheikhLecturesPanel c={ctx} tick={tick}/> :
         <Panel title={nav}>
           {needsChild ? <p className="empty-note">Link a child account first.</p> : data.loading ? <p className="empty-note">Loading…</p> : data.error ? <p className="form-error">{data.error}</p> :
            <RowList rows={data.data ?? []} empty="Nothing to show yet." flash={flash} reload={reload}/>}
           {role === "Parent" && nav === "My children" && <form className="inline-form" onSubmit={link}><input required type="email" placeholder="Student's email to link" value={linkEmail} onChange={(e) => setLinkEmail(e.target.value)}/><Button type="submit">Link child</Button></form>}
         </Panel>}
      </main>
    </div>
    {attLecture && <AttendanceModal lectureId={attLecture} onClose={() => { setAttLecture(""); reload(); }} flash={flash}/>}
    {lectureDetailsId && <LectureDetailsModal lectureId={lectureDetailsId} onClose={() => setLectureDetailsId("")} flash={flash}/>}
  </div>;
}

function QuranPage({setRoute}:{setRoute:(r:Route)=>void}) {
  const [selected,setSelected]=useState(1);
  const surahs=[["Al-Fatihah","The Opening",7],["Al-Baqarah","The Cow",286],["Ali 'Imran","Family of Imran",200],["An-Nisa","The Women",176],["Al-Ma'idah","The Table Spread",120],["Al-An'am","The Cattle",165]];
  return <div className="quran-browser"><Navbar setRoute={setRoute} arabic={false} setArabic={()=>{}}/><div className="quran-heading"><span className="eyebrow">THE NOBLE QURAN</span><h1>Read. Listen. Reflect.</h1><p>A focused space for the words that guide every journey.</p><div className="quran-search"><Icon name="search"/><input placeholder="Search Surah, Ayah, or keyword..."/><kbd>⌘ K</kbd></div></div><div className="quran-layout"><aside><div className="surah-filter"><b>Surahs</b><button>Order ▾</button></div>{surahs.map((s,i)=><button className={selected===i?"active":""} onClick={()=>setSelected(i)} key={s[0]}><span>{i+1}</span><div><b>{s[0]}</b><small>{s[1]} • {s[2]} Ayahs</small></div><em>{["الفاتحة","البقرة","آل عمران","النساء","المائدة","الأنعام"][i]}</em></button>)}</aside><main><div className="reading-top"><button>← Previous</button><div><span>٢</span><h2>Al-Baqarah</h2><p>The Cow • Madinah • 286 Ayahs</p></div><button>Next →</button></div><div className="bismillah">بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ</div>{[["١","الٓمٓ","Alif-Lām-Mīm."],["٢","ذَٰلِكَ الْكِتَابُ لَا رَيْبَ ۛ فِيهِ ۛ هُدًى لِّلْمُتَّقِينَ","This is the Book! There is no doubt about it—a guide for those mindful of Allah."],["٣","الَّذِينَ يُؤْمِنُونَ بِالْغَيْبِ وَيُقِيمُونَ الصَّلَاةَ وَمِمَّا رَزَقْنَاهُمْ يُنفِقُونَ","Who believe in the unseen, establish prayer, and donate from what We have provided for them."]].map(x=><article className="ayah" key={x[0]}><div><span>{x[0]}</span><button><Icon name="play" size={16}/></button><button><Icon name="bookmark" size={16}/></button></div><p className="arabic">{x[1]}</p><p>{x[2]}</p><details><summary>Tafsir & reflection</summary><p>This verse offers guidance and a clear foundation for thoughtful study.</p></details></article>)}</main></div></div>
}

export default function App() {
  const [route,setRouteState]=useState<Route>((location.hash.slice(1)||"home") as Route);
  const [arabic,setArabic]=useState(false);
  const [user,setUser]=useState<User|null>(null);
  const [booting,setBooting]=useState(Boolean(tokenStore.get()));
  const [resetToken,setResetToken]=useState("");
  const setRoute=(r:Route)=>{location.hash=r;setRouteState(r);window.scrollTo({top:0,behavior:"smooth"})};
  useEffect(()=>{const fn=()=>setRouteState((location.hash.slice(1)||"home") as Route);addEventListener("hashchange",fn);return()=>removeEventListener("hashchange",fn)},[]);
  useEffect(()=>{document.documentElement.dir=arabic?"rtl":"ltr";document.documentElement.lang=arabic?"ar":"en"},[arabic]);
  // restore the session; a password-reset e-mail link opens /reset-password?token=...
  useEffect(()=>{
    const params=new URLSearchParams(location.search);
    if(location.pathname==="/reset-password"&&params.get("token")){setResetToken(params.get("token")!);history.replaceState(null,"","/#reset");setRouteState("reset")}
    if(tokenStore.get()) auth.me().then(setUser).catch(()=>tokenStore.clear()).finally(()=>setBooting(false));
    const out=()=>{setUser(null);setRoute("login")};
    addEventListener("alitqan:logout",out);return()=>removeEventListener("alitqan:logout",out);
  },[]);
  const onAuthed=(u:User)=>{setUser(u);setRoute("dashboard")};
  const logout=()=>{tokenStore.clear();setUser(null);setRoute("home")};
  if(booting) return <div className="boot">Loading…</div>;
  if(route==="dashboard") return user ? <Dashboard user={user} setRoute={setRoute} onLogout={logout}/> : <AuthPage mode="login" setRoute={setRoute} onAuthed={onAuthed} resetToken={resetToken} setResetToken={setResetToken}/>;
  if(route==="quran") return <QuranPage setRoute={setRoute}/>;
  if(["login","register"].includes(route)&&user) return <Dashboard user={user} setRoute={setRoute} onLogout={logout}/>;
  if(["login","register","forgot","reset"].includes(route)) return <AuthPage mode={route as "login"|"register"|"forgot"|"reset"} setRoute={setRoute} onAuthed={onAuthed} resetToken={resetToken} setResetToken={setResetToken}/>;
  return <Home setRoute={setRoute} arabic={arabic} setArabic={setArabic}/>;
}
