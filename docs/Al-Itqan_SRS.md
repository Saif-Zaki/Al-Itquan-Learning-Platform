# Software Requirements Specification

## 1. Preface

### 1.1 Document Purpose

This document is the formal Software Requirements Specification for the Al-Itqan Learning Platform. Its purpose is to establish a single, accurate, and verifiable written record of what the software currently provides, the rules and constraints that govern its operation, the boundaries between completed and partially completed capabilities, and the ways in which correctness can be checked. Unlike product marketing material, this specification focuses on documenting requirements, interfaces, structural models, and known limitations strictly grounded in the implemented source code so that decisions concerning maintenance, extension, and testing rest on verified facts.

### 1.2 Target Users

This specification is written for four primary audiences:

- **Customers and Academy Stakeholders:** Owners, directors, educators, and families who read the requirements to confirm that the platform addresses institutional learning, supervision, and privacy needs.
- **Project Managers:** Coordinators who rely on the documented scope, implementation completeness ratings, and work breakdown to schedule future releases, prioritize remediation tasks, and allocate development effort.
- **System Engineers (Architects and Developers):** Technical personnel who use the architectural overview, domain class structure, sequence flows, interface descriptions, and evolutionary assumptions to maintain existing modules and plan changes without violating system constraints.
- **Testers and Quality Assurance Reviewers:** Personnel who translate the functional requirements, non-functional requirements, and use case verification methods into concrete acceptance tests, integration tests, security checks, and performance benchmarks.

### 1.3 Revision History

| **Version**     | **Date**           | **Author**      | **Description of Changes**                                                                                                                                                                                                                                  |
| --------------- | ------------------ | --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Version 0.1** | September 30, 2026 | Saif Zaki       | Initial draft created. Defined the project scope, core objectives, problem statement, and high-level vision for the Al-Itqan system.                                                                                                                        |
| **Version 0.2** | October 14, 2026   | Mohamed Ehab    | Added functional and non-functional requirements, system constraints, user roles, and external interface specifications.                                                                                                                                    |
| **Version 0.3** | October 21, 2026   | Zyad Mostafa    | Added comprehensive use case diagrams and detailed use case descriptions covering primary actor interactions and core workflows.                                                                                                                            |
| **Version 0.4** | November 25, 2026  | Mohamed Abobakr | Incorporated system architecture models, including UML class diagrams and sequence diagrams illustrating object relationships and key runtime interactions.                                                                                                 |
| **Version 1.0** | December 20, 2026  | Yehia Abdallah  | Initial complete specification derived directly from inspection of the Al-Itqan backend and frontend source code repository (commit `3f4ee3a`, dated December 19, 2026) and aligned with the fourteen-section Software Requirements Specification template. |
| **Version 1.1** | December 21, 2026  | Muhamed Abobakr | Added Section 16 documenting independent backend and frontend white-box automated testing (Statement Coverage and Branch Coverage), test structure, and verified coverage results.                                                                           |

---

## 2. Introduction

### 2.1 Purpose

The Al-Itqan Learning Platform is a web-based educational management system built specifically for Quran schools and Islamic studies academies. It centralizes academic administration, multi-branch organization, structured Quran memorization and revision tracking, live online lecture scheduling, student attendance monitoring, instructor evaluations, achievement point ledgers, institutional announcements, and supervised parent access inside a single role-based software platform.

Traditionally, Quran academies coordinate enrollments, weekly schedules, attendance sheets, recitation grades, meeting links, and parent updates across disconnected spreadsheets and external messaging tools. That fragmentation causes scheduling overlaps, missed reminders, unverified meeting link sharing, and inconsistent tracking of memorized verses. Al-Itqan addresses these operational challenges by enforcing capacity checks, schedule conflict prevention, verified parent-to-child account linking, and canonical validation against all one hundred fourteen chapters of the Quran.

### 2.2 Scope

The platform provides dedicated workspaces for administrators, instructors, students, and parents, requiring explicit student approval for read-only parental oversight. It centralizes conflict-free academic operations—covering branches, courses, class groups, schedules, and transactional enrollments—while enabling controlled online instruction with automated meeting links, status synchronization, reminders, and time-windowed joining. It also supports measurable Quran learning through attendance, recitation evaluations, verse-level memorization history, spaced revision planning, immutable achievement points, and interactive Quran browsing with audio, translations, and exegesis. This specification strictly reflects the existing repository, excluding unimplemented legacy features such as real-time chat, cloud video recording, cloud media storage, public article feeds, leaderboards, and self-logged study plans, while explicitly noting verified implementation gaps—including incomplete reminder meeting links, client notification field mismatches, unrevocable browser-stored session tokens, a missing audit log interface, partial Arabic dashboard localization, single-instance local storage and caching, and the lack of automated tests.

### 2.3 Document Overview

The remainder of this specification follows a standard template that begins by defining domain terminology, system users, and high-level user requirements and constraints. It then details the layered architecture, core functional requirements with use cases, external interfaces, and non-functional quality attributes supported by a code-grounded traceability table. From there, it presents visual system models covering context, use cases, domain classes, and runtime sequences, before concluding with anticipated future evolution, a codebase-derived timeline and work breakdown, supporting appendices for API routes, implementation gaps, and testing readiness, and references.

---

## 3. Glossary

### 3.1 Acronyms and Abbreviations

| Acronym / Abbr.  | Expansion                                      | Context in Al-Itqan                                                                                       |
| ---------------- | ---------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| **ACID**         | Atomicity, Consistency, Isolation, Durability  | Database transaction guarantees used via MongoDB replica-set sessions (`withTransaction`).                |
| **ALS**          | AsyncLocalStorage                              | Node.js context store in `auditLogger.js` capturing actor, IP address, and user agent across async calls. |
| **API**          | Application Programming Interface              | Express REST API mounted at `/api/v1` (plus `/api/health`).                                               |
| **ARIA**         | Accessible Rich Internet Applications          | Semantic attributes (`role="alert"`, `role="status"`, `aria-label`) used in React components.             |
| **CORS**         | Cross-Origin Resource Sharing                  | Express middleware restricting browser origins to `CLIENT_URL`.                                           |
| **CRUD**         | Create, Read, Update, Delete                   | Standard resource lifecycle operations across management endpoints.                                       |
| **CSS**          | Cascading Style Sheets                         | Styling layer powered by Tailwind CSS v4 and custom rules in `frontend/src/index.css`.                    |
| **DOM**          | Document Object Model                          | Simulated browser environment (`jsdom`) used when testing React components in Jest.                       |
| **ESM**          | ECMAScript Modules                             | Native `"type": "module"` JavaScript syntax used in both backend and frontend packages.                   |
| **FR**           | Functional Requirement                         | Identified as `FR-01` through `FR-04`.                                                                    |
| **HMAC**         | Hash-based Message Authentication Code         | `HMAC-SHA256` keyed with `JWT_SECRET` used to hash 6-digit password-reset OTPs in `User.js`.              |
| **HTTP / HTTPS** | Hypertext Transfer Protocol (Secure)           | Transport protocol; production enforces HTTPS redirection (`308`) behind a proxy.                         |
| **i18n**         | Internationalization                           | Bilingual English/Arabic translation utility in `frontend/src/i18n.ts`.                                   |
| **ID**           | Identifier                                     | Unique MongoDB ObjectId string or requirement/use-case code (e.g., `FR-01`, `UC-01`).                     |
| **IP**           | Internet Protocol                              | Client IP address captured for rate limiting and `AuditLog` entries.                                      |
| **ISO**          | International Organization for Standardization | Date formatting (`YYYY-MM-DD`, ISO 8601) and standards references.                                        |
| **JSON**         | JavaScript Object Notation                     | Primary API request/response serialization format (1 MB body limit).                                      |
| **JWT**          | JSON Web Token                                 | Signed `HS256` bearer authentication token issued by `auth.service.js` (`JWT_EXPIRES_IN=1d`).             |
| **LTR / RTL**    | Left-to-Right / Right-to-Left                  | Document text direction toggled dynamically for English (`ltr`) and Arabic (`rtl`).                       |
| **MB**           | Megabyte                                       | Binary size limit unit (`MAX_UPLOAD_MB=25` for course material uploads).                                  |
| **MIME**         | Multipurpose Internet Mail Extensions          | Content-type allowlist enforced by `multer` in `upload.js`.                                               |
| **NFR**          | Non-Functional Requirement                     | Identified as `NFR-01` through `NFR-04`.                                                                  |
| **ODM**          | Object Data Modeling                           | Mongoose 8.9 layer mapping JavaScript schemas to MongoDB collections.                                     |
| **OTP**          | One-Time Password                              | 6-digit numeric password recovery code valid for `PASSWORD_RESET_EXPIRES_MINUTES` (default 10 min).       |
| **p95**          | 95th Percentile Latency                        | Target latency threshold (`< 3000 ms`) encoded in `backend/src/scripts/loadTest.js`.                      |
| **PDF**          | Portable Document Format                       | Final SRS deliverable format and supported course material type.                                          |
| **RBAC**         | Role-Based Access Control                      | Middleware `authorize(...)` restricting routes to authorized `UserRole` values.                           |
| **REST**         | Representational State Transfer                | Architectural style of the `/api/v1` HTTP endpoints.                                                      |
| **SD**           | Sequence Diagram                               | UML interaction diagrams `SD-01` through `SD-04` in Section 10.4.                                         |
| **SHA-256**      | Secure Hash Algorithm 256-bit                  | Used for legacy reset tokens and deterministic Jitsi Meet room identifiers.                               |
| **SMTP**         | Simple Mail Transfer Protocol                  | Fallback email transport implemented with `nodemailer`.                                                   |
| **SPA**          | Single-Page Application                        | Hash-routed React 19 frontend served by Vite 8.1.                                                         |
| **TLS**          | Transport Layer Security                       | Encryption layer protecting HTTPS traffic in production.                                                  |
| **TTL**          | Time To Live                                   | Cache expiration period (6 hours in `quran.service.js`) and OTP expiry duration.                          |
| **UC**           | Use Case                                       | Core interaction scenarios `UC-01` through `UC-04`.                                                       |
| **UI**           | User Interface                                 | Browser-based presentation screens and role dashboards.                                                   |
| **UML**          | Unified Modeling Language                      | Version 2.5 standard notation for diagrams in Section 10.                                                 |
| **URL**          | Uniform Resource Locator                       | Web endpoint or meeting room link address.                                                                |
| **UUID**         | Universally Unique Identifier                  | Random filename generator (`crypto.randomUUID()`) for local uploads.                                      |
| **WBS**          | Work Breakdown Structure                       | Hierarchical decomposition of platform modules in Section 12.1.                                           |

