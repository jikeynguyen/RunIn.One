import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: "#193c83",
          50: "#eff5ff",
          100: "#dfebff",
          200: "#bfd3f6",
          300: "#92b3ee",
          400: "#5482dd",
          500: "#2155c4",
          600: "#193c83",
          700: "#14316b",
          800: "#132e5a",
          900: "#142b50",
          950: "#0d1c36",
        },
        gold: { DEFAULT: "#c9a44c", soft: "#fff5dc", deep: "#a64c04" },
        ink: { DEFAULT: "#1a2b46", strong: "#142b50", muted: "#54667f", subtle: "#6d7d94" },
        surface: { DEFAULT: "#ffffff", page: "#f7f9fc", subtle: "#f0f4fa", hover: "#e9eff9" },
        line: { DEFAULT: "#dfe5ef", strong: "#cbd8ea", subtle: "#edf1f7" },
        sidebar: "#f5f7fc",
      },
      fontFamily: {
        sans: ["var(--font-be-vietnam)", "var(--font-inter)", "system-ui", "sans-serif"],
      },
      fontSize: {
        "2xs": ["11px", { lineHeight: "15px" }],
        xs: ["12px", { lineHeight: "17px" }],
        sm: ["13px", { lineHeight: "20px", letterSpacing: "-0.006em" }],
        base: ["14px", { lineHeight: "22px", letterSpacing: "-0.008em" }],
        title: ["21px", { lineHeight: "28px", letterSpacing: "-0.025em" }],
        display: ["28px", { lineHeight: "36px", letterSpacing: "-0.032em" }],
      },
      boxShadow: {
        "2xs": "0 1px 2px rgba(22, 32, 59, 0.04)",
        xs: "0 1px 2px rgba(22, 32, 59, 0.06)",
        card: "0 1px 2px rgba(22, 32, 59, 0.04), 0 5px 15px rgba(33, 40, 61, 0.03)",
        "card-hover": "0 10px 28px -12px rgba(25, 60, 131, 0.14), 0 2px 6px rgba(22, 32, 59, 0.04)",
        composer: "0 2px 5px rgba(21, 22, 35, 0.04), 0 8px 26px rgba(25, 60, 131, 0.07)",
        "composer-focus": "0 0 0 3px rgba(33, 85, 196, 0.12), 0 8px 28px rgba(25, 60, 131, 0.09)",
        popover: "0 10px 36px rgba(20, 43, 80, 0.14), 0 2px 6px rgba(20, 43, 80, 0.05)",
        "nav-active": "inset 3px 0 0 #2155c4",
      },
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
