// `npm run seed:more` — adds extra DEMO freelancers, recruiters (with companies) and job listings (is_demo=1).
// Safe to re-run: anything whose email / (recruiter,title) already exists is skipped. Demo password: Demo@1234.
import bcrypt from "bcryptjs";
import { q, ready, closeDb } from "../lib/db.ts";

const PASSWORD = "Demo@1234";
const pad = (n: number) => String(n).padStart(2, "0");
const ts = (d: Date) => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`;
const ago = (days: number) => ts(new Date(Date.now() - days * 86400000));
const dayStr = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

// slug, name, headline, city, state, occupation, skills, years, amount, unit, availability, work mode, languages, employment types, about, education [qualification, institution, field, year]
type T = [string, string, string, string, string, string, string, number, number, string, string, string, string, string, string, [string, string, string, number]];
const TALENTS: T[] = [
  ["aisha", "Aisha Siddiqui", "Graphic designer · logos & brand identity", "Hyderabad", "Telangana", "Graphic Designer", "Graphic design;Canva;Adobe Illustrator;Logo design;Brand identity", 4, 3000, "project", "immediate", "remote", "English, Hindi, Urdu", "freelance,contract", "I build simple, memorable brand identities for cafés, boutiques and startups.", ["B.Des", "JNAFAU (sample)", "Design", 2021]],
  ["rahul", "Rahul Bansal", "Full-stack developer · React & Node", "Jaipur", "Rajasthan", "Full-stack Developer", "Full-stack development;React;Node.js;TypeScript;PostgreSQL", 3, 75000, "month", "within_2_weeks", "remote", "English, Hindi", "full_time,contract", "I ship product features end to end and care about clean, tested code.", ["B.Tech CSE", "MNIT Jaipur (sample)", "Computer Science", 2022]],
  ["divya", "Divya Krishnan", "Digital marketer · SEO & Meta ads", "Chennai", "Tamil Nadu", "Digital Marketer", "Digital marketing;SEO;Meta Ads;Content marketing;Social media marketing", 4, 48000, "month", "within_1_month", "hybrid", "English, Tamil", "full_time,part_time", "I plan and run campaigns for D2C brands and report on what actually moved revenue.", ["MBA Marketing", "Loyola Chennai (sample)", "Marketing", 2021]],
  ["gurpreet", "Gurpreet Kaur", "Primary teacher · English & maths", "Chandigarh", "Chandigarh", "School Teacher", "School teaching;Primary teaching;English tutoring;Mathematics tutoring;Hindi", 5, 32000, "month", "within_1_month", "onsite", "Punjabi, Hindi, English", "full_time,part_time", "Warm, structured teacher who makes fundamentals fun for young learners.", ["B.Ed", "Panjab University (sample)", "Education", 2019]],
  ["joseph", "Joseph Mathew", "Staff nurse · patient care", "Kottayam", "Kerala", "Registered Nurse", "Registered nursing;Patient care;First aid;Elderly care;Malayalam", 4, 27000, "month", "within_2_weeks", "onsite", "Malayalam, English", "full_time", "Dependable ward and ICU nurse. Registration details available for manual verification.", ["B.Sc Nursing", "CMC (sample)", "Nursing", 2020]],
  ["mohan", "Mohan Lal", "Electrician · homes & shops", "Patna", "Bihar", "Electrician", "Electrician;Electrical installation;Maintenance engineering", 6, 850, "day", "immediate", "onsite", "Hindi, Bhojpuri", "daily_wage,contract", "Wiring, fittings and fault-finding for homes and small shops. Own tools.", ["ITI Electrician", "ITI Patna (sample)", "Electrical", 2017]],
  ["rukmini", "Rukmini Bai", "Nanny · infants & toddlers", "Mumbai", "Maharashtra", "Nanny", "Nanny services;Childcare;Babysitting;First aid;Hindi", 8, 19000, "month", "immediate", "onsite", "Hindi, Marathi", "full_time", "Eight years caring for infants and toddlers. Calm, safe and great with routines.", ["Class 10 (practical experience emphasised)", "State Board (sample)", "General", 2012]],
  ["anwar", "Anwar Sheikh", "Chef · Awadhi & catering", "Lucknow", "Uttar Pradesh", "Chef", "Professional chef;Cooking;Catering;Food safety;Baking", 8, 38000, "month", "within_2_weeks", "onsite", "Hindi, Urdu, English", "full_time,contract", "Awadhi specialist who runs clean kitchens and big catering days.", ["Diploma in Culinary Arts", "IHM Lucknow (sample)", "Culinary", 2016]],
  ["shreya", "Shreya Ghosh", "Customer support · chat & email", "Kolkata", "West Bengal", "Customer Support Executive", "Customer support;Chat support;Email support;Complaint resolution;English", 3, 24000, "month", "immediate", "any", "Bengali, English, Hindi", "full_time,part_time", "Clear, patient writer who turns upset customers into repeat ones.", ["B.A. English", "Calcutta University (sample)", "English", 2022]],
  ["nitin", "Nitin Agarwal", "Civil engineer · site & estimation", "Indore", "Madhya Pradesh", "Civil Engineer", "Civil engineering;AutoCAD;Site supervision;Quantity surveying", 5, 50000, "month", "within_1_month", "onsite", "Hindi, English", "full_time,contract", "Handled residential and commercial sites with a focus on quantities and timelines.", ["B.Tech Civil", "IET DAVV (sample)", "Civil Engineering", 2020]],
  ["tanya", "Tanya Malhotra", "Content writer · SEO & brand copy", "Gurugram", "Haryana", "Content Writer", "Content writing;Blog writing;Copywriting;SEO;Proofreading", 3, 32000, "month", "immediate", "remote", "English, Hindi", "freelance,full_time", "I write search-friendly blogs and sharp landing-page copy that sounds human.", ["B.A. Journalism", "Delhi University (sample)", "Journalism", 2022]],
  ["bablu", "Bablu Yadav", "Delivery rider · own bike", "Patna", "Bihar", "Delivery Partner", "Delivery driving;Two-wheeler delivery;Driving", 3, 650, "day", "immediate", "onsite", "Hindi, Bhojpuri", "daily_wage,part_time", "Knows the city, valid licence, on time every time.", ["Class 12 (practical experience emphasised)", "State Board (sample)", "General", 2019]],
  ["zoya", "Zoya Ansari", "Makeup artist · bridal & party", "New Delhi", "Delhi", "Makeup Artist", "Makeup artistry;Bridal makeup;Hair styling;Beautician services", 5, 9000, "project", "within_2_weeks", "onsite", "Hindi, English, Urdu", "freelance,temporary", "Soft-glam and bridal looks that last through the whole function.", ["Certificate in Professional Makeup", "Lakmé Academy (sample)", "Beauty", 2020]],
  ["ganesh", "Ganesh Naik", "Welder · structural & gates", "Pune", "Maharashtra", "Welder", "Welding;Welder;Fabrication;Steel fabrication", 7, 1000, "day", "immediate", "onsite", "Marathi, Hindi", "daily_wage,contract", "Seven years of structural, gate and shed fabrication. Reads drawings.", ["ITI Welder", "ITI Pune (sample)", "Welding", 2016]],
  ["harini", "Harini Venkat", "Accountant · Tally & GST", "Bengaluru", "Karnataka", "Accountant", "Accounting;Tally;GST accounting;Bookkeeping;Excel;Taxation", 6, 42000, "month", "within_1_month", "hybrid", "English, Kannada, Tamil", "full_time,part_time", "I keep SME books tidy and GST returns filed on time.", ["B.Com", "Christ University (sample)", "Commerce", 2019]],
  ["siddharth", "Siddharth Jain", "Data analyst · SQL & Power BI", "Ahmedabad", "Gujarat", "Data Analyst", "Data analytics;Python;SQL;Power BI;Excel", 3, 60000, "month", "within_2_weeks", "hybrid", "English, Gujarati, Hindi", "full_time,contract", "Dashboards and clean data models that decision-makers actually open.", ["B.Sc IT", "Gujarat University (sample)", "Information Technology", 2022]],
  ["fatima", "Fatima Begum", "Caregiver · seniors at home", "Hyderabad", "Telangana", "Caregiver", "Caregiving;Elderly care;Home assistance;Housekeeping", 6, 17000, "month", "immediate", "onsite", "Urdu, Hindi, Telugu", "full_time,part_time", "Gentle, punctual caregiver for seniors: meals, medication reminders and mobility help.", ["Class 10 (practical experience emphasised)", "State Board (sample)", "General", 2014]],
  ["aditi", "Aditi Kulkarni", "UI/UX designer · apps & dashboards", "Pune", "Maharashtra", "UI/UX Designer", "UI design;UX design;Figma;Web design", 3, 62000, "month", "within_2_weeks", "remote", "English, Marathi, Hindi", "full_time,contract", "I turn messy flows into simple screens, tested with real users.", ["B.Des", "MIT Institute of Design (sample)", "Design", 2022]],
  ["rohit", "Rohit Chauhan", "Hotel front desk executive", "Shimla", "Himachal Pradesh", "Hotel Front Desk Executive", "Front desk operations;Reception;Hotel management;Customer support;English;Hindi", 4, 25000, "month", "within_1_month", "onsite", "Hindi, English", "full_time", "Guest-first communicator experienced with PMS and OTA bookings.", ["Diploma in Hotel Management", "IHM Shimla (sample)", "Hospitality", 2020]],
  ["lavanya", "Lavanya Reddy", "Photographer · weddings & products", "Vijayawada", "Andhra Pradesh", "Photographer", "Photography;Videography;Photo editing;Video editing", 5, 14000, "project", "immediate", "onsite", "Telugu, English, Hindi", "freelance,temporary", "Candid wedding and clean product photography with quick turnaround.", ["Diploma in Photography", "Sri Venkateswara Univ. (sample)", "Photography", 2019]],
];

// slug, person, designation, company, industry, city, state, size, about, individual, website
type R = [string, string, string, string, string, string, string, string, string, boolean, string | null];
const RECRUITERS: R[] = [
  ["pixelpine", "Ishaan Mehra", "Creative Director", "Pixel & Pine Studio", "Marketing & Advertising", "Bengaluru", "Karnataka", "11-50", "Boutique creative studio for brands, social campaigns and product launches.", false, "https://pixelpine.example"],
  ["cloudkart", "Pallavi Joshi", "Head of Talent", "CloudKart Technologies", "Information Technology", "Noida", "Uttar Pradesh", "51-200", "E-commerce infrastructure platform serving 2,000+ small sellers.", false, "https://cloudkart.example"],
  ["greenleaf", "Rajesh Khanna", "Owner", "Green Leaf Restaurants", "Hospitality & Food", "Jaipur", "Rajasthan", "11-50", "Three family restaurants known for thalis and a busy catering arm.", false, "https://greenleaf.example"],
  ["lifeline", "Dr. Ayesha Khan", "Clinic Director", "LifeLine Clinic", "Healthcare", "Hyderabad", "Telangana", "11-50", "Multi-speciality clinic with a growing home-care service.", false, "https://lifelineclinic.example"],
  ["sharma", "Vandana Sharma", "Parent (individual client)", "Sharma Household", "Individual / Household", "Mumbai", "Maharashtra", "1", "Working family looking for trusted help at home.", true, null],
  ["eduspark", "Arvind Kumar", "Centre Head", "EduSpark Academy", "Education", "Chennai", "Tamil Nadu", "11-50", "Coaching centre for school and foundation courses.", false, "https://eduspark.example"],
];

// recruiter slug, title, type, occupation, required skills, preferred skills, minExp, min, max, unit, negotiable, mode, city, state, joinDays, deadlineDays, urgent, description, education
const JOBS: any[] = [
  ["pixelpine", "Brand Designer (campaign work)", "contract", "Graphic Designer", "Graphic design;Adobe Illustrator;Brand identity", "Canva;Logo design", 2, 45000, 65000, "month", 1, "hybrid", "Bengaluru", "Karnataka", 14, 20, 0, "Design identities and campaign assets for 6 active clients. You'll work directly with the creative director.", "Portfolio-based"],
  ["pixelpine", "Wedding & Event Photographer", "freelance", "Photographer", "Photography;Photo editing", "Videography", 2, 12000, 20000, "project", 1, "onsite", "Bengaluru", "Karnataka", 7, 15, 1, "Cover weddings and brand events across Bengaluru with a lead photographer. Edited gallery within 5 days.", "Portfolio-based"],
  ["cloudkart", "Backend Engineer (Node.js)", "full_time", "Full-stack Developer", "Node.js;TypeScript;PostgreSQL", "React;API development", 3, 80000, 120000, "month", 0, "hybrid", "Noida", "Uttar Pradesh", 30, 25, 0, "Own order and inventory services for a seller platform handling thousands of orders a day.", "B.Tech or equivalent skills"],
  ["cloudkart", "Customer Support Executive (Chat)", "full_time", "Customer Support Executive", "Customer support;Chat support", "Email support;Complaint resolution;English", 1, 20000, 28000, "month", 0, "remote", "Noida", "Uttar Pradesh", 10, 15, 1, "Handle seller chats during morning and evening shifts. Clear English and Hindi writing a must.", "Graduate preferred"],
  ["cloudkart", "Product Designer (Figma)", "full_time", "UI/UX Designer", "UI design;UX design;Figma", "Web design", 2, 65000, 90000, "month", 0, "remote", "Noida", "Uttar Pradesh", 21, 25, 0, "Design seller dashboards and onboarding flows and keep our design system tidy.", "Portfolio-based"],
  ["greenleaf", "Head Cook – Catering Kitchen", "full_time", "Chef", "Professional chef;Cooking;Catering", "Food safety;Baking", 5, 35000, 50000, "month", 1, "onsite", "Jaipur", "Rajasthan", 14, 20, 1, "Lead the catering kitchen for weddings and corporate events. Menu planning and cost control expected.", "Culinary diploma preferred"],
  ["greenleaf", "Delivery Riders (lunch rush)", "part_time", "Delivery Partner", "Delivery driving;Two-wheeler delivery", "Driving", 0, 500, 700, "day", 0, "onsite", "Jaipur", "Rajasthan", 3, 10, 1, "Deliver thali orders across Jaipur during the lunch rush. Own two-wheeler, fuel allowance paid.", "Valid licence required"],
  ["lifeline", "Staff Nurse – Home Care", "full_time", "Registered Nurse", "Registered nursing;Patient care", "Elderly care;First aid", 2, 25000, 34000, "month", 0, "onsite", "Hyderabad", "Telangana", 15, 20, 1, "Provide skilled nursing to home-care patients. Valid nursing council registration required.", "B.Sc Nursing / GNM"],
  ["lifeline", "Elderly Caregiver (day shift)", "full_time", "Caregiver", "Caregiving;Elderly care", "Home assistance;First aid", 2, 15000, 20000, "month", 1, "onsite", "Hyderabad", "Telangana", 7, 15, 0, "Assist elderly patients at home with meals, mobility and medication reminders.", "Training preferred"],
  ["sharma", "Nanny for two children", "full_time", "Nanny", "Nanny services;Childcare", "First aid;Babysitting", 3, 18000, 24000, "month", 0, "onsite", "Mumbai", "Maharashtra", 10, 15, 0, "Care for two children (3 and 6) on weekdays, 9am–6pm. References appreciated.", "Practical experience"],
  ["eduspark", "Maths Teacher (classes 6–10)", "part_time", "School Teacher", "Mathematics tutoring;School teaching", "English tutoring", 2, 22000, 32000, "month", 1, "onsite", "Chennai", "Tamil Nadu", 20, 25, 0, "Teach evening batches for classes 6–10 with weekly tests and parent updates.", "B.Sc/B.Ed preferred"],
  ["eduspark", "Content Writer – Study Material", "freelance", "Content Writer", "Content writing;Proofreading", "Blog writing;SEO", 2, 20000, 30000, "month", 1, "remote", "Chennai", "Tamil Nadu", 10, 20, 0, "Write and edit clear study notes and question banks for school subjects.", "Graduate; subject knowledge"],
];

async function main() {
  await ready();
  const hash = bcrypt.hashSync(PASSWORD, 8);
  const skillBy = async (n: string) => { const t = n.trim().toLowerCase(); const r = await q.get("SELECT id FROM skills WHERE name=?", t) || await q.get("SELECT skill_id id FROM skill_aliases WHERE alias=?", t); if (!r) console.warn("  ! skill not in taxonomy, skipped:", n); return r?.id as number | undefined; };
  const occBy = async (n: string) => (await q.get("SELECT id FROM occupations WHERE name=?", n))?.id ?? null;
  let nt = 0, nr = 0, nj = 0;

  for (const [i, t] of TALENTS.entries()) {
    const [slug, name, headline, city, state, occ, skills, years, amount, unit, avail, mode, langs, types, about, edu] = t;
    const email = `${slug}@demo.pickme.app`;
    if (await q.get("SELECT 1 FROM users WHERE email=?", email)) continue;
    const uid = (await q.run("INSERT INTO users(email,password_hash,name,phone,email_verified,is_demo,onboarded_talent,created_at) VALUES (?,?,?,?,1,1,1,?)", email, hash, name, `+91 98100 ${String(20000 + i * 137).slice(0, 5)}`, ago(40 - i))).lastInsertRowid;
    await q.run("INSERT INTO user_roles(user_id,role) VALUES (?, 'talent')", uid);
    await q.run("INSERT INTO job_seeker_profiles(user_id,headline,about,city,state,preferred_locations,years_experience,languages,employment_types,expected_amount,expected_unit,availability,work_mode,occupation_id,profile_views) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
      uid, headline, about, city, state, city, years, langs, types, amount, unit, avail, mode, await occBy(occ), 5 + ((i * 11) % 35));
    for (const s of skills.split(";")) { const id = await skillBy(s); if (id) await q.run("INSERT OR IGNORE INTO user_skills VALUES (?,?)", uid, id); }
    await q.run("INSERT INTO experience(user_id,title,employer,start_year,end_year) VALUES (?,?,?,?,?)", uid, occ, "Previous employer (sample)", 2026 - Math.max(1, Math.round(years)), 2026);
    await q.run("INSERT INTO education(user_id,qualification,institution,field,year) VALUES (?,?,?,?,?)", uid, edu[0], edu[1], edu[2], edu[3]);
    await q.run("INSERT INTO portfolios(user_id) VALUES (?)", uid);
    nt++;
  }

  const recIds: Record<string, number> = {}, compIds: Record<string, number> = {};
  for (const [i, r] of RECRUITERS.entries()) {
    const [slug, person, designation, company, industry, city, state, size, about, individual, web] = r;
    const email = `${slug}@demo.pickme.app`;
    const existing = await q.get("SELECT id FROM users WHERE email=?", email);
    let uid: number;
    if (existing) uid = existing.id; else {
      uid = (await q.run("INSERT INTO users(email,password_hash,name,phone,email_verified,is_demo,onboarded_recruiter,created_at) VALUES (?,?,?,?,1,1,1,?)", email, hash, person, `+91 99100 0${String(i + 20).padStart(4, "0")}`, ago(45 - i * 2))).lastInsertRowid;
      await q.run("INSERT INTO user_roles(user_id,role) VALUES (?, 'recruiter')", uid);
      const cid = (await q.run("INSERT INTO companies(owner_id,name,industry,description,location,website,contact_email,size,is_individual) VALUES (?,?,?,?,?,?,?,?,?)", uid, company, industry, about, `${city}, ${state}`, web, email, size, individual ? 1 : 0)).lastInsertRowid;
      await q.run("INSERT INTO recruiter_profiles(user_id,company_id,designation) VALUES (?,?,?)", uid, cid, designation);
      nr++;
    }
    recIds[slug] = uid;
    compIds[slug] = (await q.get("SELECT company_id c FROM recruiter_profiles WHERE user_id=?", uid))?.c;
  }

  for (const [i, j] of JOBS.entries()) {
    const [rs, title, type, occ, req, pref, minExp, bmin, bmax, unit, neg, mode, city, state, joinDays, dlDays, urgent, desc, edu] = j;
    if (await q.get("SELECT 1 FROM job_listings WHERE recruiter_id=? AND title=?", recIds[rs], title)) continue;
    const industry = RECRUITERS.find((r) => r[0] === rs)![4];
    const jid = (await q.run(`INSERT INTO job_listings(recruiter_id,company_id,title,description,employment_type,industry,category_id,occupation_id,occupation_text,min_experience,education_req,budget_min,budget_max,pay_unit,negotiable,work_mode,city,state,joining_date,deadline,urgent,status,is_demo,created_at,languages)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?, 'active',1,?,?)`,
      recIds[rs], compIds[rs], title, desc, type, industry, (await q.get("SELECT category_id c FROM occupations WHERE name=?", occ))?.c ?? null, await occBy(occ), occ, minExp, edu, bmin, bmax, unit, neg, mode, city, state, dayStr(joinDays), dayStr(dlDays), urgent, ago(i % 7), "English, Hindi")).lastInsertRowid;
    for (const s of req.split(";")) { const id = await skillBy(s); if (id) await q.run("INSERT OR IGNORE INTO job_required_skills VALUES (?,?,?,0)", jid, id, "required"); }
    for (const s of (pref || "").split(";").filter(Boolean)) { const id = await skillBy(s); if (id) await q.run("INSERT OR IGNORE INTO job_required_skills VALUES (?,?,?,0)", jid, id, "preferred"); }
    nj++;
  }

  const c = async (t: string) => (await q.get<{ c: number }>(`SELECT COUNT(*) c FROM ${t}`))!.c;
  console.log(`Added ${nt} freelancers, ${nr} recruiters, ${nj} jobs.`, { users: await c("users"), jobs: await c("job_listings") });
  await closeDb();
}
main().catch((e) => { console.error(e); process.exit(1); });
