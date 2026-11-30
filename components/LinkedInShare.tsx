"use client";
import { Check, Copy, Linkedin } from "lucide-react";
import { useState } from "react";
import { Button, useToast } from "@/components/ui";
import { linkedinShareUrl } from "@/lib/linkedin";

/** Opens LinkedIn's share dialog for a public PICK ME page, and offers the post text to copy. */
export function LinkedInShare({ path, text, label = "Share on LinkedIn", size = "sm" }: { path: string; text: string; label?: string; size?: "sm" | "md" }) {
  const toast = useToast(); const [copied, setCopied] = useState(false);
  const url = typeof window !== "undefined" ? window.location.origin + path : path; const local = /localhost|127\.0\.0\.1/.test(url);
  const copy = async () => { try { await navigator.clipboard.writeText(`${text}\n${url}`); setCopied(true); setTimeout(() => setCopied(false), 2000); toast("Post text copied — paste it into LinkedIn."); } catch { toast("Couldn't copy automatically.", "error"); } };
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button size={size} variant="outline" icon={<Linkedin className="h-4 w-4" />} onClick={() => { if (local) toast("Heads up: LinkedIn can't preview localhost links. Deploy PICK ME to a public address for the preview.", "info"); window.open(linkedinShareUrl(url), "_blank", "noopener,width=720,height=640"); }}>{label}</Button>
      <Button size={size} variant="ghost" icon={copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />} onClick={copy}>Copy post text</Button>
    </span>
  );
}
