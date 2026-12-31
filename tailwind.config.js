/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        arena: {
          black: '#03050a',
          navy: '#060c1f',
          deep: '#081433',
          blue: '#0b4bff',
          electric: '#1964ff',
          cobalt: '#0e3ec7',
          ice: '#d8e8ff',
          red: '#e5252f',
          ember: '#ff7b24',
          paper: '#f4f2ec',
        },
      },
      fontFamily: {
        display: ['"Anton"', '"Barlow Condensed"', 'Impact', 'sans-serif'],
        condensed: ['"Barlow Condensed"', '"Anton"', 'sans-serif'],
        mono: ['"Space Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
        sans: ['"Inter"', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