---

## 4. System Users

The platform serves five human user classes—one unauthenticated visitor class and four authenticated role discriminators stored in MongoDB's `users` collection—alongside one automated background system actor that drives scheduled status updates and reminders.

| **Actor**               | **Role / Type**                      | **Description & Key Objectives**                                                                                                                                                                                                                                                                                                              |
| ----------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Guest / Visitor**     | Unauthenticated                      | Explore academy offerings and public branches; browse and listen to the 114-Surah Quran reader with local bookmarks; register as `STUDENT`, `SHEIKH`, or `PARENT`; sign in; or recover a forgotten password via 6-digit OTP.                                                                                                                  |
| **Student**             | `STUDENT`                            | View enrolled courses, weekly schedule, and course materials; join live lectures within the 15-minute window; review attendance, evaluations, Quran progress, Sabqi/Manzil revisions, and points; and approve, reject, or revoke parent links.                                                                                                |
| **Parent / Guardian**   | `PARENT`                             | Request linkage via a student's registered email; switch between approved children; monitor read-only progress, evaluations, schedules, and attendance summaries; and receive automatic `ABSENCE`, `EVALUATION`, and `LINK` notifications.                                                                                                    |
| **Sheikh / Instructor** | `SHEIKH`                             | Create, reschedule, and cancel `OnlineLecture` instances on official schedule slots; record lecture attendance; create/edit course evaluations; log Quran memorization progress; plan and complete Sabqi/Manzil revisions; and upload/manage course materials.                                                                                |
| **Administrator**       | `ADMIN` (`STANDARD` or `SUPER`)      | Manage user accounts (with `SUPER` required to manage other `ADMIN` accounts) and branches; configure courses, class groups, capacity, Sheikh assignments, weekly schedules, and transactional enrollments; broadcast targeted announcements; adjust points; and monitor lectures and reports.                                                |
| **Background Timer**    | `node-cron` (Automated System Actor) | Execute every minute (`REMINDER_CRON`, `Africa/Cairo`) to synchronize lecture statuses (`SCHEDULED` → `ONGOING` → `COMPLETED`), generate missing meeting links, and send idempotent 30-minute lecture reminders; and run daily at 06:00 to flag overdue `PLANNED` revisions as `MISSED` and notify students of revisions due within 24 hours. |

## 5. User Requirements Definition

### 5.1 High-Level System Functions

At a high level, the Al-Itqan Learning Platform delivers six coordinated functional domains:

1. **Identity, Authentication, and Family Linking:** Self-registration for non-admin roles, bcrypt-secured login issuing HS256 JWTs, OTP-based password recovery, profile management, and student-consented parent–child linking.
2. **Institutional and Academic Administration:** Multi-branch CRUD, user administration with `SUPER`-admin safeguards, course and class-group capacity governance, qualification-checked Sheikh assignment, conflict-checked weekly scheduling, and atomic student enrollment/transfer/unenrollment.
3. **Online Lecture Operations and Automated Scheduling:** Sheikh-driven lecture creation/rescheduling/cancellation anchored to official schedules, automatic Google Meet link generation with deterministic Jitsi Meet fallback, background status transitions, 30-minute advance reminders, and protected lecture joining.
4. **Course Materials Delivery:** Authorized upload of files (up to 25 MB via MIME allowlist) or validated `http(s)` links, metadata management, and authenticated per-request streaming downloads that never expose a static upload directory.
5. **Academic Tracking, Quran Progress, and Gamification:** Lecture attendance sheets with streak tracking (5/10/20/40 consecutive lectures), course evaluations, canonical 114-Surah memorization logging, Sabqi/Manzil spaced revision workflows (1/3/7/14 days), and an append-only idempotent `PointsTransaction` ledger.
6. **Notifications, Announcements, and Standalone Quran Reader:** Persistent inbox with unread counts, role-targeted admin announcements, and a public bilingual Quran reader integrating AlQuran Cloud with audio recitations, translations, tafsir, search, and browser-local bookmarks.

### 5.2 System Constraints

