/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        surface: {
          0: "#1a1a2e",
          1: "#16213e",
          2: "#0f3460",
          3: "#1a1a3e",
        },
        accent: {
          DEFAULT: "#7c3aed",
          hover: "#6d28d9",
          subtle: "#7c3aed20",
        },
        border: {
          DEFAULT: "#ffffff15",
          hover: "#ffffff25",
        },
      },
      fontFamily: {
        sans: [
          "-apple-system",
          "BlinkMacSystemFont",
          "SF Pro Display",
          "Inter",
          "sans-serif",
        ],
        mono: ["SF Mono", "JetBrains Mono", "Fira Code", "monospace"],
      },
    },
  },
  plugins: [],
};
