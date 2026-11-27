/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"DM Sans"', '"Inter"', "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        plum: {
          DEFAULT: "#4B315E",
          hover: "#3E284E",
          light: "#F0EAF3",
        },
        ivory: "#F4F0E8",
        lavender: "#E9E1EF",
        sage: {
          DEFAULT: "#899B83",
          light: "#E5EBE1",
          dark: "#42543D",
        },
        warmwhite: "#FFFEFC",
        charcoal: "#34313A",
        mutedgrey: "#817C83",
        softborder: "#E5DED5",
        terracotta: {
          DEFAULT: "#B97862",
          light: "#F8ECE8",
          dark: "#8C4F3B",
        },
      },
    },
  },
  plugins: [],
};
