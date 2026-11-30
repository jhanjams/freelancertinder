// Seeds the taxonomy (real reference data) and clearly-labelled DEMO data (is_demo=1).
import bcrypt from "bcryptjs";
import type { Exec } from "./db.ts";
import { SKILL_CATEGORIES, RELATED_SKILLS, INDUSTRIES, OCCUPATIONS } from "./taxonomy.ts";
import { scoreFor } from "./match-data.ts";

export const DEMO_PASSWORD = "Demo@1234";
const DEMO_ADMIN = { email: "admin@pickme.app", password: "Admin@12345" };

const pad = (n: number) => String(n).padStart(2, "0");
const sqlDate = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
const ago = (days: number, hours = 0) => sqlDate(new Date(Date.now() - days * 86400000 - hours * 3600000));
const dayStr = (offset: number) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

export async function ensureAdmin(db: Exec) {
  // Admin is provisioned ONLY here (never via sign-up): from ADMIN_EMAIL/ADMIN_PASSWORD, or — when demo seeding is on — a labelled DEMO admin.
  const prod = process.env.NODE_ENV === "production";
  const demo = process.env.SEED_DEMO !== "false" && !prod; // the public demo admin password must never exist on a live site
  const email = process.env.ADMIN_EMAIL || (demo ? DEMO_ADMIN.email : "");
  const pass = process.env.ADMIN_PASSWORD || (demo ? DEMO_ADMIN.password : "");
  if (prod && process.env.ADMIN_EMAIL) await db.run("UPDATE users SET status='suspended' WHERE is_demo=1 AND id IN (SELECT user_id FROM user_roles WHERE role='admin')"); // retire the demo admin once a real one is configured
  if (!email || !pass) return;
  const isDemo = process.env.ADMIN_EMAIL ? 0 : 1;
  const u = await db.get("SELECT id FROM users WHERE email=?", email);
  if (u) { await db.run("INSERT OR IGNORE INTO user_roles(user_id,role) VALUES (?, 'admin')", u.id); return; }
  const r = await db.run("INSERT INTO users(email,password_hash,name,email_verified,is_demo) VALUES (?,?,?,1,?)", email, bcrypt.hashSync(pass, 10), isDemo ? "Demo Admin" : "Platform Admin", isDemo);
  await db.run("INSERT INTO user_roles(user_id,role) VALUES (?, 'admin')", Number(r.lastInsertRowid));
}

export async function seedTaxonomy(db: Exec) {
  const ins = async (sql: string, ...p: any[]) => Number((await db.run(sql, ...p)).lastInsertRowid);
  const catId = new Map<string, number>();
  for (const c of SKILL_CATEGORIES) {
    const id = await ins("INSERT INTO skill_categories(name,slug,icon) VALUES (?,?,?)", c.name, c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""), c.icon);
    catId.set(c.name, id);
  }
  const skillId = new Map<string, number>();
  const addSkill = async (name: string, cat: number | null, aliases: string[] = []) => {
    const k = name.toLowerCase();
    if (skillId.has(k)) { // same skill listed under several categories (e.g. Photography) — keep first, add aliases
      for (const a of aliases) await db.run("INSERT OR IGNORE INTO skill_aliases(skill_id,alias) VALUES (?,?)", skillId.get(k), a);
      return skillId.get(k)!;
    }
    const id = await ins("INSERT INTO skills(name,category_id) VALUES (?,?)", name, cat);
    skillId.set(k, id);
    for (const a of aliases) if (!skillId.has(a.toLowerCase())) await db.run("INSERT OR IGNORE INTO skill_aliases(skill_id,alias) VALUES (?,?)", id, a);
    return id;
  };
  for (const c of SKILL_CATEGORIES) {
    for (const s of c.skills.split(";")) { const [n, al] = s.split("|"); await addSkill(n.trim(), catId.get(c.name)!, al ? al.split("/").map((x) => x.trim()) : []); }
  }
  for (const [a, b, st] of RELATED_SKILLS) {
    const ia = skillId.get(a.toLowerCase()), ib = skillId.get(b.toLowerCase());
    if (ia && ib) { await db.run("INSERT OR IGNORE INTO skill_related VALUES (?,?,?)", ia, ib, st); await db.run("INSERT OR IGNORE INTO skill_related VALUES (?,?,?)", ib, ia, st); }
  }
  for (const n of INDUSTRIES) await ins("INSERT OR IGNORE INTO industries(name) VALUES (?)", n);

  const occIds = new Map<string, number>();
  for (const line of OCCUPATIONS) {
    const parts = line.split("|");
    const [name, cat, sub, alts, skills] = parts;
    let rest = parts.slice(5), types = "full_time;part_time;contract;freelance";
    if (rest.length && /^[a-z_]+(;[a-z_]+)*$/.test(rest[rest.length - 1])) types = rest.pop()!;
    const [qual, cert, flags] = rest;
    const cid = catId.get(cat) ?? null;
    const flagStr = flags || "";
    const id = await ins("INSERT INTO occupations(name,category_id,subcategory,industry,qualifications,certifications,degree_required,regulated,employment_types) VALUES (?,?,?,?,?,?,?,?,?)",
      name, cid, sub, cat, qual || null, cert || null, flagStr.includes("D") ? 1 : 0, flagStr.includes("R") ? 1 : 0, types.replace(/;/g, ","));
    occIds.set(name.toLowerCase(), id);
    for (const a of (alts || "").split(";").filter(Boolean)) await db.run("INSERT OR IGNORE INTO occupation_aliases(occupation_id,alias) VALUES (?,?)", id, a.trim());
    for (const sk of (skills || "").split(";").filter(Boolean)) {
      const sid = await addSkill(sk.trim(), cid, []);
      await db.run("INSERT OR IGNORE INTO occupation_skills VALUES (?,?)", id, sid);
    }
  }
  // related occupations = same subcategory/category neighbours (bounded)
  const occs = await db.all("SELECT id,category_id,subcategory FROM occupations");
  for (const o of occs) {
    const sib = occs.filter((x: any) => x.id !== o.id && x.category_id === o.category_id && x.subcategory === o.subcategory).slice(0, 4);
    const sib2 = sib.length ? sib : occs.filter((x: any) => x.id !== o.id && x.category_id === o.category_id).slice(0, 3);
    for (const s of sib2) await db.run("INSERT OR IGNORE INTO occupation_related VALUES (?,?)", o.id, s.id);
  }
  await db.run("INSERT OR REPLACE INTO platform_settings VALUES ('match_weights', ?)", JSON.stringify({ skills: 35, experience: 20, budget: 15, qualifications: 10, location: 10, availability: 10 }));
}

