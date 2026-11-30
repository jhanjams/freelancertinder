# PICK ME — Talent meets opportunity. *Swipe. Match. Work.*

An AI-assisted, two-sided talent marketplace for India (₹, Indian locations, +91 phone formatting): job seekers swipe through opportunities and send proposals; recruiters swipe through ranked candidates; a **mutual match** unlocks messaging; the recruiter separately **confirms the hire**.

Built with Next.js 15 (App Router) · React 19 · TypeScript · Tailwind · Framer Motion · Zod · Lucide. Data lives in a local SQLite database (Node's built-in `node:sqlite` — no native build step), so it runs with **zero credentials**.

## Quick start

Requires **Node.js 22.13+** (developed on Node 26).

```bash
npm install
npm run dev          # http://localhost:3000  — database is created and seeded on first request
```

Production-style: `npm run build && npm start`.  Reset the demo data any time: `npm run reset-db`.

### Demo accounts (all clearly labelled *sample data*; password `Demo@1234`)

| Role | Email | Notes |
|---|---|---|
| Job seeker | `talent@demo.pickme.app` | Ananya Rao, graphic designer |
| Recruiter | `recruiter@demo.pickme.app` | Meenakshi, Sweet Crumbs Bakery |
| Both roles | `both@demo.pickme.app` | one account, switch modes from the top bar |
| Admin | `admin@pickme.app` / `Admin@12345` | **demo admin** created only when demo seeding is on |
| Others | `rohan@`, `sneha@`, `priya@`, `ramesh@`, … `@demo.pickme.app` | 21 seeded job seekers; recruiters: `technest@`, `school@`, `hospital@`, `builders@`, `family@`, `hotels@`, `growthlab@` |

The login page has one-click buttons for the four main demo accounts.

### The headline demo journey (works live)
1. Sign in as **Ananya** → *Discover*. The ₹3,000 bakery logo job is the top pick (98% match).
2. Press **→** (or tap ♥ / drag right) → proposal dialog → **Write with AI** → *Submit*.
3. Sign out, sign in as **Meenakshi** → *Candidate Applications* → *Review* → **Express interest**.
4. **"IT'S A MATCH!"** → *Start Conversation* → both sides can message. Then *Confirm Hire* and track status.

## Configuration (`.env.example`)
| Variable | Purpose |
|---|---|
| `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL` | Optional. When set, the proposal writer and Pick Me Assistant call Claude **server-side only**. When empty, deterministic fallbacks are used and the UI says so ("Built-in template", "Rule-based answer"). |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | Provision the real admin (never via sign-up). |
| `SEED_DEMO=false` | Seed only the skill/occupation taxonomy — no demo people, jobs, or demo admin. Use for anything public. |
| `DATABASE_PATH` | SQLite file location (default `./data/pickme.db`). |
| `NEXT_PUBLIC_SUPABASE_*` | Placeholders for a future Supabase deployment (see below). |

## What's in the box
- **Landing** (`/`), public **Explore** (`/explore`), auth (sign-up, login, logout, forgot/reset password, persistent DB-backed sessions), guided onboarding for both roles, one account → both capabilities.
- **Job seeker portal**: Overview, Discover (swipe + list, filters, sorting), Applications (status timeline, edit/withdraw), Matches, Messages, Portfolio (image/PDF upload), Profile (5-step wizard, completion meter), Settings (privacy, verification requests, blocked users).
- **Recruiter portal**: Overview (metrics, pipeline, *AI's Top Picks*), 5-step Post-a-Job wizard (publish → instant ranked candidates), Discover Talent, Openings (edit/pause/close/delete), Candidate Applications (compare, shortlist, interview, confirm hire, employment tracking), Matches, Messages, Company Profile.
- **Admin portal** (`/admin`, server-side role checked): analytics with charts, users/recruiters/job seekers/companies, jobs moderation, applications, matches, **Skill Database** (add/edit/merge/deactivate, aliases, approve custom suggestions, occupations), categories, reports, verification review, matching-weight settings, audit log.
- **Swipe engine**: real drag gestures (touch + mouse), ←/→ keys, save, details, "show passed cards again". Right-swipe by talent → proposal modal; by recruiter → review modal (interest / shortlist / request info / interview / pass).
- **Mutual match** is created exactly once, only when *both* a live proposal and recruiter interest exist for the **same job** (either order). A match ≠ hire; hiring is a separate recruiter action.
- **Matching engine** (`lib/matching.ts`, pure + unit-testable): Skills 35 · Experience 20 · Budget 15 · Qualifications 10 · Location/work-mode 10 · Availability 10 (weights editable in admin). Alias/synonym + related-skill detection (e.g. Canva ↔ Graphic design), hourly/daily/monthly normalisation, honest strengths **and gaps**, mandatory-skill eligibility only where the recruiter flags it. No protected characteristics are used.
- **Pick Me Assistant**: floating, role- and page-aware, with clickable navigation actions; Claude-powered if a key is set, otherwise a rule-based assistant using real (authorised) data.
- **Notifications** (bell, unread count, mark-read, history), **messaging** (3-second polling, read receipts, job context), report/block.

## LinkedIn
- **Profile links:** freelancers and clients can add their LinkedIn URL (validated to linkedin.com). Recruiters see "View their LinkedIn" on a freelancer's profile, or a "Search for them on LinkedIn" link if none was added.
- **Post to LinkedIn:** each active opening has *Post this opening to LinkedIn*; freelancers can switch on a **Public profile** (Settings; off by default, never shows phone/email/pay) and post it. These use LinkedIn's share dialog and public pages `/opportunity/<id>` and `/u/<id>`. LinkedIn can only preview them once the site is on a public address (set `APP_URL`).
- **Continue with LinkedIn** (sign in / sign up, name + email + photo) appears automatically once `LINKEDIN_CLIENT_ID` / `LINKEDIN_CLIENT_SECRET` are set — see `.env.example`. *This was written to LinkedIn's documented OpenID Connect flow but could not be tested without real LinkedIn credentials.*
- **Not possible:** LinkedIn's public API doesn't allow importing someone's work history or skills, or searching its members, so those stay on PICK ME.

## Skill & occupation taxonomy
`lib/taxonomy.ts` is **seed data only**; at first run it is inserted into relational tables (`skill_categories`, `skills`, `skill_aliases`, `skill_related`, `occupations`, `occupation_aliases`, `occupation_skills`, `occupation_related`, `industries`). **~180 occupations and ~460 skills across 21 categories** — corporate/tech plus trades, healthcare, domestic work, agriculture, hospitality, logistics, retail, tailoring, beauty, events and more — each with category, subcategory, aliases, skills, qualification/licence info, supported employment types, and whether a degree is required. Autocomplete, matching, listings and the onboarding "occupation" search all read from the DB; admins can add/merge/deactivate everything without code changes (verified by the test suite).

## Database
`db/schema.sql` — 40+ tables with foreign keys, CHECK constraints, unique constraints (one proposal per job+talent, one match per job+talent, one conversation per job+talent), indexes and timestamps; covers every entity in the brief. Portable to PostgreSQL/Supabase.

## Security & privacy notes
bcrypt password hashing · httpOnly SameSite session cookies · Zod validation on every write · server-side role/ownership checks on every route · DB-backed rate limiting (login, sign-up, uploads, messages, AI) · uploads checked by MIME **and magic bytes**, random filenames, served only through an access-controlled route (CVs/certs/verification docs are never public) · phone/email hidden unless the user opted in **and** a match exists · admin cannot be created through sign-up · all admin mutations are audit-logged · nothing is displayed as *Verified* unless an admin approved it.

## Testing
`npm run build && npm start` in one terminal, then `BASE=http://localhost:3000 npm test`.
`scripts/e2e.ts` drives the real HTTP API through the acceptance scenarios (sign-up → profile → portfolio → discovery → AI proposal → recruiter posting → proposal review → mutual match → messaging → hire → admin management → assistant → security checks): **85 / 85 checks passing** on a fresh database (last run output is reproduced by running the command above).

## Known limits of this MVP (honest list)
- **Supabase is not wired in.** Auth, storage, and "realtime" use the local equivalents (SQLite, cookie sessions, disk uploads, 3-second polling). The schema and service layer are structured so a Supabase port is mostly swapping `lib/db.ts`, `lib/auth.ts`, and the upload route.
- **No email is sent.** Email verification is auto-marked; the password-reset link is shown on screen in dev (and never in production builds).
- Claude integration is implemented but was only exercised via the rule-based fallback (no API key was available during development).
- Uploaded files are stored on local disk; use object storage for multi-instance deployments.
- Charts use seeded data for history; "user satisfaction" isn't surveyed yet and is labelled as such.
- This is an MVP: no payments/escrow/contracts/video calls (by design).
