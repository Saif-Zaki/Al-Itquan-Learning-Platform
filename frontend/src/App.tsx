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

const Button = ({ children, variant = "primary", onClick, type = "button" }: { children: React.ReactNode; variant?: string; onClick?: () => void; type?: "button" | "submit" }) =>
  <button className={`btn btn-${variant}`} onClick={onClick} type={type}>{children}</button>;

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
type Section = { nav: string; icon: string; load?: (c: Ctx) => Promise<Row[]>; custom?: "overview" | "progress" | "announce" };
type Ctx = { user: User; child?: any; reload: () => void; flash: (m: string) => void; openAttendance: (lectureId: string) => void };

const list = (d: any): any[] => (Array.isArray(d) ? d : d?.items ?? d?.students ?? d?.history?.items ?? []);
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "");
const hhmm = (d?: string) => (d ? new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "•");
const nm = (u: any) => (u?.fullName ? shortName(u.fullName) : "");
const idOf = (x: any) => x?._id ?? x?.id;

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
  sub: `${fmtDate(l.startsAt)} • ${l.classGroup?.course?.title ?? l.classGroup?.groupName ?? ""}`,
  badge: l.status,
  actions: [
    ...(["STUDENT", "SHEIKH"].includes(c.user.role) && l.status !== "CANCELED" ? [{ label: "Join", run: () => joinLecture(l._id) }] : []),
    ...(c.user.role === "SHEIKH" ? [{ label: "Attendance", run: () => c.openAttendance(l._id) }] : []),
    ...(c.user.role === "ADMIN" && !["CANCELED", "COMPLETED"].includes(l.status) ? [{ label: "Cancel", run: async () => { if (confirm("Cancel this lecture and notify everyone?")) { await post(`/lectures/${l._id}/cancel`); c.reload(); c.flash("Lecture canceled"); } } }] : []),
  ],
}));
const scheduleRows = (items: any[]): Row[] => items.map((s) => ({ key: s._id, lead: s.startTime, title: s.course?.title ?? "Class", sub: `${s.dayOfWeek} ${s.startTime}–${s.endTime} • ${s.classGroup?.groupName ?? ""}${s.sheikh ? " • " + nm(s.sheikh) : ""}`, badge: s.semester }));
const courseRows = (items: any[]): Row[] => items.map((c) => ({
  key: c._id, lead: "✦", title: c.title,
  sub: [c.semester, c.myGroup?.groupName, c.groups?.map((g: any) => `${g.groupName} ${g.currentEnrolled}/${g.maxStudents}`).join(", "), c.assignedSheikhs?.map(nm).join(", ")].filter(Boolean).join(" • "),
  badge: c.category?.replace(/_/g, " "),
}));
const notifRows = (items: any[]): Row[] => items.map((n) => ({ key: n._id, lead: n.isRead ? "•" : "●", title: n.title, sub: `${n.message} — ${fmtDate(n.sentAt ?? n.createdAt)}`, badge: n.type, actions: n.isRead ? [] : [{ label: "Mark read", run: async () => { await api("PATCH", `/notifications/${n._id}/read`, {}); } }] }));
const annRows = (items: any[]): Row[] => items.map((a) => ({ key: a._id, lead: "📢", title: a.title, sub: `${a.content} — ${fmtDate(a.publishedAt ?? a.createdAt)}`, badge: a.targetAudience }));
const upcoming = (c: Ctx) => get("/lectures", { upcoming: true, limit: 8 }).then((d) => lectureRows(c, list(d)));
const sid = (c: Ctx) => (c.user.role === "PARENT" ? idOf(c.child) : c.user._id);