type T = { name: string; slug: string; headline: string; city: string; state: string; skills: string; years: number; amount: number; unit: string; avail: string; mode: string; occ: string; about: string; exp: [string, string, number, number][]; edu: [string, string, string, number]; cert?: [string, string, number]; langs: string; types: string; phone: string; portfolio?: [string, string, string][] };
const TALENTS: T[] = [
  { name: "Ananya Rao", slug: "talent", headline: "Graphic Designer · Canva & social media creatives", city: "Bengaluru", state: "Karnataka", skills: "Graphic design;Canva;Adobe Photoshop;Social media design;Logo design;Brand identity", years: 3, amount: 2500, unit: "project", avail: "immediate", mode: "any", occ: "Graphic Designer", about: "I design logos, menus and Instagram creatives for small businesses and cafés. I work fast, share clear drafts and keep revisions friendly.", exp: [["Freelance Graphic Designer", "Self-employed", 2022, 2026], ["Design Intern", "Pixel Pantry Studio", 2021, 2022]], edu: ["B.Des Visual Communication", "Srishti Institute (sample)", "Visual Communication", 2021], cert: ["Canva Design Essentials", "Canva", 2022], langs: "English, Kannada, Hindi", types: "freelance,part_time", phone: "+91 98450 00101", portfolio: [["Café rebrand — Bean There", "Logo, menu and Instagram kit for a local café", "#3CC1B7"], ["Festive sale creatives", "12 Instagram posts for a boutique", "#8FB8E8"], ["Wedding invite suite", "Print + digital invitations", "#F28B82"]] },
  { name: "Rohan Mehta", slug: "rohan", headline: "Full-stack engineer · React, Next.js, Node", city: "Pune", state: "Maharashtra", skills: "Full-stack development;React;Next.js;TypeScript;Node.js;PostgreSQL;API development", years: 4, amount: 90000, unit: "month", avail: "within_2_weeks", mode: "hybrid", occ: "Full-stack Developer", about: "Product-minded engineer who ships clean, tested features. Built dashboards and booking platforms for startups.", exp: [["Software Engineer", "Zenith Labs", 2022, 2026], ["Junior Developer", "WebForge", 2021, 2022]], edu: ["B.Tech Computer Science", "COEP (sample)", "Computer Science", 2021], langs: "English, Hindi, Marathi", types: "full_time,contract", phone: "+91 98220 00102", portfolio: [["Clinic booking platform", "Next.js + Postgres appointment system", "#5B8DEF"], ["Inventory dashboard", "Realtime stock analytics", "#34D399"]] },
  { name: "Sneha Iyer", slug: "sneha", headline: "Digital marketer · SEO, ads and content", city: "Chennai", state: "Tamil Nadu", skills: "Digital marketing;SEO;Google Ads;Meta Ads;Social media marketing;Content marketing", years: 3, amount: 45000, unit: "month", avail: "within_1_month", mode: "hybrid", occ: "Digital Marketer", about: "I grow D2C brands through search and paid social, with a focus on measurable ROI.", exp: [["Digital Marketing Executive", "BrandBridge", 2023, 2026]], edu: ["MBA Marketing", "Anna University (sample)", "Marketing", 2022], cert: ["Google Ads Search Certification", "Google", 2023], langs: "English, Tamil, Hindi", types: "full_time,freelance", phone: "+91 98400 00103" },
  { name: "Kavita Sharma", slug: "kavita", headline: "Primary school teacher · Maths & English", city: "New Delhi", state: "Delhi", skills: "School teaching;Primary teaching;Mathematics tutoring;English tutoring;Early childhood education;Hindi;English", years: 6, amount: 30000, unit: "month", avail: "within_1_month", mode: "onsite", occ: "School Teacher", about: "Patient and activity-driven teacher; I use stories and games to make fundamentals stick.", exp: [["Primary Teacher", "Sunrise Public School", 2020, 2026], ["Home Tutor", "Self-employed", 2018, 2020]], edu: ["B.Ed", "Delhi University (sample)", "Education", 2019], cert: ["CTET Paper 1 Qualified", "CBSE", 2019], langs: "Hindi, English", types: "full_time,part_time", phone: "+91 98110 00104" },
  { name: "Priya Nair", slug: "priya", headline: "Registered nurse · ICU & elderly care", city: "Kochi", state: "Kerala", skills: "Registered nursing;General nursing;Patient care;Elderly care;First aid;Malayalam;English", years: 5, amount: 28000, unit: "month", avail: "within_2_weeks", mode: "onsite", occ: "Registered Nurse", about: "Compassionate nurse with ICU and home-care experience. Registration details provided for manual verification.", exp: [["Staff Nurse (ICU)", "Lakeshore Medical Centre", 2021, 2026]], edu: ["B.Sc Nursing", "Govt College of Nursing (sample)", "Nursing", 2020], cert: ["BLS Provider", "American Heart Association", 2024], langs: "Malayalam, English, Hindi", types: "full_time,part_time", phone: "+91 98470 00105" },
  { name: "Ramesh Yadav", slug: "ramesh", headline: "Electrician · wiring, panels & solar", city: "Lucknow", state: "Uttar Pradesh", skills: "Electrician;Electrical installation;Solar panel installation;Maintenance engineering", years: 8, amount: 900, unit: "day", avail: "immediate", mode: "onsite", occ: "Electrician", about: "Eight years of residential and commercial wiring. Own tools. Reliable and on time.", exp: [["Electrician", "Yadav Electricals", 2018, 2026]], edu: ["ITI Electrician", "ITI Lucknow (sample)", "Electrical", 2017], langs: "Hindi, English", types: "daily_wage,contract,temporary", phone: "+91 98390 00106", portfolio: [["Apartment rewiring (12 flats)", "Complete rewiring with MCB panels", "#3CC1B7"]] },
  { name: "Sunita Devi", slug: "sunita", headline: "Experienced nanny & childcare provider", city: "Gurugram", state: "Haryana", skills: "Nanny services;Childcare;Babysitting;Cooking assistance;First aid;Hindi", years: 7, amount: 18000, unit: "month", avail: "immediate", mode: "onsite", occ: "Nanny", about: "I have cared for infants and toddlers in three families. Safe, caring and good with routines. References on request.", exp: [["Nanny", "Private family, Gurugram", 2019, 2026], ["Creche assistant", "Little Steps Creche", 2017, 2019]], edu: ["Class 10 (practical experience emphasised)", "State Board (sample)", "General", 2012], cert: ["Infant First Aid Workshop", "Red Cross (sample)", 2023], langs: "Hindi, English", types: "full_time,part_time", phone: "+91 98100 00107" },
  { name: "Imran Qureshi", slug: "imran", headline: "Chef · North Indian, continental & baking", city: "Hyderabad", state: "Telangana", skills: "Professional chef;Cooking;Catering;Food safety;Menu planning;Baking", years: 9, amount: 40000, unit: "month", avail: "within_2_weeks", mode: "onsite", occ: "Chef", about: "Sous chef turned freelancer for events. I design menus and run kitchens with minimal wastage.", exp: [["Sous Chef", "Deccan Grill", 2019, 2025], ["Commis Chef", "Hotel Pearl", 2016, 2019]], edu: ["Diploma in Culinary Arts", "IHM Hyderabad (sample)", "Culinary", 2016], cert: ["FSSAI Food Safety Supervisor", "FSSAI", 2022], langs: "Hindi, Urdu, Telugu, English", types: "full_time,contract,temporary", phone: "+91 98480 00108" },
  { name: "Neha Gupta", slug: "neha", headline: "Customer support executive · chat & email", city: "Noida", state: "Uttar Pradesh", skills: "Customer support;Chat support;Email support;Complaint resolution;Hindi;English", years: 2, amount: 22000, unit: "month", avail: "immediate", mode: "any", occ: "Customer Support Executive", about: "Calm, clear communicator with 95% CSAT in my last role.", exp: [["Customer Support Associate", "ShopEase", 2024, 2026]], edu: ["B.Com", "Delhi University (sample)", "Commerce", 2023], langs: "Hindi, English", types: "full_time,part_time", phone: "+91 98730 00109" },
  { name: "Arjun Reddy", slug: "arjun", headline: "Civil engineer · site supervision & estimation", city: "Hyderabad", state: "Telangana", skills: "Civil engineering;AutoCAD;Site supervision;Quantity surveying;Construction management", years: 5, amount: 55000, unit: "month", avail: "within_1_month", mode: "onsite", occ: "Civil Engineer", about: "Delivered residential towers up to G+12. Strong at BOQs and subcontractor coordination.", exp: [["Site Engineer", "Skyline Constructions", 2021, 2026]], edu: ["B.Tech Civil Engineering", "JNTU (sample)", "Civil", 2020], langs: "Telugu, English, Hindi", types: "full_time,contract", phone: "+91 98490 00110" },
  { name: "Meera Pillai", slug: "meera", headline: "Content writer · blogs, SEO & copy", city: "Thiruvananthapuram", state: "Kerala", skills: "Content writing;Blog writing;Copywriting;SEO;Proofreading", years: 4, amount: 35000, unit: "month", avail: "immediate", mode: "remote", occ: "Content Writer", about: "I write clear, researched long-form content for B2B and lifestyle brands.", exp: [["Content Writer", "WordWorks", 2022, 2026]], edu: ["M.A. English", "University of Kerala (sample)", "English", 2021], langs: "English, Malayalam, Hindi", types: "freelance,full_time,part_time", phone: "+91 98950 00111" },
  { name: "Vikram Singh", slug: "vikram", headline: "Delivery rider & driver · own two-wheeler", city: "Jaipur", state: "Rajasthan", skills: "Delivery driving;Two-wheeler delivery;Driving;Route planning", years: 4, amount: 700, unit: "day", avail: "immediate", mode: "onsite", occ: "Delivery Partner", about: "Knows Jaipur's lanes, valid licence, never late.", exp: [["Delivery Partner", "Quick Bites", 2022, 2026]], edu: ["Class 12 (practical experience emphasised)", "State Board (sample)", "General", 2018], cert: ["Two-wheeler driving licence", "RTO Jaipur (sample)", 2018], langs: "Hindi, English", types: "daily_wage,full_time,part_time", phone: "+91 98290 00112" },
  { name: "Farah Khan", slug: "farah", headline: "Makeup artist · bridal & editorial", city: "Mumbai", state: "Maharashtra", skills: "Makeup artistry;Bridal makeup;Hair styling;Beautician services", years: 6, amount: 8000, unit: "project", avail: "within_2_weeks", mode: "onsite", occ: "Makeup Artist", about: "I specialise in natural-finish bridal looks and fashion shoots.", exp: [["Freelance Makeup Artist", "Self-employed", 2020, 2026]], edu: ["Certificate in Professional Makeup", "Academy of Beauty (sample)", "Beauty", 2019], langs: "Hindi, English, Urdu", types: "freelance,temporary", phone: "+91 98200 00113", portfolio: [["Bridal looks 2025", "Selected bridal makeovers", "#F28B82"]] },
  { name: "Suresh Patil", slug: "suresh", headline: "Welder & fabricator · structural steel", city: "Nashik", state: "Maharashtra", skills: "Welding;Welder;Steel fabrication;Fabrication", years: 10, amount: 1000, unit: "day", avail: "immediate", mode: "onsite", occ: "Welder", about: "Ten years in structural and gate fabrication. Can read drawings.", exp: [["Welder", "Patil Fabrications", 2016, 2026]], edu: ["ITI Welder", "ITI Nashik (sample)", "Welding", 2015], langs: "Marathi, Hindi", types: "daily_wage,contract", phone: "+91 98230 00114" },
  { name: "Lakshmi Narayanan", slug: "lakshmi", headline: "Accountant · Tally, GST & bookkeeping", city: "Coimbatore", state: "Tamil Nadu", skills: "Accounting;Tally;GST accounting;Bookkeeping;Excel;Taxation", years: 7, amount: 38000, unit: "month", avail: "within_1_month", mode: "hybrid", occ: "Accountant", about: "I run books for SMEs and file monthly GST returns accurately.", exp: [["Senior Accountant", "Kovai Textiles", 2019, 2026]], edu: ["B.Com", "Bharathiar University (sample)", "Commerce", 2018], cert: ["Tally Prime Certification", "Tally Education", 2019], langs: "Tamil, English", types: "full_time,part_time,freelance", phone: "+91 98430 00115" },
  { name: "Deepak Joshi", slug: "deepak", headline: "Data analyst · SQL, Python & Power BI", city: "Bengaluru", state: "Karnataka", skills: "Data analytics;Python;SQL;Power BI;Excel", years: 3, amount: 65000, unit: "month", avail: "within_2_weeks", mode: "hybrid", occ: "Data Analyst", about: "I turn messy operational data into decisions people actually use.", exp: [["Data Analyst", "RetailIQ", 2023, 2026]], edu: ["B.Sc Statistics", "Bangalore University (sample)", "Statistics", 2022], langs: "English, Hindi", types: "full_time,contract", phone: "+91 98860 00116" },
  { name: "Anita Das", slug: "anita", headline: "Caregiver · elderly & bedridden patients", city: "Kolkata", state: "West Bengal", skills: "Caregiving;Elderly care;Elderly companionship;Home assistance;Housekeeping;Bengali", years: 10, amount: 16000, unit: "month", avail: "immediate", mode: "onsite", occ: "Caregiver", about: "A decade caring for seniors at home. Patient, gentle and punctual.", exp: [["Home Caregiver", "Private families", 2016, 2026]], edu: ["Class 8 (practical experience emphasised)", "—", "General", 2005], langs: "Bengali, Hindi", types: "full_time,part_time", phone: "+91 98300 00117" },
  { name: "Karthik Subramanian", slug: "karthik", headline: "UI/UX designer · Figma & design systems", city: "Bengaluru", state: "Karnataka", skills: "UI design;UX design;Figma;Web design;Graphic design;Adobe Illustrator", years: 4, amount: 70000, unit: "month", avail: "within_2_weeks", mode: "remote", occ: "UI/UX Designer", about: "I design clear flows and scalable systems for fintech and SaaS products.", exp: [["Product Designer", "FinLeap", 2022, 2026]], edu: ["B.Des", "NID (sample)", "Design", 2021], langs: "English, Tamil, Kannada", types: "full_time,contract,freelance", phone: "+91 98450 00118", portfolio: [["Mutual funds app redesign", "End-to-end UX for a fintech app", "#8FB8E8"]] },
  { name: "Pooja Verma", slug: "pooja", headline: "Hotel front desk executive", city: "Panaji", state: "Goa", skills: "Front desk operations;Reception;Hotel management;Customer support;English;Hindi", years: 5, amount: 26000, unit: "month", avail: "within_2_weeks", mode: "onsite", occ: "Hotel Front Desk Executive", about: "Warm guest-first communicator, experienced with PMS and OTA bookings.", exp: [["Front Desk Executive", "Palm Bay Resort", 2021, 2026]], edu: ["Diploma in Hotel Management", "IHM Goa (sample)", "Hospitality", 2020], langs: "English, Hindi, Konkani", types: "full_time,part_time", phone: "+91 98220 00119" },
  { name: "Manoj Kumar", slug: "manoj", headline: "Photographer & videographer · events", city: "New Delhi", state: "Delhi", skills: "Photography;Videography;Video editing;Photo editing", years: 6, amount: 15000, unit: "project", avail: "immediate", mode: "onsite", occ: "Photographer", about: "I cover weddings, corporate events and product shoots with a two-person crew.", exp: [["Freelance Photographer", "Self-employed", 2020, 2026]], edu: ["Diploma in Photography", "Jamia (sample)", "Photography", 2019], langs: "Hindi, English", types: "freelance,temporary", phone: "+91 98100 00120", portfolio: [["Wedding highlights", "3-minute cinematic highlight reel", "#34D399"]] },
  { name: "Aarav Kapoor", slug: "both", headline: "Python freelancer & small-business owner (DEMO: both roles)", city: "Bengaluru", state: "Karnataka", skills: "Python;Data analytics;SQL;Web development;Flask", years: 5, amount: 60000, unit: "month", avail: "flexible", mode: "remote", occ: "Software Engineer", about: "Demo account that has BOTH talent and recruiter capabilities enabled — switch modes from the top bar.", exp: [["Freelance Developer", "Self-employed", 2021, 2026]], edu: ["B.Tech IT", "RVCE (sample)", "IT", 2020], langs: "English, Hindi", types: "freelance,contract", phone: "+91 98440 00121" },
];

