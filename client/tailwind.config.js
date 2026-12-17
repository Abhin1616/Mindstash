import typography from '@tailwindcss/typography';
import colors from 'tailwindcss/colors';

const brand = {
          50: '#f0f9f4', 100: '#dcf1e5', 200: '#bbe3cd', 300: '#8fcfae', 400: '#5ab68a',
          500: '#2f9a6a', 600: '#1a7f56', 700: '#156646', 800: '#125139', 900: '#0f4230', 950: '#07251b',
        };

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Geist Variable"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"Geist Mono Variable"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      // Neutral zinc scale for every gray/zinc utility; one green accent for indigo/blue/violet/purple.
      colors: {
        gray: colors.zinc,
        zinc: colors.zinc,
        indigo: brand,
        blue: brand,
        violet: brand,
        purple: brand,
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
