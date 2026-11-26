import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#07070c",
        neon: {
          pink: "#ff2bd6",
          cyan: "#2ff6ff",
          lime: "#c8ff3d",
        },
      },
      boxShadow: {
        glow: "0 0 40px rgba(255, 43, 214, 0.25)",
        cyan: "0 0 28px rgba(47, 246, 255, 0.22)",
      },
      fontFamily: {
        sans: ["var(--font-plus-jakarta)", "ui-sans-serif", "system-ui"],
      },
    },
  },
  plugins: [],
};

export default config;
