/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,jsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Hiragino Sans'", "'Noto Sans JP'", 'system-ui', 'sans-serif'],
      },
      colors: {
        // カテゴリカラー
        cat: {
          b01: '#2563EB',
          b02: '#93C5FD',
          b03: '#EC4899',
          b04: '#FBCFE8',
          b05: '#DC2626',
          b06: '#FCA5A5',
          b07: '#D97706',
          b08: '#7C3AED',
          b09: '#6B7280',
        }
      },
      height: {
        'row': '40px',
      }
    },
  },
  plugins: [],
}
