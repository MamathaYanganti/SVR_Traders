import type { Config } from "tailwindcss";

export default {
  content: ["./app/**/*.{js,ts,jsx,tsx}", "./components/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: { rice: { 50: "#faf8f2", 100: "#efe8d8", 200: "#e2d7c1", 500: "#737a46", 600: "#5d6334", 700: "#4b512b", 900: "#2f3028" } },
    },
  },
  plugins: [],
} satisfies Config;
