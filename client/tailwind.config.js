/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          dark: '#0a192f',
          medium: '#112240',
          light: '#233554',
        },
        ice: {
          blue: '#e0f7fa',
          light: '#b2ebf2',
        },
        cyan: {
          accent: '#00bcd4',
          bright: '#26c6da',
        },
        risk: {
          low: '#4caf50',
          moderate: '#ffc107',
          high: '#ff9800',
          critical: '#f44336',
        },
      },
      animation: {
        'snow-fall': 'snow-fall 3s linear infinite',
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
      },
      keyframes: {
        'snow-fall': {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100vh)' },
        },
      },
    },
  },
  plugins: [],
}
