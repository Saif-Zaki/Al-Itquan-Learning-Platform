import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(__dirname, '../diagrams');
fs.mkdirSync(OUT_DIR, { recursive: true });

// Academic Palette
const C = {
  navy: '#1E3A5F',
  navyLight: '#2E5485',
  navyBg: '#EDF3FA',
  emerald: '#1B6B52',
  emeraldBg: '#EAF5F0',
  amber: '#B45309',
  amberBg: '#FEF5E7',
  slate: '#334155',
  slateMuted: '#64748B',
  slateBg: '#F8FAFC',
  border: '#CBD5E1',
  line: '#475569',
  purple: '#5B21B6',
  purpleBg: '#F3EEFC',
  rose: '#9F1239',
  roseBg: '#FDF2F4',
  white: '#FFFFFF',
};

const FONT = 'Segoe UI, Arial, Helvetica, sans-serif';
const MONO = 'Consolas, Courier New, monospace';

const esc = (s) =>
  String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function svgOpen(w, h, title) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" font-family="${FONT}">
  <title>${esc(title)}</title>
  <defs>
    <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" fill="${C.line}"/>
    </marker>
    <marker id="arrowNavy" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" fill="${C.navy}"/>
    </marker>
    <marker id="arrowEmerald" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" fill="${C.emerald}"/>
    </marker>
    <marker id="arrowAmber" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M 0 1.2 L 9.5 5 L 0 8.8 z" fill="${C.amber}"/>
    </marker>
    <marker id="arrowOpen" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
      <path d="M 1 1.5 L 9 5 L 1 8.5" fill="none" stroke="${C.line}" stroke-width="1.3"/>
    </marker>
    <marker id="triHollow" viewBox="0 0 12 12" refX="11" refY="6" markerWidth="11" markerHeight="11" orient="auto-start-reverse">
      <path d="M 1 1 L 11 6 L 1 11 z" fill="${C.white}" stroke="${C.navy}" stroke-width="1.5"/>
    </marker>
    <marker id="diamondFilled" viewBox="0 0 14 10" refX="1" refY="5" markerWidth="12" markerHeight="9" orient="auto">
      <path d="M 1 5 L 7 1 L 13 5 L 7 9 z" fill="${C.navy}" stroke="${C.navy}" stroke-width="1"/>
    </marker>
    <filter id="shadow" x="-3%" y="-3%" width="106%" height="110%">
      <feDropShadow dx="0" dy="1.5" stdDeviation="2" flood-color="#0F172A" flood-opacity="0.06"/>
    </filter>
  </defs>
  <rect width="${w}" height="${h}" fill="${C.white}"/>
`;
}

function svgClose() {
  return `</svg>\n`;
}

function textLines(x, y, lines, { size = 11, fill = C.slate, weight = 'normal', anchor = 'middle', lineH = 15, font = FONT, style = 'normal' } = {}) {
  if (!Array.isArray(lines)) lines = String(lines).split('\n');
  else lines = lines.flatMap((l) => String(l).split('\n'));
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}" font-weight="${weight}" font-style="${style}" font-family="${font}" text-anchor="${anchor}">${lines
    .map((l, i) => `<tspan x="${x}" dy="${i === 0 ? 0 : lineH}">${esc(l)}</tspan>`)
    .join('')}</text>`;
}