const sections: Record<Role, Section[]> = {
  Student: [
    { nav: "Overview", icon: "home", custom: "overview" },
    { nav: "My courses", icon: "book", load: () => get("/courses").then((d) => courseRows(list(d))) },
    { nav: "Schedule", icon: "calendar", load: () => get("/schedules").then((d) => scheduleRows(list(d))) },
    { nav: "Lectures", icon: "play", load: (c) => upcoming(c) },
    { nav: "Quran progress", icon: "chart", custom: "progress" },
    { nav: "Achievements", icon: "award", load: (c) => get(`/academic/points/${sid(c)}`).then((d: any) => [{ key: "bal", lead: "★", title: `${d.balance ?? 0} points`, sub: "Total balance" }, ...list(d.recent).map((p: any) => ({ key: p._id, lead: p.points > 0 ? `+${p.points}` : `${p.points}`, title: p.description ?? p.reason, sub: fmtDate(p.createdAt), badge: p.reason?.replace(/_/g, " ") }))]) },
    { nav: "Messages", icon: "message", load: () => get("/notifications").then((d) => notifRows(list(d))) },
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
    { nav: "Schedule", icon: "calendar", load: () => get("/schedules").then((d) => scheduleRows(list(d))) },
    { nav: "Materials", icon: "file", load: async (c) => {
      const out: Row[] = [];
      for (const course of list(await get("/courses"))) for (const m of list(await get(`/materials/course/${course._id}`).catch(() => []))) {
        out.push({ key: m._id, lead: "📄", title: m.title, sub: `${course.title} • ${m.fileName ?? ""}`, badge: m.fileType, actions: [{ label: "Open", run: () => openMaterial(m._id) }, { label: "Delete", run: async () => { if (confirm("Delete this material?")) { await api("DELETE", `/materials/${m._id}`); c.reload(); } } }] });
      }
      return out;
    } },
    { nav: "Attendance", icon: "check", load: (c) => get("/lectures", { limit: 15 }).then((d) => lectureRows(c, list(d))) },
    { nav: "Evaluations", icon: "chart", load: async () => [{ key: "tip", lead: "ℹ", title: "Evaluate from the Students tab", sub: "Choose a student and press Evaluate. Parents are notified automatically." }] },
    { nav: "Messages", icon: "message", load: () => get("/notifications").then((d) => notifRows(list(d))) },
  ],
  Admin: [
    { nav: "Overview", icon: "home", custom: "overview" },
    { nav: "Users", icon: "users", load: (c) => get("/users", { limit: 30 }).then((d) => list(d).map((u: any) => ({ key: u._id, lead: u.role[0], title: u.fullName, sub: u.email, badge: `${u.role}${u.isActive ? "" : " • INACTIVE"}`, actions: u._id === c.user._id ? [] : [{ label: u.isActive ? "Deactivate" : "Activate", run: async () => { await api("PATCH", `/users/${u._id}/status`, { isActive: !u.isActive }); c.reload(); } }] }))) },
    { nav: "Courses & groups", icon: "book", load: () => get("/courses").then((d) => courseRows(list(d))) },
    { nav: "Schedules", icon: "calendar", load: () => get("/schedules").then((d) => scheduleRows(list(d))) },
    { nav: "Lectures", icon: "play", load: (c) => get("/lectures", { limit: 20 }).then((d) => lectureRows(c, list(d))) },
    { nav: "Announcements", icon: "bell", custom: "announce" },
    { nav: "Reports", icon: "chart", custom: "overview" },
    { nav: "Settings", icon: "settings", custom: "overview" },
  ],
};

function Panel({title,action,children}:{title:string;action?:string;children:React.ReactNode}) {return <section className="panel"><div className="panel-title"><h3>{title}</h3>{action&&<button>{action} <Icon name="arrow" size={14}/></button>}</div>{children}</section>}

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

function AnnouncePanel({ flash }: { flash: (m: string) => void }) {
  const [n, setN] = useState(0);
  const [form, setForm] = useState({ title: "", content: "", targetAudience: "ALL" });
  const s = useLoad(() => get("/notifications/announcements").then((d) => annRows(list(d))), [n]);
  const send = async (e: React.FormEvent) => { e.preventDefault(); try { await post("/notifications/announcements", form); setForm({ title: "", content: "", targetAudience: "ALL" }); flash("Announcement sent"); setN(n + 1); } catch (err) { flash(err instanceof Error ? err.message : "Failed"); } };
  return <><Panel title="New announcement"><form className="inline-form" onSubmit={send}>
    <input required minLength={2} placeholder="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })}/>
    <textarea required minLength={2} placeholder="Message" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })}/>
    <select value={form.targetAudience} onChange={(e) => setForm({ ...form, targetAudience: e.target.value })}>{["ALL", "STUDENTS", "SHEIKHS", "PARENTS"].map((a) => <option key={a}>{a}</option>)}</select>
    <Button type="submit">Send announcement</Button></form></Panel>
    <Panel title="Recent announcements">{s.loading ? <p className="empty-note">Loading…</p> : <RowList rows={s.data ?? []} empty="No announcements yet." flash={flash} reload={() => setN(n + 1)}/>}</Panel></>;
}

