import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#193c83", 50: "#eef3fb", 100: "#dbe6f6", 600: "#193c83", 700: "#132f68" },
        gold: { DEFAULT: "#c9a44c", soft: "#f6efdc" },
        ink: { DEFAULT: "#111827", muted: "#64748b" },
        line: "#e2e8f0",
        sidebar: "#f8fafc",
      },
      fontFamily: {
        sans: ["var(--font-be-vietnam)", "var(--font-inter)", "system-ui", "sans-serif"],
      },
      fontSize: { "2xs": ["11px", "16px"], xs: ["12px", "18px"], sm: ["13px", "20px"], title: ["20px", "28px"] },
      keyframes: {
        beam: { "0%": { offsetDistance: "0%" }, "100%": { offsetDistance: "100%" } },
        "beam-x": { "0%": { transform: "translateX(-100%)" }, "100%": { transform: "translateX(300%)" } },
      },
      animation: { beam: "beam 6s linear infinite", "beam-x": "beam-x 2.4s linear infinite" },
    },
  },
  plugins: [],
};
export default config;
