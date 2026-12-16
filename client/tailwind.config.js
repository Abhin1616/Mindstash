import typography from '@tailwindcss/typography';

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'media',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Instrument Sans Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        serif: ['"Fraunces Variable"', 'Georgia', 'serif'],
      },
      // Warm "paper" neutrals replace Tailwind's cold gray/zinc everywhere.
      // Accent is a chalkboard green; the old indigo/blue/violet/purple all map to it.
      colors: {
        gray: {
          50: '#faf8f3', 100: '#f3efe6', 200: '#e6e0d2', 300: '#d3cbb8', 400: '#a39a87',
          500: '#766e5f', 600: '#585143', 700: '#403a30', 800: '#2a2620', 900: '#1b1814', 950: '#12100d',
        },
        zinc: {
          50: '#faf8f3', 100: '#f3efe6', 200: '#e6e0d2', 300: '#d3cbb8', 400: '#a39a87',
          500: '#766e5f', 600: '#585143', 700: '#403a30', 800: '#2a2620', 900: '#1b1814', 950: '#12100d',
        },
        indigo: {
          50: '#eef6f0', 100: '#d9ebde', 200: '#b4d7bf', 300: '#86bd98', 400: '#55a073',
          500: '#2f8556', 600: '#1f6b44', 700: '#185636', 800: '#134429', 900: '#0f3822', 950: '#08210f',
        },
        blue: {
          50: '#eef6f0', 100: '#d9ebde', 200: '#b4d7bf', 300: '#86bd98', 400: '#55a073',
          500: '#2f8556', 600: '#1f6b44', 700: '#185636', 800: '#134429', 900: '#0f3822', 950: '#08210f',
        },
        violet: {
          50: '#eef6f0', 100: '#d9ebde', 200: '#b4d7bf', 300: '#86bd98', 400: '#55a073',
          500: '#2f8556', 600: '#1f6b44', 700: '#185636', 800: '#134429', 900: '#0f3822', 950: '#08210f',
        },
        purple: {
          50: '#eef6f0', 100: '#d9ebde', 200: '#b4d7bf', 300: '#86bd98', 400: '#55a073',
          500: '#2f8556', 600: '#1f6b44', 700: '#185636', 800: '#134429', 900: '#0f3822', 950: '#08210f',
        },
        marker: '#f4d74a',
      },
      keyframes: {
        'slide-down': {
          '0%': { opacity: 0, transform: 'translateY(-0.5rem)' },
          '100%': { opacity: 1, transform: 'translateY(0)' },
        },
      },
      animation: {
        'slide-down': 'slide-down 0.2s ease-out',
      },
      screens: {
        mdnav: '850px',
        mdmat: '850px',
      },
    },
  },
  plugins: [typography],
};
