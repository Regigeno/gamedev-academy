/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        studio: {
          bg: '#0d151a',
          panel: '#131f24',
          card: '#1a2a32',
          border: '#263b45',
          hover: '#20333d',
        },
        duo: {
          green: '#58cc02',
          greenDark: '#46a302',
          blue: '#1cb0f6',
          blueDark: '#1899d6',
          gold: '#ffc800',
          goldDark: '#e5a400',
          red: '#ff4b4b',
          redDark: '#d33131',
          purple: '#ce82ff',
          purpleDark: '#a560e8',
          orange: '#ff9600',
          orangeDark: '#e07b00',
        },
      },
      fontFamily: {
        sans: ['Nunito', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'duo-green': '0 4px 0 0 #46a302',
        'duo-blue': '0 4px 0 0 #1899d6',
        'duo-gold': '0 4px 0 0 #d99b00',
        'duo-red': '0 4px 0 0 #c92a2a',
        'duo-purple': '0 4px 0 0 #9b51e0',
        'duo-dark': '0 4px 0 0 #0a1115',
      },
    },
  },
  plugins: [],
};
