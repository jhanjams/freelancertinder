import { Logo } from "@/components/Logo";
export const metadata = { title: "Contact · PICK ME" };
export default function Contact() {
  return <div className="container-x max-w-3xl py-12"><Logo /><h1 className="mt-10 text-4xl font-extrabold">Contact</h1><p className="mt-3 text-sub">PICK ME is running in local demo mode. In production, set your support email here. For reports about a user or a listing, use the Report button on any profile, job card or conversation — admins review every report.</p><p className="mt-6 rounded-xl border border-dashed border-gold p-4 text-sm">Demo contact: <b>support@pickme.example</b> (placeholder address).</p></div>;
}
