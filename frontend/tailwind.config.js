/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cricket: {
          dark: '#0B0D0F',
          pitch: '#13161A',
          grass: '#37C673',
          turf: '#163826',
          gold: '#FCEA77',
          goldDark: '#D4B93F',
          card: '#13161A',
          border: '#252A31',
        }
      },
    },
  },
  plugins: [],
}
