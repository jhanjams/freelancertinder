export const LINKEDIN_RE = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/(in|company)\/[\w\-%.]+\/?$/i;
export const linkedinSearchUrl = (name: string, extra = "") => `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent((name + " " + extra).trim())}`;
export const linkedinShareUrl = (url: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
export const appBase = (req?: { headers: Headers }) => process.env.APP_URL || (req ? `${req.headers.get("x-forwarded-proto") || "http"}://${req.headers.get("host")}` : "http://localhost:3000");