function box(x, y, w, h, { fill = C.white, stroke = C.border, sw = 1.4, rx = 7, dash = '', shadow = true } = {}) {
  const f = shadow ? ' filter="url(#shadow)"' : '';
  const d = dash ? ` stroke-dasharray="${dash}"` : '';
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${d}${f}/>`;
}

function titledCard(x, y, w, h, title, lines, { fill = C.white, stroke = C.navy, titleFill = C.navy, titleSize = 11.5, bodySize = 10, lineH = 14, bodyColor = C.slate, align = 'middle' } = {}) {
  const tx = align === 'middle' ? x + w / 2 : x + 10;
  return `
  ${box(x, y, w, h, { fill, stroke, sw: 1.3, rx: 6 })}
  ${textLines(tx, y + 19, title, { size: titleSize, fill: titleFill, weight: 'bold', anchor: align })}
  ${lines?.length ? textLines(tx, y + 36, lines, { size: bodySize, fill: bodyColor, anchor: align, lineH }) : ''}`;
}

function stickActor(cx, cy, labelLines, { color = C.navy, sub = '' } = {}) {
  return `
  <g>
    <circle cx="${cx}" cy="${cy}" r="10" fill="${C.white}" stroke="${color}" stroke-width="2"/>
    <line x1="${cx}" y1="${cy + 10}" x2="${cx}" y2="${cy + 34}" stroke="${color}" stroke-width="2"/>
    <line x1="${cx - 15}" y1="${cy + 18}" x2="${cx + 15}" y2="${cy + 18}" stroke="${color}" stroke-width="2"/>
    <line x1="${cx}" y1="${cy + 34}" x2="${cx - 12}" y2="${cy + 52}" stroke="${color}" stroke-width="2"/>
    <line x1="${cx}" y1="${cy + 34}" x2="${cx + 12}" y2="${cy + 52}" stroke="${color}" stroke-width="2"/>
    ${textLines(cx, cy + 68, labelLines, { size: 11, fill: color, weight: 'bold', lineH: 14 })}
    ${sub ? textLines(cx, cy + 68 + (Array.isArray(labelLines) ? labelLines.length : 1) * 14, sub, { size: 9.5, fill: C.slateMuted }) : ''}
  </g>`;
}

function save(name, svg) {
  const full = path.join(OUT_DIR, name);
  fs.writeFileSync(full, svg, 'utf8');
  console.log(`Generated ${name} (${Buffer.byteLength(svg)} bytes)`);
}

// =============================================================================
// 1. System Architecture Block Diagram
// =============================================================================
function buildArchitecture() {
  const W = 1120, H = 760;
  let s = svgOpen(W, H, 'Al-Itqan System Architecture Block Diagram');

  // Header bar
  s += `<rect x="20" y="16" width="${W - 40}" height="42" rx="6" fill="${C.navy}"/>`;
  s += textLines(W / 2, 42, 'Al-Itqan Learning Platform — Layered System Architecture Block Diagram', { size: 15, fill: C.white, weight: 'bold' });

  // Tier 1: Presentation Tier
  s += box(20, 74, 820, 118, { fill: C.navyBg, stroke: C.navyLight, sw: 1.5, rx: 8, shadow: false });
  s += textLines(36, 94, 'TIER 1 — PRESENTATION LAYER  (frontend/ • React 19 + TypeScript 5.7 + Vite 8.1 + Tailwind CSS v4)', { size: 10.5, fill: C.navy, weight: 'bold', anchor: 'start' });
  s += titledCard(36, 108, 175, 70, 'Public Pages & Quran', ['HomePage, AuthPage', 'QuranPage (114 Surahs)', 'LocalStorage Bookmarks'], { fill: C.white, stroke: C.navyLight });
  s += titledCard(225, 108, 195, 70, 'Role-Based Dashboards', ['Student • Parent • Sheikh', 'Admin (STANDARD/SUPER)', 'Hash-Routed SPA Shell'], { fill: C.white, stroke: C.navyLight });
  s += titledCard(434, 108, 185, 70, 'Bilingual i18n Layer', ['i18n.ts (EN LTR / AR RTL)', 'Partial Subpanel Coverage', 'Uthmani Script Rendering'], { fill: C.white, stroke: C.amber, titleFill: C.amber });
  s += titledCard(633, 108, 190, 70, 'REST API Client (api.ts)', ['fetch() + Bearer JWT', 'localStorage Token Store', 'FormData Multipart Upload'], { fill: C.white, stroke: C.navyLight });

  // Tier 2: Backend API & Security Middleware Tier
  s += box(20, 224, 820, 120, { fill: C.emeraldBg, stroke: C.emerald, sw: 1.5, rx: 8, shadow: false });
  s += textLines(36, 244, 'TIER 2 — HTTP GATEWAY & MIDDLEWARE PIPELINE  (backend/src/app.js • Express 4.21 on Node.js >=18.18 ESM)', { size: 10.5, fill: C.emerald, weight: 'bold', anchor: 'start' });
  s += titledCard(36, 258, 175, 72, 'Security & Transport', ['HTTPS Redirect (prod)', 'helmet • cors • compression', 'express-mongo-sanitize'], { fill: C.white, stroke: C.emerald, titleFill: C.emerald });
  s += titledCard(225, 258, 180, 72, 'Rate Limiter & Parsers', ['API: 600/15m (prod)', 'Auth: 20/15m • Reset: 5/15m', 'JSON 1MB • cookieParser'], { fill: C.white, stroke: C.emerald, titleFill: C.emerald });
  s += titledCard(419, 258, 200, 72, 'AuthN / AuthZ / Audit', ['authenticate (HS256 JWT)', 'authorize(roles) RBAC', 'assertStudentAccess • ALS'], { fill: C.white, stroke: C.emerald, titleFill: C.emerald });
  s += titledCard(633, 258, 190, 72, 'Validation & Uploads', ['Zod validate() Middleware', 'multer Disk (max 25 MB)', 'MIME Allowlist • ErrorNorm'], { fill: C.white, stroke: C.emerald, titleFill: C.emerald });

  // Tier 3: Application Routing, Controllers, Services & Background Jobs
  s += box(20, 376, 820, 170, { fill: C.slateBg, stroke: C.slate, sw: 1.5, rx: 8, shadow: false });
  s += textLines(36, 396, 'TIER 3 — DOMAIN APPLICATION LAYER  (/api/v1/* Routes → Controllers → Services + Background Scheduler)', { size: 10.5, fill: C.slate, weight: 'bold', anchor: 'start' });
  const svcs = [
    ['Auth & Users', 'auth.service.js', 'Login, OTP, Parent Link'],
    ['Branches & Courses', 'branch / course.service', 'Capacity, Assign, Enroll'],
    ['Schedules & Lectures', 'schedule / lecture.service', 'Conflicts, Meet/Jitsi, Join'],
    ['Materials', 'material.service.js', 'Auth-Checked Streaming'],
    ['Academic & Quran', 'academic / quran.service', 'Hifz, Sabqi/Manzil, Pts'],
    ['Notifications', 'notification.service.js', 'Inbox, Announcements'],
  ];
  svcs.forEach(([t, f, d], i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    s += titledCard(36 + col * 198, 408 + row * 64, 186, 54, t, [f, d], { fill: C.white, stroke: C.slate, titleSize: 10.5, bodySize: 9, lineH: 12 });
  });
  // Right box inside Tier 3: Background Timer Job
  s += titledCard(633, 408, 190, 118, 'Background Timer Job', ['reminder.job.js (node-cron)', '• Every 1 min (env cron):', '  syncStatuses() + 30m', '  lecture reminders', '• Daily 06:00 Africa/Cairo:', '  markOverdue revisions'], { fill: C.amberBg, stroke: C.amber, titleFill: C.amber, titleSize: 10.5, bodySize: 9.2, lineH: 13 });

  // Tier 4: Data & Persistence Tier
  s += box(20, 578, 820, 134, { fill: C.purpleBg, stroke: C.purple, sw: 1.5, rx: 8, shadow: false });
  s += textLines(36, 598, 'TIER 4 — PERSISTENCE, CACHING & FILE STORAGE  (Mongoose 8.9 ODM + Local Filesystem + Process Memory)', { size: 10.5, fill: C.purple, weight: 'bold', anchor: 'start' });
  s += titledCard(36, 612, 340, 84, 'MongoDB Atlas (quran_school)', ['Replica Set • ACID Transactions (withTransaction)', '22 Domain Models (User discriminators, Course,', 'ClassGroup, Enrollment, Schedule, OnlineLecture,', 'Attendance, Evaluation, QuranProgress, AuditLog)'], { fill: C.white, stroke: C.purple, titleFill: C.purple, titleSize: 11, bodySize: 9.4, lineH: 13.5 });
  s += titledCard(392, 612, 210, 84, 'Local Disk File Storage', ['backend/uploads/materials/', 'UUID filenames (non-public)', 'Streamed via GET /:id/download', 'Single-instance constraint'], { fill: C.white, stroke: C.amber, titleFill: C.amber, titleSize: 10.5, bodySize: 9.4, lineH: 13.5 });
  s += titledCard(618, 612, 205, 84, 'In-Memory Quran Cache', ['quran.service.js Map()', 'TTL: 6 hours • Max: 160 entries', 'In-flight request deduping', 'Process-local constraint'], { fill: C.white, stroke: C.amber, titleFill: C.amber, titleSize: 10.5, bodySize: 9.4, lineH: 13.5 });

  // Right Column: External Services
  s += box(870, 74, 230, 638, { fill: C.roseBg, stroke: C.rose, sw: 1.5, rx: 8, shadow: false, dash: '6,4' });
  s += textLines(985, 96, 'EXTERNAL SYSTEMS', { size: 11, fill: C.rose, weight: 'bold' });
  s += textLines(985, 112, '(Third-Party APIs & Fallbacks)', { size: 9, fill: C.slateMuted });

  s += titledCard(888, 134, 194, 108, 'Google Calendar API v3', ['googleapis OAuth2 client', 'Creates Hangouts Meet links', 'Patches / cancels events', 'Fallback: deterministic', 'Jitsi Meet room URL'], { fill: C.white, stroke: C.rose, titleFill: C.rose, titleSize: 10.5, bodySize: 9.2, lineH: 13.5 });
  s += titledCard(888, 266, 194, 104, 'Jitsi Meet (Fallback)', ['https://meet.jit.si/', 'QuranSchool-<sha256-20>', 'Used when Google creds', 'are unset or call fails'], { fill: C.white, stroke: C.slateMuted, titleFill: C.slate, titleSize: 10.5, bodySize: 9.2, lineH: 13.5 });
  s += titledCard(888, 394, 194, 116, 'Email Providers', ['1. Resend REST API', '   (api.resend.com/emails)', '2. SMTP via nodemailer', '3. Dev-only in-app OTP', 'Sends OTP & reminders'], { fill: C.white, stroke: C.rose, titleFill: C.rose, titleSize: 10.5, bodySize: 9.2, lineH: 13.5 });
  s += titledCard(888, 534, 194, 114, 'AlQuran Cloud API', ['api.alquran.cloud/v1', 'Uthmani script, reciters,', 'translations, tafsir, search', '15s timeout + direct SPA', 'fallback if backend down'], { fill: C.white, stroke: C.rose, titleFill: C.rose, titleSize: 10.5, bodySize: 9.2, lineH: 13.5 });

  // Vertical tier arrows
  s += `<line x1="430" y1="192" x2="430" y2="222" stroke="${C.navy}" stroke-width="2" marker-end="url(#arrowNavy)" marker-start="url(#arrowNavy)"/>`;
  s += `<rect x="440" y="198" width="160" height="17" rx="3" fill="${C.white}"/>`;
  s += textLines(520, 210, 'HTTPS / JSON + Multipart', { size: 9.2, fill: C.navy, weight: 'bold' });

  s += `<line x1="430" y1="344" x2="430" y2="374" stroke="${C.emerald}" stroke-width="2" marker-end="url(#arrowEmerald)"/>`;
  s += `<rect x="440" y="350" width="150" height="17" rx="3" fill="${C.white}"/>`;
  s += textLines(515, 362, 'Validated req + req.user', { size: 9.2, fill: C.emerald, weight: 'bold' });

  s += `<line x1="430" y1="546" x2="430" y2="576" stroke="${C.purple}" stroke-width="2" marker-end="url(#arrow)"/>`;
  s += `<rect x="440" y="552" width="165" height="17" rx="3" fill="${C.white}"/>`;
  s += textLines(522, 564, 'Mongoose ODM / fs / Cache', { size: 9.2, fill: C.purple, weight: 'bold' });

  // Horizontal arrows to External Systems
  s += `<line x1="840" y1="432" x2="886" y2="188" stroke="${C.rose}" stroke-width="1.4" stroke-dasharray="5,3" marker-end="url(#arrow)"/>`;
  s += `<line x1="840" y1="454" x2="886" y2="452" stroke="${C.rose}" stroke-width="1.4" stroke-dasharray="5,3" marker-end="url(#arrow)"/>`;
  s += `<line x1="840" y1="478" x2="886" y2="588" stroke="${C.rose}" stroke-width="1.4" stroke-dasharray="5,3" marker-end="url(#arrow)"/>`;
  // Direct SPA -> AlQuran Cloud fallback
  s += `<path d="M 125 108 L 125 68 L 856 68 L 856 610 L 886 610" fill="none" stroke="${C.amber}" stroke-width="1.3" stroke-dasharray="4,3" marker-end="url(#arrowAmber)"/>`;
  s += `<rect x="330" y="60" width="215" height="14" rx="2" fill="${C.white}"/>`;
  s += textLines(438, 70, 'SPA direct fallback (QuranPage.tsx)', { size: 8.6, fill: C.amber, weight: 'bold' });

  // Legend
  s += textLines(36, 738, 'Legend:   ■ Solid navy/emerald/purple = Core layered flow    ■ Amber border = Partial / single-instance constraint    - - - Dashed = External API / fallback integration', { size: 9.5, fill: C.slateMuted, anchor: 'start' });

  s += svgClose();
  save('01_system_architecture.svg', s);
}

// =============================================================================
// 2. System Context Diagram
// =============================================================================
function buildContext() {
  const W = 1040, H = 640;
  let s = svgOpen(W, H, 'Al-Itqan System Context Diagram');

  s += `<rect x="20" y="16" width="${W - 40}" height="40" rx="6" fill="${C.navy}"/>`;
  s += textLines(W / 2, 41, 'Al-Itqan Learning Platform — System Context Diagram (DFD Level 0)', { size: 15, fill: C.white, weight: 'bold' });

  // Center System Circle/Rounded Box
  s += box(370, 225, 300, 185, { fill: C.navyBg, stroke: C.navy, sw: 2.5, rx: 22 });
  s += `<rect x="386" y="241" width="268" height="32" rx="10" fill="${C.navy}"/>`;
  s += textLines(520, 261, '0.  AL-ITQAN PLATFORM', { size: 13.5, fill: C.white, weight: 'bold' });
  s += textLines(520, 296, ['Quran School Management &', 'Learning Web Application', '', 'REST API (/api/v1) • React SPA', 'RBAC • Transactional Enrollment', 'Memorization & Revision Tracking', 'Automated Cron Reminders'], { size: 10.5, fill: C.slate, lineH: 15.5 });

  // Left: Human Actors
  const leftNodes = [
    { y: 90, title: 'Guest / Visitor', lines: ['Unauthenticated user'] },
    { y: 196, title: 'Student', lines: ['Role: STUDENT'] },
    { y: 302, title: 'Parent / Guardian', lines: ['Role: PARENT'] },
    { y: 408, title: 'Sheikh (Instructor)', lines: ['Role: SHEIKH'] },
    { y: 514, title: 'Administrator', lines: ['Role: ADMIN (STD / SUPER)'] },
  ];
  leftNodes.forEach((n) => {
    s += titledCard(32, n.y, 178, 66, n.title, n.lines, { fill: C.emeraldBg, stroke: C.emerald, titleFill: C.emerald, titleSize: 11.5, bodySize: 9.8 });
  });

  // Right: External Systems
  const rightNodes = [
    { y: 96, title: 'MongoDB Atlas', lines: ['Database & ACID Replica Set'] },
    { y: 214, title: 'Google Calendar API', lines: ['& Jitsi Meet Fallback'] },
    { y: 332, title: 'Resend / SMTP', lines: ['Email Delivery Services'] },
    { y: 450, title: 'AlQuran Cloud API', lines: ['Script, Audio, Tafsir, Search'] },
    { y: 548, title: 'Local Filesystem', lines: ['Course Material Storage'] },
  ];
  rightNodes.forEach((n) => {
    s += titledCard(830, n.y, 178, 66, n.title, n.lines, { fill: C.amberBg, stroke: C.amber, titleFill: C.amber, titleSize: 11, bodySize: 9.5 });
  });

  // Left Flow Arrows & Labels
  const lFlows = [
    [210, 123, 370, 255, 'Register, Login, OTP, Browse Quran', 290, 166],
    [210, 229, 370, 290, 'Courses, Join, Progress, Link Approval', 290, 242],
    [210, 335, 370, 320, 'Link Req, Child Progress & Alerts', 290, 315],
    [210, 441, 370, 355, 'Lectures, Attendance, Eval, Hifz/Rev', 290, 386],
    [210, 547, 370, 390, 'Users, Branches, Courses, Schedules', 290, 459],
  ];
  lFlows.forEach(([x1, y1, x2, y2, label, lx, ly]) => {
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.emerald}" stroke-width="1.6" marker-end="url(#arrowEmerald)" marker-start="url(#arrowEmerald)"/>`;
    s += `<rect x="${lx - 78}" y="${ly - 9}" width="156" height="16" rx="3" fill="${C.white}" opacity="0.92"/>`;
    s += textLines(lx, ly + 2, label, { size: 8.4, fill: C.slate, weight: 'bold' });
  });

  // Right Flow Arrows & Labels
  const rFlows = [
    [670, 255, 830, 129, 'Queries, Transactions, Indexes', 750, 174],
    [670, 290, 830, 247, 'Create/Update/Cancel Meet Links', 750, 254],
    [670, 325, 830, 365, 'OTP Reset & Lecture Reminders', 750, 334],
    [670, 360, 830, 483, 'Fetch Surahs, Juz, Audio, Search', 750, 412],
    [670, 392, 830, 581, 'Save / Stream Uploaded Materials', 750, 488],
  ];
  rFlows.forEach(([x1, y1, x2, y2, label, lx, ly]) => {
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.amber}" stroke-width="1.6" marker-end="url(#arrowAmber)" marker-start="url(#arrowAmber)"/>`;
    s += `<rect x="${lx - 76}" y="${ly - 9}" width="152" height="16" rx="3" fill="${C.white}" opacity="0.92"/>`;
    s += textLines(lx, ly + 2, label, { size: 8.4, fill: C.slate, weight: 'bold' });
  });

  s += textLines(W / 2, 620, 'Green = Human actors (bidirectional HTTPS/JSON)    •    Amber = External software & infrastructure interfaces    •    Center = System boundary', { size: 9.5, fill: C.slateMuted });
  s += svgClose();
  save('02_system_context.svg', s);
}

