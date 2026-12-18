/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      colors: {
        agri: {
          50: '#f1f8f2',
          100: '#dff2e1',
          200: '#bfe4c4',
          300: '#8fd099',
          400: '#5ab468',
          500: '#2e7d32',
          600: '#236627',
          700: '#1b511f',
          800: '#16411a',
          900: '#123615',
          950: '#081d0a',
        },
        earth: {
          50: '#fefce8',
          100: '#fef9c3',
          200: '#fef08a',
          400: '#facc15',
          500: '#eab308',
          600: '#ca8a04',
          700: '#a16207',
        },
        cream: '#fcfbf6',
      }
    },
  },
  plugins: [],
}