type R = { name: string; slug: string; person: string; designation: string; company: string; industry: string; city: string; state: string; size: string; about: string; individual?: boolean; web?: string };
const RECRUITERS: R[] = [
  { name: "Meenakshi Kapoor", slug: "recruiter", person: "Meenakshi Kapoor", designation: "Owner", company: "Sweet Crumbs Bakery", industry: "Hospitality & Food", city: "Bengaluru", state: "Karnataka", size: "2-10", about: "A neighbourhood artisan bakery known for sourdough, cakes and festive hampers.", web: "https://sweetcrumbs.example" },
  { name: "Aditya Verma", slug: "technest", person: "Aditya Verma", designation: "Engineering Manager", company: "TechNest Solutions", industry: "Information Technology", city: "Pune", state: "Maharashtra", size: "51-200", about: "Product engineering studio building SaaS for logistics and healthcare.", web: "https://technest.example" },
  { name: "Rekha Menon", slug: "school", person: "Rekha Menon", designation: "Principal", company: "BrightPath School", industry: "Education", city: "New Delhi", state: "Delhi", size: "51-200", about: "A CBSE school focused on activity-based learning.", web: "https://brightpath.example" },
  { name: "Dr. Sanjay Rao", slug: "hospital", person: "Dr. Sanjay Rao", designation: "Medical Director", company: "CarePlus Hospital", industry: "Healthcare", city: "Kochi", state: "Kerala", size: "201-500", about: "Multi-speciality hospital with home-care services.", web: "https://careplus.example" },
  { name: "Harpreet Singh", slug: "builders", person: "Harpreet Singh", designation: "Director", company: "Urban Builders Pvt Ltd", industry: "Construction & Real Estate", city: "Hyderabad", state: "Telangana", size: "51-200", about: "Residential and commercial construction across Hyderabad.", web: "https://urbanbuilders.example" },
  { name: "Shalini Bhatia", slug: "family", person: "Shalini Bhatia", designation: "Parent (individual client)", company: "Bhatia Family", industry: "Individual / Household", city: "Gurugram", state: "Haryana", size: "1", about: "Working parents looking for trusted household help.", individual: true },
  { name: "Nikhil Shetty", slug: "hotels", person: "Nikhil Shetty", designation: "HR Manager", company: "Spice Route Hotels", industry: "Hospitality & Food", city: "Panaji", state: "Goa", size: "201-500", about: "Boutique beach resorts across Goa.", web: "https://spiceroute.example" },
  { name: "Tanvi Arora", slug: "growthlab", person: "Tanvi Arora", designation: "Founder", company: "GrowthLab Digital", industry: "Marketing & Advertising", city: "Mumbai", state: "Maharashtra", size: "11-50", about: "Performance marketing agency for D2C brands.", web: "https://growthlab.example" },
];

