import { q } from "@/lib/db";
import { route } from "@/lib/http";
import { requireUser } from "@/lib/auth";
import { jobCards } from "@/lib/services";
import { scorePairs } from "@/lib/match-data";

const ANY = "= ANY(?::int[])";
export const GET = route(async (req) => {
  const u = await requireUser(); const side = req.nextUrl.searchParams.get("side") === "recruiter" ? "recruiter" : "talent";
  const rows = await q.all(`SELECT m.* FROM matches m WHERE ${side === "talent" ? "m.talent_id" : "m.recruiter_id"}=? ORDER BY m.created_at DESC`, u.id);
  if (!rows.length) return { matches: [] };
  const jids = [...new Set(rows.map((m) => m.job_id))], tids = [...new Set(rows.map((m) => m.talent_id))];
  const uids = [...new Set(rows.flatMap((m) => [m.talent_id, m.recruiter_id]))];
  const jobRows = await q.all(`SELECT * FROM job_listings WHERE id ${ANY}`, jids);
  const JM = new Map(jobRows.map((j) => [j.id, j]));
  const [people, comps, convs, props, emps, cards, scores] = await Promise.all([
    q.all(`SELECT u.id,u.name,u.avatar_url,p.headline,p.city FROM users u LEFT JOIN job_seeker_profiles p ON p.user_id=u.id WHERE u.id ${ANY}`, uids),
    q.all(`SELECT id,name,logo_url FROM companies WHERE id ${ANY}`, [...new Set(jobRows.map((j) => j.company_id).filter(Boolean))]),
    q.all(`SELECT id,job_id,talent_id FROM conversations WHERE job_id ${ANY} AND talent_id ${ANY}`, jids, tids),
    q.all(`SELECT status,job_id,talent_id FROM proposals WHERE job_id ${ANY} AND talent_id ${ANY}`, jids, tids),
    q.all(`SELECT id,status,job_id,talent_id FROM employment_records WHERE job_id ${ANY} AND talent_id ${ANY}`, jids, tids),
    jobCards(jobRows),
    scorePairs(rows.map((m) => ({ talentId: m.talent_id, job: JM.get(m.job_id) }))),
  ]);
  const PE = new Map(people.map((x) => [x.id, x])), CO = new Map(comps.map((c) => [c.id, { name: c.name, logo_url: c.logo_url }])), CD = new Map(cards.map((c) => [c.id, c]));
  const key = (m: any) => `${m.job_id}:${m.talent_id}`;
  const CV = new Map(convs.map((c) => [key(c), c.id])), PS = new Map(props.map((x) => [key(x), x.status])), EM = new Map(emps.map((e) => [key(e), { id: e.id, status: e.status }]));
  return { matches: rows.map((m, i) => {
    const j = JM.get(m.job_id);
    return { id: m.id, createdAt: m.created_at, score: scores[i]?.overall ?? m.score, job: j ? CD.get(j.id) : null, talent: PE.get(m.talent_id), company: j ? CO.get(j.company_id) ?? null : null, other: PE.get(side === "talent" ? m.recruiter_id : m.talent_id),
      conversationId: CV.get(key(m)), proposalStatus: PS.get(key(m)), employment: EM.get(key(m)) || null, jobId: m.job_id, talentId: m.talent_id };
  }) };
});