function Overview({ c, setNav }: { c: Ctx; setNav: (n: string) => void }) {
  const role = roleLabel(c.user.role);
  const s = useLoad(async () => {
    const [courses, lects, unread, extra] = await Promise.allSettled([
      get("/courses", c.user.role === "PARENT" && c.child ? { studentId: idOf(c.child) } : undefined),
      get("/lectures", { upcoming: true, limit: 6, studentId: c.user.role === "PARENT" ? idOf(c.child) : undefined }),
      get("/notifications/unread-count"),
      c.user.role === "ADMIN" ? get("/users", { limit: 1 }) : c.user.role === "STUDENT" ? get(`/academic/quran-progress/${c.user._id}`) : c.user.role === "PARENT" ? get("/auth/children") : Promise.resolve(null),
    ]);
    const v = (r: PromiseSettledResult<any>) => (r.status === "fulfilled" ? r.value : null);
    return { courses: v(courses), lectures: v(lects), unread: v(unread)?.count ?? 0, extra: v(extra) };
  }, [c.child?._id, c.user._id]);
  const d = s.data;
  const nCourses = d ? (d.courses?.pagination?.total ?? list(d.courses).length) : "…";
  const lectures = d ? lectureRows(c, list(d.lectures)) : [];
  const cards: [string, string, string][] = !d ? [["…", "Loading", ""], ["…", "", ""], ["…", "", ""]] : {
    Student: [[`${Math.round((Number(d.extra?.current?.completedJuzCount ?? 0) / 30) * 100)}%`, "Quran memorization", `${d.extra?.current?.completedJuzCount ?? 0} of 30 Juz`], [String(nCourses), "Enrolled courses", c.user.currentSemester ?? ""], [String(lectures.length), "Upcoming lectures", "Next 7 days"]],
    Parent: [[String(list(d.extra).length), "Linked children", c.child ? nm(c.child.student ?? c.child) : "Link a child below"], [String(lectures.length), "Upcoming lectures", "For selected child"], [String(d.unread), "Unread notifications", "Messages tab"]],
    Sheikh: [[String(nCourses), "Assigned courses", ""], [String(lectures.length), "Upcoming lectures", "Next sessions"], [String(d.unread), "Unread notifications", ""]],
    Admin: [[String(d.extra?.pagination?.total ?? "—"), "Users", "All roles"], [String(nCourses), "Courses", ""], [String(lectures.length), "Upcoming lectures", ""]],
  }[role] as [string, string, string][];
  return <>
    <div className="metric-grid">{cards.map((x, i) => <article key={i}><div className={`metric-icon m${i}`}><Icon name={i === 0 ? "book" : i === 1 ? "check" : "award"}/></div><div><b>{x[0]}</b><span>{x[1]}</span><small>{x[2]}</small></div></article>)}</div>
    <div className="dash-cols">
      <Panel title="Upcoming lectures" action="All lectures"><RowList rows={lectures} empty="No upcoming lectures." flash={c.flash} reload={c.reload}/></Panel>
      {role === "Student" ? <ProgressPanel studentId={c.user._id}/> : role === "Parent" ? <ProgressPanel studentId={idOf(c.child?.student ?? c.child)}/> : <Panel title="Quick links"><div className="updates">{(sections[role].slice(1, 5)).map((x) => <p key={x.nav}><i className="green"/><span><b style={{ cursor: "pointer" }} onClick={() => setNav(x.nav)}>{x.nav}</b><small>Open {x.nav.toLowerCase()}</small></span></p>)}</div></Panel>}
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
  const [unread, setUnread] = useState(0);
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(""), 4500); };
  const reload = () => setTick((t) => t + 1);
  useEffect(() => { if (user.role === "PARENT") get("/auth/children").then((d) => { const l = list(d); setChildren(l); setChildId((id) => id || idOf(l[0]?.student ?? l[0]) || ""); }).catch(() => {}); }, [user._id, tick]);
  useEffect(() => { get("/notifications/unread-count").then((d: any) => setUnread(d?.count ?? 0)).catch(() => {}); }, [tick, nav]);
  const child = children.map((x) => x.student ?? x).find((s) => idOf(s) === childId);
  const ctx: Ctx = { user, child, reload, flash, openAttendance: setAttLecture };
  const section = navItems.find((x) => x.nav === nav) ?? navItems[0];
  const data = useLoad(() => (section.load ? section.load(ctx) : Promise.resolve([] as Row[])), [nav, tick, childId, user._id]);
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
         section.custom === "progress" ? <ProgressPanel studentId={role === "Parent" ? childId : user._id}/> :
         section.custom === "announce" ? <AnnouncePanel flash={flash}/> :
         <Panel title={nav}>
           {needsChild ? <p className="empty-note">Link a child account first.</p> : data.loading ? <p className="empty-note">Loading…</p> : data.error ? <p className="form-error">{data.error}</p> :
            <RowList rows={data.data ?? []} empty="Nothing to show yet." flash={flash} reload={reload}/>}
           {role === "Parent" && nav === "My children" && <form className="inline-form" onSubmit={link}><input required type="email" placeholder="Student's email to link" value={linkEmail} onChange={(e) => setLinkEmail(e.target.value)}/><Button type="submit">Link child</Button></form>}
         </Panel>}
      </main>
    </div>
    {attLecture && <AttendanceModal lectureId={attLecture} onClose={() => { setAttLecture(""); reload(); }} flash={flash}/>}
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
