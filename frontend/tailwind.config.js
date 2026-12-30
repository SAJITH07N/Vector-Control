/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        graphite: "#0f1115",
        panel: "#171920",
        border: "#232534",
      },
    },
  },
  plugins: [],
};
