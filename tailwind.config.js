/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: "#07090F",
        cardbg: "#0E131F",
        gold: "#F5C451",
      },
    },
  },
  plugins: [],
};