// [recruiter slug, title, type, occupation, required skills, preferred skills, mandatory, minExp, min, max, unit, negotiable, mode, city, state, joinDays, deadlineDays, urgent, description, education]
const JOBS: any[] = [
  ["recruiter", "Logo & Instagram graphics for our bakery", "freelance", "Graphic Designer", "Graphic design;Canva", "Adobe Photoshop;Social media design;Logo design", "Graphic design", 1, 2000, 3000, "project", 1, "remote", "Bengaluru", "Karnataka", 5, 14, 0, "We're refreshing Sweet Crumbs: a new logo, menu card and 10 Instagram post templates in Canva that our team can reuse. Warm, playful, cream-and-gold feel. Budget ₹3,000 fixed.", "Portfolio-based, no degree required"],
  ["technest", "Full-stack Engineer (Next.js)", "full_time", "Full-stack Developer", "React;Next.js;TypeScript;Node.js", "PostgreSQL;API development", "React", 3, 70000, 110000, "month", 0, "hybrid", "Pune", "Maharashtra", 30, 25, 0, "Build customer-facing dashboards for our logistics SaaS. You'll own features end-to-end: schema to UI.", "B.Tech/BCA or equivalent skills"],
  ["growthlab", "Social Media & Performance Marketer", "full_time", "Digital Marketer", "Social media marketing;Meta Ads;Google Ads", "SEO;Content marketing;Canva", "", 2, 35000, 55000, "month", 1, "hybrid", "Mumbai", "Maharashtra", 21, 20, 1, "Run paid and organic campaigns for 4 D2C brands and report weekly on ROAS.", "Any graduate; Google Ads certification preferred"],
  ["school", "Primary Mathematics Teacher", "full_time", "School Teacher", "Primary teaching;Mathematics tutoring", "Early childhood education;English tutoring", "", 3, 28000, 38000, "month", 0, "onsite", "New Delhi", "Delhi", 45, 30, 0, "Teach maths to classes 3–5 with activity-based methods. B.Ed preferred.", "B.Ed / CTET preferred"],
  ["hospital", "ICU Staff Nurse", "full_time", "Registered Nurse", "Registered nursing;Patient care", "First aid;Elderly care", "Registered nursing", 2, 26000, 36000, "month", 0, "onsite", "Kochi", "Kerala", 14, 10, 1, "Provide ICU nursing care in shifts. Valid state nursing council registration required (verified manually by our HR).", "GNM or B.Sc Nursing; State Nursing Council registration"],
  ["builders", "Site Engineer – Residential Tower", "full_time", "Civil Engineer", "Civil engineering;Site supervision", "AutoCAD;Quantity surveying", "", 3, 45000, 65000, "month", 1, "onsite", "Hyderabad", "Telangana", 20, 25, 0, "Supervise structural works for a G+12 tower; coordinate subcontractors and verify quantities.", "B.E./B.Tech Civil or Diploma"],
  ["builders", "Electrician for apartment project", "daily_wage", "Electrician", "Electrician;Electrical installation", "Solar panel installation", "Electrician", 3, 800, 1000, "day", 1, "onsite", "Hyderabad", "Telangana", 7, 12, 1, "Conduit wiring and DB panel installation for 40 flats. Daily wage, 6 days a week, tools provided on site.", "ITI preferred; practical experience accepted"],
  ["family", "Full-time Nanny for toddler", "full_time", "Nanny", "Nanny services;Childcare", "First aid;Cooking assistance", "", 2, 16000, 22000, "month", 0, "onsite", "Gurugram", "Haryana", 10, 15, 0, "Looking for a caring, experienced nanny for our 2-year-old. 9am–6pm, Monday to Saturday. References appreciated.", "Practical experience sufficient"],
  ["hotels", "Commis Chef – Coastal Kitchen", "full_time", "Chef", "Professional chef;Cooking", "Food safety;Menu planning;Catering", "", 4, 30000, 45000, "month", 1, "onsite", "Panaji", "Goa", 30, 20, 0, "Join our coastal kitchen team; assist the Executive Chef across live counters and banquets.", "Culinary diploma preferred; experience accepted"],
  ["technest", "Customer Support Associate (Chat/Email)", "full_time", "Customer Support Executive", "Customer support;Chat support", "Email support;Hindi;English", "", 1, 20000, 26000, "month", 0, "remote", "Pune", "Maharashtra", 14, 20, 0, "First-line support for our SaaS customers. Clear writing and empathy matter more than degrees.", "12th pass or above"],
  ["hotels", "Delivery Rider – Room Service & Catering", "daily_wage", "Delivery Partner", "Delivery driving;Two-wheeler delivery", "Route planning", "", 1, 600, 800, "day", 0, "onsite", "Panaji", "Goa", 5, 10, 1, "Deliver orders around Panaji with own two-wheeler. Fuel allowance included.", "Valid licence; practical experience accepted"],
  ["builders", "Structural Welder (contract)", "contract", "Welder", "Welding;Steel fabrication", "Fabrication", "Welding", 4, 900, 1200, "day", 1, "onsite", "Hyderabad", "Telangana", 10, 20, 0, "Welding of structural steel for a warehouse project. 3-month contract.", "ITI preferred; experience accepted"],
  ["growthlab", "Bookkeeper & GST Accountant (part-time)", "part_time", "Accountant", "Accounting;Tally;GST accounting", "Bookkeeping;Excel", "", 3, 20000, 30000, "month", 1, "remote", "Mumbai", "Maharashtra", 20, 25, 0, "Maintain books for our agency and file monthly GST returns. 20 hours a week.", "B.Com preferred; experience accepted"],
  ["technest", "UI/UX Designer (6-month contract)", "contract", "UI/UX Designer", "UI design;UX design;Figma", "Web design;Graphic design", "Figma", 3, 60000, 85000, "month", 0, "remote", "Pune", "Maharashtra", 14, 18, 0, "Redesign our onboarding and analytics dashboards. Own the design system in Figma.", "Portfolio-based"],
  ["hotels", "Wedding Makeup Artist (season)", "temporary", "Makeup Artist", "Makeup artistry;Bridal makeup", "Hair styling", "", 3, 6000, 12000, "project", 1, "onsite", "Panaji", "Goa", 14, 20, 0, "Seasonal bridal makeup for destination weddings at our resorts. Per-event payment.", "Portfolio-based"],
  ["growthlab", "Event Photographer & Videographer", "freelance", "Photographer", "Photography;Videography", "Video editing;Photo editing", "", 3, 10000, 18000, "project", 1, "onsite", "Mumbai", "Maharashtra", 10, 15, 0, "Cover a two-day brand launch event. Deliver edited highlights within 5 days.", "Portfolio-based"],
  ["technest", "Data Analyst (Power BI)", "full_time", "Data Analyst", "Data analytics;SQL;Power BI", "Python;Excel", "SQL", 2, 55000, 80000, "month", 0, "hybrid", "Pune", "Maharashtra", 30, 30, 0, "Build operational dashboards for hospitals and logistics customers.", "B.Sc/B.Tech or equivalent skills"],
  ["family", "Elderly Caregiver (live-out)", "full_time", "Caregiver", "Caregiving;Elderly care", "First aid;Cooking assistance", "", 3, 15000, 20000, "month", 1, "onsite", "Gurugram", "Haryana", 7, 15, 0, "Care for my 78-year-old father: medication reminders, meals, mobility support. Daytime shift.", "Training preferred; experience accepted"],
  ["hotels", "Front Desk Executive", "full_time", "Hotel Front Desk Executive", "Front desk operations;Reception", "Hotel management;Customer support", "", 2, 22000, 30000, "month", 0, "onsite", "Panaji", "Goa", 25, 20, 0, "Welcome guests, manage check-ins on PMS and handle OTA enquiries.", "Hotel management diploma preferred"],
  ["growthlab", "SEO Content Writer", "freelance", "Content Writer", "Content writing;SEO", "Blog writing;Copywriting;Proofreading", "", 2, 25000, 40000, "month", 1, "remote", "Mumbai", "Maharashtra", 10, 20, 0, "Write 12 SEO-optimised blogs per month for D2C clients.", "Any; portfolio of published work"],
  ["school", "Preschool Assistant Teacher", "part_time", "Preschool Teacher", "Preschool teaching;Early childhood education", "Childcare;First aid", "", 1, 14000, 20000, "month", 0, "onsite", "New Delhi", "Delhi", 30, 25, 0, "Assist in our Montessori classroom. Patient, cheerful and child-safe training a plus.", "Montessori/NTT diploma preferred"],
];

