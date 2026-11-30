import type { Config } from "tailwindcss";
const config: Config = {
  darkMode: "class",
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: { DEFAULT: "#1C3336", deep: "#254447", elevated: "#2F5457", night: "#0F1D1F" },
        cream: { DEFAULT: "#FBF6EA" },
        gold: { DEFAULT: "#3CC1B7", dark: "#1F8F88" },
        soft: "#F1F2F4",
        muted: "#7A8A86",
        bg: "rgb(var(--bg) / <alpha-value>)",
        surface: "rgb(var(--surface) / <alpha-value>)",
        elevated: "rgb(var(--elevated) / <alpha-value>)",
        ink: "rgb(var(--ink) / <alpha-value>)",
        line: "rgb(var(--line) / <alpha-value>)",
        sub: "rgb(var(--sub) / <alpha-value>)",
      },
      fontFamily: { display: ["var(--font-display)", "Georgia", "serif"], sans: ["var(--font-jakarta)", "system-ui", "sans-serif"] },
      boxShadow: { card: "0 1px 2px rgba(31,143,136,.08), 0 10px 28px -10px rgba(31,143,136,.25)", lift: "0 20px 50px -12px rgba(28,51,54,.35)" },
      borderRadius: { "2xl": "1.25rem", "3xl": "1.75rem" },
    },
  },
  plugins: [],
};
export default config;
