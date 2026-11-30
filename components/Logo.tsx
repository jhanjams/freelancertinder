import Link from "next/link";
export function LogoMark({ size = 36 }: { size?: number }) {
  return <span aria-hidden className="font-display italic text-ink" style={{ fontSize: size * 0.8 }}>Pick Me</span>;
}
export function Logo({ href = "/", light = false }: { href?: string; light?: boolean }) {
  return (
    <Link href={href} className="flex items-baseline gap-1.5" aria-label="Pick Me home">
      <span className={`whitespace-nowrap font-display text-[26px] font-semibold italic leading-none tracking-tight ${light ? "text-cream" : "text-ink"}`}>Pick Me</span>
      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-gold" />
    </Link>
  );
}
