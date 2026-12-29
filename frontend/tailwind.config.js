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
          dark: '#0A1419',
          pitch: '#111F24',
          surface: '#192A30',
          strong: '#20343A',
          grass: '#C7EF69',
          turf: '#133022',
          gold: '#E8AC67',
          goldDark: '#C98F4B',
          card: '#111F24',
          border: '#2A3C40',
          booster: '#8B5CF6',
          urgent: '#F07869',
          india: '#2563EB',
          sl: '#F5C542',
        }
      },
      fontFamily: {
        sans: ['Outfit', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
