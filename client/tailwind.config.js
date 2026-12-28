/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Noto Sans Devanagari"', '"Noto Sans Kannada"', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Fraunces"', '"Plus Jakarta Sans"', 'Georgia', 'serif'],
      },
      colors: {
        // Refined deep botanical forest green (replaces generic bright green)
        agri: {
          50: '#F2F6F3',
          100: '#E2EBE4',
          200: '#C4D7C8',
          300: '#9BB9A1',
          400: '#6C9476',
          500: '#356E4F',
          600: '#25583D',
          700: '#1E4D38',
          800: '#183F2E',
          900: '#143628',
          950: '#0C2219',
        },
        // Muted earthy sage neutrals
        sage: {
          50: '#F6F7F4',
          100: '#EAECE6',
          200: '#D8DDD2',
          300: '#B8C2B1',
          400: '#94A18D',
          500: '#6F7D6A',
          600: '#566352',
          700: '#424D3F',
        },
        // Warm Indian clay terracotta accent
        terracotta: {
          50: '#FCF3EE',
          100: '#F7E2D6',
          200: '#EEC3AA',
          300: '#DF9B76',
          400: '#D1784F',
          500: '#C45D3E',
          600: '#AE4B2E',
          700: '#8F3C24',
        },
        // Subtle burnished harvest gold
        earth: {
          50: '#FBF6E9',
          100: '#F6E9CE',
          200: '#EED49B',
          300: '#E2B864',
          400: '#D49A3A',
          500: '#C18828',
          600: '#A36F1E',
          700: '#7E5418',
        },
        gold: {
          50: '#FBF6E9',
          100: '#F6E9CE',
          200: '#EDD39B',
          300: '#E0BA6B',
          400: '#D49A3A',
          500: '#BC8427',
          600: '#A36F1E',
          700: '#7E5418',
        },
        // Alias forest -> agri so VoiceAssistant components also render identically
        forest: {
          50: '#F2F6F3',
          100: '#E2EBE4',
          200: '#C4D7C8',
          300: '#9BB9A1',
          400: '#6C9476',
          500: '#356E4F',
          600: '#25583D',
          700: '#1E4D38',
          800: '#183F2E',
          900: '#143628',
          950: '#0C2219',
        },
        ivory: '#FAF7F1',
        cream: '#FAF7F1',
        sand: '#F2ECE0',
        line: '#E4DDD0',
        charcoal: '#1C2420',
      },
      boxShadow: {
        editorial: '0 1px 2px rgba(20, 54, 40, 0.04), 0 8px 24px -12px rgba(20, 54, 40, 0.10)',
        card: '0 1px 2px rgba(20, 54, 40, 0.03), 0 12px 32px -18px rgba(20, 54, 40, 0.14)',
      },
    },
  },
  plugins: [],
};
