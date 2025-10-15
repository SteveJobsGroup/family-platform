/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontSize: {
        'elderly-base': '20px',
        'elderly-lg': '24px',
        'elderly-xl': '32px',
        'elderly-2xl': '40px',
      },
    },
  },
  plugins: [],
}
