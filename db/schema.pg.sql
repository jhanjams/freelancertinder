-- PICK ME relational schema (PostgreSQL / Supabase). Migration 001.
-- Timestamps stay as UTC text 'YYYY-MM-DD HH24:MI:SS' so the app's string comparisons keep working.
CREATE EXTENSION IF NOT EXISTS citext WITH SCHEMA extensions;
SET search_path = public, extensions;

CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TEXT DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')));

-- 1. Users + 2. UserRoles (capabilities)
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  email CITEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  avatar_url TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  email_verified INTEGER NOT NULL DEFAULT 0,
  is_demo INTEGER NOT NULL DEFAULT 0,
  onboarded_talent INTEGER NOT NULL DEFAULT 0,
  onboarded_recruiter INTEGER NOT NULL DEFAULT 0,
  privacy_show_phone INTEGER NOT NULL DEFAULT 0,
  privacy_show_email INTEGER NOT NULL DEFAULT 0,
  privacy_discoverable INTEGER NOT NULL DEFAULT 1,
  last_login_at TEXT,
  linkedin_url TEXT, linkedin_sub TEXT, public_profile INTEGER NOT NULL DEFAULT 0,
  auth_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL, auth_provider TEXT NOT NULL DEFAULT 'password',
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);
CREATE TABLE IF NOT EXISTS user_roles (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('talent','recruiter','admin')),
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')),
  PRIMARY KEY (user_id, role)
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);
CREATE TABLE IF NOT EXISTS password_resets (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  used INTEGER NOT NULL DEFAULT 0
);