- **Technology Stack Constraints:** Backend requires Node.js `>=18.18.0` (ESM), Express `4.21.2`, Mongoose `8.9.5`, and a MongoDB Atlas replica set (required for ACID multi-document transactions in enrollment and points awarding). Frontend targets modern browsers supporting ES modules, React 19, Vite 8.1, and CSS Grid/Flexbox.
- **Timezone and Canonical Quran Constraints:** All scheduling and cron tasks evaluate dates against `SCHOOL_TIMEZONE` (default `Africa/Cairo`). Surah and Ayah bounds are strictly constrained by the canonical 114-Surah, 6,236-Ayah catalog.
- **Security and Governance Constraints:** `ADMIN` accounts cannot self-register. Production startup enforces `JWT_SECRET >= 32` characters (`>=16` in dev), rejects placeholder `<db_password>` URIs, redirects HTTP to HTTPS (`308`), and disables dev-only OTP responses. At least one active `ADMIN` account must remain at all times (`409 Conflict` safeguard).
- **Storage and Deployment Constraints:** Uploaded files are written to local disk (`backend/uploads/materials/`) and Quran API responses are cached in a process-local JavaScript `Map` (TTL 6 hours, max 160 entries), tying current deployments to a single Node.js process unless externalized.
- **External Dependency Constraints:** Production email delivery requires either Resend (`RESEND_API_KEY` + `RESEND_FROM`) or complete SMTP credentials (`SMTP_HOST`, `SMTP_USER`, `SMTP_PASS`). Google Meet requires OAuth2 credentials (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN`); otherwise, the platform falls back to Jitsi Meet rooms.
- **Scope and Testing Constraints:** Formal project requirements mandate no competitive leaderboards and no public static exposure of uploaded files. At commit `3f4ee3a`, no automated unit or integration test suite is present in either package.

---

## 6. System Architecture

### 6.1 High-Level Architecture Overview

Al-Itqan uses a **layered client–server web architecture** split into two independent packages (`frontend/` and `backend/`) communicating exclusively over a RESTful JSON API (`/api/v1`) and multipart file uploads:

1. **Presentation Layer (`frontend/`):** A React 19 + TypeScript 5.7 SPA bundled with Vite 8.1 and styled with Tailwind CSS v4. Routing is hash-based (`#home`, `#login`, `#register`, `#forgot`, `#reset`, `#quran`, `#dashboard`). In development, Vite proxies `/api` requests from `:8443` to `http://localhost:5000`. Session state persists the JWT in `localStorage` (`alitqan.token`), while Quran bookmarks and last-read progress persist in `localStorage` (`alitqan.quran.bookmarks.v2`, `alitqan.quran.lastRead`). An `I18nContext` toggles `document.documentElement.dir` (`ltr`/`rtl`) and `lang` (`en`/`ar`).
2. **HTTP Gateway & Security Middleware Pipeline (`backend/src/app.js`):** Express 4.21 processes requests through proxy trust, production HTTPS redirection, `helmet`, allowlisted `cors` (`credentials: true`), `compression`, `morgan`, JSON/URL-encoded parsers (`1 mb` limit), `cookieParser`, and `express-mongo-sanitize`. Route-level middlewares enforce rate limiting (`express-rate-limit`), HS256 JWT verification (`authenticate`), RBAC (`authorize`), object-level ownership (`authorizeStudentAccess`), `AsyncLocalStorage` audit context (`auditContext`), Zod schema validation (`validate`), and `multer` disk uploads (`uploadMaterialFile`).
3. **Domain Application Layer (`routes/` → `controllers/` → `services/` + `jobs/`):** Ten route modules delegate through thin `asyncHandler` controllers to ten domain service modules containing business rules, conflict detection, atomic transactions, audit logging, and notification fan-out. Alongside Express, `server.js` starts the `node-cron` background timer (`reminder.job.js`) with graceful `SIGINT`/`SIGTERM` shutdown.
4. **Persistence, Caching, and External Integration Layer:** Mongoose 8.9 manages 22 domain schemas on MongoDB Atlas (`maxPoolSize: 20`, `serverSelectionTimeoutMS: 10000`, `socketTimeoutMS: 45000`). Non-public course materials reside under `backend/uploads/materials/` with UUID filenames, and Quran API payloads reside in a bounded in-memory `Map`. External integrations cover Google Calendar API v3 (with Jitsi Meet fallback), Resend REST API (with SMTP fallback), and AlQuran Cloud API (with direct browser fallback inside `QuranPage.tsx`).

### 6.2 System Architecture Block Diagram

![System Architecture Block Diagram](diagrams/01_system_architecture.svg)

*Figure 6.1 — Layered System Architecture Block Diagram of the Al-Itqan Learning Platform, showing Presentation, HTTP Gateway & Middleware, Domain Services & Cron Scheduler, Persistence/Storage, and External Integrations.*

---

## 7. System Functional Requirements

### 7.1 Detailed Functional Requirements

- **FR-01 — Authentication, Account Recovery, and Parent–Child Linking:** The system shall allow unauthenticated visitors to self-register solely as `STUDENT`, `SHEIKH` (requiring `qualification` and `specialization`), or `PARENT` while rejecting `ADMIN` self-registration; authenticate active users via email and password using bcrypt verification (12 salt rounds, constant-time dummy hash for unknown emails) and issue HS256 JWTs (`JWT_EXPIRES_IN=1d`); execute password recovery via a 6-digit numeric OTP valid for `PASSWORD_RESET_EXPIRES_MINUTES` (default 10 minutes, stored as HMAC-SHA256 hash) delivered by Resend or SMTP (development-only in-app fallback when unconfigured); and enforce two-step parent–child linking in which a `PARENT` submits a request by student email (`PENDING`) and the targeted `STUDENT` explicitly approves or rejects it before read-only access is granted.
- **FR-02 — Academic Structure, Weekly Scheduling, and Atomic Enrollment:** The system shall allow `ADMIN` users to create, update, list, and delete `Branch`, `Course`, and `ClassGroup` records (enforcing that summed group capacities never exceed `Course.totalCapacity` and blocking deletion of courses with active enrollments); assign active `SHEIKH` accounts to courses and groups only after verifying required `qualification`, `specialization`, and `ijazahDetails` (mandatory for `QURAN_MEMORIZATION` courses) with zero schedule clashes; define recurring weekly `Schedule` slots (`dayOfWeek`, `startTime`, `endTime`, `semester`) rejected on `409 Conflict` if overlapping for the same class group, Sheikh, or enrolled students; and enroll, move, or unenroll students inside ACID MongoDB transactions (`withTransaction` + atomic `ClassGroup.reserveSeat` / `releaseSeat`) enforcing seat availability, uniqueness (one active group per student per course), and zero student schedule overlaps.
- **FR-03 — Online Lectures, Automated Reminders, and Protected Join:** The system shall allow an assigned `SHEIKH` to create, reschedule, and cancel `OnlineLecture` sessions anchored to an applicable official `Schedule` slot (preventing group, Sheikh, and student time overlaps), automatically generate a meeting link through Google Calendar API v3 (falling back deterministically to a Jitsi Meet room URL derived from a SHA-256 hash when Google credentials are absent or fail), run a `node-cron` background job every minute to synchronize lecture statuses (`SCHEDULED`/`RESCHEDULED` → `ONGOING` → `COMPLETED`) and dispatch idempotent reminders `REMINDER_MINUTES_BEFORE` (default 30 minutes) ahead of start, and restrict `POST /api/v1/lectures/:id/join` strictly to enrolled students and assigned Sheikhs within `LECTURE_JOIN_WINDOW_MINUTES` (default 15 minutes) before start until lecture end while keeping `googleMeetLink` excluded from default lecture queries (`select: false`). *(Note: Implementation level is rated **Medium** because `reminder.job.js` L38 embeds `googleMeetLink` inside 30-minute reminders before the 15-minute join window opens, and `helpers.ts` L80 checks `relatedEntity` instead of backend `relatedModel`/`relatedId`, disabling notification deep-link actions.)*
- **FR-04 — Academic Tracking, Quran Memorization/Revision, and Gamification:** The system shall allow authorized Sheikhs (and Admins where permitted) to record and update per-lecture `AttendanceRecord` entries (automatically issuing one-time `ABSENCE` notifications to approved parents and evaluating attendance-streak milestones of 5, 10, 20, and 40 consecutive attended lectures); record, update, and delete course `Evaluation` entries (`score <= maxScore`, notifying approved parents on creation and modification); log and correct canonical 114-Surah, Ayah-range-validated `QuranProgress` records (deriving `currentSurah` and `remainingJuzCount = 30 - completedJuzCount`, awarding +20 points when `targetMet` is true); plan `SABQI` or `MANZIL` `RevisionRecord` items exclusively for Ayah ranges contained inside the merged union of a student's recorded `QuranProgress` entries (rejecting unmemorized ranges with `422`), complete them with spaced `nextRevisionDue` intervals (`EXCELLENT`: 14d, `GOOD`: 7d, `FAIR`: 3d, `WEAK`: 1d, awarding +10 points when on time with `GOOD`/`EXCELLENT`), run daily `06:00` maintenance marking overdue `PLANNED` revisions `MISSED`; and record all point awards and admin manual adjustments inside the immutable, idempotent `PointsTransaction` ledger (`dedupeKey`).

### 7.2 Detailed Use Case Scenarios

#### UC-01: User Authentication, Password Recovery, and Parent–Child Account Linking

| Attribute | Specification |
| --- | --- |
| **Use Case ID** | `UC-01` |
| **Use Case Name** | User Authentication, Password Recovery, and Parent–Child Account Linking |
| **Primary Actor** | Parent / Guardian (also exercised by Guest/Visitor, Student, Sheikh, and Admin for auth/recovery) |
| **Preconditions** | 1. Backend API and MongoDB Atlas are running with valid `MONGODB_URI` and `JWT_SECRET`. 2. For linking, an active `STUDENT` account and an active `PARENT` account exist in `users`. |
| **Trigger** | User opens the authentication screen (`#login`, `#register`, or `#forgot`), or an authenticated Parent submits a student's email under "My children" to link accounts. |
| **Main Success Scenario** | 1. User selects Sign In, enters email and password, and submits the form. 2. SPA sends `POST /api/v1/auth/login`. 3. Backend loads the user via `User.findByEmailWithPassword()`, compares the password with bcrypt (using a dummy hash if missing), verifies `canLogin() === true`, updates `lastLoginAt`, and returns `200 OK` with the sanitized user object and a signed HS256 JWT (`1d`). 4. SPA stores the JWT in `localStorage` (`alitqan.token`) and routes the user to the role-specific dashboard. 5. In the Parent dashboard ("My children"), the Parent enters the Student's email and submits. 6. SPA sends `POST /api/v1/auth/children`. 7. Backend verifies the active Student, creates a `ParentChildLink` with `status: 'PENDING'` and `isActive: false`, sends a `LINK` notification to the Student, and returns `201 Created`. 8. The Student signs in, navigates to "Linked parents", and clicks **Approve**. 9. SPA sends `PATCH /api/v1/auth/parents/:linkId` with `{ status: 'APPROVED' }`. 10. Backend sets `status: 'APPROVED'`, `isActive: true`, `respondedAt`, and `linkedAt`, notifies the Parent, and returns `200 OK`. |
| **Alternative Scenarios** | **A1 — Self-Registration:** A Guest selects `STUDENT`, `SHEIKH` (supplying `qualification` and `specialization`), or `PARENT` on `#register`; backend validates via Zod, hashes password (12 rounds), persists user, and returns `201 Created` with JWT. **A2 — OTP Password Recovery:** User submits email to `POST /api/v1/auth/forgot-password`; backend stores an `HMAC-SHA256` hash of a 6-digit OTP (10-min TTL) and emails it via Resend/SMTP (or returns `devResetCode` outside production when email is unconfigured). User submits `{ email, otp, newPassword }` to `POST /api/v1/auth/reset-password`; backend updates `passwordHash` and clears the OTP. **A3 — Student Rejects or Unlinks:** Student submits `status: 'REJECTED'` or `DELETE /api/v1/auth/parents/:linkId`, immediately revoking parent access (`isActive: false`). |
| **Exception / Error Scenarios** | **E1 — Invalid Credentials / Deactivated Account:** Returns `401 Invalid credentials or inactive account` without revealing whether the email exists. **E2 — Admin Self-Registration Attempt:** Zod enum `['STUDENT','SHEIKH','PARENT']` rejects `ADMIN` with `400`. **E3 — Rate Limit Exceeded:** Auth limiter returns `429` after 20 failed attempts/15 min in production (5/15 min on password reset). **E4 — Duplicate or Unknown Student Link:** Unknown email returns `404`; existing active or pending link returns `409`. **E5 — Expired or Invalid OTP:** Returns `400 Reset code is invalid or has expired`. |
| **Postconditions** | Authenticated user holds a valid HS256 JWT; approved `ParentChildLink` enables read-only child access across `/courses`, `/schedules`, `/lectures`, and `/academic/*`. *(Note: Existing JWTs issued before password reset remain valid until expiration.)* |
| **Verification Method** | **Test & Inspection:** Execute API requests verifying: (a) `POST /auth/register` rejects `ADMIN` (`400`) and succeeds for `STUDENT`/`SHEIKH`/`PARENT` (`201`); (b) `POST /auth/login` rejects bad passwords (`401`) and returns JWT without `passwordHash`; (c) OTP reset rejects wrong/expired OTPs (`400`) and succeeds with valid OTP (`200`); (d) unapproved `PENDING` parent receives `403` on child academic endpoints until Student approves (`200`). |

#### UC-02: Course Configuration, Weekly Scheduling, and Atomic Student Enrollment

| Attribute | Specification |
| --- | --- |
| **Use Case ID** | `UC-02` |
| **Use Case Name** | Course Configuration, Weekly Scheduling, and Atomic Student Enrollment |
| **Primary Actor** | Administrator (`ADMIN`) |
| **Preconditions** | 1. Actor is authenticated with role `ADMIN`. 2. MongoDB Atlas supports multi-document replica-set transactions. 3. Active `Sheikh` and `Student` accounts exist (optional `Branch` exists). |
| **Trigger** | Admin opens the "Courses & groups", "Schedules", or "Enrollments" panel in the Admin dashboard to set up an academic offering and enroll a student. |
| **Main Success Scenario** | 1. Admin creates a `Course` (title, category, `totalCapacity`, `semester`, optional `branch`) and one or more `ClassGroup` cohorts with `maxStudents`. 2. `POST /api/v1/courses` validates that the sum of group capacities does not exceed `totalCapacity`, persists `Course` and `ClassGroup` documents, records `AuditAction.COURSE_CREATED`, and returns `201 Created`. 3. Admin assigns an active `Sheikh` via `POST /api/v1/courses/:courseId/sheikhs`. 4. Backend runs `assertQualified()` (verifying `qualification`, `specialization`, and `ijazahDetails` for `QURAN_MEMORIZATION`), checks schedule conflicts, creates `CourseAssignment`, sets `ClassGroup.sheikh`, notifies the Sheikh (`ASSIGNMENT`), writes `AuditAction.SHEIKH_ASSIGNED`, and returns `201 Created`. 5. Admin creates a recurring weekly slot via `POST /api/v1/schedules` (`classGroupId`, `dayOfWeek`, `startTime`, `endTime`, `semester`). 6. Backend runs `schedule.findConflicts()`, persists the slot, writes `AuditAction.SCHEDULE_CREATED`, and triggers `notifyGroupScheduleChange()`. 7. Admin enrolls an active `Student` into the group via `POST /api/v1/courses/enrollments`. 8. Backend confirms no duplicate active course enrollment, checks seat availability and student schedule conflicts (`findConflictsForStudent`), executes `withTransaction()` calling atomic `ClassGroup.reserveSeat()` (`currentEnrolled < maxStudents`) and inserting `Enrollment`, logs `AuditAction.STUDENT_ENROLLED`, and returns `201 Created`. |
| **Alternative Scenarios** | **A1 — Default Group Creation:** If no `groups` array is submitted with `POST /api/v1/courses`, the service creates a single `"Group A"` holding `totalCapacity`. **A2 — Move Student Between Groups:** `PATCH /api/v1/courses/enrollments/:enrollmentId` atomically reserves a seat in the target group of the *same* course, marks the old enrollment `DROPPED`, releases the old seat, inserts the new `ACTIVE` enrollment, and audits `STUDENT_MOVED`. **A3 — Unenroll Student:** `DELETE /api/v1/courses/enrollments/:enrollmentId` transactionally marks enrollment `DROPPED` and decrements `currentEnrolled`. |
| **Exception / Error Scenarios** | **E1 — Capacity Overflow:** Group capacity sum exceeding `totalCapacity` returns `400`; enrolling into a full group/course returns `409` and transaction rolls back. **E2 — Unqualified Sheikh:** Missing `qualification`, `specialization`, or required `ijazahDetails` returns `422`. **E3 — Schedule Conflict:** Overlapping `CLASS_GROUP`, `SHEIKH`, or `STUDENT` slots return `409` with conflict details array. **E4 — Duplicate Enrollment / Deletion Guard:** Active enrollment in the same course returns `409`; deleting a course with active enrollments returns `409`. **E5 — Non-Admin Access:** Any non-`ADMIN` caller receives `403`. |
| **Postconditions** | `Course`, `ClassGroup`, `CourseAssignment`, `Schedule`, and `Enrollment` records exist consistently; `currentEnrolled` matches active enrollments; `AuditLog` contains immutable snapshots of all mutations; assigned Sheikh and group members receive notifications. |
| **Verification Method** | **Integration & Concurrency Test:** Issue parallel `POST /courses/enrollments` requests against a group with `maxStudents = 1` and verify exactly one succeeds (`201`) and others fail (`409`) with `currentEnrolled === 1`. Test overlapping schedule creation (`409`), unqualified Sheikh assignment to `QURAN_MEMORIZATION` (`422`), and course deletion with active students (`409`). |

#### UC-03: Online Lecture Scheduling, Automated Reminders, and Protected Lecture Join

| Attribute | Specification |
| --- | --- |
| **Use Case ID** | `UC-03` |
| **Use Case Name** | Online Lecture Scheduling, Automated Reminders, and Protected Lecture Join |
| **Primary Actor** | Sheikh (`SHEIKH`) creates/manages the lecture; Student (`STUDENT`) joins; `node-cron` Timer runs reminders |
| **Preconditions** | 1. Sheikh is assigned to an active `ClassGroup` that has at least one official `Schedule` slot matching the target date's weekday and semester. 2. Student holds an `ACTIVE` `Enrollment` in that group. 3. Server background timer (`startReminderJob()`) is active. |
| **Trigger** | Sheikh submits "Create online lecture" in `SheikhLecturesPanel`, `node-cron` ticks within 30 minutes of `startsAt`, or Student/Sheikh clicks **Join** inside the 15-minute join window. |
| **Main Success Scenario** | 1. Sheikh selects an assigned group, enters `topic` and future `date`, selects the matching `scheduleId` if multiple slots exist on that weekday, and submits. 2. SPA sends `POST /api/v1/lectures`. 3. Backend confirms Sheikh assignment, validates official schedule applicability (`findApplicableSchedule`), constructs `OnlineLecture` deriving `startsAt`/`endsAt` in `Africa/Cairo`, and checks group/Sheikh/student lecture overlaps. 4. `lecture.generateMeetLink()` calls Google Calendar API v3 (`hangoutsMeet`) and saves `googleMeetLink` + `googleEventId` (both `select: false`). 5. Backend writes `AuditAction.LECTURE_CREATED`, notifies group members (`SCHEDULE_CHANGE` without exposing the meeting URL), and returns `201 Created` (`meetLinkReady: true`). 6. Every minute, `reminder.job.js` runs `OnlineLecture.syncStatuses()` and `findUpcoming(30)`. For an unreminded lecture starting within 30 minutes, it dispatches `REMINDER` notifications (and optional emails), setting `reminderSentAt`. 7. Within 15 minutes of `startsAt` (and before `endsAt`), Student or Sheikh clicks **Join**, sending `POST /api/v1/lectures/:id/join`. 8. Backend runs `lecture.verifyAccess()`, selects `+googleMeetLink` via `accessLink()`, and returns `200 OK { meetLink, topic, startsAt, endsAt }`. |
| **Alternative Scenarios** | **A1 — Jitsi Meet Fallback:** When Google OAuth2 env variables are omitted or Google Calendar fails, `fallbackProvider` generates `https://meet.jit.si/QuranSchool-<sha256-20>` so lecture creation still succeeds. **A2 — Exceptional Reschedule:** Assigned Sheikh invokes `POST /api/v1/lectures/:id/reschedule`; backend checks conflicts against both recurring schedules and active lectures, appends `rescheduleHistory`, sets status `RESCHEDULED`, clears `reminderSentAt`, updates Google Calendar event if present, and notifies participants. **A3 — Cancellation:** Assigned Sheikh invokes `POST /api/v1/lectures/:id/cancel`; status becomes `CANCELED`, calendar event is deleted, and participants are notified. |
| **Exception / Error Scenarios** | **E1 — Missing Official Schedule:** Date/weekday without matching `Schedule` returns `409`. **E2 — Multiple Matching Slots Without Selection:** Returns `409` listing available slots. **E3 — Past Date or Overlapping Time:** Validation fails (`400` / `409`). **E4 — Join Outside Window or Unauthorized:** Calling `/join` before `startsAt - 15m`, after `endsAt`, on a `CANCELED`/`COMPLETED` lecture, as an unenrolled student, or as `ADMIN`/`PARENT` returns `403` with a descriptive reason. |
| **Postconditions** | `OnlineLecture` transitions cleanly through its lifecycle; enrolled students and assigned Sheikh gain meeting access through `/join`; reschedule/cancel history and audit logs are preserved. *(Known Defect: `reminder.job.js` L38 embeds `googleMeetLink` in 30-minute reminders before the 15-minute `/join` window opens; `helpers.ts` L80 checks `relatedEntity` instead of `relatedModel`/`relatedId`, so inbox deep-links do not render.)* |
| **Verification Method** | **Functional & Inspection Test:** Create a lecture with Google credentials unset and confirm deterministic Jitsi URL creation while `GET /api/v1/lectures` omits `googleMeetLink`. Attempt `POST /lectures/:id/join` as unenrolled student (`403`), Admin (`403`), early (`403`), and enrolled student within 15 minutes (`200`). Inspect `reminder.job.js` L38 and `notification.service.js` L54 to confirm the reminder link-exposure defect remains open. |

#### UC-04: Attendance, Evaluation, Quran Memorization/Revision Tracking, and Parent Monitoring

| Attribute | Specification |
| --- | --- |
| **Use Case ID** | `UC-04` |
| **Use Case Name** | Attendance, Evaluation, Quran Memorization/Revision Tracking, and Parent Monitoring |
| **Primary Actor** | Sheikh (`SHEIKH`) records academic data; Parent (`PARENT`) and Student (`STUDENT`) monitor read-only views |
| **Preconditions** | 1. Student is actively enrolled in a course/group taught by the Sheikh. 2. For attendance, a non-canceled lecture has reached `startsAt - 15m`. 3. For Parent monitoring, an `APPROVED` `ParentChildLink` exists. |
| **Trigger** | Sheikh opens Attendance modal, Evaluate modal, or "Student progress" panel; later, Parent or Student opens Progress, Attendance, or Achievements views. |
| **Main Success Scenario** | 1. Sheikh opens the lecture attendance sheet (`GET /api/v1/lectures/:id/attendance`), marks statuses (`PRESENT`, `ABSENT`, `LATE`, `EXCUSED`), and submits `PUT /api/v1/lectures/:id/attendance`. 2. Backend upserts `AttendanceRecord` items, writes `AuditLog`, sends one-time `ABSENCE` notifications to approved parents for `ABSENT` entries, and evaluates consecutive attendance streaks (5→+10, 10→+25, 20→+50, 40→+100 pts) via idempotent `PointsTransaction.award()`. 3. Sheikh creates a course evaluation via `POST /api/v1/academic/evaluations`; backend validates enrollment, assignment, and `score <= maxScore`, saves `Evaluation`, notifies approved parents (`EVALUATION`), and audits `GRADE_CREATED`. 4. Sheikh logs memorization via `POST /api/v1/academic/quran-progress` (`surahNumber`, `fromAyah`, `toAyah`, `completedJuzCount`, `tajweedRating`, `targetMet`); backend validates against the 114-Surah catalog, derives `currentSurah` and `remainingJuzCount`, audits `QURAN_PROGRESS_CHANGED`, and awards +20 points if `targetMet === true`. 5. Sheikh plans a `SABQI`/`MANZIL` revision via `POST /api/v1/academic/revisions` (verified via `isMemorized()` union check) and completes it via `POST /api/v1/academic/revisions/:id/complete`; backend sets `nextRevisionDue` (`14/7/3/1` days by quality) and awards +10 points if completed on time with `GOOD`/`EXCELLENT`. 6. Parent selects the linked child and reads `GET /api/v1/academic/quran-progress/:studentId` (and attendance/evaluations); `assertStudentAccess` verifies `ParentChildLink.isLinked()` and returns read-only records. |
| **Alternative Scenarios** | **A1 — Attendance/Evaluation Correction:** Editing an existing attendance status or evaluation updates the record, logs before/after diff in `AuditLog` (`ATTENDANCE_CHANGED` / `GRADE_CHANGED`), and notifies parents on changed evaluations. **A2 — Manual Points Adjustment:** `ADMIN` posts `POST /api/v1/academic/points/adjust` with non-zero integer `points` and `description`; negative values fail if balance would drop below 0 (`409`). **A3 — Daily Overdue Revision Check:** At `06:00` (`Africa/Cairo`), `runRevisionMaintenance()` marks overdue `PLANNED` revisions `MISSED` and notifies students of revisions due within 24 hours. |
| **Exception / Error Scenarios** | **E1 — Unmemorized Revision Range:** Requesting a revision outside the merged union of recorded `QuranProgress` Ayahs returns `422 Only previously memorized portions can be revised`. **E2 — Invalid Surah/Ayah Bounds or Score > MaxScore:** Rejected with `400`. **E3 — Attendance on Canceled or Future Lecture:** Rejected with `409`. **E4 — Unlinked Parent Access:** Accessing another student's records returns `403`. **E5 — Repeat Completion / Immutable Ledger:** Re-completing a `COMPLETED` revision returns `409`; attempting to update/delete a `PointsTransaction` throws an immutability error. |
| **Postconditions** | Academic records, derived progress values, audit trails, and student `pointsBalance` remain consistent and idempotent; linked parents receive `ABSENCE` and `EVALUATION` alerts; unauthorized actors remain isolated. |
| **Verification Method** | **Functional & Isolation Test:** Record `ABSENT` attendance twice and verify only one `ABSENCE` notification is created. Record 5 consecutive `PRESENT` entries and confirm single `STREAK_5` (+10 pts) transaction. Attempt revision on unmemorized Surah range (`422`), record memorization, retry revision (`201`), and complete with `GOOD` quality verifying `nextRevisionDue = completedAt + 7 days`. Attempt Parent read on unlinked student ID (`403`). |

---

## 8. Non-Functional Requirements

### 8.1 Quality Attributes and System Constraints

Four quality attributes most critical to the Al-Itqan platform were selected based on verified code characteristics and operational risks:

- **NFR-01 — Security (Implementation Level: `Medium`):** The system shall hash passwords with bcrypt (`>=10`, default `12` salt rounds), hash OTPs with `HMAC-SHA256`, enforce RBAC (`authorize`) and object-level isolation (`assertStudentAccess`) on every protected endpoint, validate all request inputs with Zod, sanitize MongoDB operator injection (`express-mongo-sanitize`), apply HTTP security headers (`helmet`) and rate limiting, store authentication tokens safely with revocation capability on logout/password change, and expose immutable `AuditLog` trails for administrative review. *(Rated **Medium**: hashing, RBAC, isolation, Zod, sanitization, `helmet`, rate limiting, and immutable audit writes are strong; however, the SPA stores JWTs in `localStorage` rather than `HttpOnly` cookies, there is no server-side logout/token-revocation check after password change/reset, and `AuditLog` has no REST read API or Admin UI.)*
- **NFR-02 — Performance & Scalability (Implementation Level: `Medium`):** The system shall support institutional concurrent usage (target: `500` concurrent users, `p95 < 3000 ms` per `loadTest.js` criteria) by enforcing compound and unique MongoDB indexes across hot queries, capping paginated endpoints at `100` items, compressing HTTP responses, maintaining a pooled connection (`maxPoolSize: 20`), caching external Quran API lookups (6h TTL, 160 entries), supporting multi-branch data partitioning (`Branch`), and avoiding stateless-scaling blockers or redundant sequential client requests. *(Rated **Medium**: indexing, pooling, pagination, compression, and branch scoping are implemented; however, load testing has only been scripted against `GET /api/health` with no recorded authenticated benchmark results, local disk uploads and process-local `Map` caching block horizontal multi-instance scaling, and `helpers.ts` L225 performs sequential N+1 group roster fetches for Sheikhs.)*
- **NFR-03 — Usability & Accessibility (Implementation Level: `Medium`):** The system shall provide responsive desktop and mobile layouts with clear role-specific navigation, ARIA live-region feedback (`role="alert"`, `role="status"`), keyboard-accessible forms, canonical Uthmani Arabic Quran typography, and consistent bilingual English (`ltr`) and Arabic (`rtl`) localization across public and authenticated views. *(Rated **Medium**: public pages, `QuranPage`, `Dashboard` shell, `AdminBranchesPanel`, `MaterialsManagementPanel`, and `StudentRecordsPanel` are cleanly bilingual and responsive; however, `StudentPanels.tsx`, `SheikhLecturesPanel.tsx`, `DashboardModals.tsx`, and most of `AdminPanels.tsx` hardcode English strings without `useI18n()`.)*
- **NFR-04 — Reliability, Maintainability & Testability (Implementation Level: `Medium`):** The system shall enforce strict layered separation (`routes` → `middleware` → `controllers` → `services` → `models`), validate all required and optional environment variables at startup (`env.js`), execute graceful `SIGINT`/`SIGTERM` shutdown (stopping cron jobs, closing HTTP server, disconnecting MongoDB), degrade gracefully when optional external providers (Google Calendar, Resend/SMTP, AlQuran Cloud) are unavailable or misconfigured, and maintain automated unit and integration tests covering critical workflows. *(Rated **Medium**: modular architecture, startup validation, graceful shutdown, and external fallbacks are thoroughly implemented; however, zero automated unit or integration tests exist in `backend/` or `frontend/` — only `loadTest.js`.)*

### 8.2 Unified Requirements Table

> **Implementation Level Legend:** Measures *implementation completeness* in the current repository (`3f4ee3a`), **not** priority: **High** = fully implemented and working as expected; **Medium** = partially implemented or implemented with verified limitations; **Low** = not implemented or minimally supported.

| ID | Type | Category | Requirement Description | Verification Method | Implementation Level |
| --- | --- | --- | --- | --- | --- |
| FR-01 | Functional | Authentication & Account Governance | Support self-registration for `STUDENT`, `SHEIKH` (requiring `qualification` & `specialization`), and `PARENT` only (blocking `ADMIN`); authenticate active users via bcrypt + HS256 JWT (`1d`); support 6-digit 10-min OTP password recovery via Resend/SMTP; enforce two-step Student-approved `ParentChildLink` before parent access. | **Test & Inspection:** Call `POST /auth/register` with `ADMIN` (`400`) and valid roles (`201`); test bad/valid logins (`401`/`200`); run OTP forgot/reset cycle (`400` bad/expired, `200` valid); confirm `PENDING` parent gets `403` on child endpoints until Student approves (`200`). | High |
| FR-02 | Functional | Academic Structure, Enrollment & Scheduling | Allow `ADMIN` CRUD on multi-branch `Branch`, `Course`, and `ClassGroup` (capacity sum check, active-enrollment delete guard); qualification-checked Sheikh assignment (`ijazahDetails` for `QURAN_MEMORIZATION`); conflict-free weekly `Schedule` slots; transactional Student enrollment (`withTransaction` + atomic `reserveSeat`) preventing overbooking and overlaps. | **Integration & Concurrency Test:** Fire parallel `POST /courses/enrollments` requests for a 1-seat group and verify exactly one `201` and `currentEnrolled === 1`; test overlapping schedules (`409`), unqualified Sheikh (`422`), and deleting enrolled course (`409`). | High |
| FR-03 | Functional | Online Lectures & Automated Reminders | Allow assigned `SHEIKH` to create/reschedule/cancel `OnlineLecture` bound to official `Schedule` slots without overlaps; auto-generate Google Meet link with Jitsi fallback; run `node-cron` status sync + 30-min reminders; restrict `POST /lectures/:id/join` to enrolled Students/assigned Sheikhs within 15 min of start while hiding `googleMeetLink` from listings. | **Functional & Code Inspection:** Create lecture without Google creds and verify Jitsi link saved while `GET /lectures` hides `googleMeetLink`; test `/join` early/admin/unenrolled (`403`) vs valid window (`200`). *Defect found:* `reminder.job.js` L38 embeds meet URL in 30-min reminders; `helpers.ts` L80 checks `relatedEntity` instead of `relatedModel`/`relatedId`. | Medium |
| FR-04 | Functional | Academic Tracking, Quran Progress & Gamification | Record lecture attendance (one-time Parent `ABSENCE` alert + streak points at 5/10/20/40 lectures); record/edit evaluations (`score <= maxScore`, Parent alert); log canonical 114-Surah `QuranProgress` (+20 pts on `targetMet`); plan/complete `SABQI`/`MANZIL` revisions restricted to memorized Ayah unions (spaced 1/3/7/14d due dates, +10 pts on time); maintain immutable idempotent `PointsTransaction` ledger. | **Functional Test:** Mark `ABSENT` twice (verify 1 alert); mark 5 consecutive `PRESENT` (verify single `STREAK_5` +10 pts); attempt unmemorized revision (`422`); record progress then revision & complete with `GOOD` (verify +7d `nextRevisionDue`); verify `PointsTransaction` blocks updates/deletes. | High |
| NFR-01 | Non-Functional | Security | Protect credentials with bcrypt (12 rounds) and HMAC-SHA256 OTPs; enforce RBAC + `assertStudentAccess` object isolation, Zod validation, `mongoSanitize`, `helmet`, and rate limiting; store tokens securely with logout/password-change revocation; provide immutable reviewable `AuditLog` entries. | **Security Review & API Test:** Inspect `auth.js`, `app.js`, `env.js`, `AuditLog.js`, and `api.ts`; verify unauthorized cross-student requests return `403` and malformed `$ne` operators are stripped. *Gaps:* JWT in `localStorage`, no token revocation/logout blocklist, and no `AuditLog` read API/UI. | Medium |
| NFR-02 | Non-Functional | Performance & Scalability | Target 500 concurrent users with `p95 < 3000 ms` (`loadTest.js`); enforce compound/unique indexes, pagination (max 100), gzip compression, connection pooling (`maxPoolSize: 20`), 6h/160-entry Quran cache, multi-branch partitioning, and stateless horizontal scalability without N+1 bottlenecks. | **Inspection & Benchmark:** Inspect Mongoose indexes, `db.js`, `quran.service.js`, and `helpers.ts`; execute `npm run test:load` against `/api/health` and authenticated endpoints. *Gaps:* No recorded authenticated load test results, local disk uploads and process-local `Map` cache limit horizontal scaling, and `helpers.ts` L225 performs sequential N+1 fetches. | Medium |
| NFR-03 | Non-Functional | Usability & Accessibility | Deliver responsive desktop/mobile UI with role-dedicated workspaces, ARIA alert/status announcements, Uthmani Arabic Quranic script rendering, and complete bilingual English (`ltr`) and Arabic (`rtl`) localization across all public and authenticated screens. | **Inspection & UI Walkthrough:** Toggle `EN`/`العربية` across Home, Auth, Quran, and all 4 role dashboards; inspect `dir="rtl"`, `lang="ar"`, mobile viewport reflow, and `useI18n()` adoption. *Gap:* `StudentPanels.tsx`, `SheikhLecturesPanel.tsx`, `DashboardModals.tsx`, and most of `AdminPanels.tsx` hardcode English strings. | Medium |
| NFR-04 | Non-Functional | Reliability, Maintainability & Testability | Maintain layered backend separation, strict `env.js` startup validation, graceful `SIGINT`/`SIGTERM` shutdown, resilient fallbacks for Google Calendar, Resend/SMTP, and AlQuran Cloud, and automated unit/integration test coverage for core requirements. | **Inspection & Fault Simulation:** Start backend with missing `JWT_SECRET` (expect fast fail); omit Google/SMTP creds in dev and verify graceful fallbacks; inspect repository for test runner/suites. *Gap:* Zero automated unit or integration tests exist in `backend/` or `frontend/` (only `loadTest.js`). | Medium |

---


## 9. Interface Requirements

### 9.1 User Interfaces

- **Public & Authentication Screens:** `HomePage.tsx` provides a top navigation bar (`Home`, `Programs`, `How it works`, `Quran`, `About`, `EN`/`العربية` toggle, `Log in`, `Get started`), hero CTAs, programs overview, and FAQ. `QuranPage.tsx` offers a 114-Surah and 30-Juz reader with `Surahs` / `Juz (30)` / `Bookmarks` tabs, Meccan/Medinan filtering, `Study view` / `Mushaf view` toggle, reciter/translation/tafsir selectors, `A-`/`A+` font-size slider, verse audio controls, search, and `localStorage` bookmarks. `AuthPage.tsx` renders split-pane screens (`#login`, `#register`, `#forgot`, `#reset`) with a password visibility toggle, strength meter, and public branch selector.
- **Role-Based Workspaces (`Dashboard.tsx`):** Authenticated views share a collapsible sidebar (`Quran` and `Sign out` pinned at the bottom), a top header bar (section breadcrumb, `EN`/`العربية` toggle, unread notification bell badge, initials avatar, and Parent `Selected child` switcher), KPI metric cards, paginated lists (`Previous`/`Next`), inline forms, confirmation dialogs, and modal overlays (`AttendanceModal`, `LectureDetailsModal`, `SheikhCreateEvaluationModal`, `SheikhEvaluationModal`).
- **Layout, Controls & Feedback Standards:** Layouts adapt across desktop and mobile viewports and toggle document root `dir="ltr"`/`dir="rtl"` and `lang="en"`/`lang="ar"`. Forms rely on standard browser keyboard navigation (no custom global shortcuts). Validation/error banners use `role="alert"` (`form-error`), while status/toast messages use `role="status"` (`form-ok`). *Known Limitation:* Public views, `QuranPage`, `Dashboard` shell, `AdminBranchesPanel`, `MaterialsManagementPanel`, and `StudentRecordsPanel` use `useI18n()`, whereas most other authenticated subpanels still render hardcoded English strings.

#### Sample Application Screens

Representative desktop captures (`1440×900`) from the running application are grouped below; the full 32-screen archive resides in `screenshots/`.

**Public & Authentication Screens**

![Public Landing Page (English LTR)](../screenshots/01-public-home-en.png)

*Figure 8.1 — Public landing page (English LTR) showing top navigation, language toggle, and primary entry actions.*

![Public Landing Page (Arabic RTL)](../screenshots/02-public-home-ar.png)

*Figure 8.2 — Public landing page switched to Arabic RTL (`dir="rtl"`), mirroring navigation and hero layout.*

![Interactive Quran Reader](../screenshots/03-public-quran-reader.png)

*Figure 8.3 — Interactive 114-Surah Quran Reader (`#quran`) with Surah/Juz/Bookmark navigation, study/Mushaf toggle, reciter/translation/tafsir selectors, font slider, and audio controls.*

![Authentication Sign In Screen](../screenshots/04-public-login.png)

*Figure 8.4 — Split-pane Sign In interface (`#login`) with email/password inputs, visibility toggle, and password recovery link.*

**Authenticated Role Workspaces**

![Admin Workspace — Courses & Groups](../screenshots/09-admin-courses-groups.png)

*Figure 8.5 — Admin workspace (`Courses & groups`) showing role navigation sidebar, branch filter, paginated course/group rows, and management actions.*

![Sheikh Workspace — Online Lectures](../screenshots/19-sheikh-lectures.png)

*Figure 8.6 — Sheikh workspace (`Lectures`) showing the online lecture creation form and scheduled lecture actions (`Details`, `Reschedule`, `Cancel`).*

![Student Workspace — Overview](../screenshots/21-student-overview.png)

*Figure 8.7 — Student workspace (`Overview`) displaying progress KPI cards, upcoming lectures, and circular Quran memorization gauge.*

![Parent Workspace — Overview](../screenshots/28-parent-overview.png)

*Figure 8.8 — Parent workspace (`Overview`) featuring the `Selected child` switcher, read-only upcoming lectures, Quran progress, and recitation evaluations.*

### 9.2 Hardware Interfaces

No specialized sensors, biometric readers, or custom peripherals are required. End users interact via standard desktop, laptop, tablet, or smartphone browsers with keyboard/touch input and optional audio, microphone, and camera hardware for external Google Meet or Jitsi Meet sessions.

### 9.3 Software Interfaces

| External / Software Component | Direction & Protocol | Data Exchanged & Purpose | Fallback / Error Handling |
| --- | --- | --- | --- |
| **MongoDB Atlas (`quran_school`)** | Bidirectional (MongoDB Wire Protocol over TLS via Mongoose 8.9) | All 22 domain collections, compound/unique indexes, and replica-set transactions (`maxPoolSize: 20`). | `/api/health` returns `503 degraded` when `readyState !== 1`. |
| **Google Calendar API v3 (`googleapis`)** | Outbound HTTPS REST (OAuth2 refresh token) | Creates, patches, and deletes calendar events carrying Hangouts Meet URLs (`conferenceDataVersion: 1`). | Automatically falls back to deterministic Jitsi Meet URL (`https://meet.jit.si/QuranSchool-<sha256-20>`). |
| **Resend REST API** | Outbound HTTPS POST (`api.resend.com/emails`) | Transactional 6-digit OTP password reset codes and lecture reminder emails. | Falls back to SMTP if Resend is unset; throws `503` in prod if neither is configured. |
| **SMTP Server (`nodemailer`)** | Outbound SMTP/SMTPS (ports 587/465) | Fallback email transport for OTP codes and lecture reminders. | Development mode uses in-app `devResetCode` when no email provider is configured. |
| **AlQuran Cloud API (`api.alquran.cloud/v1`)** | Outbound HTTPS GET (15s timeout) | Uthmani Arabic script, English/translations, Tafsir, reciter audio URLs, and full-text search. | Cached 6h (max 160 entries) in backend memory; `QuranPage.tsx` falls back to direct browser fetch if backend proxy fails. |
| **Local Host Filesystem** | Bidirectional (`fs` / `multer`) | Non-public course materials saved under `backend/uploads/materials/` with UUID names (max 25 MB). | Path traversal blocked by `resolveStoredPath()`; orphaned uploads cleaned up on validation error. |

### 9.4 Communication Interfaces

- **REST HTTP/HTTPS API:** Mounted at `/api/v1` (health check at `GET /api/health`). JSON payloads capped at `1 MB`; multipart file uploads capped at `MAX_UPLOAD_MB` (default `25 MB`). Production forces HTTP → HTTPS `308` redirection behind a TLS-terminating proxy (`trust proxy: 1`).
- **Response Envelope & Security Headers:** Standardized JSON envelope (`{ success, message, data, errors? }`). `helmet` sets security headers; `cors` restricts browser origins to `CLIENT_URL` allowlist (`credentials: true`); `compression` gzips responses.
- **Authentication & Rate Limiting:** Clients pass `Authorization: Bearer <JWT>` (HS256; backend also reads `req.cookies.token` as an alternate extraction path, though the SPA never sets cookies). Global API rate limits: `600 req / 15 min` in prod (`5000` in dev); auth login/register: `20 failed req / 15 min` in prod (`300` in dev); forgot/reset password: `5 req / 15 min`.
- **Synchronization Mechanism:** No WebSocket or Socket.IO channel is implemented in this repository. All notifications, lecture updates, and dashboard metrics synchronize via stateless HTTP polling/refetch triggered by user navigation, reload callbacks, and React `tick` state increments.

---

## 10. System Models and Diagrams

All diagrams below are generated directly from the verified repository codebase in vector SVG format (`docs/diagrams/`) using UML 2.5 notation where applicable.

### 10.1 System Context Diagram

![System Context Diagram](diagrams/02_system_context.svg)

*Figure 10.1 — System Context Diagram (DFD Level 0) illustrating the Al-Itqan platform boundary, five human user classes, and five external software/storage interfaces.*

### 10.2 Use Case Diagram

![UML Use Case Diagram](diagrams/03_use_case_diagram.svg)

*Figure 10.2 — UML 2.5 Use Case Diagram covering strictly `UC-01` through `UC-04`, human actors, secondary/external system actors, and `«include»`/`«extend»` relationships.*

### 10.3 Class Diagram

![UML Class Diagram](diagrams/04_class_diagram.svg)

*Figure 10.3 — UML 2.5 Domain Class Diagram depicting all 22 Mongoose models across four functional packages (`User` discriminator hierarchy, Academic Structure/Scheduling/Lectures, Academic Tracking/Quran Progress/Points, and Messaging/Announcements/Auditability).*

### 10.4 Sequence Diagrams

#### SD-01: User Authentication, OTP Password Recovery, and Parent–Child Linking (UC-01)

![Sequence Diagram UC-01](diagrams/05_seq_uc01_auth_linking.svg)

*Figure 10.4 — UML 2.5 Sequence Diagram (`SD-01`) for `UC-01`, showing login verification, optional 6-digit OTP password recovery, and Student-approved parent–child linking.*

#### SD-02: Course Configuration, Weekly Scheduling, and Atomic Student Enrollment (UC-02)

![Sequence Diagram UC-02](diagrams/06_seq_uc02_enrollment_scheduling.svg)

*Figure 10.5 — UML 2.5 Sequence Diagram (`SD-02`) for `UC-02`, showing capacity validation, Sheikh qualification check, conflict-free schedule creation, and transactional seat reservation.*

#### SD-03: Online Lecture Creation, Automated Reminders, and Protected Join (UC-03)

![Sequence Diagram UC-03](diagrams/07_seq_uc03_online_lecture.svg)

*Figure 10.6 — UML 2.5 Sequence Diagram (`SD-03`) for `UC-03`, illustrating Sheikh lecture creation with Meet/Jitsi fallback, `node-cron` status sync/reminder cycle, and protected `/join` window enforcement.*

#### SD-04: Attendance, Evaluations, Quran Progress, Revisions, and Parent Monitoring (UC-04)

![Sequence Diagram UC-04](diagrams/08_seq_uc04_academic_tracking.svg)

*Figure 10.7 — UML 2.5 Sequence Diagram (`SD-04`) for `UC-04`, covering attendance/evaluation alerts, canonical Quran progress, memorized-union revision checks, idempotent points awarding, and isolated parent access.*

---

## 11. System Evolution

### 11.1 Fundamental Assumptions

- **Modern Browser & Connectivity:** Users access Al-Itqan over modern Chromium, Firefox, or Safari browsers with ES2020+ support and active internet connectivity for REST API calls, AlQuran Cloud resources, and external Google/Jitsi meeting rooms.
- **Replica-Set Database Deployment:** Multi-document ACID transactions (`Enrollment`, `PointsTransaction`) assume MongoDB Atlas (or a self-hosted replica set), not a standalone single-node `mongod` instance.
- **Trusted TLS Proxy in Production:** Express sets `trust proxy: 1` in production and relies on an upstream reverse proxy/load balancer for TLS termination and accurate client `X-Forwarded-For` IPs.
- **Single-Timezone Institutional Baseline:** Weekly schedules and `node-cron` jobs operate under `SCHOOL_TIMEZONE` (`Africa/Cairo` default) even though `Branch` already carries a per-branch `timezone` attribute.

### 11.2 Expected Future Changes and Extensibility

The modular service layer, Mongoose discriminators, and `Branch` entity position the platform cleanly for the following planned or anticipated evolutions:

1. **Security Hardening:** Migrate JWT storage from `localStorage` to `HttpOnly; Secure; SameSite` cookies with refresh-token rotation, add a `tokenVersion` field on `User` to invalidate active JWTs upon password change/reset/deactivation, require Admin verification before activating newly registered `SHEIKH` accounts, and expose a read-only `GET /api/v1/audit-logs` endpoint + Admin review UI.
2. **Reminder & Notification Fixes:** Remove `googleMeetLink` from `reminder.job.js` L38 so advance reminders direct users to the protected `/join` flow (matching the documented intent in `reminder.job.js` L19), and align `helpers.ts` L80–86 to read `n.relatedModel` and `n.relatedId`.
3. **Horizontal Scalability:** Replace local disk storage (`backend/uploads/materials/`) with S3-compatible object storage (signed streaming URLs), replace the process-local Quran `Map` cache with Redis, replace sequential N+1 roster fetches in `helpers.ts` L225 with a batched endpoint, and evaluate multi-process cron locking before running multiple backend replicas.
4. **Full Localization & Accessibility:** Move hardcoded English strings inside `StudentPanels.tsx`, `SheikhLecturesPanel.tsx`, `DashboardModals.tsx`, and `AdminPanels.tsx` into `i18n.ts`, and localize backend validation/error codes for Arabic users.
5. **Automated Testing & CI:** Introduce unit and integration tests (e.g., Vitest + Supertest against an in-memory MongoDB replica set) covering RBAC, transactional seat concurrency, schedule overlaps, join-window enforcement, revision Ayah-union checks, and idempotent points awarding.
6. **Per-Branch Scheduling & OS/Browser Evolution:** Wire `Branch.timezone` into `schedule.service.js` and `reminder.job.js` to support multi-country campuses. Because the platform is standards-based HTML/CSS/ES modules on Node.js, future OS, browser, and mobile screen upgrades require no architectural redesign.

---

## 12. Time Plan

### 12.1 Work Breakdown Structure (WBS)

Derived directly from the implemented repository architecture (not fabricated dates):

1. **1.0 Foundation & Configuration** — 1.1 Environment validation (`env.js`), DB pooling (`db.js`), Express security gateway (`app.js`), error/response utilities; 1.2 Shared domain enums, rules, and canonical 114-Surah catalog.
2. **2.0 Identity, RBAC & Family Governance** — 2.1 `User` discriminator hierarchy (`Admin`, `Sheikh`, `Student`, `Parent`); 2.2 Registration, login, OTP recovery (`auth.service.js`, `mail.service.js`); 2.3 Two-step `ParentChildLink` workflow & `assertStudentAccess` guard; 2.4 Admin user CRUD & `SUPER`-admin safeguards.
3. **3.0 Academic Administration & Scheduling** — 3.1 Multi-branch CRUD (`Branch`); 3.2 Courses, class groups, capacity validation, Sheikh assignment (`course.service.js`); 3.3 Conflict-checked weekly `Schedule` slots; 3.4 Transactional `Enrollment` & seat reservation.
4. **4.0 Online Lectures, Materials & Timer Jobs** — 4.1 `OnlineLecture` lifecycle + Google Calendar/Jitsi fallback; 4.2 Protected `/join` access gate; 4.3 `node-cron` status sync, 30-min reminders, and daily revision maintenance (`reminder.job.js`); 4.4 Authorized `CourseMaterial` uploads & streaming downloads.
5. **5.0 Academic Tracking, Quran Progress & Notifications** — 5.1 Attendance recording, parent `ABSENCE` alerts, streak calculation; 5.2 Evaluations & parent alerts; 5.3 Canonical `QuranProgress` & `Sabqi`/`Manzil` `RevisionRecord`; 5.4 Immutable `PointsTransaction` ledger; 5.5 Notifications, announcements, and `AuditLog` writes.
6. **6.0 Frontend SPA & Quran Reader** — 6.1 Landing page, Auth pages, Hash router, `api.ts`; 6.2 Role-specific dashboard panels & modals; 6.3 Interactive 114-Surah `QuranPage` with AlQuran Cloud proxy/fallback; 6.4 Bilingual EN/AR `i18n.ts` and RTL styling.
7. **7.0 Pending Hardening & Testing (Backlog)** — 7.1 Automated unit/integration tests; 7.2 Authenticated load benchmarks; 7.3 Security/reminder/i18n/notification defect remediation.

### 12.2 Project Scheduling and Gantt Chart Status

The timeline below combines the **Al-Itqan** specification milestones with the actual repository commit history. It tracks the project from initial scoping, requirements, use cases, and UML modeling through implementation, stabilization, feature expansion, and final specification alignment against commit `3f4ee3a`.

![Gantt Chart](file:///D:/Batch%2061/projects/academic_app/Al-Itquan-Learning-Platform/docs/Gantt%20Chart.svg)


---

## 13. Appendices

### Appendix A: Summary of Implemented REST API Route Groups

| Base Path | Auth / RBAC | Primary Capabilities |
| --- | --- | --- |
| `GET /api/health` | Public | Reports DB connectivity status (`200 ok` / `503 degraded`), uptime, and timestamp. |
| `/api/v1/auth` | Public / Auth / `Parent` / `Student` | Register, login, OTP forgot/reset, `/me` get/patch, change password, parent–child link/approve/reject/unlink. |
| `/api/v1/branches` | Public (`/public`) / Auth / `Admin` | Active public branch list for registration; Admin CRUD with user/course reference delete guard. |
| `/api/v1/users` | `Admin` (`SUPER` for Admin accounts) | Paginated search/filter user directory, create, update, activate/deactivate, delete (last-admin guard). |
| `/api/v1/courses` | Auth / `Admin` / `Sheikh` | Course & ClassGroup CRUD, capacity checks, Sheikh assign/unassign, transactional enroll/move/unenroll, group student roster. |
| `/api/v1/schedules` | Auth / `Admin` | Role-scoped weekly schedule viewing; Admin create/update/delete with conflict prevention. |
| `/api/v1/lectures` | Auth / `Sheikh` / `Student` | List/details (`googleMeetLink` omitted), Sheikh create/reschedule/cancel, protected `/join`, attendance sheet get/put. |
| `/api/v1/materials` | Auth / `Sheikh` / `Admin` | List/upload (max 25 MB or `http(s)` link), metadata edit/delete, authorized streaming download (Parents excluded). |
| `/api/v1/academic` | Auth + `assertStudentAccess` | Attendance history/summary, evaluations CRUD, `QuranProgress` log/correct/read, `RevisionRecord` plan/update/complete/list, points ledger & Admin adjust. |
| `/api/v1/notifications` | Auth / `Admin` | Personal inbox, unread count, mark read/all-read, announcements list/broadcast/delete. |
| `/api/v1/quran` | Public | Canonical 114-Surah list, editions list, Surah/Juz reading (cached 6h), Arabic/English search (max 100 matches). |


---

## 14. References

1. **SRS Contents Guide (`SRS Contents.pdf`):** Uploaded 18-slide course template defining the 14-section Software Requirements Specification structure and Glossary ordering rule.
2. **ISO/IEC/IEEE 29148:2018:** *Systems and software engineering — Life cycle processes — Requirements engineering* (standard criteria for clear, unambiguous, verifiable requirements).
3. **Object Management Group (OMG) UML 2.5.1:** *Unified Modeling Language Specification* (notation for Use Case, Class, and Sequence Diagrams).
4. **Express.js 4.21 & Mongoose 8.9 Official Documentation:** `https://expressjs.com/` and `https://mongoosejs.com/`.
5. **React 19, TypeScript 5.7, Vite 8.1 & Tailwind CSS v4 Documentation:** `https://react.dev/`, `https://vite.dev/`, and `https://tailwindcss.com/`.
6. **External Service API References:** MongoDB Atlas (`https://www.mongodb.com/docs/atlas/`), Google Calendar API v3 (`https://developers.google.com/calendar/api`), Resend API (`https://resend.com/docs`), Jitsi Meet (`https://jitsi.org/`), and AlQuran Cloud API (`https://alquran.cloud/api`).


## 15. Contribution

1. **Saif Zaki**
   - **Frontend Development:** Designed and implemented reusable UI components.
   - **System Modeling & Documentation:** Created Use Case, Class, and Sequence diagrams.
   - **Quality Assurance:** Conducted testing and verified component functionality.

2. **Zyad Mostafa**
   - **Backend Development:** Contributed to frontend implementation
   - **System Modeling & Documentation:** Created Use Case, Class, and Sequence diagrams.
   - **Quality Assurance:** Conducted testing across frontend and database layers.

3. **Mohamed Ehab**
   - **Backend Development:** Developed core server-side controllers and business logic services.
   - **System Modeling & Documentation:** Created Use Case, Class, and Sequence diagrams.
   - **Quality Assurance:** Conducted backend testing and verified service reliability.

4. **Yehia Abdallah**
   - **Backend Development:** Developed core server-side controllers and business logic services.
   - **System Modeling & Documentation:** Created Use Case, Class, and Sequence diagrams.
   - **Quality Assurance:** Conducted backend testing and verified service reliability.

5. **Mohamed Abobakr**
   - **Frontend Development:** Established the overall frontend architecture and project structure and implemented meeting functionality,  database schema.
   - **System Modeling & Documentation:** Created Use Case, Class, and Sequence diagrams.
   - **Quality Assurance:** Conducted end-to-end testing of database and meeting features.

---

## 16. Software Testing

### 16.1 Testing Approach and Tools

Automated testing was added independently for the Backend (`backend/`) and Frontend (`frontend/`) packages using **white-box testing** focused strictly on two coverage criteria:

- **Statement Coverage:** Verifies that executable statements in each targeted module are executed at least once.
- **Branch Coverage:** Verifies that conditional paths (`if`/`else`, ternary expressions, logical fallbacks, and error handlers) are exercised across true and false outcomes.

| Layer | Test Runner & Libraries | Module & Environment Setup | Execution Scripts |
| --- | --- | --- | --- |
| **Backend** | Jest `29.7`, Supertest `7.0`, `cross-env` | Native ESM (`NODE_OPTIONS=--experimental-vm-modules`), `testEnvironment: 'node'`, `coverageProvider: 'v8'`, `backend/jest.config.js` | `npm test` / `npm run test:coverage` |
| **Frontend** | Jest `29.7`, `jest-environment-jsdom`, React Testing Library `16.3`, `@testing-library/jest-dom`, Babel (`@babel/preset-env`, `@babel/preset-react`, `@babel/preset-typescript`), `cross-env` | ESM + TypeScript/JSX transform with custom `importMetaPlugin.cjs` for `import.meta.env`, `frontend/jest.config.js` | `npm test` / `npm run test:coverage` |

Both suites remain fully independent: Backend tests mock database models and outbound `fetch` calls without requiring a live MongoDB instance or external network, while Frontend tests run in a simulated `DOM` (`jsdom`) environment with mocked `fetch`, asset stubs, and lightweight route stubs.

### 16.2 Test Structure and Covered Functionalities

#### Backend (`backend/__test__/`)

| Subfolder | Test Files | Covered Functionalities |
| --- | --- | --- |
| `constants/` | `quran.test.js` | Canonical 114-Surah / 6,236-Ayah / 30-Juz catalog, `getSurah`, `validateAyahRange` boundary checks, streak milestones, target points, and revision intervals. |
| `utils/` | `appError.test.js`, `helpers.test.js`, `response.test.js`, `time.test.js` | `AppError`, `asyncHandler`, `escapeRegex`, `uniqueIds`, `assertObjectId`, `toBool`, `snapshot`, JSON response envelopes, pagination clamping, `TIME_RE`, `toMinutes`, UTC-day normalization, DST-safe zoned timestamps, and formatting. |
| `middleware/` | `validate.test.js`, `errorHandler.test.js`, `auth.test.js`, `auditLogger.test.js` | Zod request validation and `schemas.js` (`requireSheikhFields`, `atLeastOne`), `notFound` and `errorHandler` branches (AppError, Mongoose, duplicate key `11000`, JWT, Multer, body parser, generic 500), HS256 JWT authentication, RBAC `authorize`, student-data isolation (`canAccessStudent`, `assertStudentAccess`, `authorizeStudentAccess`), and `AsyncLocalStorage` audit context/logging. |
| `services/` | `quran.service.test.js`, `branch.service.test.js` | Quran catalog/editions, caching, inflight deduplication, TTL expiry, provider error mapping (`502`/`503`), Juz translation fallback, English/Arabic search, and Branch CRUD with filtering, uniqueness checks, and active-reference delete guards. |
| `routes/` | `health.routes.test.js`, `quran.routes.test.js`, `branches.routes.test.js`, `auth.routes.test.js` | Supertest HTTP integration checks for `/api/health` (`200`/`503`), CORS allowlist, `404` unknown route, `/api/v1/quran/*`, `/api/v1/branches/*` (public, authenticated, admin RBAC, validation), and `/api/v1/auth/*` (`ADMIN` registration block, Sheikh required fields, login validation, `/me` JWT protection). |

#### Frontend (`frontend/__test__/`)

| Subfolder | Test Files | Covered Functionalities |
| --- | --- | --- |
| `api/` | `api.test.ts` | `ApiError`, `tokenStore`, `roleLabel`, `shortName`, JSON and `FormData` requests, query parameter filtering, network error handling (`status: 0`), `401` logout event dispatch, and `auth` / `branchesApi` / `quranApi` wrappers. |
| `i18n/` | `i18n.test.ts` | Bilingual English/Arabic translator (`createTranslator`), fallback/missing key resolution, and `useI18n()` default context. |
| `data/` | `surahs.test.ts` | Offline 114-Surah / 6,236-Ayah dataset, 30 Juz labels, default editions, `BISMILLAH`, and `toArabicDigits`. |
| `components/` | `ui.test.tsx`, `Navbar.test.tsx`, `Footer.test.tsx` | Shared UI helpers (`list`, `fmtDate`, `hhmm`, `nm`, `idOf`, `fmtFileSize`, `lectureDetails`, `joinWindowMessage`), `joinLecture`, `openMaterial` (JSON link, blob download, errors), `Icon`, `Logo`, `Button`, `Panel`, `RowList`, `AdminPager`, `useLoad`, navigation/language/mobile-menu controls, and footer routing. |
| `components/dashboard/` | `helpers.test.ts` | `sid`, `lectureRows`, `scheduleRows`, `courseRows`, `notifRows` (deep-link and mark-read actions), `annRows`, and Student/Parent/Sheikh section loaders and confirmation flows. |
| `app/` | `App.test.tsx` | Hash routing, `#dashboard` auth guard, login/logout lifecycle, token boot restoration/clearing, `/reset-password?token=...` parsing, `alitqan:logout` event, and LTR/RTL + `lang` attribute toggling. |

### 16.3 Verified Coverage Results

Coverage percentages below were measured directly by executing `npm run test:coverage` in `backend/` and `frontend/` separately.

#### Backend Coverage Summary (`15/15` suites passed, `77/77` tests passed)

| File / Scope | Statement Coverage | Branch Coverage | Uncovered Lines |
| --- | --- | --- | --- |
| **All scoped backend files** | **99.48%** | **94.75%** | — |
| `src/app.js` | 96.72% | 68.75% | 23–24 |
| `src/constants/quran.js` | 100% | 100% | — |
| `src/constants/rules.js` | 100% | 100% | — |
| `src/controllers/branches.controller.js` | 100% | 100% | — |
| `src/controllers/quran.controller.js` | 100% | 100% | — |
| `src/middleware/auditLogger.js` | 100% | 100% | — |
| `src/middleware/auth.js` | 100% | 97.91% | 89 |
| `src/middleware/errorHandler.js` | 100% | 95.00% | 15, 39 |
| `src/middleware/validate.js` | 100% | 100% | — |
| `src/routes/branches.routes.js` | 100% | 100% | — |
| `src/routes/quran.routes.js` | 100% | 100% | — |
| `src/routes/schemas.js` | 100% | 100% | — |
| `src/services/branch.service.js` | 100% | 96.29% | 38 |
| `src/services/quran.service.js` | 98.28% | 89.55% | 38–40 |
| `src/utils/AppError.js` | 100% | 100% | — |
| `src/utils/asyncHandler.js` | 100% | 100% | — |
| `src/utils/helpers.js` | 100% | 100% | — |
| `src/utils/response.js` | 100% | 100% | — |
| `src/utils/time.js` | 100% | 100% | — |

#### Frontend Coverage Summary (`8/8` suites passed, `36/36` tests passed)

| File / Scope | Statement Coverage | Branch Coverage | Uncovered Lines |
| --- | --- | --- | --- |
| **All scoped frontend files** | **99.68%** | **94.11%** | — |
| `src/App.tsx` | 100% | 96.87% | 34 |
| `src/api.ts` | 100% | 100% | — |
| `src/i18n.ts` | 100% | 100% | — |
| `src/components/Footer.tsx` | 100% | 100% | — |
| `src/components/Navbar.tsx` | 100% | 100% | — |
| `src/components/ui.tsx` | 100% | 98.61% | 198 |
| `src/components/dashboard/helpers.ts` | 100% | 87.85% | 61, 84, 129, 147–151, 154, 184–188, 224–229 |
| `src/data/surahs.ts` | 92.30% | 100% | `getLocalSurah` helper (line 138) |

### 16.4 Uncovered Statements and Branches Analysis

High coverage was achieved by writing focused, readable unit and Supertest tests that directly exercise each module's main path, edge cases, and error branches. The remaining uncovered items within the scoped files are:

- **Backend:**
  - `src/app.js` (lines 23–24): Production-only HTTPS redirect middleware (`if (env.isProd)`), production ternary options (`trust proxy`, `morgan`, rate limit cap), and the `429` rate-limit handler callback are not triggered when `NODE_ENV=test`.
  - `src/services/quran.service.js` (lines 38–40): Least-oldest cache eviction branch triggered only once the in-memory `Map` reaches `160` entries, plus minor fallback expressions.
  - `src/middleware/auth.js` (line 89), `src/middleware/errorHandler.js` (lines 15, 39), and `src/services/branch.service.js` (line 38): Defensive nullish fallbacks and production-only error message masking (`env.isProd`).
- **Frontend:**
  - `src/data/surahs.ts` (line 138): The `getLocalSurah` single-line helper export was not invoked by `surahs.test.ts`.
  - `src/App.tsx` (line 34): Empty-hash fallback (`|| 'home'`) inside the `hashchange` listener.
  - `src/components/ui.tsx` (line 198): Missing `content-type` header nullish fallback (`?? ""`).
  - `src/components/dashboard/helpers.ts`: Optional-chaining and default-value fallbacks (for example `c.groups ?? []`, `g.currentEnrolled ?? 0`, `d.balance ?? 0`, and `link.parent ?? link`).

Database-heavy backend services/models requiring live MongoDB replica-set transactions (`academic.service.js`, `course.service.js`, `lecture.service.js`, `schedule.service.js`, `auth.service.js`, `material.service.js`, `notification.service.js`, `mail.service.js`, and `reminder.job.js`) and large interactive dashboard/reader UI components (`QuranPage.tsx`, `AuthPage.tsx`, `Dashboard.tsx`, `AdminPanels.tsx`, `StudentRecordsPanel.tsx`, and modals) are intentionally outside the current `collectCoverageFrom` unit scope and remain candidates for future integration testing against an in-memory MongoDB replica set.
