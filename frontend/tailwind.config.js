/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        
        display: ['"Bricolage Grotesque"', 'sans-serif'],
        
        sans: ['Geist', 'system-ui', 'sans-serif'],
        
        mono: ['"Geist Mono"', 'ui-monospace', 'monospace'],
      },
      colors: {
        
        brand: {
          50:  '#ecfdf5',
          100: '#d1fae5',
          500: '#10b981',
          600: '#059669',  // primary
          700: '#047857',
          800: '#065f46',
        },
      },
      boxShadow: {
        
        card: '0 1px 2px 0 rgb(0 0 0 / 0.04), 0 1px 3px 0 rgb(0 0 0 / 0.06)',
      },
    },
  },
  plugins: [],
}