-- Taxonomy: skill categories, skills, aliases, occupations (fully relational + admin-editable)
CREATE TABLE IF NOT EXISTS skill_categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  icon TEXT,
  parent_id INTEGER REFERENCES skill_categories(id) ON DELETE SET NULL,  -- subcategories
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS skills (
  id SERIAL PRIMARY KEY,
  name CITEXT NOT NULL UNIQUE,
  category_id INTEGER REFERENCES skill_categories(id) ON DELETE SET NULL,
  active INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'approved' CHECK (status IN ('approved','pending','rejected')),
  suggested_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  merged_into INTEGER REFERENCES skills(id) ON DELETE SET NULL,
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);
CREATE TABLE IF NOT EXISTS skill_aliases (
  id SERIAL PRIMARY KEY,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  alias CITEXT NOT NULL UNIQUE
);
CREATE TABLE IF NOT EXISTS skill_related (
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  related_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  strength DOUBLE PRECISION NOT NULL DEFAULT 0.6,
  PRIMARY KEY (skill_id, related_id)
);
CREATE TABLE IF NOT EXISTS industries (id SERIAL PRIMARY KEY, name TEXT NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS occupations (
  id SERIAL PRIMARY KEY,
  name CITEXT NOT NULL UNIQUE,
  category_id INTEGER REFERENCES skill_categories(id) ON DELETE SET NULL,   -- employment category
  subcategory TEXT,
  industry TEXT,
  qualifications TEXT,            -- required qualification text, null = practical experience sufficient
  certifications TEXT,            -- licences/certificates where applicable
  degree_required INTEGER NOT NULL DEFAULT 0,
  regulated INTEGER NOT NULL DEFAULT 0,  -- regulated => licence verification supported
  employment_types TEXT NOT NULL DEFAULT 'full_time,part_time,contract',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);
CREATE TABLE IF NOT EXISTS occupation_aliases (
  id SERIAL PRIMARY KEY,
  occupation_id INTEGER NOT NULL REFERENCES occupations(id) ON DELETE CASCADE,
  alias CITEXT NOT NULL,
  UNIQUE (occupation_id, alias)
);
CREATE TABLE IF NOT EXISTS occupation_skills (
  occupation_id INTEGER NOT NULL REFERENCES occupations(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  PRIMARY KEY (occupation_id, skill_id)
);
CREATE TABLE IF NOT EXISTS occupation_related (
  occupation_id INTEGER NOT NULL REFERENCES occupations(id) ON DELETE CASCADE,
  related_id INTEGER NOT NULL REFERENCES occupations(id) ON DELETE CASCADE,
  PRIMARY KEY (occupation_id, related_id)
);

-- 3. JobSeekerProfiles
CREATE TABLE IF NOT EXISTS job_seeker_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  headline TEXT, about TEXT,
  city TEXT, state TEXT, country TEXT DEFAULT 'India',
  preferred_locations TEXT,       -- comma separated
  years_experience DOUBLE PRECISION NOT NULL DEFAULT 0,
  languages TEXT,
  employment_types TEXT,          -- comma separated
  expected_amount INTEGER, expected_unit TEXT DEFAULT 'month' CHECK (expected_unit IN ('hour','day','month','project')),
  availability TEXT NOT NULL DEFAULT 'flexible' CHECK (availability IN ('immediate','within_2_weeks','within_1_month','flexible')),
  work_mode TEXT NOT NULL DEFAULT 'any' CHECK (work_mode IN ('remote','onsite','hybrid','any')),
  occupation_id INTEGER REFERENCES occupations(id) ON DELETE SET NULL,
  resume_file TEXT,
  profile_views INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);
-- 5. Companies + 4. RecruiterProfiles
CREATE TABLE IF NOT EXISTS companies (
  id SERIAL PRIMARY KEY,
  owner_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  name TEXT NOT NULL, logo_url TEXT, industry TEXT, description TEXT,
  location TEXT, website TEXT, contact_email TEXT, contact_phone TEXT, size TEXT,
  is_individual INTEGER NOT NULL DEFAULT 0,
  preferred_fields TEXT,          -- tokens like c:<category id>, o:<occupation id>
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);
CREATE TABLE IF NOT EXISTS recruiter_profiles (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
  designation TEXT,
  updated_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);
CREATE TABLE IF NOT EXISTS user_skills (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, skill_id)
);
CREATE TABLE IF NOT EXISTS education (
  id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  institution TEXT, qualification TEXT NOT NULL, field TEXT, year INTEGER
);
CREATE TABLE IF NOT EXISTS experience (
  id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL, employer TEXT, start_year INTEGER, end_year INTEGER, description TEXT
);
CREATE TABLE IF NOT EXISTS certifications (
  id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, issuer TEXT, year INTEGER, license_no TEXT, document_file TEXT
);
CREATE TABLE IF NOT EXISTS portfolios (
  id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  title TEXT DEFAULT 'My Portfolio'
);
CREATE TABLE IF NOT EXISTS portfolio_items (
  id SERIAL PRIMARY KEY,
  portfolio_id INTEGER NOT NULL REFERENCES portfolios(id) ON DELETE CASCADE,
  title TEXT NOT NULL, description TEXT, kind TEXT NOT NULL DEFAULT 'project' CHECK (kind IN ('project','image','document','certificate','sample')),
  file TEXT, link TEXT, accent TEXT, created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);

-- 11. JobListings + 12. JobRequiredSkills
CREATE TABLE IF NOT EXISTS job_listings (
  id SERIAL PRIMARY KEY,
  recruiter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
  title TEXT NOT NULL, description TEXT NOT NULL,
  employment_type TEXT NOT NULL CHECK (employment_type IN ('freelance','full_time','part_time','temporary','contract','hourly','daily_wage')),
  industry TEXT, category_id INTEGER REFERENCES skill_categories(id) ON DELETE SET NULL,
  occupation_id INTEGER REFERENCES occupations(id) ON DELETE SET NULL, occupation_text TEXT,
  min_experience DOUBLE PRECISION NOT NULL DEFAULT 0, education_req TEXT, certifications_req TEXT, languages TEXT,
  responsibilities TEXT, deliverables TEXT,
  budget_min INTEGER, budget_max INTEGER,
  pay_unit TEXT NOT NULL DEFAULT 'month' CHECK (pay_unit IN ('hour','day','month','project')),
  negotiable INTEGER NOT NULL DEFAULT 0,
  work_mode TEXT NOT NULL DEFAULT 'onsite' CHECK (work_mode IN ('remote','onsite','hybrid')),
  city TEXT, state TEXT, joining_date TEXT, deadline TEXT, working_hours TEXT,
  urgent INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('draft','active','paused','closed','removed')),
  is_demo INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')),
  updated_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);