export async function seedAll(db: Exec) {
  await seedTaxonomy(db);
  if (process.env.SEED_DEMO === "false") return; // production-style: taxonomy only, no sample people/jobs
  const hash = bcrypt.hashSync(DEMO_PASSWORD, 8);
  const ins = async (sql: string, ...p: any[]) => Number((await db.run(sql, ...p)).lastInsertRowid);
  const skillBy = async (n: string) => {
    const t = n.trim().toLowerCase();
    const r = await db.get("SELECT id FROM skills WHERE name=?", t) || await db.get("SELECT skill_id id FROM skill_aliases WHERE alias=?", t);
    if (!r) throw new Error("seed skill missing: " + n);
    return r.id as number;
  };
  const occBy = async (n: string) => (await db.get("SELECT id FROM occupations WHERE name=?", n))?.id ?? null;

  const talentIds: Record<string, number> = {};
  for (const [i, t] of TALENTS.entries()) {
    const email = `${t.slug}@demo.pickme.app`;
    const uid = await ins("INSERT INTO users(email,password_hash,name,phone,email_verified,is_demo,onboarded_talent,created_at,privacy_show_phone) VALUES (?,?,?,?,1,1,1,?,0)", email, hash, t.name, t.phone, ago(60 - i * 2));
    talentIds[t.name] = uid;
    await ins("INSERT INTO user_roles(user_id,role) VALUES (?, 'talent')", uid);
    await ins("INSERT INTO job_seeker_profiles(user_id,headline,about,city,state,preferred_locations,years_experience,languages,employment_types,expected_amount,expected_unit,availability,work_mode,occupation_id,profile_views) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      uid, t.headline, t.about, t.city, t.state, t.city, t.years, t.langs, t.types, t.amount, t.unit, t.avail, t.mode, await occBy(t.occ), 8 + ((i * 7) % 40));
    for (const s of t.skills.split(";")) await db.run("INSERT OR IGNORE INTO user_skills VALUES (?,?)", uid, await skillBy(s));
    for (const [title, employer, a, b] of t.exp) await ins("INSERT INTO experience(user_id,title,employer,start_year,end_year) VALUES (?,?,?,?,?)", uid, title, employer, a, b);
    await ins("INSERT INTO education(user_id,qualification,institution,field,year) VALUES (?,?,?,?,?)", uid, t.edu[0], t.edu[1], t.edu[2], t.edu[3]);
    if (t.cert) await ins("INSERT INTO certifications(user_id,name,issuer,year) VALUES (?,?,?,?)", uid, t.cert[0], t.cert[1], t.cert[2]);
    const pf = await ins("INSERT INTO portfolios(user_id) VALUES (?)", uid);
    for (const [title, desc, accent] of t.portfolio || []) await ins("INSERT INTO portfolio_items(portfolio_id,title,description,kind,accent) VALUES (?,?,?,?,?)", pf, title, desc, "project", accent);
  }

  const recIds: Record<string, number> = {}, compIds: Record<string, number> = {};
  for (const [i, r] of RECRUITERS.entries()) {
    const uid = await ins("INSERT INTO users(email,password_hash,name,phone,email_verified,is_demo,onboarded_recruiter,created_at) VALUES (?,?,?,?,1,1,1,?)", `${r.slug}@demo.pickme.app`, hash, r.person, `+91 99000 0${String(i).padStart(4, "0")}`, ago(70 - i * 3));
    recIds[r.slug] = uid;
    await ins("INSERT INTO user_roles(user_id,role) VALUES (?, 'recruiter')", uid);
    const cid = await ins("INSERT INTO companies(owner_id,name,industry,description,location,website,contact_email,size,is_individual) VALUES (?,?,?,?,?,?,?,?,?)", uid, r.company, r.industry, r.about, `${r.city}, ${r.state}`, r.web || null, `${r.slug}@demo.pickme.app`, r.size, r.individual ? 1 : 0);
    compIds[r.slug] = cid;
    await ins("INSERT INTO recruiter_profiles(user_id,company_id,designation) VALUES (?,?,?)", uid, cid, r.designation);
  }
  await db.run("UPDATE companies SET preferred_fields=? WHERE name='Sweet Crumbs Bakery'", `o:${await occBy('Graphic Designer')},o:${await occBy('Photographer')}`);
  // "both" demo user: also a recruiter (individual client)
  const bothId = talentIds["Aarav Kapoor"];
  await ins("INSERT INTO user_roles(user_id,role) VALUES (?, 'recruiter')", bothId);
  await db.run("UPDATE users SET onboarded_recruiter=1 WHERE id=?", bothId);
  const bothCompany = await ins("INSERT INTO companies(owner_id,name,industry,description,location,contact_email,size,is_individual) VALUES (?,?,?,?,?,?,?,1)", bothId, "Aarav Kapoor (individual client)", "Individual / Household", "Independent client hiring help for side projects.", "Bengaluru, Karnataka", "both@demo.pickme.app", "1");
  await ins("INSERT INTO recruiter_profiles(user_id,company_id,designation) VALUES (?,?,?)", bothId, bothCompany, "Individual client");

  const jobIds: Record<string, number> = {};
  for (const [i, j] of JOBS.entries()) {
    const [rs, title, type, occ, req, pref, mand, minExp, bmin, bmax, unit, neg, mode, city, state, joinDays, dlDays, urgent, desc, edu] = j;
    const jid = await ins(`INSERT INTO job_listings(recruiter_id,company_id,title,description,employment_type,industry,category_id,occupation_id,occupation_text,min_experience,education_req,budget_min,budget_max,pay_unit,negotiable,work_mode,city,state,joining_date,deadline,urgent,status,is_demo,created_at,languages)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'active',1,?,?)`,
      recIds[rs], compIds[rs], title, desc, type, RECRUITERS.find((r) => r.slug === rs)!.industry, (await db.get("SELECT category_id c FROM occupations WHERE name=?", occ))?.c ?? null, await occBy(occ), occ, minExp, edu, bmin, bmax, unit, neg, mode, city, state, dayStr(joinDays), dayStr(dlDays), urgent, ago(i % 9, i * 2), "English");
    jobIds[title] = jid;
    for (const s of req.split(";")) await db.run("INSERT OR IGNORE INTO job_required_skills VALUES (?,?,?,?)", jid, await skillBy(s), "required", mand.split(";").includes(s) ? 1 : 0);
    for (const s of (pref || "").split(";").filter(Boolean)) await db.run("INSERT OR IGNORE INTO job_required_skills VALUES (?,?,?,0)", jid, await skillBy(s), "preferred");
  }
  await db.run("UPDATE job_listings SET deliverables=? WHERE title LIKE 'Logo%'", 'A new logo, a menu card and 10 reusable Instagram post templates in Canva');
  // second demo job for the "both" user (a Python task)
  const bothJob = await ins(`INSERT INTO job_listings(recruiter_id,company_id,title,description,employment_type,industry,occupation_id,occupation_text,min_experience,budget_min,budget_max,pay_unit,negotiable,work_mode,city,state,joining_date,deadline,status,is_demo,created_at)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'active',1,?)`, bothId, bothCompany, "Translate Hindi product listings to English", "Translate 200 short product descriptions from Hindi to English with consistent tone.", "freelance", "Individual / Household", await occBy("Translator"), "Translator", 1, 4000, 7000, "project", 1, "remote", "Bengaluru", "Karnataka", dayStr(5), dayStr(14), ago(1));
  for (const s of ["Translation", "Hindi", "English"]) await db.run("INSERT OR IGNORE INTO job_required_skills VALUES (?,?,?,0)", bothJob, await skillBy(s), "required");

  // ---- proposals / swipes / matches / conversations ----
  const J = (t: string) => jobIds[t];
  const proposal = async (jobTitle: string, talent: string, status: string, intro: string, amount: number, unit: string, timeline: string, daysAgo: number) => {
    const jid = J(jobTitle), tid = talentIds[talent];
    const pid = await ins("INSERT INTO proposals(job_id,talent_id,intro,contribution,proposed_amount,proposed_unit,timeline,status,created_at,updated_at,ai_assisted) VALUES (?,?,?,?,?,?,?,?,?,?,0)", jid, tid, intro, "Reliable delivery and clear communication.", amount, unit, timeline, status, ago(daysAgo), ago(daysAgo));
    const ms = await scoreFor(tid, jid);
    await db.run("UPDATE proposals SET match_score=? WHERE id=?", ms?.overall ?? null, pid);
    for (const sid of (await db.all("SELECT skill_id FROM job_required_skills WHERE job_id=?", jid)).map((r: any) => r.skill_id as number)) if (await db.get("SELECT 1 FROM user_skills WHERE user_id=? AND skill_id=?", tid, sid)) await db.run("INSERT OR IGNORE INTO proposal_skills VALUES (?,?)", pid, sid);
    const rec = (await db.get("SELECT recruiter_id FROM job_listings WHERE id=?", jid))!.recruiter_id;
    await ins("INSERT INTO swipe_actions(actor_id,actor_side,job_id,talent_id,action,created_at) VALUES (?,?,?,?,?,?)", tid, "talent", jid, tid, "right", ago(daysAgo));
    await ins("INSERT INTO proposal_events(proposal_id,status,actor_id,created_at) VALUES (?,?,?,?)", pid, "submitted", tid, ago(daysAgo));
    await ins("INSERT INTO notifications(user_id,type,title,body,link,created_at) VALUES (?,?,?,?,?,?)", rec, "proposal", "New proposal received", `${talent} applied to “${jobTitle}”.`, "/recruiter/applications", ago(daysAgo));
    return { pid, jid, tid, rec };
  };
  const match = async (p: { pid: number; jid: number; tid: number; rec: number }, daysAgo: number, msgs: [number, string][]) => {
    const ms = await scoreFor(p.tid, p.jid);
    await ins("INSERT INTO swipe_actions(actor_id,actor_side,job_id,talent_id,action,created_at) VALUES (?,?,?,?,?,?)", p.rec, "recruiter", p.jid, p.tid, "right", ago(daysAgo));
    await ins("INSERT INTO matches(job_id,talent_id,recruiter_id,proposal_id,score,created_at) VALUES (?,?,?,?,?,?)", p.jid, p.tid, p.rec, p.pid, ms?.overall ?? null, ago(daysAgo));
    await db.run("UPDATE proposals SET status='mutual_match' WHERE id=?", p.pid);
    await ins("INSERT INTO proposal_events(proposal_id,status,actor_id,created_at) VALUES (?,?,?,?)", p.pid, "mutual_match", p.rec, ago(daysAgo));
    const cid = await ins("INSERT INTO conversations(job_id,talent_id,recruiter_id,reason,created_at) VALUES (?,?,?,'match',?)", p.jid, p.tid, p.rec, ago(daysAgo));
    for (const [i, [who, body]] of msgs.entries()) await ins("INSERT INTO messages(conversation_id,sender_id,body,read_at,created_at) VALUES (?,?,?,?,?)", cid, who === 0 ? p.rec : p.tid, body, i < msgs.length - 1 ? ago(daysAgo) : null, ago(daysAgo, -i));
    for (const uid of [p.tid, p.rec]) await ins("INSERT INTO notifications(user_id,type,title,body,link,created_at,read) VALUES (?,?,?,?,?,?,?)", uid, "match", "It's a match!", "You matched on “" + (await db.get("SELECT title FROM job_listings WHERE id=?", p.jid))!.title + "”.", `/${uid === p.tid ? "talent" : "recruiter"}/messages`, ago(daysAgo), 0);
    return cid;
  };
  // Journey seeds (the bakery job is intentionally left WITHOUT Ananya's proposal so the live demo flow works)
  const pKarthikBakery = await proposal("Logo & Instagram graphics for our bakery", "Karthik Subramanian", "submitted", "I've designed brand kits for fintechs and can adapt a warm, playful identity for your bakery. I can deliver a logo, menu card and Canva templates.", 3000, "project", "5 days", 1);
  void pKarthikBakery;
  const pAnanyaMkt = await proposal("Social Media & Performance Marketer", "Ananya Rao", "submitted", "My design background means I can produce high-performing creatives quickly, alongside basic Meta Ads management.", 45000, "month", "Available in 2 weeks", 2);
  void pAnanyaMkt;
  const pSnehaMkt = await proposal("Social Media & Performance Marketer", "Sneha Iyer", "shortlisted", "Three years running Meta and Google campaigns for D2C brands with a focus on ROAS.", 48000, "month", "Within 1 month", 3);
  await db.run("INSERT OR IGNORE INTO shortlists(recruiter_id,talent_id,job_id,kind) VALUES (?,?,?, 'shortlist')", pSnehaMkt.rec, pSnehaMkt.tid, pSnehaMkt.jid);
  await db.run("UPDATE proposals SET status='shortlisted' WHERE id=?", pSnehaMkt.pid);
  const pAnanyaUi = await proposal("UI/UX Designer (6-month contract)", "Ananya Rao", "under_review", "I can support the visual layer of your product redesign with consistent design-system assets.", 65000, "month", "Immediate", 4);
  await db.run("UPDATE proposals SET status='under_review' WHERE id=?", pAnanyaUi.pid);
  const pKarthikUi = await proposal("UI/UX Designer (6-month contract)", "Karthik Subramanian", "mutual_match", "Four years designing fintech products in Figma. Happy to share my design system case study.", 75000, "month", "2 weeks", 6);
  await match(pKarthikUi, 5, [[0, "Hi Karthik, great portfolio! Could we do a quick chat on Thursday?"], [1, "Thanks Aditya — Thursday works. Sharing my design system case study shortly."]]);
  const pRohan = await proposal("Full-stack Engineer (Next.js)", "Rohan Mehta", "mutual_match", "I've built Next.js dashboards with Postgres for two startups and enjoy owning features end-to-end.", 95000, "month", "2 weeks", 8);
  await match(pRohan, 7, [[0, "Hi Rohan — we'd love to talk about the full-stack role. Are you free this week?"], [1, "Yes, absolutely. I'm free Wednesday afternoon."], [0, "Perfect. I'll send an invite."]]);
  const pPriya = await proposal("ICU Staff Nurse", "Priya Nair", "interview_requested", "Five years in ICU at Lakeshore Medical Centre. I can share my registration details for verification.", 30000, "month", "2 weeks notice", 5);
  await db.run("UPDATE proposals SET status='interview_requested' WHERE id=?", pPriya.pid);
  await ins("INSERT INTO interviews(job_id,talent_id,recruiter_id,scheduled_at,mode,note,status) VALUES (?,?,?,?,?,?, 'requested')", pPriya.jid, pPriya.tid, pPriya.rec, dayStr(3) + " 11:00", "in_person", "Please bring original documents.");
  await ins("INSERT INTO conversations(job_id,talent_id,recruiter_id,reason) VALUES (?,?,?,'interview')", pPriya.jid, pPriya.tid, pPriya.rec);
  await ins("INSERT INTO messages(conversation_id,sender_id,body,is_system) VALUES ((SELECT id FROM conversations WHERE job_id=? AND talent_id=?),?,?,1)", pPriya.jid, pPriya.tid, pPriya.rec, "Interview requested for " + dayStr(3) + " 11:00 (in person).");
  await proposal("Electrician for apartment project", "Ramesh Yadav", "submitted", "Eight years of wiring work; own tools; can start immediately.", 900, "day", "Immediate", 1);
  await proposal("Full-time Nanny for toddler", "Sunita Devi", "under_review", "I've looked after infants for seven years and can share references.", 18000, "month", "Immediate", 2);
  const pDeepak = await proposal("Data Analyst (Power BI)", "Deepak Joshi", "hired", "I build Power BI dashboards on SQL warehouses and can start in two weeks.", 70000, "month", "2 weeks", 15);
  await match(pDeepak, 14, [[0, "Congratulations Deepak, we'd like to hire you!"], [1, "Wonderful, thank you! Looking forward to it."]]);
  await db.run("UPDATE proposals SET status='hired' WHERE id=?", pDeepak.pid);
  await ins("INSERT INTO employment_records(job_id,talent_id,recruiter_id,status,agreed_amount,agreed_unit,start_date,notes) VALUES (?,?,?,'in_progress',70000,'month',?,?)", pDeepak.jid, pDeepak.tid, pDeepak.rec, dayStr(-5), "Demo record: onboarding in progress.");
  await proposal("Event Photographer & Videographer", "Manoj Kumar", "submitted", "Two-person crew, 4K video and same-week delivery of edited highlights.", 14000, "project", "Immediate", 3);
  await proposal("Elderly Caregiver (live-out)", "Anita Das", "submitted", "Ten years caring for seniors; gentle, punctual and good with medication routines.", 16000, "month", "Immediate", 2);

  // swipes + saved + notifications for the demo talent
  const ananya = talentIds["Ananya Rao"];
  await db.run("INSERT OR IGNORE INTO saved_jobs(user_id,job_id) VALUES (?,?)", ananya, J("Social Media & Performance Marketer"));
  await ins("INSERT INTO swipe_actions(actor_id,actor_side,job_id,talent_id,action,created_at) VALUES (?,?,?,?,?,?)", ananya, "talent", J("Primary Mathematics Teacher"), ananya, "left", ago(3));
  await ins("INSERT INTO notifications(user_id,type,title,body,link,created_at) VALUES (?,?,?,?,?,?)", ananya, "recommendation", "New opportunity selected for you", "“Logo & Instagram graphics for our bakery” is a strong match.", "/talent/discover", ago(0, 3));
  await ins("INSERT INTO notifications(user_id,type,title,body,link,created_at) VALUES (?,?,?,?,?,?)", ananya, "status", "Your proposal is under review", "TechNest Solutions is reviewing your proposal.", "/talent/applications", ago(1));
  const meenakshi = recIds["recruiter"];
  await ins("INSERT INTO notifications(user_id,type,title,body,link,created_at) VALUES (?,?,?,?,?,?)", meenakshi, "proposal", "New proposal received", "Karthik Subramanian applied to “Logo & Instagram graphics for our bakery”.", "/recruiter/applications", ago(1));
  await ins("INSERT INTO notifications(user_id,type,title,body,link,created_at) VALUES (?,?,?,?,?,?)", meenakshi, "recommendation", "AI found candidates for your job", "Ananya Rao is a top pick for your design project.", "/recruiter/discover", ago(0, 2));
  // verification demo
  await ins("INSERT INTO verification_requests(user_id,kind,detail,status) VALUES (?,?,?,'pending')", talentIds["Priya Nair"], "Nursing licence", "Kerala Nursing Council registration (sample number — demo data)");
  await ins("INSERT INTO verification_requests(user_id,kind,detail,status) VALUES (?,?,?,'pending')", recIds["hospital"], "Business registration", "Hospital registration certificate (demo data)");
  await ins("INSERT INTO reports(reporter_id,target_type,target_id,reason,details) VALUES (?,?,?,?,?)", talentIds["Neha Gupta"], "job", J("Delivery Rider – Room Service & Catering"), "Misleading pay", "Demo report: pay range unclear.");
  // pending custom skill suggestion
  await ins("INSERT INTO skills(name,category_id,status,suggested_by,active) VALUES ('Bamboo Craft', (SELECT id FROM skill_categories WHERE name='Emerging & Other'), 'pending', ?, 1)", ananya);
  // recommendation feedback sample + activity (seeded, labelled in UI)
  const rf = [[ananya, J("Logo & Instagram graphics for our bakery"), ananya, 1, "talent"], [meenakshi, J("Logo & Instagram graphics for our bakery"), ananya, 1, "recruiter"], [talentIds["Rohan Mehta"], J("Full-stack Engineer (Next.js)"), talentIds["Rohan Mehta"], 1, "talent"], [talentIds["Neha Gupta"], J("Delivery Rider – Room Service & Catering"), talentIds["Neha Gupta"], 0, "talent"]];
  for (const [u, j, t, r, s] of rf) await db.run("INSERT OR IGNORE INTO recommendation_feedback(user_id,job_id,talent_id,relevant,side) VALUES (?,?,?,?,?)", u, j, t, r, s);
  for (let d = 0; d < 30; d++) { const n = 1 + ((d * 5) % 4); for (let k = 0; k < n; k++) await ins("INSERT INTO activity_log(user_id,kind,created_at) VALUES (NULL,?,?)", ["swipe", "view", "proposal", "message"][(d + k) % 4], ago(d, k)); }
}
