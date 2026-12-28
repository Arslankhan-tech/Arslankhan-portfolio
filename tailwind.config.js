/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        obsidian: '#090B10',
        graphite: '#252B35',
        titanium: '#C0CAD5',
        steel: '#75869B',
        ice: '#E8ECF0',
        navy: {
          DEFAULT: '#151A21',
          950: '#090B10',
          900: '#090B10',
          800: '#151A21',
          700: '#1C2129',
          600: '#252B35',
        },
        royal: {
          DEFAULT: '#75869B',
          300: '#C0CAD5',
          400: '#9DAEBE',
          500: '#75869B',
          600: '#586575',
        },
        violet: {
          DEFAULT: '#C0CAD5',
          300: '#E8ECF0',
          400: '#D3DCE5',
          500: '#C0CAD5',
          600: '#9DAEBE',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk Variable"', 'Space Grotesk', 'system-ui', 'sans-serif'],
        body: ['"Inter Variable"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono Variable"', 'JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      screens: {
        xs: '420px',
      },
    },
  },
  plugins: [],
};
