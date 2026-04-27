import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        cream: {
          50: "#fdfcfa",
          100: "#faf8f4",
          200: "#f5f0e8",
          300: "#ebe3d5",
          400: "#e0d4c0",
          500: "#d4c4a8",
          600: "#c9b491",
          700: "#b59d73",
          800: "#9a8259",
          900: "#7d6a49",
        },
        gold: {
          50: "#fdf9ef",
          100: "#faf0d5",
          200: "#f4dfaa",
          300: "#edc974",
          400: "#e5b347",
          500: "#c9a962",
          600: "#a68b4b",
          700: "#8a6d3a",
          800: "#725834",
          900: "#5f492e",
        },
        warm: {
          50: "#faf8f5",
          100: "#f5f0e8",
          200: "#e8e0d0",
          300: "#d8ccb8",
          400: "#c4b49a",
          500: "#ac9a7c",
          600: "#9a8564",
          700: "#806d52",
          800: "#6a5a46",
          900: "#584a3c",
          950: "#3d3528",
        },
        accent: {
          DEFAULT: "#8b7355",
          light: "#a68b6b",
          dark: "#6b5740",
        },
      },
      fontFamily: {
        display: ["Playfair Display", "Georgia", "serif"],
        body: ["DM Sans", "system-ui", "sans-serif"],
      },
      borderRadius: {
        "2xl": "1rem",
        "3xl": "1.5rem",
        "4xl": "2rem",
      },
      boxShadow: {
        warm: "0 4px 20px rgba(139, 115, 85, 0.12)",
        "warm-lg": "0 8px 32px rgba(139, 115, 85, 0.15)",
        "warm-xl": "0 12px 48px rgba(139, 115, 85, 0.18)",
        card: "0 2px 12px rgba(139, 115, 85, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
