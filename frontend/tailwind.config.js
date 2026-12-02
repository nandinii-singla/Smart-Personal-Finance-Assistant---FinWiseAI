/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#11223e",
        navy: "#122747",
        mint: "#21a67a",
        canvas: "#f5f8fc",
      },
      boxShadow: {
        card: "0 10px 32px rgba(17, 34, 62, 0.06)",
      },
    },
  },
  plugins: [],
};
