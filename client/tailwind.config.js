/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#087F5B',
        'emerald-accent': '#16B981',
        'emerald-dark': '#087F5B',
        'emerald-soft': '#E6F8F1',
        'lavender-canvas': '#F5F4FA',
        'muted-slate': '#777782',
        surface: '#F5F4FA',
        'surface-lowest': '#FFFFFF',
        'surface-low': '#F8F7FC',
        'surface-container': '#EFEEF6',
        'surface-high': '#E6E4F0',
        'on-surface': '#171717',
        'on-surface-variant': '#5C5C66',
        'outline-variant': '#E2E1EC',
        error: '#DC2626',
        'error-container': '#FEE2E2',
        warning: '#D97706',
        'warning-container': '#FEF3C7',
        success: '#087F5B',
        'success-container': '#DCFCE7',
        tertiary: '#4F46E5',
      },
      fontFamily: {
        display: ['Manrope', 'sans-serif'],
        sans: ['Inter', 'sans-serif'],
        mono: ['Source Code Pro', 'monospace'],
      },
    },
  },
  plugins: [],
};
