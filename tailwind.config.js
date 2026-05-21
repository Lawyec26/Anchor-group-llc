/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          50:  '#f0f3fa',
          100: '#dde4f2',
          200: '#c0cce8',
          300: '#94aadb',
          400: '#6282ca',
          500: '#3f62bb',
          600: '#2e4da3',
          700: '#2a4190',
          800: '#1e2d5e',  // mid
          900: '#141d3d',  // base
          950: '#0b1125',  // darkest
        },
        gold: {
          50:  '#fffbeb',
          100: '#fef3c7',
          200: '#fde68a',
          300: '#fcd34d',
          400: '#fbbf24',
          500: '#f59e0b',
          600: '#d97706',
          700: '#b45309',
          800: '#92400e',
          900: '#78350f',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
