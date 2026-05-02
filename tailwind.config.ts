import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bone: "#F4F1EA",
        "bone-secondary": "#EBE6DB",
        ink: "#1A1612",
        "ink-secondary": "#6B6258",
        oxblood: "#7A1F1F",
        treatment: {
          applied: "#6B6258",
          extended: "#2C4A6E",
          narrowed: "#8B6F4E",
          distinguished: "#5C4A6E",
          reframed: "#7A1F1F",
          abrogated: "#7A1F1F",
          overruled: "#7A1F1F",
        },
      },
      fontFamily: {
        serif: ["var(--font-source-serif)", "Georgia", "serif"],
        mono: ["var(--font-jetbrains-mono)", "Courier New", "monospace"],
        sans: ["var(--font-inter)", "system-ui", "sans-serif"],
      },
      fontSize: {
        "7xl": ["64px", { lineHeight: "1.05" }],
        "5xl": ["48px", { lineHeight: "1.1" }],
        "4xl": ["36px", { lineHeight: "1.15" }],
        "3xl": ["32px", { lineHeight: "1.15" }],
        "2xl": ["28px", { lineHeight: "1.2" }],
        xl: ["22px", { lineHeight: "1.3" }],
        lg: ["18px", { lineHeight: "1.55" }],
        base: ["16px", { lineHeight: "1.55" }],
        sm: ["14px", { lineHeight: "1.6" }],
        xs: ["12px", { lineHeight: "1.5" }],
      },
      letterSpacing: {
        tracked: "0.05em",
      },
      maxWidth: {
        prose: "52ch",
        line: "560px",
      },
    },
  },
  plugins: [],
};

export default config;