CREATE TABLE IF NOT EXISTS job_required_skills (
  job_id INTEGER NOT NULL REFERENCES job_listings(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  importance TEXT NOT NULL DEFAULT 'required' CHECK (importance IN ('required','preferred')),
  mandatory INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (job_id, skill_id)
);

-- 18/19. Proposals + ProposalSkills (unique per job+talent => no duplicates)
CREATE TABLE IF NOT EXISTS proposals (
  id SERIAL PRIMARY KEY,
  job_id INTEGER NOT NULL REFERENCES job_listings(id) ON DELETE CASCADE,
  talent_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  intro TEXT NOT NULL, contribution TEXT,
  proposed_amount INTEGER, proposed_unit TEXT DEFAULT 'project',
  timeline TEXT,
  attachments TEXT,   -- JSON array of portfolio item ids
  ai_assisted INTEGER NOT NULL DEFAULT 0,
  match_score INTEGER,
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted','under_review','shortlisted','interview_requested','mutual_match','accepted','rejected','withdrawn','hired')),
  recruiter_note TEXT,
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')),
  updated_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')),
  UNIQUE (job_id, talent_id)
);
CREATE TABLE IF NOT EXISTS proposal_skills (
  proposal_id INTEGER NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  skill_id INTEGER NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  PRIMARY KEY (proposal_id, skill_id)
);
CREATE TABLE IF NOT EXISTS proposal_events (
  id SERIAL PRIMARY KEY,
  proposal_id INTEGER NOT NULL REFERENCES proposals(id) ON DELETE CASCADE,
  status TEXT NOT NULL, note TEXT, actor_id INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);

-- 20. SwipeActions (every swipe recorded)
CREATE TABLE IF NOT EXISTS swipe_actions (
  id SERIAL PRIMARY KEY,
  actor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  actor_side TEXT NOT NULL CHECK (actor_side IN ('talent','recruiter')),
  job_id INTEGER NOT NULL REFERENCES job_listings(id) ON DELETE CASCADE,
  talent_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  action TEXT NOT NULL CHECK (action IN ('left','right','save')),
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);
CREATE INDEX IF NOT EXISTS idx_swipe_lookup ON swipe_actions(actor_id, actor_side, job_id, talent_id);

-- 21. Matches (created once: UNIQUE job+talent)
CREATE TABLE IF NOT EXISTS matches (
  id SERIAL PRIMARY KEY,
  job_id INTEGER NOT NULL REFERENCES job_listings(id) ON DELETE CASCADE,
  talent_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recruiter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  proposal_id INTEGER REFERENCES proposals(id) ON DELETE SET NULL,
  score INTEGER,
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')),
  UNIQUE (job_id, talent_id)
);
-- 22/23. Conversations + Messages
CREATE TABLE IF NOT EXISTS conversations (
  id SERIAL PRIMARY KEY,
  job_id INTEGER NOT NULL REFERENCES job_listings(id) ON DELETE CASCADE,
  talent_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recruiter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason TEXT NOT NULL DEFAULT 'match' CHECK (reason IN ('match','interview','info_request')),
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')),
  UNIQUE (job_id, talent_id)
);
CREATE TABLE IF NOT EXISTS messages (
  id SERIAL PRIMARY KEY,
  conversation_id INTEGER NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  body TEXT NOT NULL,
  is_system INTEGER NOT NULL DEFAULT 0,
  read_at TEXT,
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);
CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, id);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  type TEXT NOT NULL, title TEXT NOT NULL, body TEXT, link TEXT,
  read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);
CREATE INDEX IF NOT EXISTS idx_notif_user ON notifications(user_id, read);

