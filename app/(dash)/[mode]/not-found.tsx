import Link from "next/link";
export default function NotFound() { return <div className="py-24 text-center"><h1 className="text-3xl font-extrabold">Page not found</h1><p className="mt-2 text-sub">That page doesn't exist for this role.</p><Link href="/" className="mt-6 inline-block font-bold underline">Go home</Link></div>; }
