import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Playfair_Display } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/ui";

const font = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta", display: "swap" });
const display = Playfair_Display({ subsets: ["latin"], variable: "--font-display", style: ["normal", "italic"], weight: ["500", "600", "700"], display: "swap" });
export const metadata: Metadata = { title: "PICK ME — Talent meets opportunity", description: "Swipe. Match. Work. An AI-powered talent discovery and employment marketplace for India.", icons: { icon: "/favicon.svg" } };
export const viewport: Viewport = { themeColor: "#1C3336", width: "device-width", initialScale: 1 };

const themeScript = `try{var t=localStorage.getItem('pm_theme');if(t==='dark')document.documentElement.classList.add('dark')}catch(e){}`;
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${font.variable} ${display.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body><ToastProvider>{children}</ToastProvider></body>
    </html>
  );
}
