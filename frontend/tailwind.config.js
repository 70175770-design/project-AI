/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'cw-bg': '#0B1319',
        'cw-surface': '#263846',
        'cw-elevated': '#324757',
        'cw-border': '#575D63',
        'cw-primary': '#DCE1E6',
        'cw-secondary': '#93A3AC',
        'cw-muted': '#737C86',
        'cw-accent': '#00D2B4',
        'cw-accent-hover': '#00B89E',
        // Backward compatibility mappings
        'dark-navy': '#0B1319',
        'steel-blue': '#263846',
        'teal-blue': '#00D2B4',
        'mint-green': '#DCE1E6',
        navy: {
          950: '#070D11',
          900: '#0B1319',
          850: '#18242D',
          800: '#263846',
          700: '#324757',
          600: '#435B6D',
          500: '#575D63'
        },
        cyan: {
          300: '#DCE1E6',
          400: '#00D2B4',
          500: '#00D2B4',
          600: '#00A891',
          electric: '#00D2B4'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['Space Grotesk', 'monospace']
      },
      borderRadius: {
        'card': '12px'
      }
    },
  },
  plugins: [],
}