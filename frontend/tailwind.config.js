/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        navy: {
          950: "#0B1F33",
          900: "#12304A",
        },
        teal: {
          700: "#147D76",
          100: "#DCEFEB",
        },
        amber: {
          600: "#D49A32",
        },
        canvas: "#F7F9FC",
      },
    },
  },
  plugins: [],
};
