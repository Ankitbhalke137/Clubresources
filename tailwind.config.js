/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
    './app.json',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        campus: {
          50: '#f0f9ff',
          100: '#e0f2fe',
          200: '#bae6fd',
          500: '#0ea5e9',
          600: '#0284c7',
          700: '#0369a1',
          900: '#0c4a6e',
        },
        accent: {
          500: '#22d3ee',
          600: '#0891b2',
        },
      },
      borderRadius: {
        'xl': 16,
        '2xl': 24,
        '3xl': 32,
      },
    },
  },
  plugins: [],
};