CREATE TABLE IF NOT EXISTS saved_jobs (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id INTEGER NOT NULL REFERENCES job_listings(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')),
  PRIMARY KEY (user_id, job_id)
);
CREATE TABLE IF NOT EXISTS shortlists (
  recruiter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  talent_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id INTEGER NOT NULL REFERENCES job_listings(id) ON DELETE CASCADE,
  note TEXT, kind TEXT NOT NULL DEFAULT 'shortlist' CHECK (kind IN ('shortlist','saved')),
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')),
  PRIMARY KEY (recruiter_id, talent_id, job_id, kind)
);
CREATE TABLE IF NOT EXISTS interviews (
  id SERIAL PRIMARY KEY,
  job_id INTEGER NOT NULL REFERENCES job_listings(id) ON DELETE CASCADE,
  talent_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recruiter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scheduled_at TEXT, mode TEXT DEFAULT 'chat', note TEXT,
  status TEXT NOT NULL DEFAULT 'requested' CHECK (status IN ('requested','accepted','completed','cancelled')),
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);
CREATE TABLE IF NOT EXISTS employment_records (
  id SERIAL PRIMARY KEY,
  job_id INTEGER NOT NULL REFERENCES job_listings(id) ON DELETE CASCADE,
  talent_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recruiter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'hired' CHECK (status IN ('match_confirmed','interview_stage','offer_made','hired','in_progress','completed','cancelled')),
  agreed_amount INTEGER, agreed_unit TEXT, start_date TEXT, notes TEXT,
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')),
  updated_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')),
  UNIQUE (job_id, talent_id)
);
CREATE TABLE IF NOT EXISTS verification_requests (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL, detail TEXT, document_file TEXT,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  admin_note TEXT, reviewed_by INTEGER REFERENCES users(id),
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')), reviewed_at TEXT
);
CREATE TABLE IF NOT EXISTS reports (
  id SERIAL PRIMARY KEY,
  reporter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('user','job','message')),
  target_id INTEGER NOT NULL, reason TEXT NOT NULL, details TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','dismissed')),
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);
CREATE TABLE IF NOT EXISTS blocks (
  blocker_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  blocked_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')),
  PRIMARY KEY (blocker_id, blocked_id)
);
CREATE TABLE IF NOT EXISTS admin_audit_logs (
  id SERIAL PRIMARY KEY,
  admin_id INTEGER NOT NULL REFERENCES users(id),
  action TEXT NOT NULL, target_type TEXT, target_id INTEGER, detail TEXT,
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);
CREATE TABLE IF NOT EXISTS recommendation_feedback (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  job_id INTEGER NOT NULL, talent_id INTEGER NOT NULL,
  relevant INTEGER NOT NULL, side TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')),
  UNIQUE (user_id, job_id, talent_id)
);
CREATE TABLE IF NOT EXISTS platform_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS activity_log (
  id SERIAL PRIMARY KEY, user_id INTEGER, kind TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);
CREATE TABLE IF NOT EXISTS rate_limits (key TEXT NOT NULL, ts BIGINT NOT NULL);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON job_listings(status, category_id);
CREATE INDEX IF NOT EXISTS idx_proposals_job ON proposals(job_id, status);
CREATE INDEX IF NOT EXISTS idx_skills_name ON skills(name);

-- Uploaded files (private by default; access rules enforced in /api/files/[name])
CREATE TABLE IF NOT EXISTS files (
  name TEXT PRIMARY KEY,
  owner_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('avatar','logo','resume','portfolio','certificate','verification')),
  original_name TEXT, mime TEXT, size INTEGER,
  data BYTEA,  -- file bytes live in the database so uploads work on serverless hosts (Vercel has no persistent disk)
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'))
);

-- Agreements: after a match, either side proposes terms and the other accepts. Both accepted => agreed + hire recorded.
CREATE TABLE IF NOT EXISTS agreements (
  id SERIAL PRIMARY KEY,
  job_id INTEGER NOT NULL REFERENCES job_listings(id) ON DELETE CASCADE,
  talent_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recruiter_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  scope TEXT NOT NULL, amount INTEGER, unit TEXT, timeline TEXT, start_date TEXT,
  proposed_by TEXT NOT NULL CHECK (proposed_by IN ('talent','recruiter')),
  talent_agreed_at TEXT, recruiter_agreed_at TEXT,
  status TEXT NOT NULL DEFAULT 'proposed' CHECK (status IN ('proposed','agreed','declined')),
  version INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')), updated_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')),
  UNIQUE (job_id, talent_id)
);

-- Lock the Supabase REST API (anon key) out of every table. The app talks to Postgres directly via DATABASE_URL (bypasses RLS).
DO $$ DECLARE t text; BEGIN
  FOR t IN SELECT tablename FROM pg_tables WHERE schemaname='public' LOOP EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t); END LOOP;
END $$;