// =============================================================================
// 3. UML 2.5 Use Case Diagram (Strictly UC-01 through UC-04)
// =============================================================================
function buildUseCase() {
  const W = 1080, H = 680;
  let s = svgOpen(W, H, 'UML Use Case Diagram — UC-01 to UC-04');

  s += `<rect x="20" y="16" width="${W - 40}" height="40" rx="6" fill="${C.navy}"/>`;
  s += textLines(W / 2, 41, 'UML 2.5 Use Case Diagram — Al-Itqan Core Scenarios (UC-01 to UC-04)', { size: 15, fill: C.white, weight: 'bold' });

  // System Boundary
  s += box(220, 76, 635, 558, { fill: C.slateBg, stroke: C.navy, sw: 2, rx: 10, shadow: false });
  s += textLines(537, 100, '«system»  Al-Itqan Learning Platform', { size: 13, fill: C.navy, weight: 'bold' });

  // Helper for Use Case ellipse
  const uc = (cx, cy, rx, ry, title, lines = [], { primary = false } = {}) => {
    const fill = primary ? C.navyBg : C.white;
    const stroke = primary ? C.navy : C.slateMuted;
    const sw = primary ? 2.1 : 1.3;
    const titleY = lines.length ? cy - 8 : cy + 4;
    let out = `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" filter="url(#shadow)"/>`;
    out += textLines(cx, titleY, title, { size: primary ? 11.2 : 9.6, fill: primary ? C.navy : C.slate, weight: primary ? 'bold' : 'normal' });
    if (lines.length) out += textLines(cx, cy + 8, lines, { size: 9.2, fill: C.slateMuted, lineH: 12 });
    return out;
  };

  // Primary Use Cases
  s += uc(430, 178, 152, 46, 'UC-01: User Auth, Recovery', ['& Parent–Child Account Linking'], { primary: true });
  s += uc(430, 312, 152, 46, 'UC-02: Course Setup, Weekly', ['Scheduling & Atomic Enrollment'], { primary: true });
  s += uc(430, 446, 152, 46, 'UC-03: Online Lectures,', ['Reminders & Protected Join'], { primary: true });
  s += uc(430, 574, 152, 46, 'UC-04: Attendance, Evaluation,', ['Quran Progress & Parent Tracking'], { primary: true });

  // Included / Extended sub-use-cases inside boundary
  s += uc(722, 150, 108, 28, 'Verify JWT & RBAC');
  s += uc(722, 226, 108, 28, 'Send 6-Digit OTP');
  s += uc(722, 312, 114, 30, 'Check Schedule &', ['Seat Conflicts']);
  s += uc(722, 408, 114, 30, 'Generate Meet /', ['Jitsi Room Link']);
  s += uc(722, 482, 114, 30, 'Dispatch 30-Min', ['Lecture Reminder']);
  s += uc(722, 574, 116, 32, 'Award Idempotent', ['Points & Notify Parent']);

  // Dashed <<include>> / <<extend>> arrows
  const rel = (x1, y1, x2, y2, stereo, lx, ly) => {
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.line}" stroke-width="1.2" stroke-dasharray="5,3" marker-end="url(#arrowOpen)"/>
    <rect x="${lx - 30}" y="${ly - 8}" width="60" height="14" rx="2" fill="${C.slateBg}"/>
    ${textLines(lx, ly + 2, stereo, { size: 8.4, fill: C.slateMuted, style: 'italic' })}`;
  };

  s += rel(580, 166, 614, 152, '«include»', 597, 150);
  s += rel(580, 194, 616, 222, '«extend»', 596, 214);
  s += rel(582, 312, 608, 312, '«include»', 595, 299);
  s += rel(576, 430, 610, 412, '«include»', 592, 410);
  s += rel(576, 462, 610, 479, '«include»', 592, 481);
  s += rel(582, 574, 606, 574, '«include»', 594, 560);

  // Left Human Actors
  s += stickActor(95, 96, 'Guest / Visitor', { color: C.slate });
  s += stickActor(95, 224, 'Parent', { color: C.emerald, sub: '(Guardian)' });
  s += stickActor(95, 354, 'Student', { color: C.emerald });
  s += stickActor(95, 484, 'Sheikh', { color: C.navy, sub: '(Instructor)' });
  s += stickActor(95, 594, 'Admin', { color: C.navy });

  // Actor-to-UC associations
  const assoc = (x1, y1, x2, y2, color = C.line) =>
    `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="1.35"/>`;

  // Guest -> UC-01
  s += assoc(115, 118, 282, 165, C.slate);
  // Parent -> UC-01, UC-04
  s += assoc(115, 240, 280, 184, C.emerald);
  s += assoc(115, 260, 292, 550, C.emerald);
  // Student -> UC-01, UC-03, UC-04
  s += assoc(115, 368, 285, 195, C.emerald);
  s += assoc(115, 382, 278, 444, C.emerald);
  s += assoc(115, 396, 280, 564, C.emerald);
  // Sheikh -> UC-03, UC-04
  s += assoc(115, 496, 278, 452, C.navy);
  s += assoc(115, 514, 278, 578, C.navy);
  // Admin -> UC-02 (and monitoring)
  s += assoc(115, 608, 285, 330, C.navy);

  // Right Secondary / External Actors
  const extBox = (x, y, w, h, stereo, name) =>
    box(x, y, w, h, { fill: C.amberBg, stroke: C.amber, sw: 1.4, rx: 5 }) +
    textLines(x + w / 2, y + 18, stereo, { size: 8.8, fill: C.amber, style: 'italic' }) +
    textLines(x + w / 2, y + 34, name, { size: 10.2, fill: C.slate, weight: 'bold' });

  s += extBox(895, 200, 155, 50, '«external»', 'Resend / SMTP');
  s += extBox(895, 378, 155, 60, '«external»', 'Google Calendar\n& Jitsi Meet');
  s += extBox(895, 460, 155, 50, '«system»', 'node-cron Timer');

  s += assoc(830, 226, 895, 226, C.amber);
  s += assoc(836, 408, 895, 408, C.amber);
  s += assoc(836, 482, 895, 482, C.amber);

  // Legend
  s += textLines(W / 2, 658, 'Notation: Standard UML 2.5   •   Solid line = Actor association   •   Dashed «include» / «extend» = Mandatory / conditional sub-behavior   •   External actors shown right', { size: 9.2, fill: C.slateMuted });
  s += svgClose();
  save('03_use_case_diagram.svg', s);
}

// =============================================================================
// 4. UML 2.5 Class Diagram (Actual Mongoose Domain Models)
// =============================================================================
function buildClassDiagram() {
  const W = 1480, H = 980;
  let s = svgOpen(W, H, 'Al-Itqan UML Class Diagram');

  s += `<rect x="16" y="14" width="${W - 32}" height="40" rx="6" fill="${C.navy}"/>`;
  s += textLines(W / 2, 39, 'UML 2.5 Domain Class Diagram — Al-Itqan Backend Models (backend/src/models/)', { size: 15, fill: C.white, weight: 'bold' });

  // Package backgrounds
  const pkg = (x, y, w, h, label, bg, stroke) =>
    box(x, y, w, h, { fill: bg, stroke, sw: 1.4, rx: 8, shadow: false, dash: '6,3' }) +
    `<rect x="${x + 12}" y="${y - 10}" width="${label.length * 6.8 + 18}" height="20" rx="4" fill="${stroke}"/>` +
    textLines(x + 21, y + 4, label, { size: 9.5, fill: C.white, weight: 'bold', anchor: 'start' });

  pkg(20, 74, 670, 326, 'Identity, Roles & Governance', C.navyBg, C.navy);
  pkg(715, 74, 745, 470, 'Academic Structure, Scheduling & Lectures', C.emeraldBg, C.emerald);
  pkg(20, 422, 670, 514, 'Academic Tracking, Quran Progress & Points', C.purpleBg, C.purple);
  pkg(715, 566, 745, 370, 'Messaging, Announcements & Auditability', C.amberBg, C.amber);

  // Class helper
  function cls(x, y, w, name, attrs, methods = [], { headerFill = C.navy, stereo = '' } = {}) {
    const lineH = 12.5;
    const hHead = stereo ? 34 : 23;
    const hAttr = attrs.length ? attrs.length * lineH + 10 : 12;
    const hMeth = methods.length ? methods.length * lineH + 10 : 0;
    const hTotal = hHead + hAttr + hMeth;
    let out = `<g filter="url(#shadow)">`;
    out += `<rect x="${x}" y="${y}" width="${w}" height="${hTotal}" rx="3" fill="${C.white}" stroke="${headerFill}" stroke-width="1.3"/>`;
    out += `<rect x="${x}" y="${y}" width="${w}" height="${hHead}" rx="2" fill="${headerFill}"/>`;
    if (stereo) {
      out += textLines(x + w / 2, y + 12, stereo, { size: 8, fill: '#E2E8F0', style: 'italic' });
      out += textLines(x + w / 2, y + 26, name, { size: 10.5, fill: C.white, weight: 'bold' });
    } else {
      out += textLines(x + w / 2, y + 15.5, name, { size: 10.5, fill: C.white, weight: 'bold' });
    }
    attrs.forEach((a, i) => {
      out += `<text x="${x + 6}" y="${y + hHead + 13 + i * lineH}" font-size="8.7" font-family="${MONO}" fill="${C.slate}">${esc(a)}</text>`;
    });
    if (methods.length) {
      const my = y + hHead + hAttr;
      out += `<line x1="${x}" y1="${my}" x2="${x + w}" y2="${my}" stroke="${headerFill}" stroke-width="0.9"/>`;
      methods.forEach((m, i) => {
        out += `<text x="${x + 6}" y="${my + 13 + i * lineH}" font-size="8.7" font-family="${MONO}" fill="${C.navy}">${esc(m)}</text>`;
      });
    }
    out += `</g>`;
    return { svg: out, x, y, w, h: hTotal };
  }

  // ---- Identity, Roles & Governance ----
  const cUser = cls(220, 96, 250, 'User', [
    '+ fullName: String',
    '+ email: String {unique}',
    '- passwordHash: String',
    '+ role: UserRole (discrim.)',
    '+ branch: ObjectId → Branch',
    '+ isActive: Boolean',
  ], [
    '+ verifyPassword(plain): bool',
    '+ createPasswordResetOtp(): str',
    '+ canLogin(): bool',
  ], { headerFill: C.navy, stereo: '«abstract»' });

  const cAdmin = cls(38, 286, 134, 'Admin', ['+ adminLevel:', '  STANDARD|SUPER'], [], { headerFill: C.navyLight });
  const cSheikh = cls(186, 286, 152, 'Sheikh', ['+ qualification: str', '+ specialization: str', '+ ijazahDetails: str'], [], { headerFill: C.navyLight });
  const cStudent = cls(352, 286, 160, 'Student', ['+ currentSemester: str', '+ memorizationLevel', '+ pointsBalance: Number'], [], { headerFill: C.navyLight });
  const cParent = cls(526, 286, 140, 'Parent', ['+ relationType:', '  FATHER|MOTHER|...'], [], { headerFill: C.navyLight });

  const cPCL = cls(526, 112, 146, 'ParentChildLink', ['+ parent: ObjectId', '+ student: ObjectId', '+ status: PENDING|', '  APPROVED|REJECTED', '+ isActive: Boolean'], ['+ isLinked(p, s): bool'], { headerFill: C.navyLight });

  s += cUser.svg + cAdmin.svg + cSheikh.svg + cStudent.svg + cParent.svg + cPCL.svg;

  // Inheritance lines to User
  s += `<line x1="105" y1="286" x2="105" y2="262" stroke="${C.navy}" stroke-width="1.3"/>`;
  s += `<line x1="262" y1="286" x2="262" y2="262" stroke="${C.navy}" stroke-width="1.3"/>`;
  s += `<line x1="432" y1="286" x2="432" y2="262" stroke="${C.navy}" stroke-width="1.3"/>`;
  s += `<line x1="596" y1="286" x2="596" y2="262" stroke="${C.navy}" stroke-width="1.3"/>`;
  s += `<line x1="105" y1="262" x2="596" y2="262" stroke="${C.navy}" stroke-width="1.3"/>`;
  s += `<line x1="345" y1="262" x2="345" y2="233" stroke="${C.navy}" stroke-width="1.5" marker-end="url(#triHollow)"/>`;
  s += `<rect x="356" y="241" width="66" height="13" rx="2" fill="${C.navyBg}"/>`;
  s += textLines(389, 251, 'discrim: role', { size: 8, fill: C.navy, style: 'italic' });

  // ParentChildLink associations
  s += `<line x1="599" y1="286" x2="599" y2="220" stroke="${C.navy}" stroke-width="1.2"/>`;
  s += textLines(632, 254, '0..* / 1..*', { size: 7.8, fill: C.slateMuted });
  s += `<path d="M 470 156 L 526 156" fill="none" stroke="${C.navy}" stroke-width="1.2"/>`;
  s += textLines(498, 148, 'links', { size: 7.8, fill: C.slateMuted });

  // ---- Academic Structure, Scheduling & Lectures ----
  const cBranch = cls(735, 98, 185, 'Branch', ['+ name: String', '+ code: String {unique}', '+ timezone: Africa/Cairo', '+ isActive: Boolean'], [], { headerFill: C.emerald });
  const cCourse = cls(962, 98, 210, 'Course', ['+ title: String', '+ category: CourseCategory', '+ totalCapacity: Number', '+ semester: String', '+ branch: ObjectId'], ['+ validateCapacity(): bool', '+ checkAvailability(): bool'], { headerFill: C.emerald });
  const cCA = cls(1224, 98, 215, 'CourseAssignment', ['+ course: ObjectId', '+ sheikh: ObjectId', '+ assignedBy: ObjectId', '+ isActive: Boolean'], ['+ isAssigned(sh, c): bool'], { headerFill: C.emerald });

  const cCG = cls(735, 256, 218, 'ClassGroup', ['+ course: ObjectId', '+ groupName: String', '+ maxStudents: Number', '+ currentEnrolled: Number', '+ sheikh: ObjectId'], ['+ reserveSeat(id, sess)', '+ releaseSeat(id, sess)'], { headerFill: C.emerald });
  const cEnroll = cls(996, 256, 194, 'Enrollment', ['+ student: ObjectId', '+ classGroup: ObjectId', '+ course: ObjectId', '+ status: ACTIVE|DROPPED'], ['+ isEnrolledInCourse()'], { headerFill: C.emerald });
  const cMat = cls(1224, 240, 215, 'CourseMaterial', ['+ course: ObjectId', '+ uploadedBy: ObjectId', '+ title: String', '+ fileType: MaterialType', '+ fileUrl: String'], [], { headerFill: C.emerald });

  const cSched = cls(735, 412, 228, 'Schedule', ['+ classGroup: ObjectId', '+ semester: String', '+ dayOfWeek: DayOfWeek', '+ startTime / endTime: HH:mm'], ['+ findConflicts(): []', '+ findConflictsForStudent()'], { headerFill: C.emerald });
  const cLect = cls(1024, 394, 250, 'OnlineLecture', ['+ classGroup: ObjectId', '+ schedule: ObjectId', '+ topic: String', '+ startsAt / endsAt: Date', '- googleMeetLink: String', '+ status: LectureStatus'], ['+ generateMeetLink()', '+ verifyAccess(userId)', '+ syncStatuses(now)'], { headerFill: C.emerald });

  s += cBranch.svg + cCourse.svg + cCA.svg + cCG.svg + cEnroll.svg + cMat.svg + cSched.svg + cLect.svg;

  // Academic relationships
  s += `<line x1="920" y1="138" x2="962" y2="138" stroke="${C.emerald}" stroke-width="1.2"/>`;
  s += textLines(941, 131, '0..*', { size: 7.8, fill: C.emerald });
  s += `<line x1="1172" y1="138" x2="1224" y2="138" stroke="${C.emerald}" stroke-width="1.2"/>`;
  s += textLines(1198, 131, '1..*', { size: 7.8, fill: C.emerald });
  // Course ◆— ClassGroup
  s += `<path d="M 1010 225 L 1010 240 L 844 240 L 844 256" fill="none" stroke="${C.navy}" stroke-width="1.3" marker-start="url(#diamondFilled)"/>`;
  s += textLines(866, 251, '1..*', { size: 7.8, fill: C.navy });
  // Course ◆— CourseMaterial
  s += `<path d="M 1172 200 L 1224 264" fill="none" stroke="${C.navy}" stroke-width="1.3" marker-start="url(#diamondFilled)"/>`;
  s += textLines(1211, 224, '0..*', { size: 7.8, fill: C.navy });
  // ClassGroup — Enrollment
  s += `<line x1="953" y1="305" x2="996" y2="305" stroke="${C.emerald}" stroke-width="1.2"/>`;
  s += textLines(974, 298, '0..*', { size: 7.8, fill: C.emerald });
  // ClassGroup ◆— Schedule
  s += `<line x1="844" y1="382" x2="844" y2="412" stroke="${C.navy}" stroke-width="1.3" marker-start="url(#diamondFilled)"/>`;
  s += textLines(862, 402, '0..*', { size: 7.8, fill: C.navy });
  // ClassGroup ◆— OnlineLecture
  s += `<path d="M 953 358 L 1024 430" fill="none" stroke="${C.navy}" stroke-width="1.3" marker-start="url(#diamondFilled)"/>`;
  s += textLines(1002, 388, '0..*', { size: 7.8, fill: C.navy });
  // Schedule — OnlineLecture
  s += `<line x1="963" y1="458" x2="1024" y2="458" stroke="${C.emerald}" stroke-width="1.2" stroke-dasharray="4,2"/>`;
  s += textLines(994, 451, '0..1', { size: 7.8, fill: C.emerald });

  // ---- Academic Tracking, Quran Progress & Points ----
  const cAtt = cls(38, 450, 296, 'AttendanceRecord', ['+ lecture: ObjectId → OnlineLecture', '+ student: ObjectId → Student', '+ recordedBy: ObjectId → Sheikh', '+ status: PRESENT|ABSENT|LATE|EXCUSED', '+ parentNotifiedAt: Date'], [], { headerFill: C.purple });
  const cEval = cls(362, 450, 306, 'Evaluation', ['+ student: ObjectId → Student', '+ sheikh: ObjectId → Sheikh', '+ course: ObjectId → Course', '+ evaluationType: EvaluationType', '+ score / maxScore: Number', '+ feedback: String'], [], { headerFill: C.purple });
  const cQP = cls(38, 608, 300, 'QuranProgress', ['+ student: ObjectId → Student', '+ surahNumber: 1..114', '+ fromAyah / toAyah: Integer', '+ completedJuzCount: 0..30', '+ tajweedRating: TajweedRating', '+ targetMet: Boolean'], ['+ latestFor(studentId)'], { headerFill: C.purple });
  const cRev = cls(362, 608, 306, 'RevisionRecord', ['+ student: ObjectId → Student', '+ sheikh: ObjectId → Sheikh', '+ surahNumber / fromAyah / toAyah', '+ revisionType: SABQI | MANZIL', '+ status: PLANNED|COMPLETED|MISSED', '+ nextRevisionDue: Date'], ['+ complete(opts)', '+ markOverdue(now)'], { headerFill: C.purple });
  const cPts = cls(166, 790, 360, 'PointsTransaction', ['+ student: ObjectId → Student', '+ points: Integer (!= 0)', '+ reason: STREAK | MEM | REV | MANUAL', '+ sourceModel / sourceId: refPath', '+ dedupeKey: String {unique, sparse}'], ['+ award(input, opts)   «immutable»', '+ recalculateBalance(studentId)'], { headerFill: C.purple, stereo: '«append-only»' });

  s += cAtt.svg + cEval.svg + cQP.svg + cRev.svg + cPts.svg;

  // Source relationships into PointsTransaction (routed cleanly around boxes)
  s += `<path d="M 38 510 L 28 510 L 28 845 L 166 845" fill="none" stroke="${C.purple}" stroke-width="1.2" stroke-dasharray="4,3" marker-end="url(#arrowOpen)"/>`;
  s += `<path d="M 225 ${cQP.y + cQP.h} L 225 790" fill="none" stroke="${C.purple}" stroke-width="1.2" stroke-dasharray="4,3" marker-end="url(#arrowOpen)"/>`;
  s += `<path d="M 465 ${cRev.y + cRev.h} L 465 790" fill="none" stroke="${C.purple}" stroke-width="1.2" stroke-dasharray="4,3" marker-end="url(#arrowOpen)"/>`;
  s += textLines(102, 839, 'source (streak)', { size: 7.8, fill: C.purple });
  s += textLines(252, 773, 'source', { size: 7.8, fill: C.purple });
  s += textLines(492, 773, 'source', { size: 7.8, fill: C.purple });

  // ---- Messaging, Announcements & Auditability ----
  const cNotif = cls(735, 600, 290, 'Notification', ['+ recipient: ObjectId → User', '+ type: NotificationType', '+ title / message: String', '+ isRead: Boolean', '+ relatedModel: String', '+ relatedId: ObjectId', '+ dedupeKey: String {unique}'], ['+ notify() / notifyMany()', '+ markRead()'], { headerFill: C.amber });
  const cAnn = cls(1062, 600, 270, 'Announcement', ['+ publishedBy: ObjectId → Admin', '+ title / content: String', '+ targetAudience: ALL|STUDENTS|...', '+ publishedAt / expiresAt: Date'], ['+ resolveRecipientIds()'], { headerFill: C.amber });
  const cAudit = cls(735, 768, 598, 'AuditLog', ['+ actor: ObjectId  •  actorRole: UserRole | SYSTEM  •  actorEmail / actorName (snapshotted)', '+ action: AuditAction  •  severity: INFO | WARNING | CRITICAL', '+ entityType: AuditEntity  •  entityId: ObjectId  •  entityLabel: String', '+ before / after: Mixed (secrets stripped)  •  changedFields: String[]  •  ipAddress / userAgent'], ['+ record(entry, opts)   «immutable: update/delete blocked in pre-hooks»'], { headerFill: C.amber, stereo: '«append-only»' });

  s += cNotif.svg + cAnn.svg + cAudit.svg;
  s += `<line x1="1062" y1="664" x2="1025" y2="664" stroke="${C.amber}" stroke-width="1.3" marker-end="url(#arrowAmber)"/>`;
  s += textLines(1044, 656, 'fan-out', { size: 7.8, fill: C.amber });

  // Cross-package key association (User ↔ Branch)
  s += `<path d="M 470 112 L 698 112 L 698 122 L 735 122" fill="none" stroke="${C.slateMuted}" stroke-width="1.15" stroke-dasharray="3,3"/>`;

  s += textLines(W / 2, 960, 'All 22 Mongoose models verified directly against backend/src/models/.   Hollow triangle = Inheritance (discriminatorKey: role)   •   Filled diamond = Composition   •   Dashed = Reference/trigger', { size: 9.5, fill: C.slateMuted });

  s += svgClose();
  save('04_class_diagram.svg', s);
}

// =============================================================================
// Generic UML Sequence Diagram Builder
// =============================================================================
function buildSequence({ filename, title, participants, steps, footerNote = '' }) {
  const colW = 175;
  const marginX = 50;
  const W = marginX * 2 + participants.length * colW;
  const topY = 76;
  const headH = 44;
  const startY = topY + headH + 28;
  const stepH = 42;
  let y = startY;

  // Estimate height
  const totalUnits = steps.reduce((acc, st) => acc + (st.kind === 'frameHeader' ? 0.78 : st.kind === 'frameElse' ? 0.72 : st.kind === 'frameEnd' ? 0.34 : st.kind === 'note' ? 0.85 : 1), 0);
  const endY = Math.round(startY + totalUnits * stepH + 28);
  const H = endY + 56;

  let s = svgOpen(W, H, title);
  s += `<rect x="18" y="14" width="${W - 36}" height="40" rx="6" fill="${C.navy}"/>`;
  s += textLines(W / 2, 39, title, { size: 14, fill: C.white, weight: 'bold' });

  const cx = (idx) => marginX + idx * colW + colW / 2;

  // Participant headers + lifelines
  participants.forEach((p, i) => {
    const x = cx(i);
    const fill = p.kind === 'actor' ? C.emeraldBg : p.kind === 'ext' ? C.amberBg : p.kind === 'db' ? C.purpleBg : C.navyBg;
    const stroke = p.kind === 'actor' ? C.emerald : p.kind === 'ext' ? C.amber : p.kind === 'db' ? C.purple : C.navy;
    s += box(x - 74, topY, 148, headH, { fill, stroke, sw: 1.5, rx: 6 });
    if (p.stereo) {
      s += textLines(x, topY + 15, p.stereo, { size: 8.2, fill: stroke, style: 'italic' });
      s += textLines(x, topY + 31, p.label, { size: 10.2, fill: C.slate, weight: 'bold' });
    } else {
      s += textLines(x, topY + 26, p.label, { size: 10.2, fill: C.slate, weight: 'bold' });
    }
    s += `<line x1="${x}" y1="${topY + headH}" x2="${x}" y2="${endY}" stroke="${C.border}" stroke-width="1.4" stroke-dasharray="5,4"/>`;
  });

  // Track open alt/opt frames to draw boxes underneath labels
  const frameStack = [];
  const frameSvg = [];
  const bodySvg = [];

  steps.forEach((st) => {
    if (st.kind === 'frameHeader') {
      frameStack.push({ startY: y, label: st.label, op: st.op || 'alt', x1: cx(st.from ?? 0) - 52, x2: cx(st.to ?? participants.length - 1) + 52, guard: st.guard, elseYs: [] });
      bodySvg.push(`<rect x="${cx(st.from ?? 0) - 52}" y="${y}" width="42" height="19" fill="${C.navy}"/>`);
      bodySvg.push(textLines(cx(st.from ?? 0) - 31, y + 13, st.op || 'alt', { size: 9.2, fill: C.white, weight: 'bold' }));
      if (st.guard) {
        bodySvg.push(`<rect x="${cx(st.from ?? 0) - 6}" y="${y + 2}" width="${st.guard.length * 5.8 + 14}" height="16" rx="2" fill="${C.white}"/>`);
        bodySvg.push(textLines(cx(st.from ?? 0) + 1, y + 13, st.guard, { size: 8.8, fill: C.navy, weight: 'bold', anchor: 'start' }));
      }
      y += Math.round(stepH * 0.78);
    } else if (st.kind === 'frameElse') {
      const f = frameStack[frameStack.length - 1];
      if (f) f.elseYs.push({ y, guard: st.guard });
      y += Math.round(stepH * 0.72);
    } else if (st.kind === 'frameEnd') {
      const f = frameStack.pop();
      if (f) {
        const h = y - f.startY + 4;
        frameSvg.push(`<rect x="${f.x1}" y="${f.startY}" width="${f.x2 - f.x1}" height="${h}" rx="3" fill="${C.slateBg}" fill-opacity="0.35" stroke="${C.navy}" stroke-width="1.2" stroke-dasharray="4,2"/>`);
        f.elseYs.forEach((el) => {
          frameSvg.push(`<line x1="${f.x1}" y1="${el.y - 2}" x2="${f.x2}" y2="${el.y - 2}" stroke="${C.navy}" stroke-width="1.1" stroke-dasharray="5,3"/>`);
          if (el.guard) {
            frameSvg.push(`<rect x="${f.x1 + 6}" y="${el.y + 1}" width="${el.guard.length * 5.8 + 14}" height="15" rx="2" fill="${C.white}"/>`);
            frameSvg.push(textLines(f.x1 + 12, el.y + 12, el.guard, { size: 8.7, fill: C.rose, weight: 'bold', anchor: 'start' }));
          }
        });
      }
      y += Math.round(stepH * 0.34);
    } else if (st.kind === 'note') {
      const nx = cx(st.at);
      bodySvg.push(box(nx - 88, y - 6, 176, 26, { fill: C.amberBg, stroke: C.amber, sw: 1, rx: 3, shadow: false }));
      bodySvg.push(textLines(nx, y + 10, st.text, { size: 8.5, fill: C.slate, font: FONT }));
      y += Math.round(stepH * 0.85);
    } else if (st.from === st.to) {
      // Self call
      const x = cx(st.from);
      bodySvg.push(`<path d="M ${x} ${y} L ${x + 34} ${y} L ${x + 34} ${y + 16} L ${x + 2} ${y + 16}" fill="none" stroke="${C.navy}" stroke-width="1.4" marker-end="url(#arrowNavy)"/>`);
      const tw = st.label.length * 5.4 + 10;
      bodySvg.push(`<rect x="${x + 38}" y="${y - 2}" width="${tw}" height="15" rx="2" fill="${C.white}"/>`);
      bodySvg.push(textLines(x + 42, y + 9, st.label, { size: 8.7, fill: C.navy, anchor: 'start' }));
      y += stepH;
    } else {
      const x1 = cx(st.from);
      const x2 = cx(st.to);
      const isRet = Boolean(st.ret);
      const stroke = st.color || (isRet ? C.slateMuted : C.navy);
      const dash = isRet ? ' stroke-dasharray="5,3"' : '';
      const marker = isRet ? 'url(#arrowOpen)' : stroke === C.emerald ? 'url(#arrowEmerald)' : stroke === C.amber ? 'url(#arrowAmber)' : 'url(#arrowNavy)';
      bodySvg.push(`<line x1="${x1}" y1="${y + 8}" x2="${x2}" y2="${y + 8}" stroke="${stroke}" stroke-width="1.5"${dash} marker-end="${marker}"/>`);
      const mx = (x1 + x2) / 2;
      const lw = Math.min(Math.abs(x2 - x1) + 90, Math.max(90, st.label.length * 5.45 + 14));
      bodySvg.push(`<rect x="${mx - lw / 2}" y="${y - 10}" width="${lw}" height="15" rx="2" fill="${C.white}" opacity="0.96"/>`);
      bodySvg.push(textLines(mx, y + 1, st.label, { size: 8.8, fill: isRet ? C.slateMuted : C.slate, weight: isRet ? 'normal' : 'bold' }));
      y += stepH;
    }
  });

  s += frameSvg.join('\n') + '\n' + bodySvg.join('\n');

  if (footerNote) {
    s += textLines(W / 2, H - 18, footerNote, { size: 9, fill: C.slateMuted });
  }
  s += svgClose();
  save(filename, s);
}

// =============================================================================
// 5. SD-01: UC-01 Auth, OTP Reset & Parent–Child Linking
// =============================================================================
function buildSeqUC01() {
  buildSequence({
    filename: '05_seq_uc01_auth_linking.svg',
    title: 'SD-01 (UC-01) — User Authentication, OTP Password Recovery & Parent–Child Linking',
    participants: [
      { label: 'Parent / User', stereo: '«actor»', kind: 'actor' },
      { label: 'Student', stereo: '«actor»', kind: 'actor' },
      { label: 'React SPA', stereo: '«boundary»', kind: 'sys' },
      { label: 'Express API', stereo: '«control»', kind: 'sys' },
      { label: 'MongoDB Atlas', stereo: '«database»', kind: 'db' },
      { label: 'Resend / SMTP', stereo: '«external»', kind: 'ext' },
    ],
    steps: [
      { from: 0, to: 2, label: '1. Submit login (email, password)' },
      { from: 2, to: 3, label: '2. POST /api/v1/auth/login' },
      { from: 3, to: 4, label: '3. User.findByEmailWithPassword()' },
      { from: 4, to: 3, label: '4. user doc (or null)', ret: true },
      { from: 3, to: 3, label: '5. bcrypt.compare (constant-time dummy)' },
      { kind: 'frameHeader', op: 'alt', guard: '[valid credentials & isActive]', from: 0, to: 4 },
      { from: 3, to: 2, label: '6. 200 OK { user, HS256 JWT (1d) }', ret: true, color: C.emerald },
      { from: 2, to: 2, label: '7. Save JWT to localStorage' },
      { kind: 'frameElse', guard: '[invalid password or deactivated]' },
      { from: 3, to: 2, label: '6b. 401 Invalid credentials', ret: true },
      { kind: 'frameEnd' },
      { kind: 'frameHeader', op: 'opt', guard: '[Password Recovery via 6-Digit OTP]', from: 0, to: 5 },
      { from: 0, to: 3, label: '8. POST /auth/forgot-password { email }' },
      { from: 3, to: 4, label: '9. Save HMAC-SHA256(OTP), TTL 10 min' },
      { from: 3, to: 5, label: '10. Send 6-digit OTP email', color: C.amber },
      { from: 0, to: 3, label: '11. POST /auth/reset-password { email, otp, newPw }' },
      { from: 3, to: 4, label: '12. Update bcrypt hash & clear OTP' },
      { from: 3, to: 0, label: '13. 200 OK (prior JWTs remain valid until exp)', ret: true },
      { kind: 'frameEnd' },
      { from: 0, to: 3, label: '14. POST /auth/children { studentEmail }' },
      { from: 3, to: 4, label: '15. Create ParentChildLink (PENDING)' },
      { from: 3, to: 4, label: '16. Notification.notify(student, LINK)' },
      { from: 1, to: 3, label: '17. PATCH /auth/parents/:linkId { APPROVED|REJECTED }' },
      { from: 3, to: 4, label: '18. Update status & isActive; notify Parent' },
      { from: 3, to: 1, label: '19. 200 OK link updated', ret: true, color: C.emerald },
    ],
    footerNote: 'Matches backend/src/services/auth.service.js, User.js, ParentChildLink.js, and frontend/src/pages/AuthPage.tsx.',
  });
}

// =============================================================================
// 6. SD-02: UC-02 Course Setup, Weekly Scheduling & Atomic Enrollment
// =============================================================================
function buildSeqUC02() {
  buildSequence({
    filename: '06_seq_uc02_enrollment_scheduling.svg',
    title: 'SD-02 (UC-02) — Course Configuration, Weekly Scheduling & Atomic Student Enrollment',
    participants: [
      { label: 'Admin', stereo: '«actor»', kind: 'actor' },
      { label: 'Admin UI', stereo: '«boundary»', kind: 'sys' },
      { label: 'Course/Sched Svc', stereo: '«control»', kind: 'sys' },
      { label: 'MongoDB Atlas', stereo: '«database»', kind: 'db' },
      { label: 'AuditLog', stereo: '«immutable»', kind: 'db' },
      { label: 'Notification Svc', stereo: '«control»', kind: 'sys' },
    ],
    steps: [
      { from: 0, to: 1, label: '1. Create Course + ClassGroups' },
      { from: 1, to: 2, label: '2. POST /api/v1/courses (capacity sum check)' },
      { from: 2, to: 3, label: '3. Insert Course & ClassGroup(s)' },
      { from: 2, to: 4, label: '4. recordAudit(COURSE_CREATED)' },
      { from: 0, to: 2, label: '5. POST /courses/:id/sheikhs { sheikhId }' },
      { from: 2, to: 2, label: '6. assertQualified (ijazah for Hifz)' },
      { from: 2, to: 3, label: '7. Save CourseAssignment & set group.sheikh' },
      { from: 2, to: 5, label: '8. notifyUser(sheikh, ASSIGNMENT)' },
      { from: 0, to: 2, label: '9. POST /schedules { groupId, day, start, end }' },
      { from: 2, to: 3, label: '10. schedule.findConflicts()' },
      { kind: 'frameHeader', op: 'alt', guard: '[no conflict]', from: 0, to: 5 },
      { from: 2, to: 3, label: '11. Save Schedule slot' },
      { from: 2, to: 4, label: '12. recordAudit(SCHEDULE_CREATED)' },
      { from: 2, to: 5, label: '13. notifyGroupScheduleChange()' },
      { kind: 'frameElse', guard: '[overlap detected]' },
      { from: 2, to: 0, label: '11b. 409 Schedule conflict detected', ret: true },
      { kind: 'frameEnd' },
      { from: 0, to: 2, label: '14. POST /courses/enrollments { studentId, groupId }' },
      { from: 2, to: 3, label: '15. findConflictsForStudent() + check seat' },
      { kind: 'frameHeader', op: 'alt', guard: '[seat free & no conflict]', from: 0, to: 4 },
      { from: 2, to: 3, label: '16. withTransaction: reserveSeat() + insert Enrollment' },
      { from: 2, to: 4, label: '17. recordAudit(STUDENT_ENROLLED)' },
      { from: 2, to: 0, label: '18. 201 Created Enrollment', ret: true, color: C.emerald },
      { kind: 'frameElse', guard: '[full capacity or overlap]' },
      { from: 2, to: 0, label: '16b. 409 Rollback / No seats or conflict', ret: true },
      { kind: 'frameEnd' },
    ],
    footerNote: 'Matches backend/src/services/course.service.js, schedule.service.js, ClassGroup.js, Schedule.js, and Enrollment.js.',
  });
}

// =============================================================================
// 7. SD-03: UC-03 Online Lectures, Reminders & Protected Join
// =============================================================================
function buildSeqUC03() {
  buildSequence({
    filename: '07_seq_uc03_online_lecture.svg',
    title: 'SD-03 (UC-03) — Online Lecture Creation, Automated Reminders & Protected Join',
    participants: [
      { label: 'Sheikh', stereo: '«actor»', kind: 'actor' },
      { label: 'Student', stereo: '«actor»', kind: 'actor' },
      { label: 'Lecture Service', stereo: '«control»', kind: 'sys' },
      { label: 'node-cron Timer', stereo: '«system»', kind: 'ext' },
      { label: 'Google Cal / Jitsi', stereo: '«external»', kind: 'ext' },
      { label: 'MongoDB / Mail', stereo: '«database»', kind: 'db' },
    ],
    steps: [
      { from: 0, to: 2, label: '1. POST /api/v1/lectures { groupId, topic, date }' },
      { from: 2, to: 5, label: '2. findApplicableSchedule() & overlap check' },
      { from: 2, to: 4, label: '3. createMeeting() (fallback: Jitsi SHA-256)', color: C.amber },
      { from: 4, to: 2, label: '4. { meetLink, eventId }', ret: true },
      { from: 2, to: 5, label: '5. Save OnlineLecture + AuditLog + notifyGroup' },
      { from: 2, to: 0, label: '6. 201 Created { meetLinkReady: true } (link hidden)', ret: true, color: C.emerald },
      { kind: 'note', at: 3, text: 'Every 1 min (Africa/Cairo timezone)' },
      { from: 3, to: 5, label: '7. syncStatuses() (SCHEDULED→ONGOING→COMPLETED)' },
      { from: 3, to: 5, label: '8. findUpcoming(30 min) + select +googleMeetLink' },
      { from: 3, to: 5, label: '9. Send REMINDER notif & email (Note: embeds URL*)' },
      { from: 1, to: 2, label: '10. POST /api/v1/lectures/:id/join' },
      { from: 2, to: 5, label: '11. verifyAccess(userId, status, enrollment)' },
      { kind: 'frameHeader', op: 'alt', guard: '[enrolled/assigned & within 15m window]', from: 1, to: 5 },
      { from: 2, to: 5, label: '12. accessLink() selects +googleMeetLink' },
      { from: 2, to: 1, label: '13. 200 OK { meetLink, topic, startsAt }', ret: true, color: C.emerald },
      { kind: 'frameElse', guard: '[outside window, canceled, or unauthorized]' },
      { from: 2, to: 1, label: '12b. 403 Join denied with reason', ret: true },
      { kind: 'frameEnd' },
    ],
    footerNote: '*Gap noted in NFR/FR-03: reminder.job.js L38 currently includes googleMeetLink in 30-min reminders before the 15-min join window opens.',
  });
}

// =============================================================================
// 8. SD-04: UC-04 Academic Tracking, Quran Progress & Parent Monitoring
// =============================================================================
function buildSeqUC04() {
  buildSequence({
    filename: '08_seq_uc04_academic_tracking.svg',
    title: 'SD-04 (UC-04) — Attendance, Evaluations, Quran Progress, Revisions & Parent Monitoring',
    participants: [
      { label: 'Sheikh', stereo: '«actor»', kind: 'actor' },
      { label: 'Parent', stereo: '«actor»', kind: 'actor' },
      { label: 'Academic Svc', stereo: '«control»', kind: 'sys' },
      { label: 'Auth Guard', stereo: '«control»', kind: 'sys' },
      { label: 'MongoDB Atlas', stereo: '«database»', kind: 'db' },
      { label: 'Points / Notif', stereo: '«control»', kind: 'sys' },
    ],
    steps: [
      { from: 0, to: 2, label: '1. PUT /lectures/:id/attendance { entries }' },
      { from: 2, to: 4, label: '2. Upsert AttendanceRecord + AuditLog' },
      { from: 2, to: 5, label: '3. If ABSENT → notifyParentsOf(ABSENCE)' },
      { from: 2, to: 5, label: '4. Check streak (5/10/20/40) → Points.award()' },
      { from: 0, to: 2, label: '5. POST /academic/evaluations { score, feedback }' },
      { from: 2, to: 4, label: '6. Validate enrollment & save Evaluation' },
      { from: 2, to: 5, label: '7. notifyParentsOf(EVALUATION) + AuditLog' },
      { from: 0, to: 2, label: '8. POST /academic/quran-progress { surah, ayahs }' },
      { from: 2, to: 4, label: '9. Validate 114-Surah catalog; save progress' },
      { from: 2, to: 5, label: '10. If targetMet → Points.award(+20, MEM:<id>)' },
      { from: 0, to: 2, label: '11. POST /academic/revisions { SABQI|MANZIL }' },
      { from: 2, to: 4, label: '12. isMemorized() union check across history' },
      { kind: 'frameHeader', op: 'alt', guard: '[range inside memorized union]', from: 0, to: 5 },
      { from: 2, to: 4, label: '13. Save RevisionRecord (next due: 1/3/7/14d)' },
      { from: 2, to: 5, label: '14. notifyUser(REVISION_DUE) + AuditLog' },
      { kind: 'frameElse', guard: '[unmemorized ayah range]' },
      { from: 2, to: 0, label: '13b. 422 Record memorization progress first', ret: true },
      { kind: 'frameEnd' },
      { from: 1, to: 3, label: '15. GET /academic/quran-progress/:studentId' },
      { from: 3, to: 4, label: '16. assertStudentAccess → ParentChildLink.isLinked()' },
      { kind: 'frameHeader', op: 'alt', guard: '[approved link exists]', from: 1, to: 4 },
      { from: 3, to: 1, label: '17. 200 OK { current, history } (read-only)', ret: true, color: C.emerald },
      { kind: 'frameElse', guard: '[unlinked or pending]' },
      { from: 3, to: 1, label: '17b. 403 Not allowed to access student data', ret: true },
      { kind: 'frameEnd' },
    ],
    footerNote: 'Matches backend/src/services/academic.service.js, auth.js, PointsTransaction.js, QuranProgress.js, and RevisionRecord.js.',
  });
}

buildArchitecture();
buildContext();
buildUseCase();
buildClassDiagram();
buildSeqUC01();
buildSeqUC02();
buildSeqUC03();
buildSeqUC04();
console.log('All 8 SVG diagrams generated successfully.');
